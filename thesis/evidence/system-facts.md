# JWB3 (JWB Core) System Facts Evidence Base

This document contains precise, empirical facts extracted directly from the JWB3 (JWB Core) repository source code, documentation, configuration files, and test execution runs.

---

## 1. System Identity and Purpose
- **Fact:** JWB Core is a web-based static analysis and readiness platform designed to scan digital health software repositories and assess code-level readiness signals across interoperability, security, privacy, operational readiness, and health standards.
- **Evidence:** [`README.md:L1-L5`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/README.md#L1-L5)
- **Confidence:** Stated in code/documentation

- **Fact:** JWB Core explicitly presents static readiness indicators and explicitly disclaims providing regulatory certification, security audits, legal advice, or guaranteed app-store approval.
- **Evidence:** [`README.md:L5`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/README.md#L5), [`devops/docs/af-hit-score-framework.md:L74-L78`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/docs/af-hit-score-framework.md#L74-L78)
- **Confidence:** Stated in code/documentation

---

## 2. Technical Stack and Architecture
- **Fact:** The system is implemented as a full-stack TypeScript application using Node.js (v20/v22 runtime), Express v5.2.1 for backend API routes, Mongoose v9.7.1 / MongoDB for data persistence, and React v18.3.1 with Vite v6.4.3 for the frontend interface.
- **Evidence:** [`package.json:L6-L104`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/package.json#L6-L104), [`README.md:L20-L24`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/README.md#L20-L24)
- **Confidence:** Stated in code

- **Fact:** Static code analysis is performed using Babel AST parser libraries (`@babel/parser` v8.0.4 and `@babel/traverse` v8.0.4) to inspect JavaScript, TypeScript, and JSON files without executing user code.
- **Evidence:** [`package.json:L16-L17`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/package.json#L16-L17), [`backend/scanner/ast/parser.ts:L1-L20`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/scanner/ast/parser.ts#L1-L20)
- **Confidence:** Stated in code

---

## 3. Scanner Pipeline and Engine Suite
- **Fact:** The scanner orchestration pipeline in `backend/scanner/index.ts` processes repositories via four stages: (1) cloning or resolving source repository (`cloner.ts`), (2) recursive file walking (`fileWalker.ts`), (3) executing 10 specialized static analysis engines, and (4) optional AI-assisted deep scan synthesis (`aiAnalyzer.ts`).
- **Evidence:** [`backend/scanner/index.ts:L51-L175`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/scanner/index.ts#L51-L175)
- **Confidence:** Stated in code

- **Fact:** The scanner comprises 10 specialized engines:
  1. `d1Engine.ts`: Interoperability & FHIR R4 compliance (5 criteria, 10 pts max)
  2. `whoSmartEngine.ts`: WHO SMART Guidelines D2 (4 criteria, 8 pts max)
  3. `sharedServicesEngine.ts`: OpenHIE & National Health ID integration D3 (3 criteria, 6 pts max)
  4. `d4Engine.ts`: Security & Privacy D4 (5 criteria, 10 pts max)
  5. `africaReadinessEngine.ts`: Africa Operational Readiness D5 (5 criteria, 10 pts max)
  6. `appStoreEngine.ts`: Apple App Store & Google Play Store compliance pack
  7. `governanceEngine.ts`: Repository governance and open-source hygiene
  8. `hipaaComplianceEngine.ts`: HIPAA Security & Privacy safeguards
  9. `osvEngine.ts`: Open Source Vulnerabilities (OSV) database lookup
  10. `openFdaEngine.ts`: OpenFDA drug and medical device terminology checks
  11. `fhirTerminologyEngine.ts`: FHIR CodeSystem/ValueSet binding evaluation
- **Evidence:** [`backend/scanner/index.ts:L3-L13`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/scanner/index.ts#L3-L13), [`devops/docs/af-hit-score-framework.md:L5-L52`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/docs/af-hit-score-framework.md#L5-L52)
- **Confidence:** Stated in code

---

## 4. Scoring Mechanics and AI Integration
- **Fact:** The AF-HIT SCORE evaluates digital health software across 22 criteria grouped into 5 core domains with a maximum total of 44 points. All numeric scores are computed 100% deterministically by rule-based static AST engines.
- **Evidence:** [`devops/docs/af-hit-score-framework.md:L5-L60`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/docs/af-hit-score-framework.md#L5-L60)
- **Confidence:** Stated in code

- **Fact:** AI integration (Groq `llama-3.3-70b-versatile` or Hugging Face) is strictly optional. It is used exclusively to generate human-readable explanations and remediation recommendations for failing/low-scoring criteria. AI calls do NOT modify numeric scores or certification levels.
- **Evidence:** [`devops/docs/af-hit-score-framework.md:L61-L73`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/docs/af-hit-score-framework.md#L61-L73), [`devops/ai-services/aiAnalyzer.ts:L4`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/ai-services/aiAnalyzer.ts#L4), [`backend/scanner/index.ts:L168-L173`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/scanner/index.ts#L168-L173)
- **Confidence:** Stated in code

- **Fact:** Certification thresholds are classified into four tiers: Gold (Overall Score >= 90%), Silver (70% - 89%), Bronze (50% - 69%), and Fail (< 50%).
- **Evidence:** [`backend/scanner/index.ts:L182-L186`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/scanner/index.ts#L182-L186)
- **Confidence:** Stated in code

---

## 5. Input and Output Specifications
- **Fact:** System inputs include GitHub repository URLs or local directory paths (local directory scans are disabled in production for security). Outputs generated include structured JSON (`ScanResult`), downloadable PDF compliance reports (`jspdf`), and FHIR QuestionnaireResponse JSON representations.
- **Evidence:** [`backend/scanner/index.ts:L57-L59`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/scanner/index.ts#L57-L59), [`backend/routes/evaluations.ts:L90-L120`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/routes/evaluations.ts#L90-L120)
- **Confidence:** Stated in code

---

## 6. Containerization and Infrastructure
- **Fact:** Local infrastructure is configured via Docker Compose (`docker-compose.yml`), containerizing backend Node.js API, MongoDB instance, and Nginx web server (`nginx.conf`).
- **Evidence:** [`docker-compose.yml:L1-L60`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/docker-compose.yml#L1-L60), [`dockerfile:L1-L30`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/dockerfile#L1-L30)
- **Confidence:** Stated in code

---

## 7. Observed Test Execution Results
- **Fact:** Test suite command `npm test` (`tsx devops/tests/run-all-tests.ts`) was executed on 2026-10-08T06:41:15Z. Execution completed with exit code 0.
- **Result Details:**
  1. AST Parser Unit Tests (`test-ast-scanner.ts`): Passed.
  2. 16-Repo Deterministic Golden Benchmark Corpus (`benchmark.test.ts`): 68 / 68 checks passed, confirming 100% bit-exact score reproducibility across synthetic test fixtures.
  3. Worker Queue & Concurrency Validation (`test-worker-queue.ts`): 10 / 10 checks passed under multi-job background execution.
- **Evidence:** Empirical execution of `npm test`, [`devops/tests/run-all-tests.ts:L32-L54`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/tests/run-all-tests.ts#L32-L54)
- **Confidence:** Stated in code (empirically observed)

---

## 8. Known Scope Boundaries & Limitations
- **Fact:** Static repository analysis cannot verify non-code configurations, including Google Play developer organization account status (APP-7), off-repository regulatory clearance certificates (APP-8), runtime environment variables/secrets, server-side TLS termination, or external API token management. These are surfaced as "Unable to verify" or "Advisory" items.
- **Evidence:** [`devops/docs/AGENTS.md:L1-L40`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/docs/AGENTS.md#L1-L40)
- **Confidence:** Stated in code

- **Fact:** The 16-repo benchmark included in the repository is a synthetic regression testing suite designed for determinism and regression checks; it is not an independent real-world precision/recall or clinical validity study.
- **Evidence:** [`devops/docs/af-hit-score-framework.md:L74-L78`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/docs/af-hit-score-framework.md#L74-L78), [`README.md:L89`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/README.md#L89)
- **Confidence:** Stated in code

---

## 9. Independent Assessor Audit System & Inter-Rater Reliability
- **Fact:** JWB Core implements an Independent Assessor Review and Audit architecture to operationalize SPEC CPU2017 benchmark principles (Stallings 2019, Section 2.6 & 2.7). It enables third-party clinical or security auditors to review automated scan results, verify criteria, record adjustments, and measure inter-rater reliability.
- **Evidence:** [`backend/models/AssessmentReview.ts`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/models/AssessmentReview.ts), [`backend/routes/assessmentReviews.ts`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/routes/assessmentReviews.ts), [`frontend/src/components/shared/IndependentAssessorModal.tsx`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/frontend/src/components/shared/IndependentAssessorModal.tsx)
- **Confidence:** Stated in code

- **Fact:** An explicit `assessor` user role is supported alongside `admin` and `user`, guarded by `requireAssessorOrAdmin` middleware on mutation endpoints (`POST /api/reviews/:evaluationId`).
- **Evidence:** [`backend/models/User.ts:L36`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/models/User.ts#L36), [`backend/middleware/auth.ts`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/backend/middleware/auth.ts)
- **Confidence:** Stated in code

- **Fact:** The system deterministically computes inter-rater agreement rate as $\frac{N_{\text{matching}}}{N_{\text{total}}} \times 100\%$ and provides cross-evaluation aggregate statistics via `GET /api/reviews/stats/agreement`. Unit and contract tests in `test-assessment-reviews.ts` validate 14 / 14 checks.
- **Evidence:** [`devops/tests/test-assessment-reviews.ts`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/tests/test-assessment-reviews.ts), [`devops/tests/run-all-tests.ts`](file:///c:/Users/kojob/OneDrive/Documents/GitHub/JWB3/devops/tests/run-all-tests.ts)
- **Confidence:** Stated in code (empirically observed)

