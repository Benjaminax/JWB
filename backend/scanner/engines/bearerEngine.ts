import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { WalkedFile } from '../fileWalker.js';
import type { EngineRawResult, EngineEvidence } from './d4Engine.js';
import { getFileAST } from '../ast/index.js';
import { logger } from '../../utils/logger.js';

const execFileAsync = promisify(execFile);

const SOURCE_EXTENSIONS = [
  '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.go', '.kt', '.swift',
  '.cs', '.dart', '.rs', '.cpp', '.c', '.h', '.hpp', '.php', '.rb'
];

const PHI_IDENTIFIER_PATTERN = /\b(ssn|mrn|social_security|medical_record|medicalrecord|insurance_id|insuranceid|beneficiary|patient|patient_id|patientid|patient_name|patientname|dob|date_of_birth|diagnosis|treatment|medication|prescription|health_plan|healthplan|phi|ehr|emr)\b/i;

const LOGGER_CALL_PATTERN = /^(console\.(log|info|warn|error|debug|dir)|logger\.(info|warn|error|debug|trace)|log\.(info|warn|error|debug)|winston\.(info|warn|error|debug)|pino\.(info|warn|error|debug)|bunyan\.(info|warn|error|debug)|print)$/i;

const NETWORK_ANALYTICS_PATTERN = /^(analytics\.track|mixpanel\.track|sentry\.capture|gtag|ga|amplitude\.logEvent|datadog\.rum|segment\.track)$/i;

const WEB_STORAGE_PATTERN = /^(localStorage\.setItem|sessionStorage\.setItem)$/i;

const HARDCODED_SECRET_PATTERN = /(?:api[_-]?key|secret[_-]?key|auth[_-]?token|bearer[_-]?token|jwt[_-]?secret|private[_-]?key|client[_-]?secret)\s*[:=]\s*['"][A-Za-z0-9_\-.~+/=]{16,}['"]/i;

interface BearerFinding {
  ruleId?: string;
  title?: string;
  description?: string;
  severity?: 'critical' | 'high' | 'medium' | 'low' | 'warning';
  filename?: string;
  line?: number;
  snippet?: string;
  cwe?: string[];
}

/**
 * Checks whether the Bearer CLI executable is available on the host system.
 */
async function isBearerCliAvailable(binaryPath: string): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync(binaryPath, ['--version'], { timeout: 4000 });
    return typeof stdout === 'string' && stdout.toLowerCase().includes('bearer');
  } catch {
    return false;
  }
}

/**
 * Normalize and parse raw JSON output from Bearer CLI.
 */
function parseBearerJsonOutput(rawJson: string): BearerFinding[] {
  const findings: BearerFinding[] = [];
  try {
    const parsed = JSON.parse(rawJson);

    // Shape A: Object with severity buckets { critical: [...], high: [...], medium: [...], low: [...], warning: [...] }
    const severityBuckets = ['critical', 'high', 'medium', 'low', 'warning'] as const;
    let foundBuckets = false;

    for (const sev of severityBuckets) {
      if (Array.isArray(parsed[sev])) {
        foundBuckets = true;
        for (const item of parsed[sev]) {
          findings.push({
            ruleId: item.id || item.rule_id || item.ruleId || 'bearer_rule',
            title: item.title || item.name || 'Bearer Security Finding',
            description: item.description || item.message || '',
            severity: sev,
            filename: item.filename || item.file_path || item.file || item.path,
            line: item.line_number || item.line || 1,
            snippet: item.snippet || item.code || '',
            cwe: Array.isArray(item.cwe_ids) ? item.cwe_ids : [],
          });
        }
      }
    }

    if (foundBuckets) return findings;

    // Shape B: Object with findings array { findings: [...] } or direct array [...]
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.findings) ? parsed.findings : [];
    for (const item of list) {
      const sev = (item.severity || 'medium').toLowerCase() as BearerFinding['severity'];
      findings.push({
        ruleId: item.id || item.rule_id || item.ruleId || 'bearer_rule',
        title: item.title || item.name || 'Bearer Security Finding',
        description: item.description || item.message || '',
        severity: ['critical', 'high', 'medium', 'low', 'warning'].includes(sev!) ? sev : 'medium',
        filename: item.filename || item.file_path || item.file || item.path,
        line: item.line_number || item.line || 1,
        snippet: item.snippet || item.code || '',
        cwe: Array.isArray(item.cwe_ids) ? item.cwe_ids : [],
      });
    }
  } catch (err) {
    logger.warn('[BearerEngine] Failed to parse Bearer JSON output', { error: String(err) });
  }

  return findings;
}

/**
 * Native AST Data-Flow Analyzer (runs as default or fallback when Bearer CLI is not installed).
 * Inspects AST call sites and declarations to detect PHI flowing into insecure sinks.
 */
function runNativeAstDataFlowScan(files: WalkedFile[]): {
  evidence: EngineEvidence[];
  failed: string[];
  warnings: string[];
  passed: string[];
} {
  const evidence: EngineEvidence[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];
  const passed: string[] = [];

  let phiLoggingLeaks = 0;
  let phiAnalyticsLeaks = 0;
  let phiStorageLeaks = 0;
  let hardcodedSecretCount = 0;

  const sourceFiles = files.filter(f => SOURCE_EXTENSIONS.includes(f.ext));

  for (const file of sourceFiles) {
    const pathLower = file.relativePath.toLowerCase();
    if (
      pathLower.includes('test') ||
      pathLower.includes('mock') ||
      pathLower.includes('spec') ||
      pathLower.includes('fixture') ||
      pathLower.includes('node_modules')
    ) {
      continue;
    }

    const ast = getFileAST(file);

    // 1. Check for PHI passing into logger sinks (HIPAA §164.312(b) Audit Controls & Privacy Rule)
    for (const call of ast.calls) {
      if (LOGGER_CALL_PATTERN.test(call.callee) || (call.object && /console|logger|winston|pino|bunyan/i.test(call.object))) {
        if (PHI_IDENTIFIER_PATTERN.test(call.snippet)) {
          phiLoggingLeaks++;
          evidence.push({
            file: file.relativePath,
            line: call.line,
            snippet: call.snippet,
            note: `[HIPAA §164.312(b) / D2] PHI data flows into unencrypted logging sink: ${call.callee}`,
          });
        }
      }

      // 2. Check for PHI flowing into third-party analytics / telemetry without BAA (HIPAA §164.314)
      if (NETWORK_ANALYTICS_PATTERN.test(call.callee) || (call.object && /analytics|mixpanel|sentry|segment|amplitude/i.test(call.object))) {
        if (PHI_IDENTIFIER_PATTERN.test(call.snippet)) {
          phiAnalyticsLeaks++;
          evidence.push({
            file: file.relativePath,
            line: call.line,
            snippet: call.snippet,
            note: `[HIPAA §164.314 / D2] PHI passed to third-party telemetry/analytics sink: ${call.callee}`,
          });
        }
      }

      // 3. Check for PHI stored in unencrypted browser web storage (HIPAA §164.312(a)(2)(iv))
      if (WEB_STORAGE_PATTERN.test(call.callee) || (call.object && /localStorage|sessionStorage/i.test(call.object))) {
        if (PHI_IDENTIFIER_PATTERN.test(call.snippet)) {
          phiStorageLeaks++;
          evidence.push({
            file: file.relativePath,
            line: call.line,
            snippet: call.snippet,
            note: `[HIPAA §164.312(a)(2)(iv) / D4.1] PHI persisted to unencrypted browser storage: ${call.callee}`,
          });
        }
      }
    }

    // 4. Check for hardcoded secrets or sensitive tokens (OWASP A07 / D3 & D4.5)
    const secretMatch = file.content.match(HARDCODED_SECRET_PATTERN);
    if (secretMatch) {
      hardcodedSecretCount++;
      const matchIndex = secretMatch.index ?? 0;
      const line = file.content.slice(0, matchIndex).split('\n').length;
      evidence.push({
        file: file.relativePath,
        line,
        snippet: secretMatch[0].replace(/(['"])[^'"]{8,}(['"])/, '$1[REDACTED_SECRET]$2'),
        note: `[CWE-798 / D4.5] Potential hardcoded credential or secret key detected in source code`,
      });
    }
  }

  // Generate compliance findings
  if (phiLoggingLeaks > 0) {
    failed.push(`Detected ${phiLoggingLeaks} instance(s) of PHI flowing to unencrypted log sinks (violates HIPAA §164.312(b))`);
  } else {
    passed.push('No raw PHI leakage detected in logging calls');
  }

  if (phiAnalyticsLeaks > 0) {
    failed.push(`Detected ${phiAnalyticsLeaks} instance(s) of PHI sent to third-party analytics/telemetry sinks without verified BAA`);
  } else {
    passed.push('No PHI exposure detected in third-party telemetry sinks');
  }

  if (phiStorageLeaks > 0) {
    failed.push(`Detected ${phiStorageLeaks} instance(s) of PHI written to unencrypted client web storage`);
  } else {
    passed.push('No plaintext PHI detected in browser client storage APIs');
  }

  if (hardcodedSecretCount > 0) {
    failed.push(`Detected ${hardcodedSecretCount} potential hardcoded secret(s) or API credentials in source`);
  } else {
    passed.push('No hardcoded secrets or API tokens detected in inspected source code');
  }

  return { evidence, failed, warnings, passed };
}

/**
 * Runs the Bearer Engine.
 * If Bearer CLI is installed, executes the real CLI tool with `--format json`.
 * Otherwise, executes the high-precision native AST Data-Flow scanner.
 */
export async function runBearerEngine(repoPath: string, files: WalkedFile[]): Promise<EngineRawResult> {
  const binaryPath = process.env.BEARER_PATH || 'bearer';
  const hasCli = await isBearerCliAvailable(binaryPath);

  if (hasCli) {
    try {
      logger.info(`[BearerEngine] Running Bearer CLI scan on ${repoPath}`);
      let stdout = '';
      try {
        const res = await execFileAsync(binaryPath, [
          'scan',
          repoPath,
          '--format', 'json',
          '--quiet',
          '--disable-update-check',
          '--scanner', 'secrets,privacy,sast'
        ], {
          timeout: 60000,
          maxBuffer: 15 * 1024 * 1024
        });
        stdout = res.stdout;
      } catch (execErr: any) {
        // Bearer exits with code 1 or 2 when security issues are discovered
        stdout = execErr.stdout || '';
        if (!stdout && execErr.stderr) {
          logger.warn('[BearerEngine] Bearer CLI execution error', { stderr: execErr.stderr });
        }
      }

      if (stdout.trim().startsWith('{') || stdout.trim().startsWith('[')) {
        const findings = parseBearerJsonOutput(stdout);
        const evidence: EngineEvidence[] = [];
        const failed: string[] = [];
        const warnings: string[] = [];
        const passed: string[] = [];

        for (const f of findings) {
          const isCriticalOrHigh = f.severity === 'critical' || f.severity === 'high';
          const msg = `Bearer [${f.ruleId}]: ${f.title} (${f.severity?.toUpperCase()})`;
          if (isCriticalOrHigh) {
            failed.push(msg);
          } else {
            warnings.push(msg);
          }

          if (f.filename) {
            evidence.push({
              file: f.filename,
              line: f.line || 1,
              snippet: f.snippet || f.title || '',
              note: `[Bearer / ${f.ruleId}] ${f.description || f.title}`,
            });
          }
        }

        if (failed.length === 0) {
          passed.push('Bearer security & privacy scan passed with zero critical/high findings');
        }

        const totalVerifiable = passed.length + failed.length;
        const passRatio = totalVerifiable > 0 ? passed.length / totalVerifiable : 1.0;
        const rawScore = Math.max(0, Math.min(100, Math.round(passRatio * 100) - Math.min(15, warnings.length * 3)));

        return {
          engineId: 'bearer',
          findings: { passed, failed, warnings },
          evidence,
          filesSampled: files.length,
          rawScore,
        };
      }
    } catch (err: any) {
      logger.warn('[BearerEngine] Bearer CLI scan failed, falling back to AST data-flow analysis', { error: err.message });
    }
  }

  // Native AST Data-Flow Fallback
  logger.info('[BearerEngine] Using native AST HIPAA data-flow analyzer');
  const astResults = runNativeAstDataFlowScan(files);
  const totalVerifiable = astResults.passed.length + astResults.failed.length;
  const passRatio = totalVerifiable > 0 ? astResults.passed.length / totalVerifiable : 1.0;
  const rawScore = Math.max(0, Math.min(100, Math.round(passRatio * 100) - Math.min(15, astResults.warnings.length * 2)));

  return {
    engineId: 'bearer',
    findings: {
      passed: astResults.passed,
      failed: astResults.failed,
      warnings: astResults.warnings,
    },
    evidence: astResults.evidence,
    filesSampled: files.length,
    rawScore,
  };
}
