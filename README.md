# JWB CORE

JWB CORE is a web-based static analysis and readiness platform for digital health software. Connect a source repository or provide an app artifact to review code-level signals across interoperability, security, privacy, operational readiness, and related health standards.

> **Important:** Scores and findings are static readiness indicators, not certification, a security audit, legal advice, proof of regulatory compliance, or a guarantee of app-store approval. Results need review by qualified people. See [known scope boundaries](devops/docs/AGENTS.md) and the [AF-HIT SCORE criteria](devops/docs/af-hit-score-framework.md).

## Features

- **Repository analysis:** Scan GitHub repositories and surface findings with file-level evidence.
- **Health-specific criteria:** Evaluate FHIR and interoperability, WHO SMART Guidelines, shared services, security and privacy, and Africa operational readiness.
- **Additional readiness checks:** Review HIPAA and app-store readiness indicators.
- **CI/CD & Developer Workflow:** GitHub Action PR Bot automatically evaluates pull requests, enforces compliance gates, and posts interactive reports with one-click links to the dashboard.
- **Scores and reports:** Explore criterion-level results, scan history, PDF reports, and FHIR QuestionnaireResponse output.
- **Build and review workflows:** Organize compliance and screenshot QA tasks in the dashboard.
- **Optional integrations:** Connect OAuth, email, Redis, AI explanation services, or Firebase Test Lab when needed.

The 22 AF-HIT SCORE criteria use deterministic rules. Optional AI services can improve explanations and remediation suggestions, but do not change numeric scores.

## Getting started

### Requirements

- Node.js 20 or 22
- npm
- MongoDB for accounts, evaluations, and saved results
- Git for cloning repositories to scan

Redis, OAuth providers, email services, AI APIs, and Firebase Test Lab are optional integrations.

### 1. Clone the repository

```bash
git clone https://github.com/Benjaminax/JWB.git
cd JWB
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create `backend/.env` from the example file.

```bash
cp backend/.env.example backend/.env
```

In Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

Set `MONGODB_URI` to your MongoDB connection string. Replace `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, and `CSRF_SECRET` with separate, unique random values of at least 32 characters. For example, run this command separately for each secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Never commit `.env` files or share secrets. OAuth, email, Redis, AI, GitHub token, and Firebase Test Lab settings are only needed for their corresponding integrations. See [OAuth and Firebase setup](devops/docs/OAUTH_SETUP.md).

### 4. Run the application

Start MongoDB, then run both the frontend and backend:

```bash
npm run dev:all
```

The frontend is available at `http://localhost:5173`; the API runs at `http://localhost:3001`. The API health check is `http://localhost:3001/health`.

To run either process separately:

```bash
npm run dev:frontend
npm run dev:server
```

### 5. Build for production

```bash
npm run build
npm run typecheck:backend
npm test
```

`npm run build` creates the frontend production bundle. The backend typecheck covers `backend/`. Tests include AST checks and a synthetic benchmark corpus; they are regression checks, not an independent study of scanner accuracy.

## API endpoints (if applicable)

Evaluation endpoints require authentication. A typical evaluation flow is:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/evaluations` | Create an evaluation for a GitHub repository |
| `POST` | `/api/evaluations/:id/run` | Start the scan |
| `GET` | `/api/evaluations/:id/result` | Retrieve completed results |
| `GET` | `/api/evaluations/:id/report` | Download a PDF report |
| `GET` | `/api/evaluations/:id/fhir` | Retrieve results as a FHIR QuestionnaireResponse |
| `GET` | `/health` | Check API health |

Create an evaluation with a JSON body:

```json
{
	"githubUrl": "https://github.com/owner/repository"
}
```

Other API groups include `/api/auth`, `/api/github`, `/api/fhir`, `/api/ai`, `/api/blog`, and `/api/notifications`.

## Dependencies

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, and Radix UI
- **Backend:** Node.js, TypeScript, and Express
- **Persistence:** MongoDB with Mongoose
- **Optional services:** Redis, OAuth, email delivery, Sentry, AI APIs, and Firebase Test Lab

## Project Structure

```text
JWB/
├── backend/                 # Express API, scanner, engines, models, and utilities
├── devops/
│   ├── ai-services/         # AI explanation services
│   ├── docs/                # Setup, scoring, and scope documentation
│   └── tests/               # Scanner tests and fixtures
├── frontend/
│   ├── screenshot/          # Product screenshots shown below
│   └── src/                 # React application
├── docker-compose.yml       # Local container stack
├── dockerfile               # Container build stages
└── package.json             # Root development and verification scripts
```

## Screenshots

### Product pages

<p align="center"><img src="frontend/screenshot/Screenshot%202026-10-04%20102237.png" alt="JWB CORE product homepage" width="900"></p>
<p align="center"><em>JWB CORE homepage</em></p>

<p align="center"><img src="frontend/screenshot/Screenshot%202026-10-04%20102304.png" alt="JWB CORE explanation of the evaluation process" width="900"></p>
<p align="center"><em>How evaluations work</em></p>

### Scanner dashboard

<p align="center"><img src="frontend/screenshot/Screenshot%202026-10-04%20101926.png" alt="Readiness overview with score, recent runs, and language breakdown" width="900"></p>
<p align="center"><em>Readiness overview</em></p>

<p align="center"><img src="frontend/screenshot/Screenshot%202026-10-04%20102123.png" alt="Readiness domains and repository findings" width="900"></p>
<p align="center"><em>Domain scores and findings</em></p>

<p align="center"><img src="frontend/screenshot/Screenshot%202026-10-04%20102138.png" alt="Engine score, detected issues, and readiness details" width="900"></p>
<p align="center"><em>Engine results</em></p>

<p align="center"><img src="frontend/screenshot/Screenshot%202026-10-04%20101939.png" alt="Evaluation history with scores and certification levels" width="900"></p>
<p align="center"><em>Evaluation history</em></p>

<p align="center"><img src="frontend/screenshot/Screenshot%202026-10-04%20102153.png" alt="Task center with compliance scan and screenshot QA workflows" width="900"></p>
<p align="center"><em>Task center</em></p>

<p align="center"><img src="frontend/screenshot/Screenshot%202026-10-04%20102205.png" alt="Screenshot QA workspace for reviewing app screenshots" width="900"></p>
<p align="center"><em>Screenshot QA workspace</em></p>

## Scope and Safety

- Scans use static analysis and deterministic heuristics; they cannot establish runtime behavior, complete data-flow coverage, deployed configuration, or regulatory authorization.
- The benchmark corpus is synthetic and does not demonstrate real-world precision or recall.
- Android APK runtime testing is available through Firebase Test Lab when configured; the scanner does not build app binaries from source. iOS testing requires an XCTest runner bundle.
- Store publishing, live ASO keyword and competitor data, generated store screenshot artwork, and deployment-provider history are not connected.
- Never use real patient data in repositories, screenshots, or sample runs.

In God We Trust