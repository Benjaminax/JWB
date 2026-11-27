/**
 * JWB CORE — CLI Scanner Runner
 *
 * Usage:
 *   npx tsx backend/cli.ts <repo-url-or-path> [--token <gh-token>] [--dashboard-url <url>]
 *
 * Exit codes:
 *   0 = pass (Gold / Silver / Bronze)
 *   1 = fail (Fail certification or critical issues)
 *   2 = error (scan crashed)
 *
 * When run inside GitHub Actions, set GITHUB_OUTPUT and GITHUB_STEP_SUMMARY env vars.
 * The report is written to both stdout and $GITHUB_STEP_SUMMARY (the Actions job summary).
 */

import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { runFullCodeScan, type ScanResult } from './scanner/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

// ── Load .env from backend/ so local runs pick up API keys ───────────────────
const envPath = path.resolve(__dirname, '.env');
try {
  const { config } = await import('dotenv');
  config({ path: envPath });
} catch {
  // dotenv optional — env may already be set
}

// ── Arg parsing ───────────────────────────────────────────────────────────────
function parseArgs(argv: string[]): {
  repoInput: string;
  githubToken?: string;
  dashboardUrl: string;
} {
  const args = argv.slice(2);
  let repoInput = '';
  let githubToken: string | undefined;
  let dashboardUrl = process.env.JWB_DASHBOARD_URL ?? 'https://jwb-core.app';

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--token' || a === '-t') {
      githubToken = args[++i];
    } else if (a === '--dashboard-url') {
      dashboardUrl = args[++i];
    } else if (!a.startsWith('-')) {
      repoInput = a;
    }
  }

  if (!repoInput) {
    console.error(
      'Usage: npx tsx backend/cli.ts <repo-url-or-local-path> [--token <gh-token>] [--dashboard-url <url>]\n' +
      'Example (local):   npx tsx backend/cli.ts .\n' +
      'Example (remote):  npx tsx backend/cli.ts https://github.com/owner/repo --token ghp_xxxx'
    );
    process.exit(2);
  }

  return { repoInput, githubToken, dashboardUrl };
}

// ── Markdown report builder ───────────────────────────────────────────────────
function certBadge(level: string): string {
  const badges: Record<string, string> = {
    Gold:   '🥇 **Gold**',
    Silver: '🥈 **Silver**',
    Bronze: '🥉 **Bronze**',
    Fail:   '❌ **Fail**',
  };
  return badges[level] ?? level;
}

function scoreBar(pct: number): string {
  const clampedPct = Math.max(0, Math.min(100, Math.round(pct)));
  const filled = Math.max(0, Math.min(10, Math.round(clampedPct / 10)));
  const bar = '█'.repeat(filled) + '░'.repeat(10 - filled);
  return `\`${bar}\` ${clampedPct}%`;
}

function domainLabel(key: string): string {
  const labels: Record<string, string> = {
    d1: 'D1 — HL7 FHIR R4 Interoperability',
    d2: 'D2 — WHO SMART Guidelines',
    d3: 'D3 — Shared Health Services',
    d4: 'D4 — Data Security & Privacy',
    d5: 'D5 — Africa / App Store Readiness',
  };
  return labels[key] ?? key.toUpperCase();
}

function buildMarkdownReport(result: ScanResult, dashboardUrl: string): string {
  const ts = new Date().toUTCString();
  const { overallScore, certificationLevel, fileIssues, filesScanned, totalIssues, repoName } = result;

    // ── Overall header ────────────────────────────────────────────────────────
  const lines: string[] = [
    '## 🏥 JWB CORE — Digital Health Static Readiness Report',
    '',
    `> **Repository:** \`${repoName}\`  ·  **Scanned:** ${ts}  ·  **Files:** ${filesScanned}  ·  **Issues:** ${totalIssues}`,
    '',
    `### Overall Readiness Indicator: ${overallScore}% — ${certBadge(certificationLevel)}`,
    '',
  ];

  // ── Readiness band description ────────────────────────────────────────────
  const certDesc: Record<string, string> = {
    Gold:   'Strong static readiness indicators across AF-HIT domains. Static readiness indicator, not certification.',
    Silver: 'Moderate static readiness indicators. Minor remediation recommended before further review. Static readiness indicator, not certification.',
    Bronze: 'Partial static readiness indicators. Significant gaps require attention. Static readiness indicator, not certification.',
    Fail:   'Critical readiness indicator gaps detected. Must be reviewed and resolved. Static readiness indicator, not certification.',
  };
  lines.push(`> ${certDesc[certificationLevel] ?? 'Static readiness indicator, not certification.'}`, '');

  // ── Domain scores table ───────────────────────────────────────────────────
  lines.push('### Domain Scores', '');
  lines.push('| Domain | Score | Progress | Status |');
  lines.push('|:-------|:-----:|:--------:|:------:|');

  const engines = result.engines ?? {};
  for (const key of ['d1', 'd2', 'd3', 'd4', 'd5'] as const) {
    const eng = engines[key];
    if (!eng) continue;
    const icon = eng.status === 'pass' ? '✅' : '❌';
    lines.push(`| ${domainLabel(key)} | ${eng.score}% | ${scoreBar(eng.score)} | ${icon} |`);
  }

  // ── HIPAA summary ─────────────────────────────────────────────────────────
  if (result.hipaaCompliance) {
    const h = result.hipaaCompliance;
    const passed   = h.findings?.passed?.length   ?? 0;
    const failed   = h.findings?.failed?.length   ?? 0;
    const warnings = h.findings?.warnings?.length ?? 0;
    const icon = h.status === 'pass' ? '✅' : h.status === 'partial' ? '⚠️' : '❌';
    lines.push('', '### HIPAA Compliance', '');
    lines.push(`| Status | Passed | Failed | Warnings |`);
    lines.push(`|:------:|:------:|:------:|:--------:|`);
    lines.push(`| ${icon} ${h.status.toUpperCase()} | ${passed} | ${failed} | ${warnings} |`);

    if (failed > 0 && h.findings.failed.length) {
      lines.push('', '<details><summary>⚠️ HIPAA Failures (click to expand)</summary>', '');
      for (const f of h.findings.failed.slice(0, 10)) {
        lines.push(`- ${f}`);
      }
      lines.push('', '</details>');
    }
  }

  // ── Bearer data-flow summary ──────────────────────────────────────────────
  const bearerRaw = result.rawResults?.bearer as any;
  if (bearerRaw?.findings?.length) {
    lines.push('', '### 🔍 Data-Flow Security Findings (Bearer)', '');
    lines.push('| Severity | Rule | File |');
    lines.push('|:--------:|:-----|:-----|');
    for (const f of (bearerRaw.findings as any[]).slice(0, 8)) {
      lines.push(`| \`${f.severity ?? 'info'}\` | ${f.message ?? f.ruleId ?? 'finding'} | \`${f.file ?? '—'}\` |`);
    }
  }

  // ── Top file issues ───────────────────────────────────────────────────────
  if (fileIssues && fileIssues.length > 0) {
    lines.push('', '### Top File Issues', '');
    lines.push('| File | Line | Engine | Severity | Message |');
    lines.push('|:-----|:----:|:------:|:--------:|:--------|');
    for (const issue of fileIssues.slice(0, 15)) {
      const sev  = issue.severity === 'error' ? '🔴 error' : '🟡 warn';
      const msg  = issue.message.replace(/\|/g, '\\|').substring(0, 80);
      const file = issue.path.replace(/\|/g, '\\|');
      lines.push(`| \`${file}\` | ${issue.line} | \`${issue.engine}\` | ${sev} | ${msg} |`);
    }
    if (fileIssues.length > 15) {
      lines.push(``, `> _…and ${fileIssues.length - 15} more issues. View them all in the dashboard._`);
    }
  }

  // ── App store readiness ───────────────────────────────────────────────────
  if (result.appStoreReadiness) {
    const a = result.appStoreReadiness;
    const apple  = a.platformReadiness?.apple  ?? '—';
    const google = a.platformReadiness?.google ?? '—';
    const appleIcon  = apple  === 'ready' ? '✅' : apple  === 'advisory' ? '⚠️' : '❌';
    const googleIcon = google === 'ready' ? '✅' : google === 'advisory' ? '⚠️' : '❌';
    lines.push('', '### App Store Readiness', '');
    lines.push('| Platform | Status |');
    lines.push('|:---------|:------:|');
    lines.push(`| 🍎 Apple App Store | ${appleIcon} ${apple} |`);
    lines.push(`| 🤖 Google Play Store | ${googleIcon} ${google} |`);

    const blocking = a.gapAnalysis?.blocking ?? [];
    if (blocking.length > 0) {
      lines.push('', '<details><summary>🚫 Blocking App Store Issues</summary>', '');
      for (const b of blocking.slice(0, 5)) {
        lines.push(`- **${b.checkName}** (${b.platform}): ${b.remediation}`);
      }
      lines.push('', '</details>');
    }
  }

  // ── Next steps: Dashboard vs GitHub Action ────────────────────────────────
  lines.push(
    '',
    '---',
    '',
    '### 🚀 What Would You Like to Do Next?',
    '',
    '| Option | Description | Link |',
    '|:------:|:------------|:-----|',
    `| 📊 **View Full Report** | See interactive charts, remediation tips & full issue list | [Open JWB Dashboard](${dashboardUrl}) |`,
    `| 🔁 **Auto-Scan Every PR** | Add the JWB GitHub Action to your repo — zero config needed | [Setup Guide](${dashboardUrl}/docs/github-action) |`,
    '',
    '<details><summary>⚡ Quick Setup — Auto-scan every pull request (3 steps)</summary>',
    '',
    '**Step 1:** Copy this workflow into your repo:',
    '',
    '```bash',
    'mkdir -p .github/workflows',
    'curl -sSL https://raw.githubusercontent.com/Benjaminax/JWB/main/.github/workflows/jwb-compliance.yml \\',
    '     -o .github/workflows/jwb-compliance.yml',
    '```',
    '',
    '**Step 2:** Add your API key as a GitHub Secret (`GEMINI_API_KEY`) in:',
    '`Settings → Secrets and variables → Actions → New repository secret`',
    '',
    '**Step 3:** Open a pull request — JWB will post a compliance report automatically. ✅',
    '',
    '</details>',
    '',
    '---',
    `_JWB CORE v1.0 · [Documentation](${dashboardUrl}/docs) · [Report an Issue](https://github.com/Benjaminax/JWB/issues)_`,
  );

  return lines.join('\n');
}

// ── Write to GitHub Actions outputs ──────────────────────────────────────────
async function writeGitHubOutput(report: string, result: ScanResult): Promise<void> {
  const outputFile = process.env.GITHUB_OUTPUT;
  if (outputFile) {
    // Multiline value syntax: name<<delimiter ... delimiter
    const delim = 'EOF_JWB_REPORT';
    await fs.appendFile(
      outputFile,
      `report<<${delim}\n${report}\n${delim}\n` +
      `overall_score=${result.overallScore}\n` +
      `certification=${result.certificationLevel}\n` +
      `total_issues=${result.totalIssues}\n` +
      `files_scanned=${result.filesScanned}\n`
    );
  }

  // Also write to GitHub Step Summary (renders as markdown in Actions UI)
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    await fs.appendFile(summaryFile, report + '\n');
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main(): Promise<void> {
  const { repoInput, githubToken, dashboardUrl } = parseArgs(process.argv);

  console.log(`\n🏥 JWB CORE Healthcare Compliance Scanner`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`📂 Target : ${repoInput}`);
  console.log(`📊 Dashboard : ${dashboardUrl}`);
  console.log('');

  let result: ScanResult;

  try {
    result = await runFullCodeScan({
      repoInput,
      githubToken: githubToken ?? process.env.GITHUB_TOKEN,
      onProgress: (stage, message) => {
        const icons: Record<string, string> = {
          cloning:         '📥',
          walking:         '🗂️',
          analyzing_static:'⚙️',
          analyzing_ai:    '🤖',
          complete:        '✅',
          failed:          '❌',
        };
        console.log(`  ${icons[stage] ?? '·'} [${stage}] ${message}`);
      },
    });
  } catch (err: any) {
    console.error(`\n❌ Scan failed: ${err?.message ?? String(err)}`);
    process.exit(2);
  }

  const report = buildMarkdownReport(result, dashboardUrl);

  // Print to stdout (always)
  console.log('\n' + '─'.repeat(60));
  console.log(report);
  console.log('─'.repeat(60) + '\n');

  // Write to GitHub Actions env files if present
  await writeGitHubOutput(report, result);

  // Print final summary line
  const isFail = result.certificationLevel === 'Fail';
  console.log(
    `📋 Result: ${result.certificationLevel} | Score: ${result.overallScore}% | Issues: ${result.totalIssues}`
  );
  console.log(`\n🔗 ${isFail ? '⛔' : '✅'} ${isFail ? 'SCAN FAILED' : 'SCAN PASSED'}`);
  console.log(`   View full report: ${dashboardUrl}`);
  console.log(`   Set up auto-scan: ${dashboardUrl}/docs/github-action\n`);

  process.exit(isFail ? 1 : 0);
}

main();
