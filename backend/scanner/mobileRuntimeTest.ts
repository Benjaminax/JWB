import { GoogleAuth } from 'google-auth-library';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

export type MobileRuntimeTestStatus =
  | 'not_configured'
  | 'no_artifact'
  | 'requires_xctest_bundle'
  | 'submitted'
  | 'running'
  | 'passed'
  | 'inconclusive'
  | 'failed';

export interface MobileRuntimeTestResult {
  platform: 'android' | 'ios';
  artifact: string;
  status: MobileRuntimeTestStatus;
  provider: 'Firebase Test Lab';
  matrixId?: string;
  resultStoragePath?: string;
  message: string;
}

interface FirebaseTestMatrix {
  testMatrixId?: string;
  state?: string;
  outcomeSummary?: string;
  resultStorage?: {
    googleCloudStorage?: { gcsPath?: string };
  };
}

const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/cloud-platform';
const MAX_ARTIFACT_BYTES = 500 * 1024 * 1024;
const SKIPPED_DIRECTORIES = new Set(['.git', 'node_modules', 'vendor', 'Pods']);

async function findMobileArtifacts(repoPath: string): Promise<Array<{ path: string; relativePath: string; platform: 'android' | 'ios' }>> {
  const found: Array<{ path: string; relativePath: string; platform: 'android' | 'ios' }> = [];
  const pending = [repoPath];

  while (pending.length > 0) {
    const current = pending.pop()!;
    const entries = await fs.readdir(current, { withFileTypes: true }).catch(() => []);

    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const fullPath = path.join(current, entry.name);

      if (entry.isDirectory()) {
        if (!SKIPPED_DIRECTORIES.has(entry.name)) pending.push(fullPath);
        continue;
      }

      const extension = path.extname(entry.name).toLowerCase();
      if (extension !== '.apk' && extension !== '.ipa') continue;

      found.push({
        path: fullPath,
        relativePath: path.relative(repoPath, fullPath).split(path.sep).join('/'),
        platform: extension === '.apk' ? 'android' : 'ios',
      });
    }
  }

  return found.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
}

async function getAccessToken(): Promise<string> {
  const auth = new GoogleAuth({ scopes: [GOOGLE_SCOPE] });
  const token = await auth.getAccessToken();
  if (!token) throw new Error('Google Cloud credentials did not return an access token.');
  return token;
}

async function firebaseRequest<T>(url: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
    signal: AbortSignal.timeout(120_000),
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    throw new Error(`Firebase Test Lab request failed (${response.status}): ${responseText.slice(0, 300)}`);
  }

  return response.json() as Promise<T>;
}

async function uploadApk(apkPath: string, token: string, bucket: string, projectId: string): Promise<string> {
  const stat = await fs.stat(apkPath);
  if (stat.size > MAX_ARTIFACT_BYTES) {
    throw new Error(`APK exceeds the ${MAX_ARTIFACT_BYTES / 1024 / 1024} MB upload limit.`);
  }

  const objectName = `jwb3-mobile-tests/${crypto.randomUUID()}/${path.basename(apkPath)}`;
  const uploadUrl = new URL(`https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o`);
  uploadUrl.searchParams.set('uploadType', 'media');
  uploadUrl.searchParams.set('name', objectName);

  const response = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/vnd.android.package-archive',
    },
    body: await fs.readFile(apkPath),
    signal: AbortSignal.timeout(120_000),
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    throw new Error(`APK upload to the configured Cloud Storage bucket failed (${response.status}): ${responseText.slice(0, 300)}`);
  }

  return `gs://${bucket}/${objectName}`;
}

async function submitAndroidRoboTest(apkPath: string): Promise<{ matrixId: string; resultStoragePath: string }> {
  const projectId = process.env.FIREBASE_TEST_LAB_PROJECT_ID;
  const bucket = process.env.FIREBASE_TEST_LAB_BUCKET;
  if (!projectId || !bucket) throw new Error('Firebase Test Lab project and Cloud Storage bucket are not configured.');

  const token = await getAccessToken();
  const appGcsPath = await uploadApk(apkPath, token, bucket, projectId);
  const runId = crypto.randomUUID();
  const resultStoragePath = `gs://${bucket}/jwb3-mobile-test-results/${runId}`;
  const matrix = await firebaseRequest<FirebaseTestMatrix>(
    `https://testing.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/testMatrices?requestId=${runId}`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        testSpecification: {
          androidRoboTest: {
            appApk: { gcsPath: appGcsPath },
            roboTestConfig: { maxDepth: 10, maxSteps: 100 },
          },
        },
        environmentMatrix: {
          androidDeviceList: {
            androidDevices: [{
              androidModelId: process.env.FIREBASE_TEST_LAB_ANDROID_MODEL || 'Pixel2.arm',
              androidVersionId: process.env.FIREBASE_TEST_LAB_ANDROID_VERSION || '30',
              locale: 'en',
              orientation: 'portrait',
            }],
          },
        },
        resultStorage: {
          googleCloudStorage: {
            gcsPath: resultStoragePath,
          },
        },
      }),
    },
  );

  if (!matrix.testMatrixId) throw new Error('Firebase Test Lab did not return a test matrix ID.');
  return { matrixId: matrix.testMatrixId, resultStoragePath };
}

export async function submitMobileRuntimeTests(repoPath: string): Promise<MobileRuntimeTestResult[]> {
  const artifacts = await findMobileArtifacts(repoPath);
  if (artifacts.length === 0) {
    return [
      {
        platform: 'android',
        artifact: '',
        status: 'no_artifact',
        provider: 'Firebase Test Lab',
        message: 'No Android APK found. Runtime testing requires a built app artifact.',
      },
      {
        platform: 'ios',
        artifact: '',
        status: 'no_artifact',
        provider: 'Firebase Test Lab',
        message: 'No iOS IPA found. Runtime testing requires a built app artifact and XCTest runner.',
      },
    ];
  }

  const results: MobileRuntimeTestResult[] = [];
  const androidArtifact = artifacts.find((artifact) => artifact.platform === 'android');
  const iosArtifact = artifacts.find((artifact) => artifact.platform === 'ios');

  if (androidArtifact) {
    results.push(await submitMobileArtifactTest(androidArtifact.path, androidArtifact.relativePath));
  }

  if (iosArtifact) {
    results.push({
      platform: 'ios',
      artifact: iosArtifact.relativePath,
      status: 'requires_xctest_bundle',
      provider: 'Firebase Test Lab',
      message: 'An IPA alone cannot run as an iOS test in Firebase Test Lab. Provide an XCTest runner bundle and app package.',
    });
  }

  return results;
}

export async function submitMobileArtifactTest(
  artifactPath: string,
  artifactName: string,
): Promise<MobileRuntimeTestResult> {
  const platform = path.extname(artifactName).toLowerCase() === '.apk' ? 'android' : 'ios';
  if (platform === 'ios') {
    return {
      platform,
      artifact: artifactName,
      status: 'requires_xctest_bundle',
      provider: 'Firebase Test Lab',
      message: 'An IPA alone cannot run as an iOS test in Firebase Test Lab. Provide an XCTest runner bundle and app package.',
    };
  }

  if (
    process.env.MOBILE_RUNTIME_TESTS_ENABLED !== 'true' ||
    !process.env.FIREBASE_TEST_LAB_PROJECT_ID ||
    !process.env.FIREBASE_TEST_LAB_BUCKET
  ) {
    return {
      platform,
      artifact: artifactName,
      status: 'not_configured',
      provider: 'Firebase Test Lab',
      message: process.env.MOBILE_RUNTIME_TESTS_ENABLED !== 'true'
        ? 'APK received. Set MOBILE_RUNTIME_TESTS_ENABLED=true to enable cloud uploads.'
        : 'APK received. Configure Firebase Test Lab project, bucket, and Google Cloud credentials to submit it.',
    };
  }

  try {
    const { matrixId, resultStoragePath } = await submitAndroidRoboTest(artifactPath);
    return {
      platform,
      artifact: artifactName,
      status: 'submitted',
      provider: 'Firebase Test Lab',
      matrixId,
      resultStoragePath,
      message: 'Android Robo test submitted to Firebase Test Lab.',
    };
  } catch (error) {
    return {
      platform,
      artifact: artifactName,
      status: 'failed',
      provider: 'Firebase Test Lab',
      message: error instanceof Error ? error.message : 'Could not submit the APK to Firebase Test Lab.',
    };
  }
}

export async function getFirebaseTestMatrixStatus(matrixId: string): Promise<{
  status: MobileRuntimeTestStatus;
  message: string;
  resultStoragePath?: string;
}> {
  if (!/^[A-Za-z0-9-]{1,128}$/.test(matrixId)) throw new Error('Invalid Firebase Test Lab matrix ID.');
  const projectId = process.env.FIREBASE_TEST_LAB_PROJECT_ID;
  if (!projectId) throw new Error('Firebase Test Lab project is not configured.');

  const token = await getAccessToken();
  const matrix = await firebaseRequest<FirebaseTestMatrix>(
    `https://testing.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/testMatrices/${encodeURIComponent(matrixId)}`,
    token,
  );

  let status: MobileRuntimeTestStatus = 'submitted';
  let message = `Firebase Test Lab state: ${matrix.state || 'PENDING'}.`;
  if (matrix.state === 'RUNNING') {
    status = 'running';
    message = 'Firebase Test Lab is running the Android Robo test.';
  } else if (matrix.state === 'FINISHED') {
    if (matrix.outcomeSummary === 'SUCCESS') {
      status = 'passed';
      message = 'Android Robo test completed successfully.';
    } else if (matrix.outcomeSummary === 'FAILURE') {
      status = 'failed';
      message = 'Android Robo test completed with failures.';
    } else {
      status = 'inconclusive';
      message = `Android Robo test finished: ${matrix.outcomeSummary || 'no outcome reported'}.`;
    }
  } else if (matrix.state === 'ERROR' || matrix.state === 'INVALID') {
    status = 'failed';
    message = `Firebase Test Lab could not run this test (${matrix.state}).`;
  }

  return {
    status,
    message,
    resultStoragePath: matrix.resultStorage?.googleCloudStorage?.gcsPath,
  };
}