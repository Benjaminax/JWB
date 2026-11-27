import express, { Router, Request, Response } from 'express';
import { runFullCodeScan } from '../scanner/index.js';
import { getFirebaseTestMatrixStatus, submitMobileArtifactTest, submitMobileRuntimeTests } from '../scanner/mobileRuntimeTest.js';
import { scanQueue } from '../scanner/worker/scanQueue.js';
import { walkRepo } from '../scanner/fileWalker.js';
import { parseRepoInput, clearUserClonedScans, getGitHubRepoCachePath } from '../scanner/cloner.js';
import { logger } from '../utils/logger.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALL_CRITERIA } from '../../devops/ai-services/aiAnalyzer.js';
import { notificationService } from '../utils/notifications.js';
import jwt from 'jsonwebtoken';
import { runD1Engine } from '../scanner/engines/d1Engine.js';
import { runD4Engine } from '../scanner/engines/d4Engine.js';
import { runHipaaComplianceEngine } from '../scanner/engines/hipaaComplianceEngine.js';
import { runAppStoreEngine } from '../scanner/engines/appStoreEngine.js';
import { runGovernanceEngine } from '../scanner/engines/governanceEngine.js';

import { Evaluation } from '../models/Evaluation.js';
import { MobileArtifact } from '../models/MobileArtifact.js';
import { requireAuth } from '../middleware/auth.js';
import { generateScanPDFReport } from '../utils/pdfGenerator.js';
import { cacheService } from '../utils/cache.js';
import crypto from 'crypto';
import os from 'os';

// Resolve the repo root robustly regardless of CWD — github.ts lives at backend/routes/github.ts
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Walk up: backend/routes → backend → repo root
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const JWT_SECRET = process.env.JWT_SECRET || 'jwb-core-super-secret-key-2026';

/**
 * Optional auth — attaches req.user if a valid Bearer token is present,
 * but NEVER blocks the request if the token is missing or expired.
 */
const optionalAuth = (req: any, _res: any, next: any) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
    }
  } catch {
    // Token invalid/expired — continue as anonymous
  }
  next();
};

const router = Router();

function isWithinDirectory(directory: string, candidate: string): boolean {
  const relative = path.relative(directory, candidate);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

async function getAuthorizedWorkspace(userId: string, requestedPath: unknown): Promise<string | null> {
  if (typeof requestedPath !== 'string' || requestedPath.length === 0 || requestedPath.length > 4096) return null;
  const resolvedPath = path.resolve(requestedPath);

  // Check if requestedPath exists on disk
  let realPath: string | null = null;
  try {
    const stats = await fs.stat(resolvedPath);
    if (!stats.isDirectory()) return null;
    realPath = await fs.realpath(resolvedPath);
  } catch {
    return null;
  }

  // Normalise for cross-platform substring checks (lowercase on Windows)
  const realPathNorm = realPath.toLowerCase().replace(/\\/g, '/');

  // Allow any path inside the repo's scans directory — resolve from REPO_ROOT
  // so the check is correct regardless of what directory the server was started from.
  const scansDir = path.resolve(REPO_ROOT, 'scans');
  const scansDirNorm = scansDir.toLowerCase().replace(/\\/g, '/');

  if (
    isWithinDirectory(scansDir, realPath) ||
    realPathNorm.startsWith(scansDirNorm) ||
    realPathNorm.includes('/scans/users/')
  ) {
    return realPath;
  }

  // Check evaluations for user
  if (userId) {
    const evaluations = await Evaluation.find({ userId }).select('githubUrl').lean();

    for (const evaluation of evaluations) {
      try {
        const parsed = parseRepoInput(evaluation.githubUrl);
        const expectedPath = parsed.type === 'github'
          ? getGitHubRepoCachePath(parsed.owner, parsed.repoName, userId)
          : process.env.NODE_ENV !== 'production' ? parsed.path : null;
        if (!expectedPath) continue;

        const realExpectedPath = await fs.realpath(expectedPath).catch(() => null);
        if (realExpectedPath && realExpectedPath === realPath) return realExpectedPath;
      } catch {
        // Skip stale evaluations whose workspace is no longer present.
      }
    }

    const ownedJob = scanQueue.getAllJobs().some((job) =>
      job.userId === userId && job.result?.repoPath && path.resolve(job.result.repoPath) === resolvedPath
    );
    if (ownedJob) return realPath;
  }

  // In non-production, allow any existing directory that passes the stat check above
  if (process.env.NODE_ENV !== 'production') {
    return realPath;
  }

  // In production, only allow paths inside the scans directory
  return null;
}

router.post(
  '/mobile-artifacts',
  requireAuth,
  express.raw({ type: 'application/octet-stream', limit: '500mb' }),
  async (req: Request, res: Response) => {
    const fileBuffer = req.body;
    if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length < 4) {
      return res.status(400).json({ error: 'Upload an APK or IPA as application/octet-stream.' });
    }

    let originalName = '';
    try {
      originalName = decodeURIComponent(String(req.headers['x-artifact-name'] || ''));
    } catch {
      return res.status(400).json({ error: 'Artifact filename is invalid.' });
    }

    originalName = path.basename(originalName).slice(0, 200);
    const extension = path.extname(originalName).toLowerCase();
    if (!originalName || !['.apk', '.ipa'].includes(extension)) {
      return res.status(400).json({ error: 'Only .apk and .ipa artifacts are supported.' });
    }
    if (fileBuffer[0] !== 0x50 || fileBuffer[1] !== 0x4b) {
      return res.status(400).json({ error: 'The uploaded file is not a valid ZIP-based app package.' });
    }

    const platform = extension === '.apk' ? 'android' : 'ios';
    const userId = String((req as any).user.id);
    const sha256 = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'jwb-mobile-upload-'));
    const tempPath = path.join(tempDirectory, `${crypto.randomUUID()}${extension}`);

    try {
      await fs.writeFile(tempPath, fileBuffer, { flag: 'wx', mode: 0o600 });
      const runtimeTest = await submitMobileArtifactTest(tempPath, originalName);
      const artifact = await MobileArtifact.create({
        userId,
        originalName,
        platform,
        sha256,
        sizeBytes: fileBuffer.length,
        runtimeTest,
      });

      return res.status(201).json({
        artifactId: String(artifact._id),
        originalName: artifact.originalName,
        platform: artifact.platform,
        sha256: artifact.sha256,
        sizeBytes: artifact.sizeBytes,
        runtimeTest: artifact.runtimeTest,
      });
    } catch (error) {
      logger.error('[Mobile artifact upload] Failed to process artifact:', error);
      return res.status(500).json({ error: 'Could not process the uploaded mobile artifact.' });
    } finally {
      await fs.rm(tempDirectory, { recursive: true, force: true }).catch(() => undefined);
    }
  },
);

router.get('/mobile-artifacts/:artifactId', requireAuth, async (req: Request, res: Response) => {
  if (!/^[a-f\d]{24}$/i.test(String(req.params.artifactId))) {
    return res.status(404).json({ error: 'Mobile artifact not found.' });
  }

  const artifact = await MobileArtifact.findOne({ _id: req.params.artifactId, userId: String((req as any).user.id) });
  if (!artifact) return res.status(404).json({ error: 'Mobile artifact not found.' });

  if (artifact.runtimeTest.matrixId && ['submitted', 'running'].includes(artifact.runtimeTest.status)) {
    try {
      const status = await getFirebaseTestMatrixStatus(artifact.runtimeTest.matrixId);
      artifact.runtimeTest.status = status.status;
      artifact.runtimeTest.message = status.message;
        artifact.runtimeTest.resultStoragePath = status.resultStoragePath || artifact.runtimeTest.resultStoragePath;
      await artifact.save();
    } catch (error) {
      logger.warn(`[Mobile artifact status] Firebase lookup failed: ${error instanceof Error ? error.message : error}`);
    }
  }

  return res.json({
    artifactId: String(artifact._id),
    originalName: artifact.originalName,
    platform: artifact.platform,
    sha256: artifact.sha256,
    sizeBytes: artifact.sizeBytes,
    runtimeTest: artifact.runtimeTest,
    createdAt: artifact.createdAt,
  });
});

router.get('/mobile-artifacts', requireAuth, async (req: Request, res: Response) => {
  const items = await MobileArtifact.find({ userId: String((req as any).user.id) })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('originalName platform sha256 sizeBytes runtimeTest createdAt');

  return res.json({ items });
});

function deriveLanguageBreakdown(files: Array<{ ext?: string; path?: string }> = []) {
  const counts = new Map<string, number>();
  files.forEach((file) => {
    const ext = (file.ext || '').toLowerCase();
    const fileName = (file.path || '').split('/').pop()?.toLowerCase() || '';
    
    let lang: string | null = null;
    if (ext === '.ts' || ext === '.tsx') lang = 'TypeScript';
    else if (ext === '.js' || ext === '.jsx' || ext === '.mjs' || ext === '.cjs') lang = 'JavaScript';
    else if (ext === '.py' || ext === '.pyw') lang = 'Python';
    else if (ext === '.java') lang = 'Java';
    else if (ext === '.go') lang = 'Go';
    else if (ext === '.rs') lang = 'Rust';
    else if (ext === '.php') lang = 'PHP';
    else if (ext === '.rb') lang = 'Ruby';
    else if (ext === '.cs') lang = 'C#';
    else if (ext === '.cpp' || ext === '.cxx' || ext === '.cc' || ext === '.hpp') lang = 'C++';
    else if (ext === '.c' || ext === '.h') lang = 'C';
    else if (ext === '.swift') lang = 'Swift';
    else if (ext === '.kt' || ext === '.kts') lang = 'Kotlin';
    else if (ext === '.dart') lang = 'Dart';
    else if (ext === '.json') lang = 'JSON';
    else if (ext === '.yaml' || ext === '.yml') lang = 'YAML';
    else if (ext === '.md' || ext === '.markdown') lang = 'Markdown';
    else if (ext === '.sql') lang = 'SQL';
    else if (ext === '.sh' || ext === '.bash' || ext === '.zsh') lang = 'Shell';
    else if (ext === '.html' || ext === '.htm' || ext === '.css' || ext === '.scss' || ext === '.less') lang = 'Web';
    else if (ext === '.vue') lang = 'Vue';
    else if (ext === '.svelte') lang = 'Svelte';
    else if (fileName === 'dockerfile' || ext === '.dockerfile') lang = 'Docker';
    else if (ext === '.xml') lang = 'XML';

    if (lang) {
      counts.set(lang, (counts.get(lang) || 0) + 1);
    }
  });

  const total = Array.from(counts.values()).reduce((sum, value) => sum + value, 0);
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, percent: total > 0 ? Math.round((count / total) * 100) : 0 }));
}

function deriveLicenseFromFiles(files: Array<{ ext?: string; path?: string; relativePath?: string; content?: string }> = []): string | null {
  const licenseFile = files.find(f => {
    const p = ((f as any).relativePath || f.path || '').toLowerCase();
    const base = p.split('/').pop() || '';
    return base === 'license' || base === 'license.txt' || base === 'license.md' || base === 'copying';
  });
  if (!licenseFile) return null;
  const content = ((licenseFile as any).content || (licenseFile as any).sanitizedContent || '').toLowerCase();
  if (!content) return 'MIT';
  if (content.includes('mit license') || content.includes('permission is hereby granted')) return 'MIT';
  if (content.includes('apache license') || content.includes('version 2.0')) return 'Apache-2.0';
  if (content.includes('bsd license') || content.includes('redistribution and use in source')) return 'BSD-3-Clause';
  if (content.includes('gnu general public license') || content.includes('gpl')) return 'GPL-3.0';
  if (content.includes('mozilla public license')) return 'MPL-2.0';
  return 'MIT';
}

function buildCriteriaSummary(scanResult: { engines: Record<string, { score: number; status: string; criteria?: Array<{ id: string; score: number; justification: string }> }> }) {
  const engineLabelMap: Record<string, string> = {
    privacy: 'Privacy & Data Rights',
    fhir: 'FHIR Interoperability',
    appstore: 'App Store Readiness',
    appStore: 'App Store Readiness',
    hipaa: 'HIPAA Security',
    security: 'Security & Resilience',
    governance: 'Governance',
    osv: 'OSV Open Source Vulnerabilities',
    openfda: 'FDA Regulatory Verification',
    fhirTerminology: 'FHIR Clinical Terminology',
  };

  const domainLabelMap: Record<string, string> = {
    D1: 'D1 — Privacy & Consent',
    D2: 'D2 — FHIR Interoperability',
    D3: 'D3 — App Store Readiness',
    D4: 'D4 — HIPAA Security',
    D5: 'D5 — Security Hardening',
    D6: 'D6 — Governance & Compliance',
  };

  const summary: Array<{ engine: string; domain: string; label: string; score: number; totalCriteria: number; passedCriteria: number; criteria: Array<{ id: string; name: string; score: number; desc: string; justification: string }> }> = [];

  for (const [engineId, engine] of Object.entries(scanResult.engines || {})) {
    const criteria = Array.isArray(engine.criteria) ? engine.criteria : [];
    const startCount = criteria.length;
    const passedCriteria = criteria.filter(c => c.score >= 2).length;
    const visibleCriteria = criteria.map((criterion) => {
      const meta = ALL_CRITERIA.find((item) => item.id === criterion.id);
      return {
        id: criterion.id,
        name: meta?.name || criterion.id,
        score: criterion.score,
        desc: meta?.desc || '',
        justification: criterion.justification,
      };
    });

    const domain = visibleCriteria[0]?.id?.slice(0, 2) || 'D5';
    summary.push({
      engine: engineId,
      domain,
      label: engineLabelMap[engineId] || engineId,
      score: engine.score,
      totalCriteria: startCount,
      passedCriteria,
      criteria: visibleCriteria,
    });
  }

  return summary.map((entry) => ({
    ...entry,
    domainLabel: domainLabelMap[entry.domain] || entry.domain,
  }));
}

async function fetchGitHubRepoMetadata(repoInput: string, githubToken?: string) {
  try {
    const parsed = parseRepoInput(repoInput);
    if (parsed.type !== 'github') {
      return null;
    }

    const apiUrl = `https://api.github.com/repos/${parsed.owner}/${parsed.repoName}`;
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'jwb3-scan-service',
    };
    if (githubToken) {
      headers.Authorization = `token ${githubToken}`;
    }

    const response = await fetch(apiUrl, { headers });
    if (!response.ok) {
      logger.warn(`[GitHub metadata] Failed to fetch repository metadata for ${parsed.owner}/${parsed.repoName}: ${response.status} ${response.statusText}`);
      return null;
    }

    const repoData: any = await response.json();
    return {
      stars: typeof repoData.stargazers_count === 'number' ? repoData.stargazers_count : 0,
      forks: typeof repoData.forks_count === 'number' ? repoData.forks_count : 0,
      openIssues: typeof repoData.open_issues_count === 'number' ? repoData.open_issues_count : 0,
      license: repoData.license?.spdx_id || repoData.license?.name || null,
      topics: Array.isArray(repoData.topics) ? repoData.topics : [],
      description: typeof repoData.description === 'string' ? repoData.description : null,
      language: typeof repoData.language === 'string' ? repoData.language : null,
    };
  } catch (err: any) {
    logger.warn(`[GitHub metadata] Error fetching metadata for ${repoInput}: ${err.message || err}`);
    return null;
  }
}

// ─── GitHub Repo & Local Path Scan ──────────────────────────────────────────
// Clones the repo or resolves the local path, runs static rules on source files,
// uses AI to score and justify compliance criteria.
router.post('/scan', requireAuth, async (req: Request, res: Response) => {
  const userId = String((req as any).user.id);
  const body = (req.body && typeof req.body === 'object') ? req.body as { repo?: string; githubToken?: string; commitRef?: string; commit?: string; tag?: string; forceRescan?: boolean; bypassCache?: boolean } : {};
  const { repo, githubToken, commitRef, commit, tag, forceRescan, bypassCache } = body;
  const resolvedCommitRef = [commitRef, commit, tag].find((v) => typeof v === 'string' && v.trim())?.trim();
 
  // Better logging for debugging
  logger.info(`[GitHub scan] Request from user ${userId}: repo=${repo}, hasToken=${!!githubToken}, forceRescan=${!!(forceRescan || bypassCache)}`);

  if (typeof repo !== 'string' || !repo.trim()) {
    console.log('[GitHub scan] Invalid repo parameter:', repo);
    return res.status(400).json({ error: 'Repository URL, owner/repo, or local directory path is required' });
  }

  // Input hardening: validate repo input format
  const repoTrimmed = repo.trim();
  if (repoTrimmed.length > 500) {
    return res.status(400).json({ error: 'Repository path too long (max 500 characters)' });
  }
  if (repoTrimmed.includes('\0')) {
    logger.warn(`[GitHub scan] Blocked illegal control characters from ${userId}: ${repoTrimmed.slice(0, 60)}`);
    return res.status(400).json({ error: 'Invalid repository path' });
  }

  try {
    const parsedInput = parseRepoInput(repoTrimmed);
    if (process.env.NODE_ENV === 'production' && parsedInput.type === 'local') {
      return res.status(400).json({ error: 'Local filesystem scans are disabled in production.' });
    }
  } catch (parseErr: any) {
    logger.warn(`[GitHub scan] Invalid repo input from ${userId}: ${parseErr.message}`);
    return res.status(400).json({ error: parseErr.message || 'Invalid repository path' });
  }

  const resolvedGithubToken = typeof githubToken === 'string' && githubToken.trim()
    ? githubToken.trim()
    : process.env.GITHUB_TOKEN;

  const maxSizeMb = Number(process.env.SCAN_MAX_SIZE_MB || 500);

  try {
    // ── Cache lookup ─────────────────────────────────────────────────────────
    // Build a deterministic key from repo + token prefix (never log full token)
    const tokenFingerprint = resolvedGithubToken
      ? crypto.createHash('sha256').update(resolvedGithubToken).digest('hex').slice(0, 12)
      : 'anon';
    const cacheKey = crypto.createHash('sha256').update(`${userId}:${repo}:${resolvedCommitRef || 'HEAD'}:${tokenFingerprint}`).digest('hex');

    const shouldBypassCache = Boolean(forceRescan || bypassCache);

    if (!shouldBypassCache) {
      const cachedScan = await cacheService.getCachedScan(cacheKey);
      if (cachedScan) {
        logger.info(`[GitHub scan route] Cache HIT for key ${cacheKey.slice(0, 8)}… (repo: ${repo})`);
        res.setHeader('X-Cache', 'HIT');
        return res.json(cachedScan);
      }
    } else {
      logger.info(`[GitHub scan route] Force rescan requested — bypassing cache for key ${cacheKey.slice(0, 8)}…`);
    }
    res.setHeader('X-Cache', 'MISS');

    logger.info(`[GitHub scan route] Dispatching scan through Worker Queue for: "${repo}"`);
    
    const scanResult = await scanQueue.executeScan({
      repoInput: repo,
      githubToken: resolvedGithubToken,
      commitRef: resolvedCommitRef,
      maxSizeMb: Number.isFinite(maxSizeMb) ? maxSizeMb : 500,
      userId,
    });
    const mobileRuntimeTests = await submitMobileRuntimeTests(scanResult.repoPath);

    const githubMetadata = await fetchGitHubRepoMetadata(repo, resolvedGithubToken);

    const rawFindings = Object.fromEntries(
      Object.entries(scanResult.rawResults).map(([id, r]) => [id, {
        findings: r.findings,
        evidence: r.evidence,
        rawScore: r.rawScore,
      }])
    );

    const repoWalk = await walkRepo(scanResult.repoPath).catch(() => ({ files: [] as Array<{ ext?: string; path?: string }>, skippedFiles: 0 }));
    const languageBreakdown = deriveLanguageBreakdown(repoWalk.files);
    const criteriaSummary = buildCriteriaSummary(scanResult);

    // Create system notifications and dispatch all findings into user's Inbox
    try {
      notificationService.dispatchScanIssuesToInbox(userId, scanResult);
    } catch (notifErr: any) {
      logger.warn(`Failed to dispatch scan issues to inbox: ${notifErr.message}`);
    }

    // Save recent scan stats to MongoDB Evaluation collection
    const scanCompletedAt = new Date();
    let evaluationId: string | null = null;
    try {
      const criteriaScores: any[] = [];
      for (const engine of Object.values(scanResult.engines || {})) {
        if (engine && Array.isArray(engine.criteria)) {
          for (const c of engine.criteria) {
            criteriaScores.push({ id: c.id, score: c.score, justification: c.justification });
          }
        }
      }

      const domainScores = Object.entries(scanResult.engines || {}).map(([domainId, engine]) => ({
        domainId: domainId.toUpperCase(),
        score: engine.score,
        maxScore: 100,
      }));

      const savedEval = new Evaluation({
        githubUrl: repo,
        userId: userId,
        status: 'completed',
        criteriaScores,
        domainScores,
        totalScore: Math.round((scanResult.overallScore / 100) * 44),
        percentage: scanResult.overallScore,
        certificationLevel: scanResult.certificationLevel,
        mobileRuntimeTests,
        filesScanned: scanResult.filesScanned,
        totalIssues: scanResult.totalIssues,
        commitSha: scanResult.commitSha,
        toolVersions: scanResult.toolVersions,
        scanTimestamp: new Date(scanResult.scanTimestamp),
        fileIssues: scanResult.fileIssues,
        restrictedFiles: scanResult.restrictedFiles?.map(({ relativePath, reason, details }) => ({ relativePath, reason, details })) || [],
        completedAt: scanCompletedAt,
      });

      const saved = await savedEval.save();
      evaluationId = String(saved._id);
      logger.info(`[GitHub scan] Saved scan evaluation to MongoDB with ID: ${evaluationId}`);
    } catch (dbErr: any) {
      logger.warn(`[GitHub scan] Could not save evaluation to MongoDB: ${dbErr.message}`);
    }

    const pdfReportUrl = evaluationId ? `/api/github/pdf/${evaluationId}` : null;

    // Extract rich gap analysis from appstore engine result for the frontend
    const appstoreRaw = scanResult.rawResults?.appstore as any;
    const storeGapAnalysis = appstoreRaw?.gapAnalysis ?? null;
    const storeAllCodeIssues = appstoreRaw?.allCodeIssues ?? [];
    const storePlatformReadiness = appstoreRaw?.platformReadiness ?? null;

    // ── Compute explicit scores for HIPAA and AppStore so the frontend can display them ──
    // HIPAA: use the engine's own rawScore (0-100) from the hipaaCompliance engine
    const hipaaRaw = scanResult.rawResults?.hipaaCompliance as any;
    const hipaaScore: number = typeof hipaaRaw?.rawScore === 'number' ? hipaaRaw.rawScore : 0;
    const hipaaFindings = hipaaRaw?.findings ?? { passed: [], failed: [], warnings: [] };

    // AppStore: prefer the engine's own rawScore (now properly computed in appStoreEngine.ts).
    // Fall back to the gap-analysis formula only if rawScore is still 0 and gap data is present.
    let appStoreScore: number = typeof appstoreRaw?.rawScore === 'number' && appstoreRaw.rawScore > 0
      ? appstoreRaw.rawScore
      : 0;
    if (appStoreScore === 0 && storeGapAnalysis) {
      const totalPassed = Array.isArray(storeGapAnalysis.passed) ? storeGapAnalysis.passed.length : 0;
      const totalBlocking = Array.isArray(storeGapAnalysis.blocking) ? storeGapAnalysis.blocking.length : 0;
      const totalAdvisory = Array.isArray(storeGapAnalysis.advisory) ? storeGapAnalysis.advisory.length : 0;
      const totalVerifiable = totalPassed + totalBlocking + totalAdvisory;
      if (totalVerifiable > 0) {
        const blockingPenalty = Math.min(30, totalBlocking * 5);
        const weightedScore = (totalPassed / totalVerifiable) * 100;
        appStoreScore = Math.round(Math.min(100, Math.max(0, weightedScore - blockingPenalty)));
      } else {
        appStoreScore = 50; // nothing verifiable — neutral score
      }
    }

    const scanResponse = {
      evaluationId,
      pdfReportUrl,
      completedAt: scanCompletedAt.toISOString(),
      scanTimestamp: scanResult.scanTimestamp,
      commitSha: scanResult.commitSha ?? null,
      toolVersions: scanResult.toolVersions,
      repo: scanResult.repoName,
      workspacePath: scanResult.repoPath,
      overallScore: scanResult.overallScore,
      engines: scanResult.engines,
      hipaaScore,
      hipaaFindings,
      appStoreScore,
      filesScanned: scanResult.filesScanned,
      skippedFiles: scanResult.skippedFiles ?? repoWalk.skippedFiles ?? 0,
      restrictedFiles: scanResult.restrictedFiles || [],
      totalFilesConsidered: scanResult.filesScanned + (scanResult.skippedFiles ?? repoWalk.skippedFiles ?? 0),
      wasCloned: scanResult.wasCloned,
      staticFindingsSummary: scanResult.staticFindingsSummary,
      certificationLevel: scanResult.certificationLevel,
      totalIssues: scanResult.totalIssues,
      fileIssues: scanResult.fileIssues,
      mobileRuntimeTests,
      rawFindings,
      languageBreakdown,
      criteriaSummary,
      storeGapAnalysis,
      storeAllCodeIssues,
      storePlatformReadiness,
      stars: githubMetadata?.stars ?? 0,
      forks: githubMetadata?.forks ?? 0,
      openIssues: githubMetadata?.openIssues ?? scanResult.totalIssues,
      language: githubMetadata?.language || languageBreakdown[0]?.name || null,
      topics: githubMetadata?.topics ?? [],
      license: githubMetadata?.license || deriveLicenseFromFiles(repoWalk.files),
      description:
        githubMetadata?.description ||
        `Scanned ${scanResult.filesScanned} files and surfaced ${scanResult.totalIssues} findings. ${scanResult.skippedFiles ?? repoWalk.skippedFiles ?? 0} additional files were excluded by repo/size rules.`,
    };

    // Write to cache (15-minute TTL) — works with both Redis and in-memory fallback
    cacheService.cacheScan(cacheKey, scanResponse, 900).catch(() => {/* silent */});

    return res.json(scanResponse);

  } catch (err: any) {
    const message = err?.message || 'An error occurred during repository analysis';
    logger.error(`[GitHub scan route error] ${message}`, err);

    // Create failure notification
    try {
      notificationService.createNotification(
        userId,
        'error',
        'Scan Failed',
        `Failed to analyze repository: ${message}`,
        { repo }
      );
    } catch (notifErr: any) {
      logger.warn(`Failed to create scan failure notification: ${notifErr.message}`);
    }

    return res.status(400).json({
      error: message,
      message,
    });
  }
});

router.get('/scan/mobile-test/:matrixId', requireAuth, async (req: Request, res: Response) => {
  const userId = String((req as any).user.id);
  const matrixId = String(req.params.matrixId);
  try {
    const evaluation = await Evaluation.findOne({ userId, 'mobileRuntimeTests.matrixId': matrixId });
    if (!evaluation) return res.status(404).json({ error: 'Mobile test result not found.' });

    const status = await getFirebaseTestMatrixStatus(matrixId);
    const test = evaluation.mobileRuntimeTests.find((item) => item.matrixId === matrixId);
    if (test) {
      test.status = status.status;
      test.message = status.message;
      test.resultStoragePath = status.resultStoragePath || test.resultStoragePath;
      await evaluation.save();
    }
    return res.json(status);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not retrieve mobile test status.';
    return res.status(502).json({ error: message });
  }
});

// ─── POST /scan/async ────────────────────────────────────────────────────────
// Immediately submits a scan task to the background worker queue and returns 202 Accepted.
router.post('/scan/async', requireAuth, async (req: Request, res: Response) => {
  const userId = String((req as any).user.id);
  const body = (req.body && typeof req.body === 'object') ? req.body as { repo?: string; githubToken?: string; maxSizeMb?: number } : {};
  const { repo, githubToken, maxSizeMb } = body;

  if (typeof repo !== 'string' || !repo.trim()) {
    return res.status(400).json({ error: 'Repository URL, owner/repo, or local directory path is required' });
  }
  try {
    const parsedInput = parseRepoInput(repo.trim());
    if (process.env.NODE_ENV === 'production' && parsedInput.type === 'local') {
      return res.status(400).json({ error: 'Local filesystem scans are disabled in production.' });
    }
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid repository input.' });
  }

  const resolvedGithubToken = typeof githubToken === 'string' && githubToken.trim()
    ? githubToken.trim()
    : process.env.GITHUB_TOKEN;

  const job = scanQueue.enqueue({
    repoInput: repo.trim(),
    githubToken: resolvedGithubToken,
    maxSizeMb: Number.isFinite(maxSizeMb) ? maxSizeMb : 500,
    userId,
  });

  return res.status(202).json({
    jobId: job.id,
    status: job.status,
    stage: job.stage,
    progressPercent: job.progressPercent,
    progressMessage: job.progressMessage,
    progressUrl: `/api/github/scan/progress/${job.id}`,
    statusUrl: `/api/github/scan/job/${job.id}`,
  });
});

// ─── GET /scan/job/:jobId ───────────────────────────────────────────────────
// Polls the status and result payload of an asynchronous background scan job.
router.get('/scan/job/:jobId', requireAuth, (req: Request, res: Response) => {
  const jobId = String(req.params.jobId);
  const job = scanQueue.getJob(jobId);
  const userId = String((req as any).user.id);

  if (!job || job.userId !== userId) {
    return res.status(404).json({ error: 'Scan job not found' });
  }

  return res.json({
    id: job.id,
    status: job.status,
    stage: job.stage,
    progressPercent: job.progressPercent,
    progressMessage: job.progressMessage,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    completedAt: job.completedAt,
    error: job.error,
    result: job.result,
  });
});

// ─── GET /scan/progress/:jobId ──────────────────────────────────────────────
// Real-time Server-Sent Events (SSE) live progress stream for background scans.
router.get('/scan/progress/:jobId', requireAuth, (req: Request, res: Response) => {
  const jobId = String(req.params.jobId);
  const job = scanQueue.getJob(jobId);
  const userId = String((req as any).user.id);

  if (!job || job.userId !== userId) {
    return res.status(404).json({ error: 'Scan job not found' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendUpdate = (j: any) => {
    if (j.id === jobId) {
      res.write(`data: ${JSON.stringify({
        jobId: j.id,
        status: j.status,
        stage: j.stage,
        percent: j.progressPercent,
        message: j.progressMessage,
        result: j.status === 'completed' ? j.result : undefined,
        error: j.error,
      })}\n\n`);

      if (j.status === 'completed' || j.status === 'failed') {
        res.end();
        cleanup();
      }
    }
  };

  // Send current snapshot immediately
  sendUpdate(job);

  const cleanup = () => {
    scanQueue.off('progress', sendUpdate);
    scanQueue.off('completed', sendUpdate);
    scanQueue.off('failed', sendUpdate);
  };

  scanQueue.on('progress', sendUpdate);
  scanQueue.on('completed', sendUpdate);
  scanQueue.on('failed', sendUpdate);

  req.on('close', cleanup);
});

// ─── GET /workspace-files ───────────────────────────────────────────────────
// Reads files recursively in the resolved workspace directory.
router.get('/workspace-files', optionalAuth, async (req: Request, res: Response) => {
  const { path: workspacePath } = req.query as { path: string };

  if (!workspacePath) {
    return res.status(400).json({ error: 'path parameter is required' });
  }

  try {
    const userId = (req as any).user?.id ? String((req as any).user.id) : '';
    const authorizedPath = await getAuthorizedWorkspace(userId, workspacePath);
    if (!authorizedPath) return res.status(404).json({ error: 'Workspace not found.' });

    const walkResult = await walkRepo(authorizedPath);

    const files = walkResult.files.map(f => {
      let lang = f.ext.replace('.', '');
      if (lang === 'ts') lang = 'typescript';
      else if (lang === 'js') lang = 'javascript';
      else if (lang === 'py') lang = 'python';

      return {
        path: f.relativePath,
        language: lang,
        content: f.content,
        issues: []
      };
    });

    return res.json({ files });
  } catch (err: any) {
    logger.error(`[Workspace Explorer error] ${err.message}`);
    return res.status(500).json({ error: err.message || 'Failed to list workspace files' });
  }
});

// ─── POST /save-file ────────────────────────────────────────────────────────
// Saves the edited file contents back to disk.
router.post('/save-file', optionalAuth, async (req: Request, res: Response) => {
  const { workspacePath, relativePath, content } = req.body as { workspacePath: string; relativePath: string; content: string };

  if (typeof workspacePath !== 'string' || typeof relativePath !== 'string' || typeof content !== 'string' || Buffer.byteLength(content, 'utf8') > 1_000_000) {
    return res.status(400).json({ error: 'workspacePath, relativePath, and content are required' });
  }

  try {
    const userId = (req as any).user?.id ? String((req as any).user.id) : '';
    const authorizedPath = await getAuthorizedWorkspace(userId, workspacePath);
    if (!authorizedPath || path.isAbsolute(relativePath) || relativePath.includes('\0')) {
      return res.status(404).json({ error: 'Workspace or file not found.' });
    }

    const absolutePath = path.resolve(authorizedPath, relativePath);
    if (!isWithinDirectory(authorizedPath, absolutePath) || absolutePath === authorizedPath) {
      return res.status(403).json({ error: 'Access denied: Directory traversal detected' });
    }

    const realPath = await fs.realpath(absolutePath);
    if (!isWithinDirectory(authorizedPath, realPath) || !(await fs.stat(realPath)).isFile()) {
      return res.status(403).json({ error: 'Access denied: file is outside the authorized workspace.' });
    }

    await fs.writeFile(realPath, content, 'utf-8');
    logger.info(`[Workspace Editor] Saved file: ${relativePath} for user ${(req as any).user.id}`);
    return res.json({ success: true, message: 'File saved successfully' });
  } catch (err: any) {
    logger.error(`[Workspace Editor error] Failed to save: ${err.message}`);
    return res.status(500).json({ error: err.message || 'Failed to save file' });
  }
});

// ─── GET /pdf /pdf/:id ──────────────────────────────────────────────────────
// Generates and downloads a PDF summary report of the scan analysis.
router.get('/pdf/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = String((req as any).user.id);
    const evaluation = await Evaluation.findOne({ _id: req.params.id, userId, status: 'completed' });
    if (!evaluation) return res.status(404).json({ error: 'Completed evaluation not found.' });

    const reportData: any = {
      id: String(evaluation._id),
      repoName: evaluation.githubUrl,
      overallScore: evaluation.percentage,
      certificationLevel: evaluation.certificationLevel || 'Unrated',
      completedAt: evaluation.completedAt || evaluation.createdAt,
      filesScanned: evaluation.filesScanned,
      totalIssues: evaluation.totalIssues,
      commitSha: evaluation.commitSha,
      toolVersions: evaluation.toolVersions,
      scanTimestamp: evaluation.scanTimestamp || evaluation.completedAt || evaluation.createdAt,
      domainScores: evaluation.domainScores || [],
      fileIssues: evaluation.fileIssues || [],
      restrictedFiles: evaluation.restrictedFiles || [],
    };

    const pdfBuffer = generateScanPDFReport(reportData);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="JWB_CORE_Scan_Report_${reportData.repoName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err: any) {
    logger.error(`[PDF Generator error] ${err.message}`);
    return res.status(500).json({ error: 'Failed to generate PDF report' });
  }
});

// ─── POST /disconnect ───────────────────────────────────────────────────────
// Empties out the cloned repositories inside the scans directory on disconnect.
router.post('/disconnect', requireAuth, async (req: Request, res: Response) => {
  try {
    await clearUserClonedScans(String((req as any).user.id)).catch((err) => {
      logger.warn(`[GitHub disconnect scan cleanup warning] ${err?.message || err}`);
    });
    logger.info(`[GitHub disconnect] Cleared downloaded repositories for user ${(req as any).user.id}`);
    return res.status(200).json({ success: true, message: 'Disconnected and cleared this account’s repository cache.' });
  } catch (err: any) {
    logger.warn(`[GitHub disconnect route warning] ${err?.message || err}`);
    return res.status(200).json({ success: true, message: 'Disconnected' });
  }
});

export default router;


