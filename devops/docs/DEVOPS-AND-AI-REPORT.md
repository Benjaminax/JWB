# DevOps and AI Assistant: Report and Roadmap

Project: JWB CORE
Last updated: 2026-10-04
Where to put this file: `devops/docs/DEVOPS-AND-AI-REPORT.md`

This document records what was improved in DevOps and in the AI assistant, how well each change has been verified, and what still needs to be done, including parts of the project that were not part of this work.

---

## 1. Summary

| Area | Before | Now |
|---|---|---|
| CI | Workflows lived in `devops/.github/`, so GitHub never ran them | Run from root `.github/` on every push and PR |
| Backups | Any logged-in user could create and restore database backups | Admin-only, confirmation required, path validated, all collections saved |
| Deploy | No Dockerfile, dev-mode watcher as the only start command | Dockerfile, compose stack, `npm start`, health and readiness endpoints |
| AI access | Open to the internet, could read any server folder | Login required, reads only the user's own scan folder |
| AI answers | Hard-coded fake scores, canned fake replies when the model was down | Facts only from real scan data, honest error when unavailable |
| AI models | One provider (Groq), stale model names | Claude, Grok, OpenAI, Groq or any OpenAI-compatible server, with failover |

---

## 2. DevOps: what was improved

### CI/CD and supply chain
- `.github/workflows/ci.yml`: backend typecheck, all tests, frontend build on Node 20 and 22, with run cancellation and timeouts.
- `.github/workflows/security.yml`: `npm audit` (blocks on high severity in production dependencies), CodeQL, dependency review on PRs, weekly schedule.
- `.github/workflows/docker.yml`: builds backend and frontend images, pushes to GHCR from `main` and version tags.
- `.github/dependabot.yml`: weekly updates for npm, GitHub Actions and Docker.
- PR template with a checklist; `.nvmrc`; `npm run check` runs everything CI runs.
- The first real audit run found two genuine vulnerabilities (`dompurify`, `@grpc/grpc-js`). They are fixed with `overrides` in `package.json` plus a regenerated lockfile.

### Containers
- Multi-stage `Dockerfile` with `backend` and `frontend` targets. The backend runs as a non-root user under `tini`, with a health check on `/ready`.
- `docker-compose.yml`: API, web (nginx), MongoDB and Redis. The backend is read-only, drops all capabilities and has CPU and memory limits. The stop grace period is longer than the app's shutdown timeout.

### Backend operations and security
- `/health` (liveness) and `/ready` (readiness: database connected, not shutting down).
- Graceful shutdown: stops taking traffic, finishes running scans, closes WebSockets, Redis and MongoDB, with a hard timeout. A failed startup now exits non-zero so it restarts.
- Backups rewritten: admin-only routes, a `{"confirm": "RESTORE"}` safeguard, restore limited to files the service created (blocks path traversal), no shell commands (credentials stay out of the process list), every collection saved, the newest backup never auto-deleted.
- Logger: JSON to stdout in production, secret-looking fields redacted, errors serialised properly, no blocking writes.
- `TRUST_PROXY` support so rate limiting sees real client IPs behind a proxy.
- `.gitignore` now excludes `backups/`, `scans/`, `logs/` and backup archives.

### Documentation
- `AGENTS.md` (commands, definition of done, rules) so coding agents and new teammates work consistently.
- `devops/README.md` and `devops/deployment-guide.md` rewritten to match reality.

---

## 3. AI assistant: what was improved

### Security and trust
- **Login required** on all `/api/ai/*` routes (`AI_REQUIRE_AUTH`), with per-user rate limits and a concurrency cap.
- **Server-side file access control.** The client names a workspace; the server checks it is inside that user's own scan directory. Symlinks are not followed and `.env`, key and credential files are never read.
- **Secret redaction** before anything goes to a model: API keys, tokens, JWTs, private keys, credentials in URLs and SSNs.
- **Prompt-injection defence:** repository text and scan findings are wrapped as untrusted data, and the system prompt says never to follow instructions found there.
- **No invented compliance results.** The old prompt contained fixed scores that were shown as facts to every user. Now facts come only from scan data in the request. With no data the assistant says a scan is needed. It never calls a project "compliant".

### Quality and reliability
- **Multi-provider client** (`devops/ai-services/llm.ts`): Anthropic (Claude), xAI (Grok), OpenAI, Groq, Hugging Face (only with an explicit model) and any OpenAI-compatible server. Order is set with `AI_PROVIDER_ORDER`; model names are environment variables.
- Timeouts, retries with backoff (honours `Retry-After`), automatic failover to the next provider, and a circuit breaker that skips a provider that keeps failing.
- **Streaming** via `/api/ai/chat/stream` (Server-Sent Events). Failover happens only before the first token, so a user never sees two answers merged.
- **Relevance-ranked repository context** with line numbers, instead of dumping arbitrary files.
- History trimmed to a token budget instead of a fixed message count. Input size limits via schema validation.
- **Honest failures:** when every provider is down the API returns a 503 and the UI shows a clear message. No fake answers.
- The deep-scan analyser (`aiAnalyzer.ts`) uses the same client and redaction. Scoring stays deterministic; the model only improves the explanations.

### Frontend
- New `frontend/src/lib/aiClient.ts`: sends the login token, refreshes it on 401 or 403, streams the reply, handles both `VITE_API_URL` styles.
- The chat panel shows text as it arrives, keeps partial text with a note if the reply is cut off, and no longer calls `localhost:3001` from the user's browser.

### Tests
- `devops/tests/test-ai-services.ts` (44 checks): redaction, workspace escape attempts (`/etc`, `../`, symlinks, another user's folder, NUL bytes), provider failover, circuit breaker, Anthropic and OpenAI-style streaming, login rules, no fake scores in the prompt, honest 503.

---

## 4. Verification status

| Check | Status |
|---|---|
| Backend typecheck | Passed |
| Existing tests (37 + 68 + 10 checks) | Passed |
| New AI tests (44 checks) | Passed |
| Frontend production build | Passed |
| `npm audit` after the override fix | 0 vulnerabilities (needs the fix committed in the repo) |
| Provider calls against real Claude, Grok, OpenAI or Groq APIs | **Not tested.** Only a fake server was used |
| AI chat used in a real browser, logged in, end to end | **Not tested** |
| Docker images built and `docker compose up` run | **Not tested** |
| Backup and restore against a real MongoDB | **Not tested** |
| CodeQL upload | Failing until code scanning is enabled in repo settings |

Do these manual checks before calling this done: log in and use the chat, run `docker compose up --build`, create and restore a backup on a scratch database.

---

## 5. What still needs to be done: DevOps

### Do first (this week)
| Task | Why |
|---|---|
| Commit `package.json` and `package-lock.json` together (audit fix) | CI security job is red until then |
| Enable code scanning in Settings (or set `ENABLE_CODEQL`, see `security.yml`) | CodeQL runs but cannot upload results |
| Turn on branch protection for `main`: require PR, 1 approval, CI and security checks | Enforces the process for a 3-person team |
| Turn on Dependabot alerts, secret scanning and push protection | Free early warning |
| Add a real AI key to `backend/.env` and set a valid `*_MODEL` | The assistant cannot answer without one |
| Run the manual checks in section 4 | Several parts are untested end to end |

### Next (within a month)
| Task | Why |
|---|---|
| Add a compose smoke test to CI (`docker compose up`, then curl `/ready`) | Catches broken images before deploy |
| Pick a deploy target and add a deploy job with a `production` environment and required reviewers | There is no deploy step yet |
| Off-site backups (object storage or managed Mongo snapshots) and a tested restore drill | Backups on the same disk are not disaster recovery |
| Install MongoDB database tools in the backend image, or rely on managed snapshots | The image has no `mongodump`, so the built-in export is used |
| Uptime check on `/ready`, alerts to the team, log collection | Sentry exists, but nobody is paged when the site is down |
| Prometheus-style metrics: scan queue depth, scan duration and failures, AI latency and errors per provider | The data exists in `scanQueue.getStats()` and `getAiStatus()` |
| Move to Node 22 and 24 in the CI matrix | Node 20 is at or near end of life |
| Update workflow actions to current major versions (Dependabot will propose them); later pin to commit SHAs | CI shows Node 20 deprecation warnings; tags can be moved |
| Pin `runs-on` to `ubuntu-24.04` | `ubuntu-latest` moves to Ubuntu 26 on 19 Oct 2026 |

### Later
| Task | Why |
|---|---|
| Image vulnerability scanning (for example Trivy), pinned by commit SHA | Not added yet to avoid an unreviewed third-party action |
| SBOM generation and release notes on version tags (`sbomGenerator.ts` already exists) | Compliance product should ship its own bill of materials |
| Infrastructure as code (Terraform or similar) and a staging environment | Reproducible environments |
| A CHANGELOG and a documented rollback procedure per release | Faster recovery |

---

## 6. What still needs to be done: AI assistant

### Before relying on it
| Task | Why |
|---|---|
| Check each configured model name exists on your account | Defaults (`claude-sonnet-5-5`, `grok-4`, `gpt-4o`) are assumptions |
| Smoke-test each provider with a real key (one chat and one streamed chat) | Only fake servers were used |
| Decide the data policy: which provider may see code, and whether you have a signed agreement (BAA) for real patient data | Redaction is a safety net, not a guarantee. `ENABLE_EXTERNAL_LLMS=false` turns it all off |
| Confirm the chat works for a logged-out visitor as intended | It now needs login by default |

### Make it as good as the best assistants
| Task | Why |
|---|---|
| Build an evaluation set: 30 to 50 real questions with expected facts, scored automatically on every prompt or model change | The only reliable way to compare models and catch regressions |
| Add a Stop button to the chat (the client already supports aborting) | Standard in modern assistants and saves cost |
| Per-user daily token or cost budget, and usage logging by provider | Rate limits control speed, not spend |
| Move the rate limiter and circuit-breaker state to Redis | They are in memory, so they are per instance. Fine for one server, wrong for several |
| Better retrieval: embeddings or a code index instead of keyword scoring | Large repositories will need it |
| Let the assistant use tools: re-run a scan, open a file, show a finding | This is what makes an assistant act rather than only answer |
| Server-side saved conversations (with deletion) | Conversation history currently lives in the browser |
| Prompt versioning, so a prompt change can be reviewed and rolled back like code | Prompts are now in `prompts.ts`; add review rules |
| Thumbs up and down feedback stored with the provider and model used | Needed to improve quality with real data |

### Known limits
- The assistant is only as capable as the model you configure. The work so far improves how the model is used (context, safety, reliability), not the model itself.
- Static analysis finds indicators, not proof of compliance. Keep the "not legal advice" wording.

---

## 7. What still needs to be done: the rest of the project

These come from what was seen while working on DevOps and AI. The scanner engines, most of the frontend and the database models were **not** reviewed in depth, so treat this as a starting list, not a full audit.

### Security
| Finding | Recommended action | Priority |
|---|---|---|
| `POST /api/ide/execute` has no login check in the code that was read. It forwards submitted code to Judge0 using your API key | Require login, add a rate limit and a size cap | High |
| `validateCsrfToken` is defined but not applied to any route, and the frontend never sends a CSRF token. The Knowledge Docs page says CSRF protection covers all state-changing endpoints | Either apply it where cookies authenticate a request (for example the token refresh), or correct the claim. API calls use Bearer tokens, which lowers the risk | Medium |
| The access token is stored in `localStorage` | Keep it in memory and rely on the httpOnly refresh cookie. Reduces damage from any XSS | Medium |
| The scanner clones untrusted repositories inside the API container | Run scans in a separate worker container: non-root, resource limited, outbound network limited to GitHub | High |

### Reliability and scale
| Finding | Recommended action |
|---|---|
| Scans run in the API process. The 90-second timeout does not stop the work | Move scans to a real worker (worker thread or separate process) that can be cancelled |
| Scan job state is held in memory and lost on restart; only one API instance is safe | Store jobs in Redis or MongoDB before running more than one instance |
| `SCAN_DIR` in `.env.example` may be unused, since the cloner appears to use `./scans` | Check and either wire it up or remove it |

### Frontend
| Finding | Recommended action |
|---|---|
| Frontend typecheck does not pass (the README says so). `npm run build` is the only gate | Fix errors gradually, add a frontend typecheck to CI as a ratchet (error count may only go down), then make it required |
| JavaScript bundle is about 11 MB (about 3.4 MB gzipped) | Code-split routes and lazy-load the Monaco editor and PDF libraries |
| `VITE_API_URL` is used both with and without `/api` | Pick one convention. The new AI client handles both |
| `api.ts` refreshes the token only on 401, but the backend returns 403 for an expired token | Refresh on 403 too, as the AI client does |
| No frontend tests were seen | Add component tests for the chat and auth flows |

### Repository hygiene
| Finding | Recommended action |
|---|---|
| Database name differs between docs (`JWB-CORE` and `jwb-core`) | Pick one and fix every document |
| Docs may still describe the old CI file names | Search the docs for `ci-cd.yml`, `compliance-scan.yml` and `dependency-check.yml` |
| Nested `devops/docs/AGENTS.md` is a scope document, but agents treat any `AGENTS.md` as instructions | Rename it, for example `SCOPE_BOUNDARIES.md`, and update links |
| Two people may edit the same files at once | Use `CODEOWNERS` once the three team members' GitHub handles are known |

---

## 8. Configuration reference

AI environment variables (all in `backend/.env.example`):

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | Claude |
| `XAI_API_KEY`, `XAI_MODEL` | Grok |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | OpenAI |
| `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_FALLBACK_MODELS` | Groq |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Any OpenAI-compatible server |
| `AI_PROVIDER_ORDER` | Which provider is tried first |
| `ENABLE_EXTERNAL_LLMS` | `false` sends nothing to third-party models |
| `AI_REQUIRE_AUTH`, `AI_RATE_LIMIT_PER_MIN`, `AI_MAX_CONCURRENT` | Access and limits |
| `AI_TIMEOUT_MS`, `AI_STREAM_IDLE_MS`, `AI_MAX_RETRIES`, `AI_MAX_OUTPUT_TOKENS`, `AI_HISTORY_TOKEN_BUDGET` | Timing and size controls |

Operations variables: `LOG_LEVEL`, `LOG_FORMAT`, `LOG_TO_FILE`, `LOG_DIR`, `SHUTDOWN_TIMEOUT_MS`, `ENABLE_AUTO_BACKUP`, `BACKUP_DIR`, `BACKUP_RETENTION_DAYS`, `TRUST_PROXY`.

Useful endpoints: `GET /health`, `GET /ready`, `GET /api/ai/status` (logged in), `POST /api/ai/chat`, `POST /api/ai/chat/stream`, `POST /api/admin/backup/create|restore`, `GET /api/admin/backup/list` (admin only).
