// Independent Assessor Review and Inter-Rater Reliability Validation
// Run alone with: npx tsx devops/tests/test-assessment-reviews.ts
export {};
process.env.NODE_ENV = 'test';

let passed = 0;
let total = 0;

function assert(cond: boolean, name: string, detail?: string) {
  total++;
  if (cond) {
    passed++;
    console.log(`  [PASS] ${name}`);
  } else {
    console.error(`  [FAIL] ${name}${detail ? ` -> ${detail}` : ''}`);
    process.exitCode = 1;
  }
}

console.log('================================================================');
console.log('  INDEPENDENT ASSESSOR REVIEW & BENCHMARK VALIDATION');
console.log('================================================================\n');

// 1. Model & Schema Validation
console.log('1. Model and schema contracts:');
const { default: AssessmentReview } = await import('../../backend/models/AssessmentReview.js');
const { default: User } = await import('../../backend/models/User.js');

assert(typeof AssessmentReview === 'function', 'AssessmentReview model exported');
assert(typeof User === 'function', 'User model exported');

const userSchema = User.schema;
const roleEnum = (userSchema.path('role') as any)?.enumValues;
assert(Array.isArray(roleEnum) && roleEnum.includes('assessor'), 'User role enum includes "assessor"');

// 2. Inter-Rater Agreement & Weighted Kappa Calculation Logic
console.log('\n2. Inter-Rater Reliability, Agreement & Weighted Kappa Logic:');
const { default: assessmentReviewsRouter, calculateAgreementMetrics } = await import('../../backend/routes/assessmentReviews.js');

const testSet1 = [
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 1, assessorScore: 1 },
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 0, assessorScore: 0 },
];
const res1 = calculateAgreementMetrics(testSet1);
assert(res1.agreementRate === 100, 'perfect agreement produces 100% agreement rate', `${res1.agreementRate}%`);
assert(res1.scoreDelta === 0, 'perfect agreement produces score delta of 0');
assert(res1.cohensKappa === 1, 'perfect agreement produces unweighted kappa = 1', `${res1.cohensKappa}`);
assert(res1.weightedKappaLinear === 1, 'perfect agreement produces linear weighted kappa = 1', `${res1.weightedKappaLinear}`);
assert(res1.weightedKappaQuadratic === 1, 'perfect agreement produces quadratic weighted kappa = 1', `${res1.weightedKappaQuadratic}`);

// Worked example: [(2,2), (1,2), (2,1), (0,0)]
// Unweighted: po = 0.5, pe = 6/16 = 0.375 -> kappa = 0.2
// Linear: po = 0.75, pe = 9/16 = 0.5625 -> kappa_L = 3/7 = 0.4286
// Quadratic: po = 0.875, pe = 10.5/16 = 0.65625 -> kappa_Q = 7/11 = 0.6364
const testSet2 = [
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 1, assessorScore: 2 }, // +1
  { automatedScore: 2, assessorScore: 1 }, // -1
  { automatedScore: 0, assessorScore: 0 },
];
const res2 = calculateAgreementMetrics(testSet2);
assert(res2.agreementRate === 50, '2 out of 4 matching produces 50% agreement rate', `${res2.agreementRate}%`);
assert(res2.scoreDelta === 0, 'offsetting adjustments yield net score delta of 0');
assert(Math.abs(res2.cohensKappa - 0.2) < 1e-3, 'worked example unweighted kappa === 0.2', `${res2.cohensKappa}`);
assert(Math.abs(res2.weightedKappaLinear - 3 / 7) < 1e-3, 'worked example linear weighted kappa === 3/7 (0.4286)', `${res2.weightedKappaLinear}`);
assert(Math.abs(res2.weightedKappaQuadratic - 7 / 11) < 1e-3, 'worked example quadratic weighted kappa === 7/11 (0.6364)', `${res2.weightedKappaQuadratic}`);

const testSetMissing = [
  ...testSet2,
  { automatedScore: 2, assessorScore: null },
  { automatedScore: 1, assessorScore: undefined },
];
const resMissing = calculateAgreementMetrics(testSetMissing);
assert(resMissing.validCount === 4 && Math.abs(resMissing.weightedKappaLinear - 3 / 7) < 1e-3, 'missing ratings are excluded from kappa calculation', `valid=${resMissing.validCount}, kL=${resMissing.weightedKappaLinear}`);

const testSet3 = [
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 1, assessorScore: 2 }, // +1
  { automatedScore: 0, assessorScore: 1 }, // +1
];
const res3 = calculateAgreementMetrics(testSet3);
assert(res3.agreementRate === 50, 'agreement rate calculated correctly');
assert(res3.scoreDelta === 2, 'score delta reflects net score shift (+2 pts)');

// 3. Authorization & Middleware Contracts
console.log('\n3. Assessor Role & Middleware Authorization:');
const { requireAssessorOrAdmin } = await import('../../backend/middleware/auth.js');
assert(typeof requireAssessorOrAdmin === 'function', 'requireAssessorOrAdmin middleware exists');

// 4. Router Endpoints Existence
console.log('\n4. Assessment Review Router Endpoints:');
assert(typeof assessmentReviewsRouter === 'function', 'assessmentReviewsRouter exported as Express Router');

// Inspect registered routes on router stack
const routes = (assessmentReviewsRouter as any).stack
  .filter((layer: any) => layer.route)
  .map((layer: any) => ({
    path: layer.route.path,
    methods: Object.keys(layer.route.methods),
  }));

const hasPostEvaluation = routes.some((r: any) => r.path === '/:evaluationId' && r.methods.includes('post'));
assert(hasPostEvaluation, 'POST /:evaluationId endpoint registered for submitting assessments');

const hasGetEvaluationReviews = routes.some((r: any) => r.path === '/evaluation/:evaluationId' && r.methods.includes('get'));
assert(hasGetEvaluationReviews, 'GET /evaluation/:evaluationId endpoint registered');

const hasGetStats = routes.some((r: any) => r.path === '/stats/agreement' && r.methods.includes('get'));
assert(hasGetStats, 'GET /stats/agreement endpoint registered for inter-rater benchmark metrics');

console.log(`\nAssessment Reviews: ${passed}/${total} checks passed`);
if (passed !== total) process.exit(1);
process.exit(0);
