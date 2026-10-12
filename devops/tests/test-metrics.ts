// /metrics endpoint: hidden without a token, protected with one, correct Prometheus output.
// Run alone with: node --import tsx devops/tests/test-metrics.ts
export {};
process.env.NODE_ENV = 'test';
let passed = 0; let total = 0;
function assert(cond: boolean, name: string, detail?: string) {
  total++;
  if (cond) { passed++; console.log(`  [PASS] ${name}`); }
  else { console.error(`  [FAIL] ${name}${detail ? ` -> ${detail}` : ''}`); process.exitCode = 1; }
}

const { metricsHandler, metricsMiddleware, renderMetrics } = await import('../../backend/utils/metrics.js');
const { scanQueue } = await import('../../backend/scanner/worker/scanQueue.js');

function call(authorization?: string) {
  const out: { status: number; body: any } = { status: 200, body: undefined };
  const res: any = {
    status(c: number) { out.status = c; return res; },
    json(b: unknown) { out.body = b; return res; },
    type() { return res; },
    send(b: unknown) { out.body = b; return res; },
  };
  metricsHandler({ headers: authorization ? { authorization } : {} } as any, res);
  return out;
}

console.log('================================================================');
console.log('  METRICS ENDPOINT VALIDATION');
console.log('================================================================\n');

console.log('1. Access control:');
delete process.env.METRICS_TOKEN;
assert(call('Bearer anything').status === 404, 'no METRICS_TOKEN -> endpoint does not exist (404)');
process.env.METRICS_TOKEN = 'short';
assert(call('Bearer short').status === 404, 'token shorter than 16 chars is treated as unset (404)');
process.env.METRICS_TOKEN = 'a-long-enough-token-1234';
assert(call().status === 401, 'missing token -> 401');
assert(call('Bearer wrong-token-wrong-token').status === 401, 'wrong token -> 401');
assert(call('Bearer a-long-enough-token-1234').status === 200, 'correct token -> 200');

console.log('\n2. Output:');
const text = renderMetrics();
for (const name of ['jwb_uptime_seconds', 'jwb_database_up', 'jwb_scans_active', 'jwb_scans_queued', 'jwb_scans_completed_total',
  'jwb_scans_failed_total', 'jwb_scan_duration_p95_seconds', 'jwb_http_request_duration_seconds_count']) {
  assert(text.includes(`\n${name}`) || text.startsWith(name) || text.includes(`${name} `) || text.includes(`${name}{`), `exposes ${name}`);
}
assert(text.endsWith('\n'), 'ends with newline (required by Prometheus)');
assert(!/secret|password|token=/i.test(text), 'contains no secret-looking text');

console.log('\n3. HTTP counters:');
const listeners: Record<string, () => void> = {};
const fakeRes: any = { statusCode: 404, on: (e: string, f: () => void) => { listeners[e] = f; } };
metricsMiddleware({ method: 'GET', path: '/api/nope' } as any, fakeRes, () => {});
listeners.finish();
assert(renderMetrics().includes('jwb_http_requests_total{method="GET",status="4xx"}'), 'request counted by method and status class');
let nextCalled = false;
metricsMiddleware({ method: 'GET', path: '/metrics' } as any, fakeRes, () => { nextCalled = true; });
assert(nextCalled, '/metrics itself is not counted but still proceeds');

console.log('\n4. Queue counters:');
const m = scanQueue.getMetrics();
assert(typeof m.enqueued === 'number' && typeof m.completed === 'number' && typeof m.duration.p95Ms === 'number', 'queue exposes counters and percentiles');

console.log(`\nMetrics: ${passed}/${total} checks passed`);
if (passed !== total) process.exit(1);
process.exit(0);
