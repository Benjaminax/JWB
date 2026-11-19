import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runScript(scriptRelativePath: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const fullPath = path.resolve(__dirname, scriptRelativePath);
    console.log(`\n>>> RUNNING TEST: ${scriptRelativePath}`);

    const child = spawn(process.execPath, ['--import', 'tsx', fullPath], {
      stdio: 'inherit',
      cwd: path.resolve(__dirname, '../..'),
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Test script failed with code ${code}: ${scriptRelativePath}`));
      }
    });

    child.on('error', (err) => {
      reject(err);
    });
  });
}

async function main() {
  console.log('================================================================');
  console.log('  JWB3 STATIC ANALYSIS & COMPLIANCE SCANNER TEST HARNESS');
  console.log('================================================================');

  try {
    // 1. AST Parser Unit Tests
    await runScript('./test-ast-scanner.ts');

    // 2. 16-Repo Deterministic Golden Benchmark Corpus
    await runScript('./benchmark.test.ts');

    // 3. Background Worker Queue & Concurrency Tests
    await runScript('./test-worker-queue.ts');

    // 4. AI services: redaction, workspace access control, provider failover, streaming, route security
    await runScript('./test-ai-services.ts');

    // 5. Live agents: SSRF protection, FHIR validator, endpoint probe, route security
    await runScript('./test-agents.ts');

    // 6. Prometheus /metrics endpoint
    await runScript('./test-metrics.ts');

    // 7. Independent Assessor Reviews & Inter-Rater Reliability
    await runScript('./test-assessment-reviews.ts');

    // 8. CLI Runner & GitHub Actions PR Bot Integration
    await runScript('./test-cli.ts');

    console.log('\n================================================================');
    console.log('  ALL TEST SUITES PASSED SUCCESSFULLY (100% GREEN)');
    console.log('================================================================\n');
  } catch (err: any) {
    console.error('\n[TEST SUITE FAILURE]:', err.message);
    process.exit(1);
  }
}

main();
