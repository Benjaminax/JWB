export type CheckStatus = 'pass' | 'fail' | 'warn' | 'skip';
export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface AgentCheck {
  id: string;
  title: string;
  status: CheckStatus;
  severity: Severity;
  detail: string;
  evidence?: string[];
}

export interface AgentResult {
  agent: string;
  status: 'completed' | 'failed' | 'timeout';
  startedAt: string;
  durationMs: number;
  /** pass = 1 point, warn = 0.5, fail = 0, skip is not counted. null when nothing could be scored. */
  score: number | null;
  summary: { passed: number; failed: number; warnings: number; skipped: number };
  checks: AgentCheck[];
  error?: string;
}

export function scoreChecks(checks: AgentCheck[]): { score: number | null; summary: AgentResult['summary'] } {
  const summary = { passed: 0, failed: 0, warnings: 0, skipped: 0 };
  let points = 0;
  let counted = 0;
  for (const c of checks) {
    if (c.status === 'skip') { summary.skipped++; continue; }
    counted++;
    if (c.status === 'pass') { summary.passed++; points += 1; }
    else if (c.status === 'warn') { summary.warnings++; points += 0.5; }
    else summary.failed++;
  }
  return { score: counted ? Math.round((points / counted) * 100) : null, summary };
}
