# Deployment Guide

## Pipeline overview
| Workflow | Trigger | What it does |
|---|---|---|
| `ci.yml` | push / PR to `main`, `develop` | `npm ci`, backend typecheck, tests, frontend build on Node 20 and 22 |
| `security.yml` | push / PR / weekly | `npm audit` (prod deps block on high), CodeQL, dependency review on PRs |
| `docker.yml` | PR (build only), push to `main`, tags `v*` | builds `backend` and `frontend` images; pushes to `ghcr.io/<owner>/<repo>-backend` and `-frontend` |

CodeQL and dependency review are free for public repositories; private repositories need GitHub Advanced Security.

## One-time GitHub settings (Settings > Branches / Security)
For a three-person team, enforce the process instead of relying on memory:
1. Branch protection on `main`: require a PR, 1 approval, and the checks `Typecheck, test, build (Node 22.x)`, `Typecheck, test, build (Node 20.x)`, `npm audit`, `CodeQL`. Block force pushes.
2. Enable Dependabot alerts, secret scanning and push protection.
3. Add the production secrets as environment secrets (Settings > Environments > `production`, with required reviewers).

## Run locally with Docker
```bash
cp backend/.env.example backend/.env
# set JWT_SECRET, REFRESH_TOKEN_SECRET, CSRF_SECRET (32+ chars each):
#   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
docker compose up --build
```
- Web: http://localhost:8080, API: http://localhost:3001
- Liveness `GET /health`, readiness `GET /ready` (503 while the DB is down or the server is draining)
- Over plain HTTP set `NODE_ENV=development` (`NODE_ENV=development docker compose up`) if secure-only cookies block login.
- `VITE_API_URL` is baked into the frontend image at build time; rebuild when it changes.

## Run without Docker
```bash
npm ci
npm run build          # frontend to frontend/dist
npm start              # backend, production-style (no file watcher)
```
Serve `frontend/dist` from any static host / reverse proxy. Do not use `npm run dev:server` in production.

## Environment variables
Backend: see `backend/.env.example` (single source of truth). Required in production: `MONGODB_URI`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `CSRF_SECRET` (the server refuses to start with weak or default values), `ALLOWED_ORIGINS`.
Set `TRUST_PROXY=true` when running behind nginx / a load balancer / Cloudflare, otherwise all users share one rate-limit bucket.
Frontend: `VITE_API_URL`.

## Operations
**Shutdown / deploys.** On SIGTERM the API: reports not-ready, stops accepting connections, stops starting new scans, waits for running scans (up to `SHUTDOWN_TIMEOUT_MS`, default 25s), closes WebSockets, then closes Redis and MongoDB. Keep the platform's stop grace period larger than that value.

**Logs.** JSON lines on stdout/stderr in production (`LOG_FORMAT=json`), with common secret fields redacted. Let the platform collect them. Set `LOG_LEVEL` to change verbosity. File logging is opt-in (`LOG_TO_FILE=true`).

**Backups.** Admin-only endpoints: `POST /api/admin/backup/create`, `GET /api/admin/backup/list`, `POST /api/admin/backup/restore` (body: `{ "backupFile": "<name from list>", "confirm": "RESTORE" }`; destructive). Automatic daily backups: `ENABLE_AUTO_BACKUP=true`.
- `mongodump` is used when installed (`.archive.gz`); otherwise a built-in export of every collection (`.ndjson.gz`).
- The `backups` volume lives next to the app. Copy it off-host (object storage or managed Mongo snapshots); otherwise losing the host loses the backups.
- Test a restore on a scratch database at least once. An untested backup is not a backup.
- Backups made by the old code (`backup-*.json`, `.zip`, `.tar.gz`) are not restorable with the new service. Keep them separately or re-create.

**Security of scanning.** The scanner clones untrusted repositories. The compose file runs the backend non-root, read-only, with all capabilities dropped and CPU/memory limits. Keep those on any other platform and restrict outbound network to GitHub where possible.

## AI assistant
Set at least one provider key in `backend/.env` (see the AI section of `.env.example`): `ANTHROPIC_API_KEY`, `XAI_API_KEY` (Grok), `OPENAI_API_KEY`, `GROQ_API_KEY`, or any OpenAI-compatible server via `LLM_BASE_URL` + `LLM_MODEL`. Providers are tried in `AI_PROVIDER_ORDER`; if one fails, the next answers. Model names are env vars, so check they exist on your account.
- `GET /api/ai/status` (logged in) lists configured providers and whether each is healthy.
- All AI routes require login (`AI_REQUIRE_AUTH`). Per-user rate limit `AI_RATE_LIMIT_PER_MIN`, concurrency `AI_MAX_CONCURRENT`.
- Behind nginx, proxy `/api/ai/chat/stream` with buffering off (`proxy_buffering off;`); the API also sends `X-Accel-Buffering: no`.
- Data governance: code excerpts and scan findings are sent to the chosen provider after secrets and SSNs are redacted. Redaction is a safety net, not a guarantee. For real patient data use a provider under a BAA, or set `ENABLE_EXTERNAL_LLMS=false`.

## Rollback
Images are tagged by branch, git SHA and version tag. Roll back by redeploying the previous SHA tag. Database changes are not automatically reversible; restore from a backup if a deploy migrated data.
