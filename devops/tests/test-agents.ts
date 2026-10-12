// Live agents: SSRF protection, FHIR validator, endpoint probe, and route security.
// Run alone with: node --import tsx devops/tests/test-agents.ts
import http from 'http';
import { promises as fs } from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { AddressInfo } from 'net';

process.env.JWT_SECRET = 'unit-test-secret-0123456789abcdef0123456789abcdef';
delete process.env.HAPI_FHIR_BASE_URL;
delete process.env.AGENTS_ALLOW_PRIVATE_TARGETS;
process.env.NODE_ENV = 'test';
process.env.AGENTS_RATE_LIMIT_PER_MIN = '1000';

let passed = 0; let total = 0;
function assert(cond: boolean, name: string, detail?: string) {
  total++;
  if (cond) { passed++; console.log(`  [PASS] ${name}`); }
  else { console.error(`  [FAIL] ${name}${detail ? ` -> ${detail}` : ''}`); process.exitCode = 1; }
}
const rejects = async (p: Promise<unknown>) => { try { await p; return null; } catch (e: any) { return e; } };

const ssrf = await import('../../backend/agents/ssrf.js');
const fhir = await import('../../backend/agents/fhirValidator.js');
const { runEndpointProbe } = await import('../../backend/agents/probe.js');
const { runAgent } = await import('../../backend/agents/index.js');

const listen = (handler: http.RequestListener) => new Promise<{ server: http.Server; base: string }>((resolve) => {
  const server = http.createServer(handler).listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }));
});

console.log('================================================================');
console.log('  LIVE AGENTS VALIDATION');
console.log('================================================================\n');

// ── 1. IP classification ────────────────────────────────────────────────────
console.log('1. Address blocking:');
const mustBlock = ['127.0.0.1', '10.1.2.3', '172.16.0.5', '172.31.255.255', '192.168.1.1', '169.254.169.254', '0.0.0.0', '100.64.0.1', '224.0.0.1',
  '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:169.254.169.254', '0:0:0:0:0:ffff:a00:1', '[::1]', 'not-an-ip'];
const mustAllow = ['8.8.8.8', '1.1.1.1', '93.184.216.34', '172.32.0.1', '2606:4700:4700::1111', '::ffff:8.8.8.8'];
for (const ip of mustBlock) assert(ssrf.isBlockedIp(ip), `blocks ${ip}`);
for (const ip of mustAllow) assert(!ssrf.isBlockedIp(ip), `allows ${ip}`);

console.log('\n2. URL validation:');
const bad: Array<[string, string]> = [['file:///etc/passwd', 'file scheme'], ['ftp://example.com', 'ftp scheme'], ['http://user:pw@example.com', 'credentials'],
  ['http://localhost', 'localhost'], ['http://127.0.0.1', 'loopback literal'], ['http://[::1]/', 'ipv6 loopback'], ['http://169.254.169.254/latest/meta-data', 'cloud metadata'],
  ['http://example.com:6379', 'redis port'], ['http://db.internal', '.internal host'], ['', 'empty'], ['javascript:alert(1)', 'javascript scheme'], ['http://2130706433/', 'decimal-encoded loopback']];
for (const [u, label] of bad) assert((await rejects(ssrf.safeFetch(u))) instanceof ssrf.TargetNotAllowedError, `rejects ${label}`);
assert(ssrf.parseTarget('https://example.com/path').hostname === 'example.com', 'accepts a normal https URL');

// ── 3. safeFetch behaviour (allowPrivate only so we can use a local server) ──
console.log('\n3. Fetch behaviour:');
const lh = await rejects(ssrf.safeFetch('http://localhost.:80/'));
assert(lh instanceof ssrf.TargetNotAllowedError || /not found|refused/i.test(String(lh?.message)), 'a loopback hostname cannot be reached without allowPrivate', String(lh?.message));
const hostedLoopback = await listen((_q, r) => r.end('secret'));
const viaName = await rejects(ssrf.safeFetch(hostedLoopback.base.replace('127.0.0.1', 'localhost')));
assert(viaName instanceof ssrf.TargetNotAllowedError, 'connect-time check blocks a name that resolves to loopback', String(viaName?.message));
hostedLoopback.server.close();

let hits = 0;
const srv = await listen((req, res) => {
  hits++;
  if (req.url === '/a') { res.writeHead(302, { location: '/b' }); return res.end(); }
  if (req.url === '/b') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('arrived'); }
  if (req.url === '/loop') { res.writeHead(302, { location: '/loop' }); return res.end(); }
  if (req.url === '/big') { res.writeHead(200); return res.end('x'.repeat(2_000_000)); }
  if (req.url === '/meta') { res.writeHead(302, { location: 'http://169.254.169.254/latest' }); return res.end(); }
  if (req.url === '/slow') return; // never answers
  res.writeHead(404); res.end('nope');
});
const r1 = await ssrf.safeFetch(`${srv.base}/a`, { allowPrivate: true });
assert(r1.status === 200 && r1.body === 'arrived' && r1.redirects.length === 1, 'follows a redirect');
assert((await rejects(ssrf.safeFetch(`${srv.base}/loop`, { allowPrivate: true }))) !== null, 'stops redirect loops');
const big = await ssrf.safeFetch(`${srv.base}/big`, { allowPrivate: true, maxBytes: 10_000 });
assert(big.truncated && big.body.length <= 10_000, 'caps response size', `len=${big.body.length}`);
const slow = await rejects(ssrf.safeFetch(`${srv.base}/slow`, { allowPrivate: true, timeoutMs: 400 }));
assert(slow !== null && /timed out/i.test(slow.message), 'times out slow servers', String(slow?.message));
// With private targets disallowed, a public-looking redirect to metadata must be refused on the hop.
const metaHop = await rejects(ssrf.safeFetch('http://169.254.169.254/'));
assert(metaHop instanceof ssrf.TargetNotAllowedError, 'cloud metadata address is refused');
srv.server.close();

// ── 4. FHIR built-in validation ─────────────────────────────────────────────
console.log('\n4. FHIR validator (built-in):');
const goodPatient = { resourceType: 'Patient', id: 'p1', gender: 'female', birthDate: '1990-05-17', name: [{ family: 'Example' }] };
const goodObs = { resourceType: 'Observation', id: 'o1', status: 'final', code: { text: 'BP' }, subject: { reference: 'Patient/p1' }, effectiveDateTime: '2026-01-02T10:00:00Z' };
assert(fhir.validateResource(goodPatient).length === 0, 'valid Patient has no issues');
assert(fhir.validateResource(goodObs).length === 0, 'valid Observation has no issues');
const badObs = fhir.validateResource({ resourceType: 'Observation', subject: { reference: 'patient 1' }, effectiveDateTime: '02/01/2026' });
assert(badObs.some((i) => /status/.test(i.message)) && badObs.some((i) => /code/.test(i.message)), 'flags missing required elements');
assert(badObs.some((i) => /valid reference/.test(i.message)), 'flags a malformed reference');
assert(badObs.some((i) => /valid FHIR date/.test(i.message)), 'flags a malformed dateTime');
assert(fhir.validateResource({ resourceType: 'Patient', gender: 'M' }).some((i) => /gender/.test(i.path)), 'flags an invalid gender code');
assert(fhir.validateResource({ resourceType: 'Patient', id: 'bad id!' }).some((i) => /\.id/.test(i.path)), 'flags an invalid id');
assert(fhir.validateResource({ resourceType: 'Banana' }).some((i) => i.severity === 'warning'), 'warns on an unknown resourceType');
assert(fhir.validateResource({ id: 'x' }).some((i) => i.severity === 'error'), 'errors when resourceType is missing');
const bundle = { resourceType: 'Bundle', type: 'transaction', entry: [{ fullUrl: 'urn:uuid:1', resource: { resourceType: 'Observation' } }, { fullUrl: 'urn:uuid:1', request: { method: 'POST', url: 'Patient' }, resource: goodPatient }] };
const bi = fhir.validateResource(bundle);
assert(bi.some((i) => /Duplicate fullUrl/.test(i.message)) && bi.some((i) => /need a request/.test(i.message)) && bi.some((i) => /entry\[0\]\.resource\.status/.test(i.path)), 'checks bundle rules and nested resources');
assert(fhir.validateResource({ resourceType: 'Patient', identifier: [{ system: 'http://hl7.org/fhir/sid/us-ssn', value: '000-00-0000' }] }).some((i) => i.severity === 'warning' && /identifier/.test(i.path)), 'warns about social-security identifiers');

// ── 5. Finding resources in a workspace ─────────────────────────────────────
console.log('\n5. Finding FHIR resources in a repository:');
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'jwb-agents-'));
const ws = path.join(tmp, 'repo'); const outside = path.join(tmp, 'outside');
await fs.mkdir(path.join(ws, 'fixtures', 'deep'), { recursive: true });
await fs.mkdir(path.join(ws, 'node_modules', 'pkg'), { recursive: true });
await fs.mkdir(outside, { recursive: true });
await fs.writeFile(path.join(ws, 'fixtures', 'deep', 'bundle.json'), JSON.stringify({ resourceType: 'Bundle', type: 'collection', entry: [{ resource: goodPatient }] }));
await fs.writeFile(path.join(ws, 'fixtures', 'obs.json'), JSON.stringify([goodObs, { resourceType: 'Observation' }]));
await fs.writeFile(path.join(ws, 'fixtures', 'many.ndjson'), JSON.stringify(goodPatient) + '\n' + JSON.stringify({ ...goodPatient, id: 'p2' }) + '\n');
await fs.writeFile(path.join(ws, 'package.json'), '{"name":"app"}');
await fs.writeFile(path.join(ws, 'broken.json'), '{ not json');
await fs.writeFile(path.join(ws, 'credentials.json'), JSON.stringify({ resourceType: 'Patient', id: 'secret' }));
await fs.writeFile(path.join(ws, 'node_modules', 'pkg', 'x.json'), JSON.stringify(goodPatient));
await fs.writeFile(path.join(outside, 'stolen.json'), JSON.stringify({ resourceType: 'Patient', id: 'stolen' }));
await fs.symlink(outside, path.join(ws, 'linked')).catch(() => undefined);
const found = await fhir.findFhirResources(ws);
const ids = found.resources.map((r) => r.resource.id);
assert(found.resources.length === 5, 'finds resources in json, arrays and ndjson', `found ${found.resources.length}`);
assert(!ids.includes('stolen'), 'does not follow symlinks out of the workspace');
assert(!ids.includes('secret'), 'skips credential files');
assert(found.resources.every((r) => !r.file.includes('node_modules')), 'skips node_modules');

// ── 6. Agent run with and without a HAPI validator ──────────────────────────
console.log('\n6. Agent run, optional HAPI validator:');
const builtin = await runAgent('fhir-validator', () => fhir.runFhirValidator({ found: found.resources, filesScanned: found.filesScanned }));
assert(builtin.status === 'completed' && builtin.checks.some((c) => c.id === 'FHIR-002' && c.status === 'fail'), 'reports invalid resources as a failed check');
assert(builtin.score !== null && builtin.score < 100, 'score reflects the failure', String(builtin.score));
const empty = await runAgent('fhir-validator', () => fhir.runFhirValidator({ found: [], filesScanned: 4 }));
assert(empty.checks[0].status === 'warn', 'no resources is a warning, not a crash');
let hapiCalls = 0;
const hapi = await listen((req, res) => {
  let body = ''; req.on('data', (c) => (body += c)); req.on('end', () => {
    hapiCalls++;
    const r = JSON.parse(body);
    const oo = r.id === 'p1' ? { resourceType: 'OperationOutcome', issue: [{ severity: 'error', diagnostics: 'Profile violation', expression: ['Patient.name'] }] } : { resourceType: 'OperationOutcome', issue: [{ severity: 'information', diagnostics: 'ok' }] };
    res.writeHead(200, { 'content-type': 'application/fhir+json' }); res.end(JSON.stringify(oo));
  });
});
const withHapi = await runAgent('fhir-validator', () => fhir.runFhirValidator({ found: [{ file: 'a.json', resource: goodPatient }], engine: 'hapi', hapiBaseUrl: hapi.base }));
assert(hapiCalls === 1 && withHapi.checks.some((c) => c.id === 'FHIR-004' && c.status === 'fail'), 'sends resources to the HAPI $validate endpoint and reports its errors');
const hapiDown = await runAgent('fhir-validator', () => fhir.runFhirValidator({ found: [{ file: 'a.json', resource: goodPatient }], engine: 'hapi', hapiBaseUrl: 'http://127.0.0.1:1' }));
assert(hapiDown.checks.some((c) => c.id === 'FHIR-004' && c.status === 'skip'), 'an unreachable validator is skipped, not a false pass');
hapi.server.close();
const timedOut = await runAgent('slow', () => new Promise(() => undefined), 200);
assert(timedOut.status === 'timeout' && timedOut.score === null, 'agent runner enforces a time limit');
const crashed = await runAgent('boom', async () => { throw new Error('secret internal detail'); });
assert(crashed.status === 'failed' && !JSON.stringify(crashed).includes('secret internal detail'), 'agent errors do not leak internals');

// ── 7. Endpoint probe against fake servers ──────────────────────────────────
console.log('\n7. Endpoint probe:');
const goodServer = await listen((req, res) => {
  const j = (code: number, o: unknown, extra: Record<string, string> = {}) => { res.writeHead(code, { 'content-type': 'application/fhir+json', ...extra }); res.end(JSON.stringify(o)); };
  if (req.url === '/metadata') return j(200, { resourceType: 'CapabilityStatement', fhirVersion: '4.0.1', format: ['json'], rest: [{ security: { service: [{ coding: [{ code: 'SMART-on-FHIR' }] }] } }] });
  if (req.url?.startsWith('/Patient')) return j(401, { resourceType: 'OperationOutcome' });
  res.writeHead(200, { 'content-type': 'text/html', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'", 'strict-transport-security': 'max-age=1' });
  res.end('<html></html>');
});
const badServer = await listen((req, res) => {
  const origin = String(req.headers.origin || '');
  const base = { 'access-control-allow-origin': origin || '*', 'access-control-allow-credentials': 'true', 'x-powered-by': 'Express 4.17', server: 'nginx/1.18' };
  if (req.url === '/metadata') { res.writeHead(404, base); return res.end('no'); }
  if (req.url?.startsWith('/Patient')) { res.writeHead(200, { 'content-type': 'application/fhir+json', ...base }); return res.end(JSON.stringify({ resourceType: 'Bundle', type: 'searchset', entry: [{ resource: goodPatient }] })); }
  res.writeHead(200, { 'content-type': 'text/html', ...base }); res.end('<html><body>hi</body></html>');
});
const st = (cs: any[], id: string) => cs.find((c) => c.id === id)?.status;
const good = await runEndpointProbe(goodServer.base, 'fhir', { allowPrivate: true });
assert(st(good, 'PROBE-FHIR-1') === 'pass' && st(good, 'PROBE-FHIR-2') === 'pass' && st(good, 'PROBE-FHIR-4') === 'pass', 'reads a CapabilityStatement (R4, SMART)');
assert(st(good, 'PROBE-FHIR-5') === 'pass', 'accepts a server that refuses anonymous patient access');
assert(st(good, 'PROBE-002') === 'fail', 'flags plain HTTP');
const evil = await runEndpointProbe(badServer.base, 'fhir', { allowPrivate: true });
assert(st(evil, 'PROBE-FHIR-5') === 'fail', 'flags patient records returned without credentials');
assert(st(evil, 'PROBE-FHIR-1') === 'fail', 'flags a missing CapabilityStatement');
assert(st(evil, 'PROBE-005') === 'fail', 'flags CORS that reflects any origin with credentials');
assert(st(evil, 'PROBE-003') === 'fail' && st(evil, 'PROBE-004') === 'warn', 'flags missing security headers and version disclosure');
const web = await runEndpointProbe(badServer.base, 'web', { allowPrivate: true });
assert(st(web, 'PROBE-OFF-1') === 'warn' && st(web, 'PROBE-OFF-2') === 'warn', 'flags missing manifest and service worker');
const unreachable = await runEndpointProbe('http://127.0.0.1:1', 'web', { allowPrivate: true });
assert(unreachable[0].status === 'fail', 'an unreachable endpoint is reported, not thrown');
goodServer.server.close(); badServer.server.close();

// ── 8. HTTP routes ──────────────────────────────────────────────────────────
console.log('\n8. Route security:');
const express = (await import('express')).default;
const jwt = (await import('jsonwebtoken')).default;
const agentsRouter = (await import('../../backend/routes/agents.js')).default;
const { getUserScanBaseDir } = await import('../../backend/scanner/cloner.js');
const app = express(); app.use(express.json()); app.use('/api/agents', agentsRouter);
const api = await listen(app);
const token = jwt.sign({ id: 'agents-test-user' }, process.env.JWT_SECRET!, { expiresIn: '5m' });
const auth = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
const call = (p: string, body?: unknown, headers: Record<string, string> = auth) =>
  fetch(`${api.base}/api/agents${p}`, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });

assert((await call('')).status === 200, 'agent list works when logged in');
assert((await call('', undefined, { 'Content-Type': 'application/json' })).status === 401, 'agent list needs login');
assert((await call('/probe', { url: 'https://example.com' }, { 'Content-Type': 'application/json' })).status === 401, 'probe needs login');
assert((await call('/fhir-validate', { resource: goodPatient }, { 'Content-Type': 'application/json' })).status === 401, 'validator needs login');
assert((await call('/probe', { profile: 'web' })).status === 400, 'probe rejects a missing url');
assert((await call('/probe', { url: 'https://example.com', profile: 'hack' })).status === 400, 'probe rejects an unknown profile');
for (const u of ['http://127.0.0.1', 'http://localhost:8080', 'http://169.254.169.254/latest/meta-data', 'http://[::1]/', 'file:///etc/passwd']) {
  const r = await call('/probe', { url: u }); const b: any = await r.json();
  assert(r.status === 400 && b.error === 'TARGET_NOT_ALLOWED', `probe refuses ${u}`, `${r.status} ${JSON.stringify(b)}`);
}
assert((await call('/fhir-validate', {})).status === 400, 'validator needs a workspace or a resource');
assert((await call('/fhir-validate', { workspacePath: '/tmp', resource: goodPatient })).status === 400, 'validator rejects both inputs at once');
let r = await call('/fhir-validate', { workspacePath: '/etc' });
assert(r.status === 400 && ((await r.json()) as any).error === 'WORKSPACE_NOT_FOUND', 'validator refuses a workspace outside the user scan folder');
r = await call('/fhir-validate', { workspacePath: outside });
assert(r.status === 400, "validator refuses another user's folder");
r = await call('/fhir-validate', { resource: { resourceType: 'Observation', subject: { reference: 'Patient/1' } } });
const inline: any = await r.json();
assert(r.status === 200 && inline.checks.some((c: any) => c.id === 'FHIR-002' && c.status === 'fail') && inline.issues.length > 0, 'validates an inline resource and lists issues');
const userDir = getUserScanBaseDir('agents-test-user');
await fs.mkdir(path.join(userDir, 'myrepo'), { recursive: true });
await fs.writeFile(path.join(userDir, 'myrepo', 'p.json'), JSON.stringify(goodPatient));
r = await call('/fhir-validate', { workspacePath: path.join(userDir, 'myrepo') });
const wsRes: any = await r.json();
assert(r.status === 200 && wsRes.checks.some((c: any) => c.id === 'FHIR-002' && c.status === 'pass'), 'validates a repository inside the user scan folder', JSON.stringify(wsRes).slice(0, 200));
await fs.rm(userDir, { recursive: true, force: true });
process.env.AGENTS_RATE_LIMIT_PER_MIN = '3';
await new Promise((r) => setTimeout(r, 50));
let limited = 0; for (let i = 0; i < 6; i++) if ((await call('/fhir-validate', { resource: goodPatient })).status === 429) limited++;
assert(limited > 0, 'rate limit kicks in');

api.server.close();
await fs.rm(tmp, { recursive: true, force: true });
console.log(`\n${passed}/${total} agent checks passed`);
process.exit(process.exitCode ?? 0);
