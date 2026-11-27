/**
 * JWB CORE — CLI & GitHub Action PR Bot Integration Test Suite
 * Validates CLI execution, markdown report generation, output env variables, and exit codes.
 */

import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
const REPO_ROOT  = path.resolve(__dirname, '../..');
const CLI_PATH   = path.resolve(REPO_ROOT, 'backend/cli.ts');

console.log('====================================================');
console.log('  CLI RUNNER & GITHUB ACTION PR BOT TEST SUITE');
console.log('====================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ` -> ${detail}` : ''}`);
    process.exitCode = 1;
  }
}

interface CliExecResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

function runCli(args: string[], envOverrides: Record<string, string> = {}): Promise<CliExecResult> {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';

    const child = spawn(process.execPath, ['--import', 'tsx', CLI_PATH, ...args], {
      cwd: REPO_ROOT,
      env: {
        ...process.env,
        NODE_ENV: 'development',
        ...envOverrides,
      },
    });

    child.stdout?.on('data', (d) => { stdout += d.toString(); });
    child.stderr?.on('data', (d) => { stderr += d.toString(); });

    child.on('close', (code) => {
      resolve({ code, stdout, stderr });
    });
    child.on('error', (err) => {
      stderr += err.message;
      resolve({ code: 1, stdout, stderr });
    });
  });
}

async function runTests() {
  // ── Test 1: CLI with no arguments exits with code 2 and usage info ─────────
  console.log('1. Testing argument validation:');
  const resNoArgs = await runCli([]);
  assert(resNoArgs.code === 2, 'CLI exits with code 2 on missing target');
  assert(resNoArgs.stderr.includes('Usage:'), 'CLI prints usage instructions to stderr');

  // ── Test 2: CLI scan against a mock repository ────────────────────────────
  console.log('\n2. Testing scan execution against mock repository:');
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'jwb-cli-test-'));
  const tempOutputFile = path.join(tempDir, 'github_output.txt');
  const tempSummaryFile = path.join(tempDir, 'github_summary.md');

  try {
    // Create minimal mock repo files
    await fs.writeFile(
      path.join(tempDir, 'package.json'),
      JSON.stringify({ name: 'mock-health-app', version: '1.0.0', dependencies: { '@types/fhir': '^0.0.37' } }, null, 2)
    );
    await fs.writeFile(
      path.join(tempDir, 'patient.ts'),
      `export interface Patient { resourceType: 'Patient'; id: string; name: string; }\n`
    );

    const resScan = await runCli([tempDir, '--dashboard-url', 'https://test-dashboard.jwb-core.app'], {
      GITHUB_OUTPUT: tempOutputFile,
      GITHUB_STEP_SUMMARY: tempSummaryFile,
    });

    assert(resScan.code === 0 || resScan.code === 1, 'CLI completed scan process without crashing');
    assert(resScan.stdout.includes('JWB CORE Healthcare Compliance Scanner'), 'CLI outputs header to stdout');
    assert(resScan.stdout.includes('Domain Scores'), 'CLI output contains Domain Scores table');
    assert(resScan.stdout.includes('What Would You Like to Do Next?'), 'CLI output includes Next Steps section');
    assert(resScan.stdout.includes('https://test-dashboard.jwb-core.app'), 'CLI formats custom dashboard URL link');
    assert(resScan.stdout.includes('Auto-Scan Every PR'), 'CLI offers GitHub Action auto-scan option');

    // ── Test 3: GitHub Actions output variables and step summary ───────────
    console.log('\n3. Testing GitHub Actions integration files ($GITHUB_OUTPUT & $GITHUB_STEP_SUMMARY):');
    const outputContent = await fs.readFile(tempOutputFile, 'utf-8');
    const summaryContent = await fs.readFile(tempSummaryFile, 'utf-8');

    assert(outputContent.includes('overall_score='), 'GITHUB_OUTPUT contains overall_score');
    assert(outputContent.includes('certification='), 'GITHUB_OUTPUT contains certification');
    assert(outputContent.includes('total_issues='), 'GITHUB_OUTPUT contains total_issues');
    assert(outputContent.includes('report<<EOF_JWB_REPORT'), 'GITHUB_OUTPUT uses multiline report delimiter');
    assert(summaryContent.includes('JWB CORE — Digital Health Static Readiness Report'), 'GITHUB_STEP_SUMMARY has rendered Markdown report');

  } finally {
    // Clean up temporary files
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }

  // ── Test Summary ─────────────────────────────────────────────────────────
  console.log('\n====================================================');
  console.log(`  CLI TEST RESULTS: ${passedTests}/${totalTests} PASSED`);
  console.log('====================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runTests();
