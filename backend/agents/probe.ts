/**
 * Endpoint probe agent: checks a LIVE deployed app or API from the outside.
 * Profiles: "web" (headers, CORS, offline/low-bandwidth readiness), "fhir" (adds CapabilityStatement
 * and unauthenticated-access checks), "dhis2" (adds a DHIS2 API check).
 * It sends at most ~8 requests, all through safeFetch (SSRF protected).
 */
import { safeFetch, type SafeFetchOptions, type SafeResponse } from './ssrf.js';
import type { AgentCheck } from './types.js';

export type ProbeProfile = 'web' | 'fhir' | 'dhis2';
const h = (r: SafeResponse, name: string): string => {
  const v = r.headers[name.toLowerCase()];
  return Array.isArray(v) ? v.join(', ') : v || '';
};
const trimBase = (u: string) => u.replace(/\/+$/, '');

export async function runEndpointProbe(url: string, profile: ProbeProfile, fetchOpts: SafeFetchOptions = {}): Promise<AgentCheck[]> {
  const checks: AgentCheck[] = [];
  const get = (u: string, extra: SafeFetchOptions = {}) => safeFetch(u, { ...fetchOpts, ...extra });
  const base = trimBase(url);
  const isHttps = /^https:/i.test(url);

  let root: SafeResponse | null = null;
  try { root = await get(url); } catch (err: any) {
    // A blocked target is a caller error and must surface as such; anything else is just "unreachable".
    if (err?.code === 'TARGET_NOT_ALLOWED') throw err;
    return [{ id: 'PROBE-001', title: 'Endpoint is reachable', status: 'fail', severity: 'high', detail: `Could not connect: ${err?.message || 'unknown error'}` }];
  }

  checks.push({ id: 'PROBE-001', title: 'Endpoint is reachable', severity: 'high', status: root.status < 500 ? 'pass' : 'fail',
    detail: `HTTP ${root.status}${root.redirects.length ? ` after ${root.redirects.length} redirect(s)` : ''}.` });

  const finalHttps = /^https:/i.test(root.url);
  checks.push({ id: 'PROBE-002', title: 'Served over HTTPS (encryption in transit)', severity: 'critical', status: finalHttps ? 'pass' : 'fail',
    detail: finalHttps ? 'The final address uses HTTPS.' : 'The app is served over plain HTTP. Health data must be encrypted in transit (HIPAA 45 CFR 164.312(e)).' });

  const sec: string[] = [];
  if (finalHttps && !h(root, 'strict-transport-security')) sec.push('Strict-Transport-Security is missing');
  if (!/nosniff/i.test(h(root, 'x-content-type-options'))) sec.push('X-Content-Type-Options: nosniff is missing');
  if (!h(root, 'content-security-policy') && !h(root, 'x-frame-options')) sec.push('No Content-Security-Policy or X-Frame-Options (clickjacking)');
  const leak = [h(root, 'x-powered-by') && `X-Powered-By: ${h(root, 'x-powered-by')}`, /\d/.test(h(root, 'server')) && `Server: ${h(root, 'server')}`].filter(Boolean) as string[];
  checks.push({ id: 'PROBE-003', title: 'Security headers present', severity: 'medium', status: sec.length === 0 ? 'pass' : sec.length >= 2 ? 'fail' : 'warn',
    detail: sec.length ? `${sec.length} security header issue(s).` : 'Key security headers are set.', evidence: sec });
  checks.push({ id: 'PROBE-004', title: 'No software version disclosure', severity: 'low', status: leak.length ? 'warn' : 'pass',
    detail: leak.length ? 'The server reveals what it runs, which helps attackers.' : 'No framework or version headers found.', evidence: leak });

  try {
    const cors = await get(url, { headers: { origin: 'https://untrusted.example' } });
    const acao = h(cors, 'access-control-allow-origin'); const creds = /true/i.test(h(cors, 'access-control-allow-credentials'));
    const reflects = acao === 'https://untrusted.example';
    checks.push({ id: 'PROBE-005', title: 'CORS does not trust arbitrary origins', severity: 'high',
      status: (reflects || acao === '*') && creds ? 'fail' : reflects ? 'fail' : acao === '*' ? 'warn' : 'pass',
      detail: reflects ? 'The server echoes any Origin back as allowed.' : acao === '*' ? 'Access-Control-Allow-Origin is "*" (any site can read responses).' : 'Untrusted origins are not allowed.',
      evidence: acao ? [`Access-Control-Allow-Origin: ${acao}`, creds ? 'Access-Control-Allow-Credentials: true' : ''].filter(Boolean) : [] });
  } catch (err: any) { if (err?.code === 'TARGET_NOT_ALLOWED') throw err; }

  if (profile === 'fhir') await fhirChecks(base, checks, get);
  if (profile === 'dhis2') await dhis2Checks(base, checks, get);
  if (profile === 'web') await offlineChecks(url, root, checks, get);
  return checks;
}

async function fhirChecks(base: string, checks: AgentCheck[], get: (u: string, o?: SafeFetchOptions) => Promise<SafeResponse>) {
  try {
    const r = await get(`${base}/metadata`, { headers: { accept: 'application/fhir+json' } });
    let cs: any = null; try { cs = JSON.parse(r.body); } catch { /* not json */ }
    const ok = r.status === 200 && cs?.resourceType === 'CapabilityStatement';
    checks.push({ id: 'PROBE-FHIR-1', title: 'Publishes a FHIR CapabilityStatement at /metadata', severity: 'high', status: ok ? 'pass' : 'fail',
      detail: ok ? 'CapabilityStatement found.' : `GET /metadata returned HTTP ${r.status} without a CapabilityStatement.` });
    if (ok) {
      const v = String(cs.fhirVersion || '');
      checks.push({ id: 'PROBE-FHIR-2', title: 'Declares FHIR R4', severity: 'medium', status: v.startsWith('4.') ? 'pass' : 'fail', detail: `fhirVersion: ${v || 'not declared'}.` });
      const fmts: string[] = cs.format || [];
      checks.push({ id: 'PROBE-FHIR-3', title: 'Supports JSON', severity: 'low', status: fmts.some((f) => /json/.test(f)) ? 'pass' : 'warn', detail: `Formats: ${fmts.join(', ') || 'none declared'}.` });
      const sec = JSON.stringify(cs.rest?.[0]?.security || {});
      checks.push({ id: 'PROBE-FHIR-4', title: 'Declares how access is secured (SMART/OAuth)', severity: 'medium', status: /smart|oauth/i.test(sec) ? 'pass' : 'warn',
        detail: /smart|oauth/i.test(sec) ? 'Security section advertises SMART/OAuth.' : 'The CapabilityStatement does not advertise SMART-on-FHIR or OAuth.' });
    }
  } catch (err: any) { if (err?.code === 'TARGET_NOT_ALLOWED') throw err;
    checks.push({ id: 'PROBE-FHIR-1', title: 'Publishes a FHIR CapabilityStatement at /metadata', severity: 'high', status: 'fail', detail: `Request failed: ${err?.message}` }); }

  try {
    const r = await get(`${base}/Patient?_count=1`, { headers: { accept: 'application/fhir+json' } });
    let bundle: any = null; try { bundle = JSON.parse(r.body); } catch { /* ignore */ }
    const entries = Array.isArray(bundle?.entry) ? bundle.entry.length : 0;
    const open = r.status === 200 && bundle?.resourceType === 'Bundle';
    checks.push({ id: 'PROBE-FHIR-5', title: 'Patient data requires authentication', severity: 'critical',
      status: open ? (entries > 0 ? 'fail' : 'warn') : r.status === 401 || r.status === 403 ? 'pass' : 'warn',
      detail: open ? (entries > 0 ? 'Patient records were returned WITHOUT any credentials.' : 'Patient search is open without credentials (it returned no records, but access is not restricted).')
        : r.status === 401 || r.status === 403 ? `Unauthenticated request was refused (HTTP ${r.status}).` : `Unexpected response HTTP ${r.status}; confirm access control manually.` });
  } catch (err: any) { if (err?.code === 'TARGET_NOT_ALLOWED') throw err; }
}

async function dhis2Checks(base: string, checks: AgentCheck[], get: (u: string, o?: SafeFetchOptions) => Promise<SafeResponse>) {
  try {
    const info = await get(`${base}/api/system/info`, { headers: { accept: 'application/json' } });
    let j: any = null; try { j = JSON.parse(info.body); } catch { /* ignore */ }
    const known = info.status === 200 && j?.version;
    checks.push({ id: 'PROBE-DHIS2-1', title: 'DHIS2 API is reachable', severity: 'medium',
      status: known || info.status === 401 || info.status === 403 ? 'pass' : 'fail',
      detail: known ? `DHIS2 ${j.version} responded without credentials.` : info.status === 401 || info.status === 403 ? 'A DHIS2-style API exists and requires credentials.' : `GET /api/system/info returned HTTP ${info.status}.` });
    const me = await get(`${base}/api/me`, { headers: { accept: 'application/json' } });
    checks.push({ id: 'PROBE-DHIS2-2', title: 'User data requires authentication', severity: 'critical',
      status: me.status === 200 ? 'fail' : 'pass', detail: me.status === 200 ? '/api/me answered without credentials.' : `/api/me refused an anonymous request (HTTP ${me.status}).` });
  } catch (err: any) { if (err?.code === 'TARGET_NOT_ALLOWED') throw err;
    checks.push({ id: 'PROBE-DHIS2-1', title: 'DHIS2 API is reachable', severity: 'medium', status: 'fail', detail: `Request failed: ${err?.message}` }); }
}

async function offlineChecks(url: string, root: SafeResponse, checks: AgentCheck[], get: (u: string, o?: SafeFetchOptions) => Promise<SafeResponse>) {
  const html = /html/i.test(h(root, 'content-type')) ? root.body : '';
  if (!html) {
    checks.push({ id: 'PROBE-OFF-1', title: 'Offline and low-bandwidth readiness', status: 'skip', severity: 'info', detail: 'The address did not return an HTML page, so web-app offline checks were skipped.' });
    return;
  }
  const hasManifest = /<link[^>]+rel=["']manifest["']/i.test(html);
  let hasSw = /serviceWorker\s*\.\s*register/i.test(html);
  if (!hasSw) for (const p of ['/sw.js', '/service-worker.js']) {
    try { const r = await get(new URL(p, url).toString()); if (r.status === 200 && /javascript/i.test(h(r, 'content-type'))) { hasSw = true; break; } }
    catch (err: any) { if (err?.code === 'TARGET_NOT_ALLOWED') throw err; }
  }
  checks.push({ id: 'PROBE-OFF-1', title: 'Installable web app manifest', severity: 'medium', status: hasManifest ? 'pass' : 'warn',
    detail: hasManifest ? 'A web app manifest is linked.' : 'No web app manifest found, so the app cannot be installed on a phone.' });
  checks.push({ id: 'PROBE-OFF-2', title: 'Service worker for offline use', severity: 'medium', status: hasSw ? 'pass' : 'warn',
    detail: hasSw ? 'A service worker is registered or served.' : 'No service worker found. Health workers in low-connectivity areas cannot use the app offline.' });
  checks.push({ id: 'PROBE-OFF-3', title: 'Mobile viewport configured', severity: 'low', status: /<meta[^>]+name=["']viewport["']/i.test(html) ? 'pass' : 'warn',
    detail: /<meta[^>]+name=["']viewport["']/i.test(html) ? 'Viewport meta tag present.' : 'No viewport meta tag; the page may render badly on phones.' });
  try {
    const head = await get(url, { method: 'HEAD', headers: { 'accept-encoding': 'gzip, br' } });
    const enc = h(head, 'content-encoding');
    checks.push({ id: 'PROBE-OFF-4', title: 'Responses are compressed (low bandwidth)', severity: 'low', status: /gzip|br|deflate|zstd/.test(enc) ? 'pass' : 'warn',
      detail: enc ? `Content-Encoding: ${enc}.` : 'No compression. Pages are larger than necessary on slow mobile networks.' });
    checks.push({ id: 'PROBE-OFF-5', title: 'Caching headers set', severity: 'low', status: h(head, 'cache-control') || h(head, 'etag') ? 'pass' : 'warn',
      detail: h(head, 'cache-control') || h(head, 'etag') ? 'Cache-Control or ETag present.' : 'No Cache-Control or ETag, so every visit re-downloads the page.' });
  } catch (err: any) { if (err?.code === 'TARGET_NOT_ALLOWED') throw err; }
}
