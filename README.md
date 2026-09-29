# JWB3 Health App Scanner

JWB3 is a web-based static analysis prototype for digital-health repositories. It inspects source files with AST-assisted heuristics and reports evidence across FHIR/interoperability, WHO SMART Guidelines, shared services, security/privacy, and operational readiness.

**A scan is not a certification, security audit, legal opinion, or guarantee of store approval.** Static indicators cannot prove runtime behavior, data-flow coverage, account settings, or regulatory authorization. See [devops/docs/AGENTS.md](devops/docs/AGENTS.md) for known scope boundaries and [devops/docs/af-hit-score-framework.md](devops/docs/af-hit-score-framework.md) for criteria and scoring notes.

## Requirements

- Node.js 20 or 22
- npm
- MongoDB for account, evaluation, and saved-result features
- Git on the backend host for GitHub repository clones

Redis, OAuth providers, email delivery, and Firebase Test Lab are optional integrations. Configure each only when using that feature.

## Local Development

```bash
npm ci
npm run dev:all
```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:3001`. Configure the backend in `backend/.env`; the MongoDB default is `mongodb://localhost:27017/JWB-CORE`. OAuth setup and optional Firebase Test Lab settings are in [devops/docs/OAUTH_SETUP.md](devops/docs/OAUTH_SETUP.md).

Set unique random values for `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, and `CSRF_SECRET`. Production startup rejects missing or weak values. Never commit secrets or paste them into issue trackers.

## Checks

```bash
npm run typecheck:backend
npm test
npm run build
```

The backend typecheck covers `backend/` only. The Vite production build transpiles the frontend; strict frontend typechecking is not yet clean. The scanner tests include AST unit checks and a synthetic benchmark corpus; the corpus is a regression aid, not independent real-world accuracy validation.

## Current Limits

- Repository scans use deterministic static heuristics; findings and scores require human review.
- The mobile upload path can submit Android APKs to Firebase Test Lab when explicitly enabled and configured. It does not build binaries from source.
- A standalone IPA is not executed; Firebase iOS testing requires an XCTest runner bundle.
- Store publishing, live ASO keyword/competitor data, and generated store screenshot artwork are not connected.
- Deployment history is empty until a real deployment provider is integrated.

Do not use real patient data in test repositories, screenshots, or sample runs.