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

// 2. Inter-Rater Agreement Calculation Logic
console.log('\n2. Inter-Rater Reliability & Agreement Logic:');

function calculateAgreement(criterionReviews: Array<{ automatedScore: number; assessorScore: number }>) {
  if (criterionReviews.length === 0) return { agreementRate: 100, scoreDelta: 0 };
  let matching = 0;
  let totalAssessor = 0;
  let totalAuto = 0;

  for (const c of criterionReviews) {
    if (c.automatedScore === c.assessorScore) matching++;
    totalAssessor += c.assessorScore;
    totalAuto += c.automatedScore;
  }

  const agreementRate = Math.round((matching / criterionReviews.length) * 100);
  const scoreDelta = totalAssessor - totalAuto;
  return { agreementRate, scoreDelta };
}

const testSet1 = [
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 1, assessorScore: 1 },
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 0, assessorScore: 0 },
];
const res1 = calculateAgreement(testSet1);
assert(res1.agreementRate === 100, 'perfect agreement produces 100% agreement rate', `${res1.agreementRate}%`);
assert(res1.scoreDelta === 0, 'perfect agreement produces score delta of 0');

const testSet2 = [
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 1, assessorScore: 2 }, // +1
  { automatedScore: 2, assessorScore: 1 }, // -1
  { automatedScore: 0, assessorScore: 0 },
];
const res2 = calculateAgreement(testSet2);
assert(res2.agreementRate === 50, '2 out of 4 matching produces 50% agreement rate', `${res2.agreementRate}%`);
assert(res2.scoreDelta === 0, 'offsetting adjustments yield net score delta of 0');

const testSet3 = [
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 2, assessorScore: 2 },
  { automatedScore: 1, assessorScore: 2 }, // +1
  { automatedScore: 0, assessorScore: 1 }, // +1
];
const res3 = calculateAgreement(testSet3);
assert(res3.agreementRate === 50, 'agreement rate calculated correctly');
assert(res3.scoreDelta === 2, 'score delta reflects net score shift (+2 pts)');

// 3. Authorization & Middleware Contracts
console.log('\n3. Assessor Role & Middleware Authorization:');
const { requireAssessorOrAdmin } = await import('../../backend/middleware/auth.js');
assert(typeof requireAssessorOrAdmin === 'function', 'requireAssessorOrAdmin middleware exists');

// 4. Router Endpoints Existence
console.log('\n4. Assessment Review Router Endpoints:');
const { default: assessmentReviewsRouter } = await import('../../backend/routes/assessmentReviews.js');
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
