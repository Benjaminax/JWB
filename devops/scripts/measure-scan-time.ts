/**
 * Measures how long a full scan takes and compares it with the project target (< 10 minutes).
 *
 *   npm run measure:scan                      # scans this repository
 *   npm run measure:scan -- /path/to/repo ... # scans one or more local folders
 *   SCAN_TARGET_SECONDS=600 npm run measure:scan
 *
 * Exits 1 if any scan is slower than the target, so it can gate a pipeline.
 * Local folders only (GitHub clones depend on network speed and are measured via /metrics in production).
 */
import path from 'path';
import { fileURLToPath } from 'url';

process.env.NODE_ENV = process.env.NODE_ENV || 'development';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const targetSec = Number(process.env.SCAN_TARGET_SECONDS || 600);
const targets = process.argv.slice(2).length ? process.argv.slice(2) : [root];

const { runFullCodeScan } = await import('../../backend/scanner/index.js');

let slow = 0;
console.log(`Target: under ${targetSec}s per scan\n`);
for (const t of targets) {
  const abs = path.resolve(t);
  const t0 = process.hrtime.bigint();
  try {
    const r = await runFullCodeScan({ repoInput: abs, timeoutMs: targetSec * 1000 });
    const sec = Number(process.hrtime.bigint() - t0) / 1e9;
    const ok = sec <= targetSec;
    if (!ok) slow++;
    console.log(`${ok ? 'PASS' : 'SLOW'}  ${abs}\n      ${sec.toFixed(1)}s  files=${r.filesScanned}  issues=${r.totalIssues}  level=${r.certificationLevel}`);
  } catch (e: any) {
    slow++;
    console.log(`FAIL  ${abs}\n      ${e?.message || e}`);
  }
}
console.log(slow ? `\n${slow} scan(s) missed the target or failed.` : '\nAll scans within target.');
process.exit(slow ? 1 : 0);
