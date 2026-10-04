# DevOps

Everything needed to build, test, ship and run JWB CORE.

| Concern | Where |
|---|---|
| CI (typecheck, tests, build, Node 20 + 22) | `.github/workflows/ci.yml` |
| Security (npm audit, CodeQL, dependency review) | `.github/workflows/security.yml` |
| Container build and publish (GHCR) | `.github/workflows/docker.yml`, `Dockerfile` |
| Local / single-host stack | `docker-compose.yml` |
| Dependency updates | `.github/dependabot.yml` |
| PR checklist | `.github/PULL_REQUEST_TEMPLATE.md` |
| Agent / contributor instructions | `AGENTS.md` (repo root) |
| Deploy, operate, back up, recover | `devops/deployment-guide.md` |

GitHub only reads workflows and templates from the repository-root `.github/` directory. Do not keep copies under `devops/`.

Run everything CI runs, locally: `npm run check`.
