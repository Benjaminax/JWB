# AGENTS.md

Instructions for AI coding agents (and humans) working in this repository.

## What this project is
JWB CORE: a static-analysis compliance scanner for health apps (HIPAA / FHIR / app-store readiness).
React + Vite frontend, Express + TypeScript backend (run with `tsx`), MongoDB, optional Redis.
Scan results are indicators, not certification. Do not change copy or scoring in a way that implies otherwise
(see `devops/docs/AGENTS.md` for scope boundaries).

## Commands (run from the repo root)
| Task | Command |
|---|---|
| Install (use this, never `npm install`, so the lockfile is respected) | `npm ci` |
| Backend typecheck | `npm run typecheck:backend` |
| Tests (scanner AST, benchmark corpus, worker queue, AI, agents, metrics) | `npm test` |
| Frontend production build | `npm run build` |
| **Everything CI runs** | `npm run check` |
| Time a full scan against the 10-minute target | `npm run measure:scan -- <folder>` |
| Dev (API + web, hot reload) | `npm run dev:all` |
| Run API like production | `npm start` |
| Full stack in containers | `cp backend/.env.example backend/.env` then `docker compose up --build` |

Node 22 (see `.nvmrc`); CI also tests Node 20. Package manager is **npm** (ignore `devops/pnpm-workspace.yaml`).

## Definition of done
1. `npm run check` passes.
2. New env vars are added to `backend/.env.example`.
3. Behaviour/endpoint/deploy changes are reflected in `devops/deployment-guide.md` or the README.
4. PR uses `.github/PULL_REQUEST_TEMPLATE.md`; CI (`ci.yml`, `security.yml`, `docker.yml`) is green.

## Layout
- `backend/index.ts`: server bootstrap, middleware, `/health` (liveness), `/ready` (readiness), graceful shutdown
- `backend/routes/`: HTTP routes; `backend/middleware/auth.ts`: `authenticateToken`, `requireAdmin`
- `backend/scanner/`: clone, walk, static engines, scan queue (`worker/scanQueue.ts`)
- `backend/utils/`: logger (JSON to stdout in production), backup, cache, security, websocket
- `devops/ai-services/`: the AI assistant, imported by the backend (copied into the backend image)
  - `ai.route.ts` routes (`/api/ai/chat`, `/chat/stream`, `/evaluate`, `/status`): auth, validation, rate limits
  - `llm.ts` provider client (Claude, Grok, OpenAI, Groq, custom): retries, failover, circuit breaker, streaming
  - `prompts.ts` system prompt and context builder; `workspace.ts` safe repo retrieval; `safety.ts` redaction and fencing
  - `aiAnalyzer.ts` deterministic scoring; the model only improves explanations
- `backend/agents/`: live agents (`probe.ts` endpoint probe, `fhirValidator.ts`), `ssrf.ts` safe outbound fetch (always use `safeFetch` for user-supplied URLs); routes in `backend/routes/agents.ts`
- `backend/utils/metrics.ts`: Prometheus `/metrics` (needs `METRICS_TOKEN`)
- `devops/tests/`: test runner (`run-all-tests.ts`); `devops/tsconfig.json`: backend tsconfig
- `frontend/src/`: React app; `.github/workflows/`: CI

## Rules
- Never commit secrets, `.env` files, `backups/`, `scans/`, `logs/`, or real patient/PHI data. Use fakes in tests.
- Any route that mutates data or touches backups/users must use `authenticateToken` **and** `requireAdmin` where it is admin-only.
- Never build shell commands from user or env input. Use `execFile` with an argument array.
- Log with `logger` (not `console.log`); never log tokens, passwords or cookies (the logger redacts common keys, don't rely on it).
- Do not hand-edit `package-lock.json`; change `package.json` and run `npm install` once, then commit both.
- Keep changes small and focused; do not reformat unrelated files.
- Do not weaken the startup secret checks in `backend/index.ts` or CORS/CSRF/rate-limit settings to make something work locally.

## AI assistant rules
- Never hard-code scores, findings or compliance claims in prompts or fallback text. Facts come from the request's scan data only.
- Anything from a repository or scan goes through `redactSecrets` and `fenceUntrusted` before it reaches a model.
- Workspace files are read only through `resolveWorkspace` (user's own scan directory). Never accept a path from the client without it.
- Model names live in env vars (`*_MODEL`), not in code. Add new providers in `llm.ts` `getProviders()`.
- When the model is unavailable, return an honest error. Do not generate canned answers.
- `npm test` includes `devops/tests/test-ai-services.ts`; add a test there for any AI behaviour change.

## Known gaps (don't pretend these are solved)
- Frontend has no passing typecheck yet; `npm run build` is the only frontend gate.
- Scans run in the API process with a soft 90s timeout (the work is not cancelled); job state is in memory, so
  the API is single-instance until the queue moves to Redis or a separate worker.
- Clone targets are untrusted repositories. Keep the container non-root, read-only, resource-limited.
