# Chapter 2 — Literature Review

> **[TO SPECIFY]** Thesis title, degree, university, citation style, and required headings have not been provided. A heading structure is proposed below following standard computing/health-informatics conventions. Mark any heading you wish to change.
>
> All literature citations use `[CITE: S#]` format. Items requiring evidence not supplied are marked `[CITE NEEDED]`. Items requiring author input are marked `[TO SPECIFY]`.

---

## 2. Literature Review

### 2.1 Conceptual Review

#### 2.1.1 The Digital Health App Landscape and the Quality Evaluation Problem

The proliferation of mobile and web-based health applications has generated significant interest in how such software may be systematically assessed for fitness-for-purpose. A comprehensive systematic review of 1,258 articles found that no existing set of evaluation criteria was both inclusive and terminologically consistent, and that the majority of published evaluation instruments — 43 of those identified — had each been applied in a single study only [CITE: S1]. The same review synthesised 216 distinct evaluation criteria across six dimensions (context, stakeholder involvement, features and requirements, development processes, implementation, and evaluation), concluding that the field as a whole lacks a shared, theory-grounded assessment framework applicable across app types and clinical contexts [CITE: S1].

Practical experience with app-quality certification reinforces this concern. A review and quality assessment of 41 healthy-eating mobile apps — evaluated by nutrition and behaviour-change experts using the Quality Evaluation Scoring Tool (QUEST) across three rounds of peer assessment — found that only five (12.2%) of the certified apps met the quality standards set by expert reviewers [CITE: S2]. Critically, no statistically significant correlation was found between QUEST scores, Google Play Store ratings, and scores awarded by any of the five certification bodies examined [CITE: S2]. These findings, which are bounded to the healthy-eating app domain and should not be generalised without further evidence, suggest that store ratings and third-party certification bodies may not provide reliable proxies for expert-assessed quality.

Parallel evidence from scoping reviews indicates that quality-assessment methodology across mHealth studies is itself inconsistent [CITE: S4 — **FINDING MISSING; entry pending author-supplied text**]. A standardised, automated approach to evaluating health-app code-level readiness signals may therefore address a gap that manual certification and user-rating mechanisms have not closed [CITE NEEDED: independent validation study of automated health-app readiness tools].

#### 2.1.2 Standards Relevant to Health App Quality and Software Lifecycle

International standardisation efforts have sought to provide normative benchmarks against which health software quality can be measured. ISO 82304-2:2021 is a standard relevant to health and wellness app quality and reliability [CITE: S11 — **FINDING MISSING; no clause text supplied; see sources.md**]. IEC 62304:2006+AMD1:2015 is a standard relevant to software lifecycle processes for medical device software [CITE: S12 — **FINDING MISSING; no clause text supplied; see sources.md**]. The JWB3 system does not claim conformance with either standard; its outputs are static readiness indicators and should be interpreted accordingly [REPO: README.md:L5] [REPO: devops/docs/af-hit-score-framework.md:L74-L78].

#### 2.1.3 Security and Privacy in Mobile Health Software Development

Security and privacy represent persistently under-addressed dimensions of mHealth software development. A systematic literature review of 32 primary studies identified nine categories of challenge impeding the creation of secure mHealth applications, of which the most prevalent was the absence of clear security guidelines and regulations, reported in 63% of included studies, followed by insufficient developer knowledge and expertise (56%) [CITE: S5]. Additional challenges included inadequate security testing during development (13%) and limited engagement of security experts (6%) [CITE: S5]. These findings apply to the mHealth developer community studied between 2008 and 2020; they characterise development practice rather than deployed app quality, and their applicability to later periods or to non-mobile health software requires caution.

A complementary systematic mapping study examined security and privacy mechanisms adopted in mHealth and uHealth systems more broadly [CITE: S10 — **FINDING MISSING; IEEE Xplore abstract not retrievable in plain text; see sources.md**]. Together, [CITE: S5] and [CITE: S10] establish that security and privacy are both technically challenging and frequently neglected in health software development, motivating the inclusion of a dedicated security and privacy domain within a readiness assessment framework [CITE NEEDED: systematic evidence linking code-level security signals to runtime security outcomes].

#### 2.1.4 Platform and App-Store Gatekeeping Constraints

The distribution of health applications is controlled, to a significant degree, by two commercial platform operators — Apple and Google — whose store policies govern which applications may be listed and under what conditions [CITE: S9 — **FINDING MISSING; Nature article body not retrievable in plain text; see sources.md**]. The extent to which these operators can and should simultaneously act as regulators, distributors, and developers of health applications raises questions of institutional conflict of interest and accountability that are not resolved by static code analysis [CITE: S9 — FINDING MISSING].

Certain compliance requirements imposed by app-store policies are, by their nature, unverifiable through repository analysis. For example, whether a developer account is registered as an organisation (rather than an individual) and whether off-repository regulatory clearance documentation exists cannot be determined from source code alone [REPO: devops/docs/AGENTS.md:L9-L18]. JWB3 surfaces these as "Unable to verify" items, making the boundary between static readiness and external platform verification explicit [REPO: devops/docs/AGENTS.md:L39].

#### 2.1.5 Digital Health Tools in Low-Resource and Guideline-Driven Contexts

The deployment of digital health tools in low-resource and LMIC contexts introduces operational requirements — offline capability, low-bandwidth support, SMS/USSD fallback, and community health worker (CHW) workflow integration — that differ materially from high-resource settings [CITE: S6 — **FINDING MISSING; PubMed URL fetch failed; see sources.md**]. Addressing these requirements within software development demands deliberate architectural choices that may not be visible to, or valued by, general-purpose evaluation frameworks [CITE: S6 — FINDING MISSING].

In contexts where digital tools are being integrated into national health programmes, alignment with interoperability frameworks is a prerequisite for sustainability. Experience integrating digital antenatal care tools in Rwanda and Zambia using the WHO SMART Guidelines approach illustrates both the potential of standardised digital clinical guidelines and the significant implementation challenges encountered in practice [CITE: S7 — **FINDING MISSING; PMC page rendered but abstract text unavailable; see sources.md**]. These findings, bounded to the antenatal care domain in two specific countries, provide contextual motivation for the AF-HIT SCORE framework's WHO SMART Guidelines domain (D2) and Africa Operational Readiness domain (D5) [REPO: devops/docs/af-hit-score-framework.md:L15-L50], though they do not constitute validation of those domains.

#### 2.1.6 Large Language Models in Software Engineering

Large language models (LLMs) have been increasingly applied to software engineering tasks. A systematic literature review of 395 research papers published between January 2017 and January 2024 found that LLMs have been employed across a broad range of SE activities, and that the field's understanding of their limitations and optimal application strategies remains in comparatively early stages [CITE: S8]. The review identified gaps in evaluation methodology and highlighted that well-curated datasets are critical to successful LLM application in SE contexts [CITE: S8].

Within JWB3, LLM functionality is explicitly bounded: the optional Groq integration (`llama-3.3-70b-versatile`) is used solely to generate human-readable explanations and remediation suggestions for low-scoring criteria [REPO: devops/docs/af-hit-score-framework.md:L61-L73]. LLM calls do not influence any numeric score or certification level [REPO: devops/docs/af-hit-score-framework.md:L66-L67]. This architectural decision — separating deterministic scoring from natural-language explanation — is consistent with the concern noted in [CITE: S8] that LLM outputs require careful framing to avoid overclaiming about reliability. The practical contribution of the LLM layer to user understanding of scan results is [TO SPECIFY: unvalidated; no user study has been conducted].

#### 2.1.7 Standardized Benchmarking Suites and Architectural Evaluation: The SPEC Methodology

A foundational problem in computing systems evaluation is how to compare diverse, complex systems objectively without susceptibility to vendor-reported claims or unrepresentative microbenchmarks. In computer architecture, this problem was systematically resolved through the establishment of standardized benchmark suites, most prominently the Standard Performance Evaluation Corporation (SPEC) suites [CITE: S13: Section 2.6–2.7].

As outlined by Stallings (2019) in Section 2.6 and Section 2.7, fair and objective evaluation requires three essential architectural pillars:
1. **Standardized Representative Workloads**: Rather than evaluating systems using disparate or proprietary programs, SPEC defines an agreed-upon suite of standard application programs (such as SPEC CPU2017) that represent realistic, processor-intensive workloads [CITE: S13: p. 93].
2. **Strict Base Metrics and Execution Fairness**: To prevent vendors from tuning or gaming results, SPEC enforces strict "Base Metrics" governing compilation and execution [CITE: S13: Figure 2.7, p. 97]. These strict guidelines ensure that every system is evaluated under identical, non-negotiable compilation rules.
3. **Reference-Machine Normalization and Objective Verification**: Results are calculated relative to a reference baseline (using geometric means of execution ratios) to eliminate subjective scaling and allow repeatable, verifiable comparisons across disparate architectures [CITE: S13: Section 2.6].

The challenge of evaluating digital health applications exhibits an exact structural parallel to the architectural evaluation problem described by Stallings [CITE: S13]. Digital health software developers and vendors frequently issue subjective, unverifiable claims of "HIPAA compliance", "FHIR conformance", or "mHealth readiness", while commercial app store rating mechanisms fail to correlate with expert-evaluated quality [CITE: S2]. By translating the SPEC benchmark suite methodology into the software readiness domain, an objective assessment framework must combine: (1) a standardized evaluation matrix applied uniformly across all target repositories, (2) deterministic base scoring rules immune to evaluator subjectivity, and (3) an independent assessment review mechanism that enables objective verification, inter-rater reliability tracking, and empirical validation without vendor bias.

---

### 2.2 Research Gap

Reviews of health app evaluation converge on the finding that no existing framework is simultaneously comprehensive, terminologically consistent, and practically applicable across diverse digital health software [CITE: S1] [CITE: S4 — FINDING MISSING]. Empirical evidence from quality assessments further indicates that existing certification mechanisms and platform ratings do not reliably correlate with expert-assessed quality [CITE: S2]. Secure development remains challenged by a persistent absence of actionable guidelines [CITE: S5], and app-store gatekeeping introduces compliance requirements that resist automated verification [CITE: S9 — FINDING MISSING].

A specific gap identified from the available literature is the absence of a deterministic, repository-level static analysis tool that operationalizes the SPEC benchmarking paradigm [CITE: S13] for digital health software. Specifically, existing tools lack a unified framework that simultaneously pairs:
1. **A Deterministic Base-Metric Scoring Engine**: Rule-based AST static analysis evaluating interoperability (FHIR, WHO SMART Guidelines), security and privacy, Africa operational readiness, and app-store compliance within a standardized scoring matrix without evaluator variance.
2. **An Independent Assessor Verification Layer**: A structured audit mechanism allowing independent human assessors to evaluate findings, log criterion-level adjustments, and measure inter-rater reliability against the automated baseline.

JWB3 (JWB Core) is designed to address this gap [REPO: README.md:L1-L14]. Its outputs are static readiness indicators, not certification, and the tool has incorporated both an automated 16-repository golden benchmark harness and an independent assessor review framework to ensure objective, verifiable evaluation [REPO: devops/docs/af-hit-score-framework.md:L74-L78].

> **[TO SPECIFY]** Link each gap statement explicitly to your stated objectives and research questions once those are confirmed.

---

