# Chapter 3 — System Background: JWB3 (JWB Core)
## Literature-Based Technical Background

> **Note to author:** Every system claim in this chapter is cited with `[REPO: path:lines]` traceable to actual code or documentation. Every literature claim is cited as `[CITE: S#]`. No fact is invented. Items requiring your input are marked `[TO SPECIFY]`.

---

## 3.1 Overview of the Technical Context

The development of automated tools for assessing digital health software readiness sits at the intersection of several well-established challenge areas: the absence of consistent evaluation criteria across the mHealth sector [CITE: S1]; persistent security weaknesses in health application development [CITE: S5]; constrained deployment environments in low-resource settings [CITE: S6 — FINDING MISSING]; and regulatory complexity imposed by commercial app-store gatekeepers [CITE: S9 — FINDING MISSING]. This chapter provides the literature-grounded background for understanding the design decisions embodied in the JWB3 (JWB Core) static analysis platform.

---

## 3.2 Security and Privacy in Health Software: Background

Security and privacy are among the most consequential quality dimensions for health applications, given the sensitivity of the patient data they handle. Research has consistently identified the absence of actionable development guidelines as the primary driver of insecurity in mHealth applications: one systematic review found this challenge present in 63% of included studies, with insufficient developer expertise cited in 56% [CITE: S5]. The same review's conceptual framework identifies security testing, stakeholder involvement, and resource adequacy as compounding factors that developers must address simultaneously [CITE: S5].

A systematic mapping of security and privacy mechanisms in mHealth and uHealth systems provides a broader view of the technical measures that have been adopted and studied in practice [CITE: S10 — FINDING MISSING]. Taken together, these bodies of evidence establish that security and privacy cannot be treated as post-hoc concerns, but require integration into design and evaluation from the earliest stages of development [CITE: S5] [CITE: S10 — FINDING MISSING].

JWB3 addresses this through the D4 (Security & Privacy) engine, which evaluates five criteria deterministically against repository evidence: data encryption signals (D4.1), access control and role-based patterns (D4.2), structured audit logging (D4.3), patient consent and data portability signals (D4.4), and vulnerability disclosure policy (D4.5), for a maximum domain score of 10 points [REPO: devops/docs/af-hit-score-framework.md:L32-L40]. Each criterion is accompanied by explicit proxy-limitation disclosures — for example, that static detection of AES-256 patterns cannot verify PHI coverage, key management, or deployed TLS configuration [REPO: devops/docs/af-hit-score-framework.md:L36]. These limitations are consistent with the inherent boundaries identified in the static analysis literature [CITE NEEDED: systematic evidence on static analysis limitations for security properties].

---

## 3.3 App-Store and Platform Constraints: Background

Commercial application stores operated by Apple and Google function simultaneously as distribution channels, developers of competing products, and de facto regulators setting health-app admissibility criteria [CITE: S9 — FINDING MISSING]. The dual role of these operators as both platform gatekeepers and commercial competitors raises accountability concerns that have been the subject of policy analysis [CITE: S9 — FINDING MISSING].

From an engineering perspective, app-store compliance requirements create a category of verifiability challenge that is distinct from code quality. Several requirements — including organisational account registration status, off-repository regulatory clearance documentation, and geographic market-targeting declarations — are submission artefacts managed in developer consoles rather than in source code [REPO: devops/docs/AGENTS.md:L7-L29]. JWB3's `appStoreEngine.ts` addresses this by evaluating 28 checks across Apple App Store and Google Play policies, classifying results as Blocking, Advisory, or Unverifiable, and surfacing explicit scope boundaries to users [REPO: devops/docs/AGENTS.md:L39] [REPO: backend/scanner/engines/appStoreEngine.ts]. The policy citations and effective dates used within the engine are documented in `policyReferences.ts` [REPO: backend/scanner/engines/policyReferences.ts].

---

## 3.4 Standards and Software Lifecycle: Background

International standardisation provides normative reference points for health software quality, though the extent to which any particular tool meets a given standard must be established through dedicated conformance assessment rather than inferred from static analysis results. ISO 82304-2:2021 is a standard relevant to health and wellness app quality and reliability [CITE: S11 — FINDING MISSING; no clause text supplied]. IEC 62304:2006+AMD1:2015 is a standard relevant to software lifecycle processes for medical device software [CITE: S12 — FINDING MISSING; no clause text supplied].

JWB3 does not claim conformance with either standard. Its scoring outputs are described throughout the codebase as static readiness indicators [REPO: README.md:L5] and the documentation explicitly states that passing tests demonstrate expected behaviour on the current synthetic fixtures, not precision, recall, or compliance validity across production health applications [REPO: devops/docs/af-hit-score-framework.md:L75-L77].

The AF-HIT SCORE framework maps its 22 criteria across five domains to the thematic concerns addressed by these standards — interoperability, security, shared services, operational readiness — without asserting that a high score constitutes regulatory compliance or standard conformance [REPO: devops/docs/af-hit-score-framework.md:L56-L72].

---

## 3.5 Automated Health App Evaluation: Background

The case for automated, repository-level evaluation of health software rests on a diagnosis of failure in manual alternatives. Expert-panel assessment and certification body evaluation in the healthy-eating app domain produced scores that correlated with neither store ratings nor each other, and only 12.2% of certified apps passed expert quality standards [CITE: S2]. More broadly, review-based evidence documents that evaluation criteria in the eHealth field are numerous (216 identified in one systematic review), fragmented, and lacking consistent definition [CITE: S1].

Automated evaluation using natural language processing has been proposed as a means of standardising the assessment process [CITE: S3 — FINDING MISSING], and scoping reviews of mHealth quality assessment methods document that no single approach has achieved field-wide consensus [CITE: S4 — FINDING MISSING]. Against this backdrop, a deterministic, rule-based scoring engine that produces reproducible results regardless of human reviewer variance addresses a methodological gap identified across multiple bodies of evidence [CITE: S1] [CITE: S2] [CITE: S4 — FINDING MISSING].

The AF-HIT SCORE's scoring architecture is designed with reproducibility as a primary constraint: all 22 criteria are scored by deterministic static analysis engines, and a repository will produce the same numerical score on repeated scans regardless of AI service availability [REPO: devops/docs/af-hit-score-framework.md:L56-L71]. This design choice is directly motivated by the reproducibility problem noted in the framework's own documentation [REPO: devops/docs/af-hit-score-framework.md:L72].

---

## 3.6 Large Language Models in Software Engineering: Background

Large language models have demonstrated applicability across a wide range of software engineering tasks, including code generation, documentation, and review [CITE: S8]. A systematic literature review covering 395 studies found that LLM application in SE is still in comparatively early stages of rigorous evaluation, with well-curated datasets and careful evaluation strategy identified as critical success factors [CITE: S8].

JWB3 incorporates an optional LLM integration (`devops/ai-services/aiAnalyzer.ts`) using the Groq API with the `llama-3.3-70b-versatile` model [REPO: devops/ai-services/aiAnalyzer.ts:L4]. This component is invoked only after all deterministic scoring is complete, and its sole function is to enhance the justification text for low-scoring criteria and provide remediation suggestions in natural language [REPO: devops/docs/af-hit-score-framework.md:L61-L67]. If the AI service is unavailable or rate-limited, all numeric scores remain unchanged [REPO: devops/docs/af-hit-score-framework.md:L67]. This architectural separation — deterministic scoring as primary, LLM explanation as optional enhancement — is consistent with the caution recommended in the LLM4SE literature regarding reliability and evaluation rigour [CITE: S8]. The contribution of the LLM explanation layer to the practical utility of scan outputs for developers has not been empirically evaluated [TO SPECIFY: no user study data available].

---

## 3.7 Dual-Layer Evaluation Architecture: Operationalizing the SPEC Benchmark Framework

The core design of JWB3 operationalizes the benchmarking methodology formulated by Stallings (2019, Section 2.6 & 2.7) for processor evaluation [CITE: S13], adapting it into a **Dual-Layer Evaluation Architecture** for digital health software readiness:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   JWB CORE EVALUATION ARCHITECTURE                     │
├────────────────────────────────────────────────────────────────────────┤
│  Layer 1: Deterministic Base Metric (Automated AST Engine Suite)       │
│  - 22 Standardized AF-HIT Criteria (D1–D5) + HIPAA & App Store Checks  │
│  - Strict Babel AST Parsing (@babel/parser, @babel/traverse)           │
│  - 100% Bit-Exact Reproducibility on 16-Repo Golden Reference Corpus   │
│  - LLM Explanation Layer Decoupled (Zero Influence on Numeric Scores)  │
├────────────────────────────────────────────────────────────────────────┤
│                                  │ (Automated Baseline ScanResult)     │
│                                  ▼                                     │
│  Layer 2: Independent Assessor Audit & Inter-Rater Verification        │
│  - Independent Assessor & Auditor Role RBAC Access Control             │
│  - Criterion-Level Audit Matrix (Agreed / Adjusted / Flagged Status)   │
│  - Quantitative Inter-Rater Reliability: Agreement Rate (%) & Delta    │
│  - Qualitative Executive Synthesis & Remediation Guidance              │
└────────────────────────────────────────────────────────────────────────┘
```

### 3.7.1 Layer 1: Deterministic Base Metric (Automated AST Engine Suite)
Analogous to SPEC CPU2017's "Base Metric" [CITE: S13: Figure 2.7], Layer 1 evaluates all target codebases against non-negotiable, uniform compilation rules. Using Babel Abstract Syntax Tree parsers (`@babel/parser` v8.0.4 and `@babel/traverse` v8.0.4), JWB3 examines syntactic patterns—such as FHIR resource declarations, CQL decision-support engines, OpenHIE/IHE endpoints, and cryptographic primitives—without executing untrusted repository code [REPO: backend/scanner/ast/parser.ts:L1-L20]. 

To enforce strict fairness and prevent score drift:
- Every criterion awards 0, 1, or 2 points according to deterministic AST pattern thresholds [REPO: devops/docs/af-hit-score-framework.md:L5-L52].
- The optional Groq LLM layer (`llama-3.3-70b-versatile`) is strictly quarantined to explanatory text generation and is architecturally barred from altering numeric points or certification boundaries [REPO: devops/ai-services/aiAnalyzer.ts:L4] [REPO: devops/docs/af-hit-score-framework.md:L66-L67].
- A 16-repository synthetic golden benchmark harness (`devops/tests/benchmark.test.ts`) serves as the standardized reference machine [CITE: S13: Section 2.6], asserting 100% bit-exact score reproducibility across continuous integration runs [REPO: devops/tests/benchmark.test.ts:L127-L131].

### 3.7.2 Layer 2: Independent Assessor Audit & Inter-Rater Verification
While automated static analysis establishes the objective baseline, static AST patterns cannot independently verify organizational developer account registration, deployed TLS configurations, or clinical protocol validity [REPO: devops/docs/AGENTS.md:L9-L18]. In the SPEC benchmarking framework, independent review and reference validation prevent individual vendors from self-reporting biased figures [CITE: S13: Section 2.7].

JWB3 implements Layer 2 through a dedicated Independent Assessor Audit system (`backend/models/AssessmentReview.ts`, `backend/routes/assessmentReviews.ts`, and `frontend/src/components/shared/IndependentAssessorModal.tsx`):
- **Role-Based Access Control**: An explicit `assessor` user role allows external clinical informaticians, regulatory auditors, or health authority evaluators to review completed evaluations [REPO: backend/models/User.ts:L36] [REPO: backend/middleware/auth.ts].
- **Criterion-Level Verification**: For each of the 22 AF-HIT criteria, independent assessors inspect the automated evidence, record an independent audit score (0, 1, or 2), classify alignment status (`agreed`, `adjusted`, or `flagged`), and log justification notes [REPO: backend/models/AssessmentReview.ts].
- **Quantitative Inter-Rater Reliability**: The system computes the mathematical agreement rate between the automated base metric and the human assessor:
$$\text{Inter-Rater Agreement Rate} = \left( \frac{N_{\text{matching criteria}}}{N_{\text{total criteria}}} \right) \times 100\%$$
$$\text{Score Variance Delta} = \sum S_{\text{assessor}} - \sum S_{\text{automated}}$$
- **Aggregate Benchmark Statistics**: The `/api/reviews/stats/agreement` endpoint aggregates inter-rater agreement across all audited applications, identifying criteria with the highest rate of dispute and computing mean reliability across audit campaigns [REPO: backend/routes/assessmentReviews.ts].

This dual-layer structure ensures that JWB3 embodies the rigor of established computer engineering benchmark suites while addressing the distinct socio-technical constraints of digital health software readiness.

---

