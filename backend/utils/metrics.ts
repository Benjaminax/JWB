/**
 * Prometheus-format metrics, no extra dependency.
 * Exposed at GET /metrics, protected by METRICS_TOKEN (Authorization: Bearer <token>).
 * If METRICS_TOKEN is not set the endpoint does not exist, so nothing leaks by default.
 */
import crypto from 'crypto';
import mongoose from 'mongoose';
import type { Request, Response } from 'express';
import { scanQueue } from '../scanner/worker/scanQueue.js';
import { getAiStatus } from '../../devops/ai-services/llm.js';

const started = Date.now();
const httpTotals = new Map<string, number>();
const latency = { buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10], counts: new Array(9).fill(0), sum: 0, total: 0 };

/** Express middleware: counts requests by status class and records latency. Skips /metrics itself. */
export function metricsMiddleware(req: Request, res: Response, next: () => void) {
  if (req.path === '/metrics') return next();
  const t0 = process.hrtime.bigint();
  res.on('finish', () => {
    const sec = Number(process.hrtime.bigint() - t0) / 1e9;
    const key = `${req.method}|${Math.floor(res.statusCode / 100)}xx`;
    httpTotals.set(key, (httpTotals.get(key) || 0) + 1);
    latency.sum += sec; latency.total++;
    let i = latency.buckets.findIndex((b) => sec <= b); if (i === -1) i = latency.buckets.length;
    latency.counts[i]++;
  });
  next();
}

const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');

export function renderMetrics(): string {
  const q = scanQueue.getMetrics();
  const lines: string[] = [];
  const m = (name: string, help: string, type: 'gauge' | 'counter', value: number | string, labels = '') => {
    lines.push(`# HELP ${name} ${help}`, `# TYPE ${name} ${type}`, `${name}${labels} ${value}`);
  };
  m('jwb_uptime_seconds', 'Process uptime', 'gauge', Math.round((Date.now() - started) / 1000));
  m('jwb_database_up', '1 when MongoDB is connected', 'gauge', mongoose.connection.readyState === 1 ? 1 : 0);
  m('jwb_scans_active', 'Scans running now', 'gauge', q.active);
  m('jwb_scans_queued', 'Scans waiting for a worker', 'gauge', q.queued);
  m('jwb_scans_enqueued_total', 'Scans submitted since start', 'counter', q.enqueued);
  m('jwb_scans_completed_total', 'Scans completed since start', 'counter', q.completed);
  m('jwb_scans_failed_total', 'Scans failed since start', 'counter', q.failed);
  m('jwb_scans_timed_out_total', 'Scans that hit the time limit', 'counter', q.timedOut);
  m('jwb_scan_duration_p50_seconds', 'Median scan duration (last 200)', 'gauge', (q.duration.p50Ms / 1000).toFixed(3));
  m('jwb_scan_duration_p95_seconds', '95th percentile scan duration (last 200)', 'gauge', (q.duration.p95Ms / 1000).toFixed(3));
  lines.push('# HELP jwb_http_requests_total HTTP requests', '# TYPE jwb_http_requests_total counter');
  for (const [k, v] of httpTotals) { const [method, cls] = k.split('|'); lines.push(`jwb_http_requests_total{method="${esc(method)}",status="${cls}"} ${v}`); }
  lines.push('# HELP jwb_http_request_duration_seconds HTTP latency', '# TYPE jwb_http_request_duration_seconds histogram');
  let cum = 0;
  latency.buckets.forEach((b, i) => { cum += latency.counts[i]; lines.push(`jwb_http_request_duration_seconds_bucket{le="${b}"} ${cum}`); });
  cum += latency.counts[latency.buckets.length];
  lines.push(`jwb_http_request_duration_seconds_bucket{le="+Inf"} ${cum}`, `jwb_http_request_duration_seconds_sum ${latency.sum.toFixed(4)}`, `jwb_http_request_duration_seconds_count ${latency.total}`);
  lines.push('# HELP jwb_ai_provider_up 1 when the AI provider circuit is closed', '# TYPE jwb_ai_provider_up gauge');
  for (const p of getAiStatus().providers) lines.push(`jwb_ai_provider_up{provider="${esc(p.id)}",model="${esc(p.model)}"} ${p.healthy ? 1 : 0}`);
  return lines.join('\n') + '\n';
}

function tokenOk(header: string | undefined, token: string): boolean {
  const given = (header || '').replace(/^Bearer\s+/i, '');
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(token).digest();
  return crypto.timingSafeEqual(a, b);
}

export function metricsHandler(req: Request, res: Response) {
  const token = process.env.METRICS_TOKEN;
  if (!token || token.length < 16) return res.status(404).json({ error: 'NOT_FOUND', message: 'Not found' });
  if (!tokenOk(req.headers.authorization, token)) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid metrics token' });
  res.type('text/plain; version=0.0.4').send(renderMetrics());
}
