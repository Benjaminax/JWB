/**
 * Safe outbound HTTP for agents that probe URLs supplied by users.
 *
 * Why this exists: a server that fetches user-supplied URLs can be turned into a tool for reaching
 * things only the server can reach (cloud metadata at 169.254.169.254, Redis, MongoDB, admin panels).
 * This is called Server-Side Request Forgery (SSRF). Defences, all applied here:
 *   1. Only http/https, no credentials in the URL, a small port allow-list.
 *   2. The IP address is checked at CONNECT time (custom DNS lookup), so a hostname that resolves to a
 *      public address during validation and a private one when connecting (DNS rebinding) is still blocked.
 *   3. IP-literal hosts (which skip DNS) are checked before connecting.
 *   4. Every redirect hop is validated again; redirects are limited.
 *   5. Hard timeout and response size cap.
 */
import dns from 'dns';
import http from 'http';
import https from 'https';
import net from 'net';

export class TargetNotAllowedError extends Error {
  code = 'TARGET_NOT_ALLOWED';
  constructor(message: string) {
    super(message);
    this.name = 'TargetNotAllowedError';
  }
}

// ── IP classification ───────────────────────────────────────────────────────

const blocked4 = new net.BlockList();
for (const [net4, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as Array<[string, number]>) blocked4.addSubnet(net4, prefix, 'ipv4');

const blocked6 = new net.BlockList();
for (const [net6, prefix] of [
  ['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['2001:db8::', 32],
  ['100::', 64], ['64:ff9b::', 96], ['2002::', 16],
] as Array<[string, number]>) blocked6.addSubnet(net6, prefix, 'ipv6');

/** Expand an IPv6 string into 8 16-bit groups. Returns null if it is not valid IPv6. */
function ipv6Groups(ip: string): number[] | null {
  let s = ip.toLowerCase().split('%')[0];
  if (!net.isIPv6(s)) return null;
  // embedded dotted IPv4 (e.g. ::ffff:127.0.0.1) -> two hex groups
  const m = s.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (m) {
    const o = m[2].split('.').map(Number);
    s = `${m[1]}${((o[0] << 8) | o[1]).toString(16)}:${((o[2] << 8) | o[3]).toString(16)}`;
  }
  const [head, tail] = s.split('::');
  const h = head ? head.split(':') : [];
  const t = tail !== undefined ? (tail ? tail.split(':') : []) : [];
  const missing = 8 - h.length - t.length;
  const groups = tail !== undefined ? [...h, ...Array(Math.max(missing, 0)).fill('0'), ...t] : h;
  if (groups.length !== 8) return null;
  return groups.map((g) => parseInt(g || '0', 16));
}

/** True if the address must never be contacted on behalf of a user. Unknown formats are blocked. */
export function isBlockedIp(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '');
  if (net.isIPv4(clean)) return blocked4.check(clean, 'ipv4');
  const g = ipv6Groups(clean);
  if (!g) return true;
  // First 96 bits zero (IPv4-compatible) or ::ffff:a.b.c.d (IPv4-mapped): judge by the embedded IPv4.
  const zero80 = g.slice(0, 5).every((x) => x === 0);
  if (zero80 && (g[5] === 0xffff || g[5] === 0)) {
    const v4 = `${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`;
    return blocked4.check(v4, 'ipv4');
  }
  return blocked6.check(clean, 'ipv6');
}

// ── URL validation ──────────────────────────────────────────────────────────

const DEFAULT_PORTS = [80, 443, 8080, 8443];

function allowedPorts(): number[] {
  const extra = (process.env.AGENTS_ALLOWED_PORTS || '')
    .split(',').map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n > 0 && n < 65536);
  return [...DEFAULT_PORTS, ...extra];
}

export function parseTarget(raw: unknown, allowPrivate = false): URL {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 2048) throw new TargetNotAllowedError('A valid URL is required');
  let url: URL;
  try { url = new URL(raw.trim()); } catch { throw new TargetNotAllowedError('That is not a valid URL'); }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new TargetNotAllowedError('Only http and https URLs can be probed');
  if (url.username || url.password) throw new TargetNotAllowedError('URLs with embedded credentials are not allowed');
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host) throw new TargetNotAllowedError('The URL has no host');
  if (!allowPrivate) {
    const port = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
    if (!allowedPorts().includes(port)) throw new TargetNotAllowedError(`Port ${port} is not allowed`);
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
      throw new TargetNotAllowedError('Local and internal hostnames are not allowed');
    }
    if ((net.isIP(host) || host.includes(':')) && isBlockedIp(host)) {
      throw new TargetNotAllowedError('That address is private or reserved and cannot be probed');
    }
  }
  return url;
}

// ── Fetch ───────────────────────────────────────────────────────────────────

export interface SafeFetchOptions {
  method?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  /** Development/testing only: allow loopback and private addresses. Never enable in production. */
  allowPrivate?: boolean;
}

export interface SafeResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
  url: string;
  redirects: string[];
  truncated: boolean;
}

function requestOnce(url: URL, opts: Required<Omit<SafeFetchOptions, 'maxRedirects'>>): Promise<Omit<SafeResponse, 'redirects'>> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === 'https:' ? https : http;
    const lookup = (hostname: string, options: any, cb: any) => {
      dns.lookup(hostname, { ...options, all: true }, (err, addrs: any) => {
        if (err) return cb(err);
        const ok = (addrs as dns.LookupAddress[]).filter((a) => opts.allowPrivate || !isBlockedIp(a.address));
        if (ok.length === 0) return cb(new TargetNotAllowedError('The host resolves to a private or reserved address'));
        return options?.all ? cb(null, ok) : cb(null, ok[0].address, ok[0].family);
      });
    };

    const req = lib.request(url, { method: opts.method, headers: opts.headers, lookup, agent: false } as any, (res) => {
      const chunks: Buffer[] = [];
      let size = 0;
      let truncated = false;
      res.on('data', (c: Buffer) => {
        size += c.length;
        if (size > opts.maxBytes) {
          truncated = true;
          chunks.push(c.subarray(0, Math.max(0, c.length - (size - opts.maxBytes))));
          res.destroy();
        } else chunks.push(c);
      });
      const done = () => resolve({
        status: res.statusCode || 0, headers: res.headers as any, url: url.toString(),
        body: Buffer.concat(chunks).toString('utf8'), truncated,
      });
      res.on('end', done);
      res.on('close', done); // after destroy() on oversize bodies
      res.on('error', () => done());
    });
    const timer = setTimeout(() => req.destroy(new Error('Request timed out')), opts.timeoutMs);
    req.on('error', (err: any) => { clearTimeout(timer); reject(err); });
    req.on('close', () => clearTimeout(timer));
    req.end();
  });
}

export async function safeFetch(rawUrl: string, options: SafeFetchOptions = {}): Promise<SafeResponse> {
  const allowPrivate = options.allowPrivate === true;
  const opts = {
    method: options.method || 'GET',
    headers: { 'user-agent': 'JWB-CORE-Probe/1.0 (compliance scan)', accept: '*/*', 'accept-encoding': 'identity', ...(options.headers || {}) },
    timeoutMs: options.timeoutMs ?? 8000,
    maxBytes: options.maxBytes ?? 256 * 1024,
    allowPrivate,
  };
  const maxRedirects = options.maxRedirects ?? 3;
  const redirects: string[] = [];
  let url = parseTarget(rawUrl, allowPrivate);

  for (let hop = 0; ; hop++) {
    let res: Omit<SafeResponse, 'redirects'>;
    try {
      res = await requestOnce(url, opts);
    } catch (err: any) {
      if (err?.code === 'TARGET_NOT_ALLOWED' || err instanceof TargetNotAllowedError) throw err;
      throw new Error(err?.code === 'ENOTFOUND' ? 'Host not found' : err?.code === 'ECONNREFUSED' ? 'Connection refused' : err?.message || 'Request failed');
    }
    const loc = res.headers.location;
    if ([301, 302, 303, 307, 308].includes(res.status) && typeof loc === 'string') {
      if (hop >= maxRedirects) throw new Error('Too many redirects');
      redirects.push(url.toString());
      url = parseTarget(new URL(loc, url).toString(), allowPrivate); // every hop is validated again
      continue;
    }
    return { ...res, redirects };
  }
}
