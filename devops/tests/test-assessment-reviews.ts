// Independent Assessor Review and Inter-Rater Reliability Validation
// Run alone with: npx tsx devops/tests/test-assessment-reviews.ts
export { };
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit-test-secret-0123456789abcdef0123456789abcdef';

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
const jwt = (await import('jsonwebtoken')).default;
const { authenticateToken, requireAdmin, requireAssessorOrAdmin } = await import('../../backend/middleware/auth.js');
assert(typeof requireAssessorOrAdmin === 'function', 'requireAssessorOrAdmin middleware exists');

function makeMockRes() {
  const state = { statusCode: 200, body: null as any };
  const res = {
    status(code: number) { state.statusCode = code; return res; },
    json(payload: any) { state.body = payload; return res; },
  };
  return { res, state };
}

{
  const { res, state } = makeMockRes();
  let nextCalled = false;
  authenticateToken({ headers: {} }, res, () => { nextCalled = true; });
  assert(!nextCalled && state.statusCode === 401, 'authenticateToken rejects missing token with 401');
}
{
  const { res, state } = makeMockRes();
  let nextCalled = false;
  authenticateToken({ headers: { authorization: 'Bearer invalid.jwt.token' } }, res, () => { nextCalled = true; });
  assert(!nextCalled && state.statusCode === 403, 'authenticateToken rejects invalid token with 403');
}
{
  const token = jwt.sign({ id: 'u1', role: 'assessor' }, process.env.JWT_SECRET!, { expiresIn: '5m' });
  const req: any = { headers: { authorization: `Bearer ${token}` } };
  const { res } = makeMockRes();
  let nextCalled = false;
  authenticateToken(req, res, () => { nextCalled = true; });
  assert(nextCalled && req.user?.id === 'u1', 'authenticateToken attaches user on valid JWT');
}

const origFindById = User.findById;
try {
  (User as any).findById = async (id: string) => ({ _id: id, role: id === 'admin-1' ? 'admin' : id === 'assessor-1' ? 'assessor' : 'user' });
  const r1 = makeMockRes(); let n1 = false;
  await requireAssessorOrAdmin({ user: { id: 'user-1' } }, r1.res, () => { n1 = true; });
  assert(!n1 && r1.state.statusCode === 403, 'requireAssessorOrAdmin rejects standard user with 403');

  const r2 = makeMockRes(); let n2 = false;
  await requireAssessorOrAdmin({ user: { id: 'assessor-1' } }, r2.res, () => { n2 = true; });
  assert(n2, 'requireAssessorOrAdmin allows assessor role');

  const r3 = makeMockRes(); let n3 = false;
  await requireAdmin({ user: { id: 'assessor-1' } }, r3.res, () => { n3 = true; });
  assert(!n3 && r3.state.statusCode === 403, 'requireAdmin rejects assessor role with 403');

  const r4 = makeMockRes(); let n4 = false;
  await requireAdmin({ user: { id: 'admin-1' } }, r4.res, () => { n4 = true; });
  assert(n4, 'requireAdmin allows admin role');
} finally {
  (User as any).findById = origFindById;
}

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
