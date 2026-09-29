import { getBenchmarkCorpus } from './fixtures/corpusGenerator.js';
import { runD1Engine } from '../../backend/scanner/engines/d1Engine.js';
import { runWhoSmartEngine } from '../../backend/scanner/engines/whoSmartEngine.js';
import { runSharedServicesEngine } from '../../backend/scanner/engines/sharedServicesEngine.js';
import { runD4Engine } from '../../backend/scanner/engines/d4Engine.js';
import { runAfricaReadinessEngine } from '../../backend/scanner/engines/africaReadinessEngine.js';
import { runHipaaComplianceEngine } from '../../backend/scanner/engines/hipaaComplianceEngine.js';
import { runAppStoreEngine } from '../../backend/scanner/engines/appStoreEngine.js';
import { runFhirTerminologyEngine } from '../../backend/scanner/engines/fhirTerminologyEngine.js';
import { runGovernanceEngine } from '../../backend/scanner/engines/governanceEngine.js';

console.log('================================================================');
console.log('  AF-HIT & COMPLIANCE SCANNER: 16-REPO GOLDEN BENCHMARK HARNESS');
console.log('================================================================\n');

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

const corpus = getBenchmarkCorpus();

console.log(`Loaded ${corpus.length} standardized benchmark repositories.\n`);

for (const repo of corpus) {
  console.log(`── Evaluating [${repo.id}]: ${repo.name} (${repo.category}) ──`);

  const d1 = runD1Engine(repo.files);
  const d2 = runWhoSmartEngine(repo.files);
  const d3 = runSharedServicesEngine(repo.files);
  const d4 = runD4Engine(repo.files);
  const d5 = runAfricaReadinessEngine(repo.files);
  const hipaa = runHipaaComplianceEngine(repo.files);
  const appstore = runAppStoreEngine(repo.files);
  const fhirTerm = runFhirTerminologyEngine(repo.files);
  const gov = runGovernanceEngine(repo.files);

  const engineMap: Record<string, any> = {
    d1,
    d2,
    d3,
    d4,
    d5,
    hipaa,
    appstore,
    fhirTerminology: fhirTerm,
    governance: gov,
  };

  const overallScore = Math.round(
    d1.rawScore * 0.25 +
    d2.rawScore * 0.20 +
    d3.rawScore * 0.15 +
    d4.rawScore * 0.20 +
    d5.rawScore * 0.20
  );

  console.log(`   Scores: D1=${d1.rawScore}, D2=${d2.rawScore}, D3=${d3.rawScore}, D4=${d4.rawScore}, D5=${d5.rawScore} => Overall=${overallScore}%`);

  // 1. Verify specific criterion ground truths
  for (const expCrit of repo.expectedCriteria) {
    const eng = engineMap[expCrit.engine];
    if (expCrit.criterionId) {
      const crit = eng.criteria?.find((c: any) => c.id === expCrit.criterionId);
      const score = crit?.score ?? 0;

      if (expCrit.minScore !== undefined) {
        assert(score >= expCrit.minScore, `[${repo.id}] Criterion ${expCrit.criterionId} score >= ${expCrit.minScore}`, `Got ${score}`);
      }
      if (expCrit.exactScore !== undefined) {
        assert(score === expCrit.exactScore, `[${repo.id}] Criterion ${expCrit.criterionId} score === ${expCrit.exactScore}`, `Got ${score}`);
      }
    } else if (expCrit.minScore !== undefined) {
      assert(eng.rawScore >= expCrit.minScore, `[${repo.id}] Engine ${expCrit.engine} rawScore >= ${expCrit.minScore}`, `Got ${eng.rawScore}`);
    }
  }

  // 2. Verify domain score ranges
  const exp = repo.expectedScores;

  if (exp.d1Min !== undefined) {
    assert(d1.rawScore >= exp.d1Min, `[${repo.id}] D1 Score >= ${exp.d1Min}`, `Got ${d1.rawScore}`);
  }
  if (exp.d1Max !== undefined) {
    assert(d1.rawScore <= exp.d1Max, `[${repo.id}] D1 Score <= ${exp.d1Max}`, `Got ${d1.rawScore}`);
  }
  if (exp.d2Min !== undefined) {
    assert(d2.rawScore >= exp.d2Min, `[${repo.id}] D2 Score >= ${exp.d2Min}`, `Got ${d2.rawScore}`);
  }
  if (exp.d2Max !== undefined) {
    assert(d2.rawScore <= exp.d2Max, `[${repo.id}] D2 Score <= ${exp.d2Max}`, `Got ${d2.rawScore}`);
  }
  if (exp.d3Min !== undefined) {
    assert(d3.rawScore >= exp.d3Min, `[${repo.id}] D3 Score >= ${exp.d3Min}`, `Got ${d3.rawScore}`);
  }
  if (exp.d3Max !== undefined) {
    assert(d3.rawScore <= exp.d3Max, `[${repo.id}] D3 Score <= ${exp.d3Max}`, `Got ${d3.rawScore}`);
  }
  if (exp.d4Min !== undefined) {
    assert(d4.rawScore >= exp.d4Min, `[${repo.id}] D4 Score >= ${exp.d4Min}`, `Got ${d4.rawScore}`);
  }
  if (exp.d4Max !== undefined) {
    assert(d4.rawScore <= exp.d4Max, `[${repo.id}] D4 Score <= ${exp.d4Max}`, `Got ${d4.rawScore}`);
  }
  if (exp.d5Min !== undefined) {
    assert(d5.rawScore >= exp.d5Min, `[${repo.id}] D5 Score >= ${exp.d5Min}`, `Got ${d5.rawScore}`);
  }
  if (exp.d5Max !== undefined) {
    assert(d5.rawScore <= exp.d5Max, `[${repo.id}] D5 Score <= ${exp.d5Max}`, `Got ${d5.rawScore}`);
  }
  if (exp.overallMin !== undefined) {
    assert(overallScore >= exp.overallMin, `[${repo.id}] Overall Score >= ${exp.overallMin}`, `Got ${overallScore}`);
  }
  if (exp.overallMax !== undefined) {
    assert(overallScore <= exp.overallMax, `[${repo.id}] Overall Score <= ${exp.overallMax}`, `Got ${overallScore}`);
  }

  // 3. Determinism check: Run scan a second time and assert exact bit-for-bit equality
  const d1Repeat = runD1Engine(repo.files);
  const d4Repeat = runD4Engine(repo.files);
  assert(d1Repeat.rawScore === d1.rawScore && d4Repeat.rawScore === d4.rawScore, `[${repo.id}] Determinism Check (100% bit-exact score reproducibility)`);

  console.log('');
}

console.log('================================================================');
console.log(`  BENCHMARK HARNESS SUMMARY: ${passedTests} / ${totalTests} CHECKS PASSED`);
console.log('================================================================\n');
