# Deployment Guide

## Pipeline overview
| Workflow | Trigger | What it does |
|---|---|---|
| `ci.yml` | push / PR to `main`, `develop` | `npm ci`, backend typecheck, tests, frontend build on Node 20 and 22 |
| `security.yml` | push / PR / weekly | `npm audit` (prod deps block on high), CodeQL, dependency review on PRs |
| `ci.yml` job `compose-smoke` | after `check` passes | starts the real stack (`docker compose up`), checks `/health`, `/ready` (database up), frontend `/healthz`, and that `/metrics` is protected |
| `deploy.yml` | manual, or tag `v*` | verifies (typecheck, tests, audit), then deploys the API to Fly.io through the protected `production` environment |
| `uptime.yml` | every 15 min | checks `/health` and `/ready` on production; a failed run emails you |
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

**Bearer HIPAA & Privacy Analysis.** The scanner integrates with Bearer (`https://github.com/Bearer/bearer`) for static data-flow analysis to detect PHI leaks to loggers, third-party analytics/telemetry sinks, and unencrypted web storage.
- In Docker, Bearer is pre-installed automatically during the container build.
- On host systems, if `bearer` CLI is installed in PATH (or specified via `BEARER_PATH`), it is invoked safely via `execFile`. If not present, the scanner seamlessly falls back to the built-in native AST HIPAA data-flow engine with zero downtime or missing checks.

## AI assistant
Set at least one provider key in `backend/.env` (see the AI section of `.env.example`): `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `XAI_API_KEY` (Grok), `OPENAI_API_KEY`, `GROQ_API_KEY`, or any OpenAI-compatible server via `LLM_BASE_URL` + `LLM_MODEL`. Providers are tried in `AI_PROVIDER_ORDER`; if one fails, the next answers. Model names are env vars, so check they exist on your account.
- `GET /api/ai/status` (logged in) lists configured providers and whether each is healthy.
- All AI routes require login (`AI_REQUIRE_AUTH`). Per-user rate limit `AI_RATE_LIMIT_PER_MIN`, concurrency `AI_MAX_CONCURRENT`.
- Behind nginx, proxy `/api/ai/chat/stream` with buffering off (`proxy_buffering off;`); the API also sends `X-Accel-Buffering: no`.
- Data governance: code excerpts and scan findings are sent to the chosen provider after secrets and SSNs are redacted. Redaction is a safety net, not a guarantee. For real patient data use a provider under a BAA, or set `ENABLE_EXTERNAL_LLMS=false`.

## Deploy to Fly.io (API)
One-time setup, on a computer with `flyctl` installed (https://fly.io/docs/flyctl/install/):
1. `fly auth login`, then `fly apps create <your-app-name>` and put that name in `app = "..."` in `fly.toml`.
2. Set secrets (these never go in git): `fly secrets set MONGODB_URI="..." JWT_SECRET="$(openssl rand -hex 32)" CSRF_SECRET="$(openssl rand -hex 32)" METRICS_TOKEN="$(openssl rand -hex 24)" FRONTEND_URL="https://..." ALLOWED_ORIGINS="https://..."` plus any AI keys. Use a MongoDB Atlas free cluster for `MONGODB_URI`.
3. `fly tokens create deploy` -> save as repository secret `FLY_API_TOKEN` (Settings > Secrets and variables > Actions).
4. Add repository variable `PRODUCTION_API_URL` (for example `https://<your-app-name>.fly.dev`).
5. Settings > Environments > New environment `production` > add yourself and a teammate as required reviewers.
6. Actions > Deploy > Run workflow. After approval it deploys and waits for `/ready` to return 200.
The frontend can go to Netlify/Vercel/Cloudflare Pages (build command `npm run build`, output `frontend/dist`, env `VITE_API_URL=<API URL>`), or use the `frontend` image from `docker.yml`.
Roll back an API deploy with `fly releases` then `fly deploy --image <previous image>`.

## Monitoring
- `GET /health` liveness, `GET /ready` readiness (503 when the database is down or the server is shutting down). `uptime.yml` watches both.
- `GET /metrics` Prometheus format, only when `METRICS_TOKEN` is set: scans active/queued/completed/failed/timed out, scan duration p50/p95, HTTP counts and latency, database up, AI provider health. Scrape with `Authorization: Bearer <token>` (Grafana Cloud free tier or any Prometheus).
- Suggested alerts: `jwb_database_up == 0` for 2 min; `jwb_scan_duration_p95_seconds > 600` (misses the 10-minute target); `jwb_scans_failed_total` rising; `jwb_ai_provider_up == 0` for all providers.
- Measure scan speed on demand: `npm run measure:scan -- <folder>` (fails if slower than `SCAN_TARGET_SECONDS`, default 600).

## Live agents
`GET /api/agents` lists them; both need login and are rate limited (`AGENTS_RATE_LIMIT_PER_MIN`).
- `POST /api/agents/probe` `{ "url": "https://...", "profile": "web" | "fhir" | "dhis2" }` checks HTTPS, security headers, version disclosure, CORS, and for `fhir` the CapabilityStatement, R4, SMART/OAuth and anonymous patient access; offline-readiness checks (manifest, service worker, compression, caching) for D5.
- `POST /api/agents/fhir-validate` `{ "workspacePath": "<scan folder>" }` or `{ "resource": {...} }` validates FHIR R4 resources found in a scanned repo. Set `HAPI_FHIR_BASE_URL` (and `engine: "hapi"`) to also use a HAPI server.
- The probe refuses private, loopback and cloud-metadata addresses (SSRF protection, checked again at connect time and on every redirect). Only probe systems you are allowed to test.

## Developer Workflow & GitHub Actions PR Bot
JWB CORE provides seamless CI/CD compliance scanning for health apps with two integration paths:

### 1. Built-in PR Bot (`.github/workflows/jwb-compliance.yml`)
Runs directly on pull requests inside this repository (or any fork):
- Triggers on pull requests targeting `main` or `develop`.
- Runs `npx tsx backend/cli.ts .` against the workspace.
- Posts a detailed Markdown compliance report directly as a PR comment with domain breakdown (D1–D5), HIPAA findings, App Store readiness, and top file issues.
- Enforces compliance gate: blocks merge if certification level is `Fail`.
- Gives reviewers a direct choice: click **"View Full Report"** to open interactive visualizations in the JWB Dashboard, or click **"Setup Auto-Scan"** to copy the workflow into other repos.

### 2. Reusable Composite Action (`jwb-action/action.yml`)
External health repositories can integrate JWB scanning with 3 lines of YAML in their own `.github/workflows/compliance.yml`:
```yaml
name: Healthcare Compliance
on: [pull_request]
jobs:
  jwb-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Scan with JWB CORE
        uses: Benjaminax/JWB/jwb-action@main
        with:
          gemini-api-key: ${{ secrets.GEMINI_API_KEY }}
          dashboard-url: 'https://jwb-core.app'
```

### CLI Runner (`backend/cli.ts`)
Run scans locally or in bespoke CI runners:
```bash
# Scan current repository
npx tsx backend/cli.ts .

# Scan remote GitHub repo
npx tsx backend/cli.ts https://github.com/owner/repo --token ghp_xxxx --dashboard-url https://jwb-core.app
```
Exit codes: `0` = Pass (Gold/Silver/Bronze), `1` = Fail (Fail certification), `2` = Error (invalid args/crash).

## Rollback
Images are tagged by branch, git SHA and version tag. Roll back by redeploying the previous SHA tag. Database changes are not automatically reversible; restore from a backup if a deploy migrated data.
