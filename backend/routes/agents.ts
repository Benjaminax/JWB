import { Router, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { authenticateToken } from '../middleware/auth.js';
import { getUserScanBaseDir } from '../scanner/cloner.js';
import { resolveWorkspace } from '../../devops/ai-services/workspace.js';
import { logger } from '../utils/logger.js';
import { AGENTS, runAgent, TargetNotAllowedError } from '../agents/index.js';
import { parseTarget } from '../agents/ssrf.js';
import { runEndpointProbe } from '../agents/probe.js';
import { findFhirResources, runFhirValidator, validateResource } from '../agents/fhirValidator.js';

const router = Router();

// Development only: lets you probe your own localhost deployment. Can never be switched on in production.
const allowPrivate = () => process.env.AGENTS_ALLOW_PRIVATE_TARGETS === 'true' && process.env.NODE_ENV !== 'production';

// Per-user limit: agents make outbound requests and read files, so keep them modest.
const hits = new Map<string, number[]>();
const busy = new Map<string, number>();
function limit(req: any, res: Response, next: NextFunction) {
  const key = String(req.user?.id || req.ip);
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => t > now - 60_000);
  const max = Number(process.env.AGENTS_RATE_LIMIT_PER_MIN) || 10;
  if (recent.length >= max || (busy.get(key) || 0) >= 2) {
    return res.status(429).json({ error: 'RATE_LIMITED', message: 'Too many agent runs. Please wait a moment.' });
  }
  recent.push(now); hits.set(key, recent);
  next();
}
async function exclusive<T>(req: any, fn: () => Promise<T>): Promise<T> {
  const key = String(req.user?.id || req.ip);
  busy.set(key, (busy.get(key) || 0) + 1);
  try { return await fn(); } finally {
    const n = (busy.get(key) || 1) - 1; if (n <= 0) busy.delete(key); else busy.set(key, n);
  }
}

router.get('/', authenticateToken, (_req, res) => {
  res.json({ agents: AGENTS, hapiConfigured: !!process.env.HAPI_FHIR_BASE_URL });
});

const probeSchema = z.object({ url: z.string().max(2048), profile: z.enum(['web', 'fhir', 'dhis2']).default('web') });

router.post('/probe', authenticateToken, limit, async (req: any, res) => {
  const parsed = probeSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'A url and a valid profile (web, fhir, dhis2) are required' });
  try {
    parseTarget(parsed.data.url, allowPrivate()); // fail fast with a clear message before doing any work
    const result = await exclusive(req, () => runAgent('endpoint-probe',
      () => runEndpointProbe(parsed.data.url, parsed.data.profile, { allowPrivate: allowPrivate() })));
    logger.info('[Agents] endpoint-probe', { userId: req.user?.id, profile: parsed.data.profile, status: result.status, score: result.score });
    return res.json(result);
  } catch (err: any) {
    if (err instanceof TargetNotAllowedError || err?.code === 'TARGET_NOT_ALLOWED') {
      return res.status(400).json({ error: 'TARGET_NOT_ALLOWED', message: err.message });
    }
    logger.logError(err, { context: 'agents/probe' });
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'The probe could not be run' });
  }
});

const fhirSchema = z.object({
  workspacePath: z.string().max(4096).optional(),
  resource: z.record(z.string(), z.any()).optional(),
  engine: z.enum(['builtin', 'hapi', 'both']).optional(),
}).refine((v) => !!v.workspacePath !== !!v.resource, { message: 'Provide exactly one of workspacePath or resource' });

router.post('/fhir-validate', authenticateToken, limit, async (req: any, res) => {
  const parsed = fhirSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid request' });
  const { workspacePath, resource, engine } = parsed.data;
  try {
    let found: Array<{ file: string; resource: any }> = []; let filesScanned: number | undefined;
    if (workspacePath) {
      const ws = await resolveWorkspace(getUserScanBaseDir(String(req.user.id)), workspacePath);
      if (!ws) return res.status(400).json({ error: 'WORKSPACE_NOT_FOUND', message: 'That workspace is not one of your scanned repositories' });
      const r = await findFhirResources(ws); found = r.resources; filesScanned = r.filesScanned;
    } else if (resource) {
      found = [{ file: '(request body)', resource }];
    }
    const result = await exclusive(req, () => runAgent('fhir-validator',
      () => runFhirValidator({ found, filesScanned, engine, hapiBaseUrl: process.env.HAPI_FHIR_BASE_URL || undefined })));
    logger.info('[Agents] fhir-validator', { userId: req.user?.id, resources: found.length, status: result.status, score: result.score });
    // Inline mode also returns the individual issues, which is handy for editors.
    return res.json(resource ? { ...result, issues: validateResource(resource) } : result);
  } catch (err) {
    logger.logError(err, { context: 'agents/fhir-validate' });
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'The validator could not be run' });
  }
});

export default router;
