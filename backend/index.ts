import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// ─── Sentry MUST be initialised before any other imports so that
//     OpenTelemetry auto-instrumentation can patch express, http, etc.
//     Using the v8+ API: expressIntegration + setupExpressErrorHandler.
import * as Sentry from '@sentry/node';
import { logger } from './utils/logger.js';

if (process.env.SENTRY_DSN) {
  // H6 Fix: tracesSampleRate set to 0.05 (5%) in production by default (or configured
  // via SENTRY_TRACES_SAMPLE_RATE env var) instead of hardcoded 1.0 (100%).
  // 100% trace sampling in production causes severe performance degradation and high Sentry billing costs.
  const sampleRate = process.env.SENTRY_TRACES_SAMPLE_RATE
    ? parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE)
    : process.env.NODE_ENV === 'production' ? 0.05 : 1.0;

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: sampleRate,
    // expressIntegration wires up request/tracing automatically via OTel
    integrations: [Sentry.expressIntegration()],
  });
  logger.info(`[Sentry] Initialised (sample rate ${sampleRate})`);
}

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { createServer, type Server } from 'http';
import mongoose from 'mongoose';
import { initDb } from './db.js';
import { cacheService } from './utils/cache.js';
import { backupService } from './utils/backup.js';
import { webSocketService } from './utils/websocket.js';
import { IPSecurity, securityHeaders, validateRequest, sessionSecurity } from './utils/security.js';
import { clearAllClonedScans } from './scanner/cloner.js';
import { createRedisRateLimitStore } from './utils/redisRateLimitStore.js';
import { scanQueue } from './scanner/worker/scanQueue.js';

// ─── Route modules ─────────────────────────────────────────────────────────
import authRoutes from './routes/auth.js';
import blogRoutes from './routes/blog.js';
import adminRoutes from './routes/admin.js';
import newsletterRoutes from './routes/newsletter.js';
import notificationRoutes from './routes/notifications.js';
import { aiRouter as aiRoutes } from '../devops/ai-services/index.js';
import evaluationRoutes from './routes/evaluations.js';
import fhirRoutes from './routes/fhir.js';
import agentsRoutes from './routes/agents.js';
import { metricsHandler, metricsMiddleware } from './utils/metrics.js';
import githubRoutes from './routes/github.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Behind nginx / a load balancer / Cloudflare, req.ip is the proxy's IP unless this is set.
// Without it every user shares one rate-limit bucket. Opt in explicitly (see .env.example).
if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

let isShuttingDown = false;
let httpServer: Server | undefined;

// ─── Insecure-default secret detection ────────────────────────────────────
const INSECURE_JWT_DEFAULTS = ['jwb-core-super-secret-key-2026', 'jwb-core-refresh-secret-2026', 'dev-only-csrf-secret-do-not-use-in-prod'];
const validateRequiredSecrets = () => {
  const requiredSecrets = {
    JWT_SECRET: process.env.JWT_SECRET,
    REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET,
    CSRF_SECRET: process.env.CSRF_SECRET,
  };

  const invalidSecrets = Object.entries(requiredSecrets).filter(([, value]) =>
    !value || value.trim().length < 32 || INSECURE_JWT_DEFAULTS.includes(value.trim())
  );

  if (invalidSecrets.length > 0) {
    const names = invalidSecrets.map(([name]) => name).join(', ');
    const message = `[SECURITY] Refusing startup: set strong, unique secrets of at least 32 characters for ${names}.`;
    if (process.env.NODE_ENV === 'production') {
      console.error(message);
      process.exit(1);
    }
    console.warn(`${message} Falling back to local development is not allowed for secure deployments.`);
  }
};

validateRequiredSecrets();

const JUDGE0_BASE_URL = process.env.JUDGE0_BASE_URL || 'https://ce.judge0.com';
const JUDGE0_RAPIDAPI_KEY = process.env.JUDGE0_RAPIDAPI_KEY;
const JUDGE0_RAPIDAPI_HOST = process.env.JUDGE0_RAPIDAPI_HOST || 'judge0-ce.p.rapidapi.com';
const JUDGE0_LANGUAGE_IDS: Record<string, number> = {
  // Common aliases normalized to lowercase keys — this is a helpful local cache.
  typescript: 74,
  ts: 74,
  javascript: 63,
  js: 63,
  python: 71,
  py: 71,
  java: 62,
  go: 60,
  golang: 60,
  rust: 73,
  rs: 73,
  php: 68,
  ruby: 72,
  rb: 72,
  cpp: 54,
  'c++': 54,
  c: 50,
  // csharp and cs often used; keep unmapped here if unknown — will fall back to query Judge0
  csharp: 0,
  cs: 0,
  kotlin: 0,
  swift: 0,
};

// Helper: resolve a language string to a Judge0 numeric language_id.
async function resolveJudge0LanguageId(language: string | number | undefined): Promise<number | null> {
  if (!language) return null;
  // If caller provided a numeric id, accept it
  if (typeof language === 'number' && Number.isInteger(language)) return language;
  const langKey = String(language).trim().toLowerCase();
  // If numeric string
  if (/^\d+$/.test(langKey)) return parseInt(langKey, 10);

  // Check local cache first
  const idFromMap = JUDGE0_LANGUAGE_IDS[langKey];
  if (typeof idFromMap === 'number' && idFromMap > 0) return idFromMap;

  // Fall back to querying Judge0's /languages endpoint to find a matching language by name or aliases
  try {
    const url = `${JUDGE0_BASE_URL.replace(/\/$/, '')}/languages`;
    const resp = await fetch(url);
    if (!resp.ok) {
      console.warn('[Judge0] /languages endpoint returned', resp.status);
      return null;
    }
    const languages = (await resp.json()) as Array<{ id: number; name: string }>;
    // languages is an array of { id, name, ... }
    const normalized = langKey.replace('#', 'sharp').replace(/\+/g, 'plus');
    // Try to find by name or alias case-insensitive
    for (const lang of languages) {
      if (!lang || !lang.name) continue;
      const name = String(lang.name).toLowerCase();
      if (name === langKey || name.includes(normalized) || normalized.includes(name)) {
        // update cache for future
        try { JUDGE0_LANGUAGE_IDS[langKey] = Number(lang.id); } catch {}
        return Number(lang.id);
      }
    }
    // No match
    return null;
  } catch (err) {
    console.warn('[Judge0] Failed to fetch languages list:', err);
    return null;
  }
}


// ─── Health / root ─────────────────────────────────────────────────────────
app.get('/', (_req, res) => {
  res.json({ status: 'ok', message: 'JWB CORE API Server', version: '1.0.0', timestamp: new Date().toISOString() });
});

// Liveness: "is the process up?" Never touches dependencies, so a DB blip does not restart the pod.
app.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    uptime: Math.round(process.uptime()),
    cache: cacheService.isCacheAvailable() ? 'available' : 'unavailable',
    timestamp: new Date().toISOString(),
  });
});

// Readiness: "should I receive traffic?" 503 while the DB is down or the server is draining.
app.get('/ready', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  const ready = dbReady && !isShuttingDown;
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'not_ready',
    checks: { database: dbReady ? 'up' : 'down', shuttingDown: isShuttingDown },
    scans: scanQueue.getStats(),
    timestamp: new Date().toISOString(),
  });
});

// ─── Security middleware ───────────────────────────────────────────────────
app.use(helmet());
app.use(metricsMiddleware);
app.get('/metrics', metricsHandler);
// CORS: allow dev origins and any production origins from env
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()) : []),
];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('CORS origin not allowed'));
  },
  credentials: true,
}));

// Note: Sentry request/tracing instrumentation is automatic via
// expressIntegration() registered in Sentry.init() at the top of this file.
// No manual requestHandler/tracingHandler middleware is needed in v8+.

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

const ipSecurity = new IPSecurity();
app.use(ipSecurity.middleware());
app.use(securityHeaders);
app.use(validateRequest);
app.use(sessionSecurity);

// ─── CSRF protection (signed-cookie double-submit pattern) ────────────────
//
// Design rationale:
//   • No server-side state — works correctly across multiple processes,
//     behind NAT (where req.ip would be shared), and without express-session.
//   • A random token is signed with CSRF_SECRET using HMAC-SHA256 and sent
//     in an HttpOnly cookie (csrf_token).  The same raw token is also returned
//     in JSON so the frontend can echo it in the X-CSRF-Token request header.
//   • On mutating requests (POST/PUT/PATCH/DELETE) the validateCsrfToken
//     middleware re-derives the HMAC from the header value and compares it
//     in constant time against the cookie — forged tokens will fail because
//     the attacker cannot read the HttpOnly cookie from a cross-origin page.
//
// Setup: add CSRF_SECRET to your .env (generate once with:
//   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

const CSRF_SECRET = (() => {
  const secret = process.env.CSRF_SECRET;
  if (!secret || secret.trim().length < 32 || INSECURE_JWT_DEFAULTS.includes(secret.trim())) {
    throw new Error('[SECURITY] CSRF_SECRET must be set to a unique value of at least 32 characters.');
  }
  return secret;
})();

/** Derive HMAC-SHA256 signature for a raw token. */
function signCsrfToken(rawToken: string): string {
  return crypto.createHmac('sha256', CSRF_SECRET).update(rawToken).digest('hex');
}

/**
 * GET /api/csrf-token
 * Issues a fresh CSRF token pair:
 *   - Cookie:  csrf_token=<signed>   (HttpOnly, SameSite=Strict)
 *   - Body:    { csrfToken: <raw> }  — frontend stores this and echoes as X-CSRF-Token
 */
app.get('/api/csrf-token', (_req: any, res: any) => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const signedToken = signCsrfToken(rawToken);

  res.cookie('csrf_token', signedToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 1000, // 1 hour
    path: '/',
  });

  res.json({ csrfToken: rawToken });
});

/**
 * Middleware: validate CSRF token on all state-mutating requests.
 *
 * The frontend must send the raw token (received from /api/csrf-token)
 * in the X-CSRF-Token header. This middleware re-signs it and compares
 * against the HttpOnly cookie in constant time.
 *
 * Apply selectively to routes that need CSRF protection, e.g.:
 *   app.use('/api/evaluations', validateCsrfToken, evaluationRoutes);
 */
export function validateCsrfToken(req: any, res: any, next: any): void {
  // Skip safe HTTP methods
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const headerToken: string | undefined = req.headers['x-csrf-token'] as string | undefined;
  const cookieToken: string | undefined = req.cookies?.csrf_token;

  if (!headerToken || !cookieToken) {
    logger.warn(`[CSRF] Missing token — method=${req.method} path=${req.path} ip=${req.ip}`);
    res.status(403).json({ error: 'CSRF_VALIDATION_FAILED', message: 'CSRF token missing.' });
    return;
  }

  // Re-derive expected signature from the header's raw token
  const expectedSignature = signCsrfToken(headerToken);

  // Constant-time comparison to prevent timing attacks
  let mismatch = false;
  try {
    mismatch = !crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'hex'),
      Buffer.from(cookieToken, 'hex'),
    );
  } catch {
    // Buffer lengths differ — definite mismatch
    mismatch = true;
  }

  if (mismatch) {
    logger.warn(`[CSRF] Token mismatch — method=${req.method} path=${req.path} ip=${req.ip}`);
    res.status(403).json({ error: 'CSRF_VALIDATION_FAILED', message: 'CSRF token invalid.' });
    return;
  }

  next();
}

app.post('/api/ide/execute', async (req: any, res: any) => {
  const { sourceCode, language, stdin = '' } = req.body ?? {};

  if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
    return res.status(400).json({ ok: false, message: 'A non-empty sourceCode is required.' });
  }

  // Resolve language id (supports numeric ids, known aliases, or dynamic Judge0 lookup)
  let languageId = null;
  try {
    languageId = await resolveJudge0LanguageId(language);
  } catch (err) {
    logger.warn('[IDE] Failed to resolve language id:', err);
  }

  if (!languageId) {
    return res.status(400).json({ ok: false, message: `Unsupported or unknown language for execution: ${language || 'unknown'}. Use the /api/ide/languages endpoint to list supported languages.` });
  }

  try {
    const judge0Response = await fetch(`${JUDGE0_BASE_URL.replace(/\/$/, '')}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(JUDGE0_RAPIDAPI_KEY ? { 'X-RapidAPI-Key': JUDGE0_RAPIDAPI_KEY, 'X-RapidAPI-Host': JUDGE0_RAPIDAPI_HOST } : {}),
      },
      body: JSON.stringify({
        source_code: sourceCode,
        language_id: languageId,
        stdin,
      }),
    });

    const result: any = await judge0Response.json().catch(() => ({}));

    if (!judge0Response.ok) {
      return res.status(judge0Response.status).json({
        ok: false,
        message: result?.message || 'Judge0 execution failed.',
        details: result,
      });
    }

    const output = [result.stdout, result.stderr, result.compile_output].filter(Boolean).join('\n').trim();

    return res.json({
      ok: true,
      status: result?.status?.description || 'Finished',
      output,
      stdout: result.stdout || '',
      stderr: result.stderr || '',
      compileOutput: result.compile_output || '',
      time: result.time || null,
      memory: result.memory || null,
    });
  } catch (error: any) {
    logger.error(`Judge0 execution failed: ${error?.message || error}`);
    return res.status(502).json({ ok: false, message: 'Unable to reach the Judge0 execution service.', details: error?.message || error });
  }
});

// Endpoint: GET /api/ide/languages — returns known language aliases and attempts to query Judge0 for additional languages
app.get('/api/ide/languages', async (_req, res) => {
  try {
    // Start with local cache
    const local = Object.keys(JUDGE0_LANGUAGE_IDS).map(k => ({ key: k, id: JUDGE0_LANGUAGE_IDS[k] }));
    // Try to enrich by querying Judge0
    let judge0List: any[] = [];
    try {
      const resp = await fetch(`${JUDGE0_BASE_URL.replace(/\/$/, '')}/languages`);
      if (resp.ok) judge0List = (await resp.json()) as any[];
    } catch (err) {
      // ignore
    }

    return res.json({ local, judge0Count: judge0List.length, judge0Preview: judge0List.slice(0, 40) });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || String(err) });
  }
});

// ─── Request logger ────────────────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => logger.logRequest(req, res, Date.now() - start));
  next();
});

// ─── Global rate limiter ───────────────────────────────────────────────────
app.use(rateLimit({
  store: createRedisRateLimitStore('rl:global:'),
  windowMs: 15 * 60 * 1000,
  max: 200, // tightened from 500
  message: { error: 'TOO_MANY_REQUESTS', message: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health', // don't rate-limit health checks
}));

// ─── Route mounting ────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/fhir', fhirRoutes);
app.use('/api/agents', agentsRoutes);
app.use('/api/github', githubRoutes);
// Push notification sub-routes are also handled inside notificationRoutes under /api/notifications/push/*
// For backwards compatibility the /api/push/* prefix is also mounted:
app.use('/api/push', notificationRoutes);

// ─── Sentry error handler (must be after all routes) ──────────────────────
// setupExpressErrorHandler is the correct v8+ replacement for
// the removed Sentry.Handlers.errorHandler() middleware.
if (process.env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
  logger.info('[Sentry] Error handler registered');
}

// ─── Server startup & Process Shutdown Cleanup ─────────────────────────────
const SHUTDOWN_TIMEOUT_MS = parseInt(process.env.SHUTDOWN_TIMEOUT_MS || '25000', 10);

const handleShutdown = async (signal: string) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info(`[Shutdown] Received ${signal}. Draining...`);

  // Hard deadline so a stuck connection can never block a deploy forever.
  const force = setTimeout(() => {
    logger.error('[Shutdown] Timed out, forcing exit');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  force.unref();

  try {
    backupService.stop();
    scanQueue.stopAccepting();

    // 1. Stop accepting new connections (readiness already returns 503).
    const closed = new Promise<void>((resolve) => (httpServer ? httpServer.close(() => resolve()) : resolve()));
    httpServer?.closeIdleConnections?.();

    // 2. Let in-flight scans finish before deleting their working files.
    while (scanQueue.getStats().active > 0) {
      await new Promise((r) => setTimeout(r, 250));
    }

    await webSocketService.close();
    httpServer?.closeAllConnections?.();
    await closed;

    // 3. Now it is safe to clean up and disconnect dependencies.
    await clearAllClonedScans().catch((err) => logger.warn('[Shutdown] Failed to clear scan files', { err }));
    await cacheService.disconnect().catch(() => undefined);
    await mongoose.connection.close().catch(() => undefined);

    logger.info('[Shutdown] Clean exit');
    process.exit(0);
  } catch (err) {
    logger.error('[Shutdown] Error during shutdown', { err });
    process.exit(1);
  }
};

process.on('SIGINT', () => void handleShutdown('SIGINT'));
process.on('SIGTERM', () => void handleShutdown('SIGTERM'));
process.on('SIGBREAK', () => void handleShutdown('SIGBREAK'));

process.on('unhandledRejection', (reason) => {
  logger.error('[Process] Unhandled promise rejection', { reason });
});
process.on('uncaughtException', (err) => {
  logger.error('[Process] Uncaught exception, exiting', { err });
  if (process.env.SENTRY_DSN) {
    Sentry.flush(2000).finally(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

const startServer = async () => {
  console.log('Starting server initialization...');
  await initDb();
  console.log('Database initialization complete');

  // Clear lingering scan files on startup to ensure clean state
  await clearAllClonedScans().catch((err) => console.warn('Failed initial scan cleanup:', err));

  await cacheService.connect();
  console.log('Cache service initialization complete');
  if (!cacheService.isCacheAvailable()) {
    console.log('⚠️  Running without Redis cache — performance may be reduced');
  }

  if (process.env.ENABLE_AUTO_BACKUP === 'true') {
    console.log('Scheduling automatic backups...');
    backupService.scheduleBackups(24).catch(err => console.warn('Failed to schedule backups:', err));
  }

  console.log('Creating HTTP server...');
  const server = createServer(app);
  httpServer = server;

  console.log('Initializing WebSocket service...');
  try {
    webSocketService.initialize(server);
    console.log('WebSocket service initialized');
  } catch (err) {
    console.warn('Failed to initialize WebSocket service:', err);
  }

  server.listen(PORT, () => {
    // Slow-loris protection and sane keep-alive behind load balancers
    server.headersTimeout = 65_000;
    server.keepAliveTimeout = 61_000;
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`WebSocket server running on ws://localhost:${PORT}/ws`);
  });
};

startServer().catch((err) => {
  // Exit non-zero so Docker / the orchestrator restarts us, instead of idling as a dead process.
  logger.error('[Startup] Fatal error, exiting', { err });
  process.exit(1);
});
