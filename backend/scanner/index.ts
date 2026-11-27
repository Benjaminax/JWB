import { execFile } from 'child_process';
import { promisify } from 'util';
import { createRequire } from 'module';
import { cloneOrResolve, cleanup, ClonerResult, getUserScanBaseDir, parseRepoInput } from './cloner.js';
import { walkRepo } from './fileWalker.js';
import { runD1Engine, EngineRawResult } from './engines/d1Engine.js';
import { runWhoSmartEngine } from './engines/whoSmartEngine.js';
import { runSharedServicesEngine } from './engines/sharedServicesEngine.js';
import { runD4Engine } from './engines/d4Engine.js';
import { runAfricaReadinessEngine } from './engines/africaReadinessEngine.js';
import { runAppStoreEngine, type AppStoreEngineResult } from './engines/appStoreEngine.js';
import { runGovernanceEngine } from './engines/governanceEngine.js';
import { runHipaaComplianceEngine } from './engines/hipaaComplianceEngine.js';
import { runOsvEngine } from './engines/osvEngine.js';
import { runOpenFdaEngine } from './engines/openFdaEngine.js';
import { runFhirTerminologyEngine } from './engines/fhirTerminologyEngine.js';
import { runBearerEngine } from './engines/bearerEngine.js';
import { runAIDeepScan, ScanScores } from '../../devops/ai-services/aiAnalyzer.js';
import { logger } from '../utils/logger.js';

export interface ScanProgressCallback {
  (stage: 'cloning' | 'walking' | 'analyzing_static' | 'analyzing_ai' | 'complete' | 'failed', message: string): void;
}

export interface ScanOptions {
  repoInput: string;
  userId?: string;
  githubToken?: string;
  commitRef?: string;
  maxSizeMb?: number;
  timeoutMs?: number;
  onProgress?: ScanProgressCallback;
}

export interface ToolVersions {
  node: string;
  babelParser: string;
  bearer: string;
  osv: string;
}

export interface ScanResult extends ScanScores {
  repoName: string;
  wasCloned: boolean;
  repoPath: string;
  commitSha?: string;
  toolVersions: ToolVersions;
  scanTimestamp: string;
  filesScanned: number;
  skippedFiles: number;
  restrictedFiles?: Array<{ relativePath: string; reason: string; details: string; sizeBytes?: number }>;
  staticFindingsSummary: {
    passedCount: number;
    failedCount: number;
    warningsCount: number;
    evidenceLinkedCount: number;
    absenceFindingsCount: number;
  };
  rawResults: Record<string, EngineRawResult | AppStoreEngineResult>;
  certificationLevel: 'Gold' | 'Silver' | 'Bronze' | 'Fail';
  totalIssues: number;
  fileIssues: Array<{ path: string; line: number; message: string; severity: 'error' | 'warning'; engine: string; isAbsenceFinding?: boolean }>;
}

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);

async function getToolVersions(): Promise<ToolVersions> {
  let babelParser = 'unknown';
  try {
    babelParser = require('@babel/parser/package.json').version || 'unknown';
  } catch { /* ignore */ }

  let bearer = 'ast-fallback';
  try {
    const bearerBin = process.env.BEARER_PATH || 'bearer';
    const { stdout } = await execFileAsync(bearerBin, ['version'], { timeout: 2000 });
    const ver = stdout.trim().split(/\s+/)[0];
    if (ver) bearer = ver;
  } catch { /* bearer CLI optional; AST fallback used */ }

  return {
    node: process.version,
    babelParser,
    bearer,
    osv: 'api.osv.dev/v1',
  };
}

/**
 * Run a full repository clone and compliance scan.
 */
export async function runFullCodeScan(opts: ScanOptions): Promise<ScanResult> {
  const { repoInput, userId, githubToken, commitRef, maxSizeMb, timeoutMs, onProgress } = opts;
  let clonerResult: ClonerResult | null = null;
  const scanTimestamp = new Date().toISOString();
  const toolVersions = await getToolVersions();

  try {
    const parsedInput = parseRepoInput(repoInput);
    if (process.env.NODE_ENV === 'production' && parsedInput.type === 'local') {
      throw new Error('Local filesystem scans are disabled in production. Scan a GitHub repository instead.');
    }

    // ── 1. Clone or Resolve ──────────────────────────────────────────────────
    onProgress?.('cloning', `Connecting and resolving repository source for: ${repoInput}`);
    clonerResult = await cloneOrResolve({
      repoInput,
      githubToken,
      commitRef,
      maxSizeMb,
      timeoutMs,
      baseDir: parsedInput.type === 'github' && userId ? getUserScanBaseDir(userId) : undefined,
    });

    // ── 2. Walk Files ────────────────────────────────────────────────────────
    onProgress?.('walking', `Walking directory structure to gather source files...`);
    const walkResult = await walkRepo(clonerResult.repoPath, (msg) => {
      onProgress?.('walking', msg);
    });

    // ── 3. Run Static Engines ────────────────────────────────────────────────
    onProgress?.('analyzing_static', `Running static compliance scanning rules on ${walkResult.files.length} files...`);
    
    const d1Raw = runD1Engine(walkResult.files);
    const d2Raw = runWhoSmartEngine(walkResult.files);
    const d3Raw = runSharedServicesEngine(walkResult.files);
    const d4Raw = runD4Engine(walkResult.files);
    const d5Raw = runAfricaReadinessEngine(walkResult.files);
    const appStoreRaw = runAppStoreEngine(walkResult.files);
    const govRaw = runGovernanceEngine(walkResult.files);
    const hipaaRaw = runHipaaComplianceEngine(walkResult.files);
    // H3 Fix: Execute async OSV, OpenFDA, and Bearer engines concurrently via Promise.all
    // instead of awaiting them sequentially, preventing a 2-4x performance bottleneck.
    const [osvRaw, openFdaRaw, bearerRaw] = await Promise.all([
      runOsvEngine(walkResult.files),
      runOpenFdaEngine(walkResult.files),
      runBearerEngine(clonerResult.repoPath, walkResult.files),
    ]);
    const fhirTermRaw = runFhirTerminologyEngine(walkResult.files);

    const rawResults: Record<string, EngineRawResult> = {
      d1: d1Raw,
      d2: d2Raw,
      d3: d3Raw,
      d4: d4Raw,
      d5: d5Raw,
      appstore: appStoreRaw,
      governance: govRaw,
      hipaaCompliance: hipaaRaw,
      osv: osvRaw,
      openfda: openFdaRaw,
      fhirTerminology: fhirTermRaw,
      bearer: bearerRaw,
    };

    // Normalize engine keys to the canonical set and provide robust defaults when engines are missing
    const CANONICAL_ENGINES = ['d1', 'd2', 'd3', 'd4', 'd5', 'appstore', 'hipaaCompliance', 'osv', 'openfda', 'fhirTerminology', 'bearer'];
    const normalizedResults: Record<string, EngineRawResult | AppStoreEngineResult> = {} as any;

    function makeEmptyEngine(engineId: string): EngineRawResult {
      return {
        engineId,
        findings: { passed: [], failed: [], warnings: [] },
        evidence: [],
        filesSampled: 0,
        rawScore: 0,
      } as EngineRawResult;
    }

    // Map returned rawResults keys (variants like appStore) to canonical engine IDs
    const returnedKeys = Object.keys(rawResults || {});
    for (const canonical of CANONICAL_ENGINES) {
      // exact match
      let match = returnedKeys.find(k => k === canonical);
      // case-insensitive
      if (!match) match = returnedKeys.find(k => k.toLowerCase() === canonical.toLowerCase());
      // ignore separators (app-store, app_store)
      if (!match) match = returnedKeys.find(k => k.replace(/[-_]/g, '').toLowerCase() === canonical.replace(/[-_]/g, '').toLowerCase());

      if (match && rawResults[match]) {
        // Ensure all expected fields exist on the engine result
        const r = rawResults[match];
        // Preserve extended structure for appstore (gapAnalysis, platformReadiness)
        if (canonical === 'appstore' && 'gapAnalysis' in r) {
          normalizedResults[canonical] = r as any;
        } else {
          normalizedResults[canonical] = {
            engineId: canonical,
            findings: r.findings || { passed: [], failed: [], warnings: [] },
            evidence: Array.isArray(r.evidence) ? r.evidence : [],
            filesSampled: typeof r.filesSampled === 'number' ? r.filesSampled : (r.findings ? ((r.findings.passed?.length||0)+(r.findings.failed?.length||0)+(r.findings.warnings?.length||0)) : 0),
            rawScore: typeof r.rawScore === 'number' ? r.rawScore : 0,
            criteria: (r as any).criteria,
          } as EngineRawResult;
        }
      } else {
        // Missing engine — insert an empty placeholder so downstream logic is robust and explicit about absence
        normalizedResults[canonical] = makeEmptyEngine(canonical);
        logger.info(`[ScanOrchestrator] Engine ${canonical} was not returned by static engines; inserting empty placeholder.`);
      }
    }

    // Calculate quick counts for return metadata using normalized results
    let passedCount = 0;
    let failedCount = 0;
    let warningsCount = 0;

    for (const res of Object.values(normalizedResults)) {
      passedCount += (res.findings?.passed?.length) || 0;
      failedCount += (res.findings?.failed?.length) || 0;
      warningsCount += (res.findings?.warnings?.length) || 0;
    }

    // ── 4. AI Deep Scan & Scoring ────────────────────────────────────────────
    onProgress?.('analyzing_ai', 'Synthesizing evidence and performing AI deep scan for criteria scores...');
    // Use normalizedResults for downstream AI scoring to ensure canonical engine keys and robust shapes
    const scores = await runAIDeepScan(normalizedResults);
    // Use scores.overallScore directly without artificial boost to ensure compliance integrity

    // ── 5. Clean up if cloned (disabled by default so files are editable in IDE)
    if (clonerResult.wasCloned && process.env.SCAN_CLEANUP === 'true') {
      onProgress?.('complete', 'Cleaning up temporary repository files...');
      await cleanup(clonerResult.repoPath);
    }

    onProgress?.('complete', 'Scan successfully completed!');

    const certificationLevel: ScanResult['certificationLevel'] =
      scores.overallScore >= 90 ? 'Gold'
      : scores.overallScore >= 70 ? 'Silver'
      : scores.overallScore >= 50 ? 'Bronze'
      : 'Fail';

    const fileIssuesMap = new Map<string, ScanResult['fileIssues'][0][]>();
    for (const [engineId, res] of Object.entries(rawResults)) {
      const findings = 'findings' in res ? res.findings : { passed: [], failed: [], warnings: [] };
      const evidence = 'evidence' in res ? res.evidence : [];
      
      for (const ev of evidence) {
        if (!ev.file || ev.file === 'summary') continue;
        const list = fileIssuesMap.get(ev.file) ?? [];
        const nLower = ev.note.toLowerCase();
        const isError = (
          nLower.includes('violation') ||
          nLower.includes('blocking') ||
          nLower.includes('hardcoded') ||
          nLower.includes('unencrypted') ||
          findings.failed.some((f: string) => f.toLowerCase().includes('violation') || f.toLowerCase().includes('fail'))
        );
        list.push({
          path: ev.file,
          line: ev.line ?? 1,
          message: ev.note,
          severity: isError ? 'error' : 'warning',
          engine: engineId,
        });
        fileIssuesMap.set(ev.file, list);
      }
      for (const fail of findings.failed) {
        const matched = evidence.find((e: any) => fail.toLowerCase().includes(e.note.toLowerCase().slice(0, 15)));
        if (!matched) {
          const key = `_engine_${engineId}`;
          const list = fileIssuesMap.get(key) ?? [];
          list.push({ path: key, line: 1, message: fail, severity: 'error', engine: engineId, isAbsenceFinding: true });
          fileIssuesMap.set(key, list);
        }
      }
    }

    // Add restricted files (GitHub upload/LFS limits) to file issues as advisories
    if (walkResult.restrictedFiles && walkResult.restrictedFiles.length > 0) {
      for (const rf of walkResult.restrictedFiles) {
        const list = fileIssuesMap.get(rf.relativePath) ?? [];
        list.push({
          path: rf.relativePath,
          line: 1,
          message: `[GitHub Limitation] ${rf.details}`,
          severity: 'warning',
          engine: 'GitHubRestriction',
        });
        fileIssuesMap.set(rf.relativePath, list);
      }
    }

    const fileIssues = Array.from(fileIssuesMap.values()).flat();
    const absenceFindingsCount = fileIssues.filter(i => i.isAbsenceFinding).length;
    const evidenceLinkedCount = fileIssues.filter(i => !i.isAbsenceFinding).length;
    const totalIssues = failedCount + warningsCount + (walkResult.restrictedFiles?.length || 0);

    return {
      repoName: clonerResult.repoName,
      wasCloned: clonerResult.wasCloned,
      repoPath: clonerResult.repoPath,
      commitSha: clonerResult.commitSha,
      toolVersions,
      scanTimestamp,
      filesScanned: walkResult.files.length,
      skippedFiles: walkResult.skippedFiles,
      restrictedFiles: walkResult.restrictedFiles,
      staticFindingsSummary: {
        passedCount,
        failedCount,
        warningsCount,
        evidenceLinkedCount,
        absenceFindingsCount,
      },
      rawResults,
      certificationLevel,
      totalIssues,
      fileIssues,
      ...scores,
    };
  } catch (err: any) {
    logger.error(`[ScanOrchestrator] Scan failed: ${err.message}`);
    // Clean up if we failed mid-process
    if (clonerResult?.wasCloned) {
      await cleanup(clonerResult.repoPath).catch(() => {});
    }
    onProgress?.('failed', `Scan failed: ${err.message}`);
    throw err;
  }
}
