import { TargetNotAllowedError } from './ssrf.js';
import { scoreChecks, type AgentCheck, type AgentResult } from './types.js';

export { TargetNotAllowedError } from './ssrf.js';
export type { AgentCheck, AgentResult } from './types.js';

export interface AgentInfo { id: string; name: string; description: string; domain: string; input: string }

export const AGENTS: AgentInfo[] = [
  { id: 'fhir-validator', name: 'FHIR Validator', domain: 'D1', input: 'workspacePath (your scanned repo) or one inline resource',
    description: 'Finds FHIR JSON resources in a scanned repository and validates them (built-in R4 structure checks, plus a HAPI/HL7 server when configured).' },
  { id: 'endpoint-probe', name: 'Endpoint Probe', domain: 'D4 / D5', input: 'url and profile (web, fhir or dhis2)',
    description: 'Checks a live app or API from outside: HTTPS, security headers, CORS, FHIR CapabilityStatement, anonymous access to patient data, offline readiness.' },
];

/** Run an agent body with a hard time limit and a uniform result shape. */
export async function runAgent(agent: string, body: () => Promise<AgentCheck[]>, timeoutMs = 45_000): Promise<AgentResult> {
  const started = Date.now();
  const base = { agent, startedAt: new Date(started).toISOString() };
  let timer: NodeJS.Timeout | undefined;
  try {
    const checks = await Promise.race<AgentCheck[]>([
      body(),
      new Promise<AgentCheck[]>((_, reject) => { timer = setTimeout(() => reject(new Error('AGENT_TIMEOUT')), timeoutMs); }),
    ]);
    const { score, summary } = scoreChecks(checks);
    return { ...base, status: 'completed', durationMs: Date.now() - started, score, summary, checks };
  } catch (err: any) {
    if (err instanceof TargetNotAllowedError || err?.code === 'TARGET_NOT_ALLOWED') throw err;
    const timedOut = err?.message === 'AGENT_TIMEOUT';
    return { ...base, status: timedOut ? 'timeout' : 'failed', durationMs: Date.now() - started, score: null,
      summary: { passed: 0, failed: 0, warnings: 0, skipped: 0 }, checks: [],
      error: timedOut ? `The agent did not finish within ${Math.round(timeoutMs / 1000)}s` : 'The agent failed to run' };
  } finally { clearTimeout(timer); }
}
