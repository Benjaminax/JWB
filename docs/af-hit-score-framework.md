# AF-HIT SCORE Framework

## Appendix A: Criteria Definitions

## D1: Interoperability & FHIR (10 pts, 5 criteria)

| ID | Name | 0 Score | 1 Score | 2 Score | Detection Logic |
|----|------|---------|---------|---------|----------------|
| D1.1 | FHIR R4 Base Resource Compliance | No FHIR resource types detected | 1-4 FHIR resource types detected | 5+ FHIR resource types detected | Count occurrences of standard FHIR resources (Patient, Practitioner, Organization, Location, Observation, Condition, Procedure, MedicationRequest, AllergyIntolerance, DiagnosticReport, Encounter, Appointment). **PROXY NOTE:** This is a conformance proxy based on resource-type breadth. Full R4 conformance would require structural validation which is beyond static analysis scope. |
| D1.2 | FHIR RESTful API Endpoints | No FHIR REST endpoint patterns | Basic endpoints but missing standard operations | Standard CRUD operations (/fhir/, resourceType, GET/POST/PUT/DELETE) | Check for patterns: `/fhir/`, `resourceType`, HTTP method handlers with FHIR paths, Express/FastAPI route definitions |
| D1.3 | FHIR Terminology Binding | No CodeSystem/ValueSet terminology | Some terminology but incomplete | CodeSystem/ValueSet/SNOMED/LOINC references present | Patterns: `valueset|value-set`, `codesystem|code-system`, `snomed|loinc|rxnorm|icd-10`, system URLs pointing to terminology.hl7.org/loinc.org/snomed.info |
| D1.4 | SMART on FHIR Authorization | No SMART on FHIR auth | Basic OAuth but missing SMART scopes | SMART scopes (launch, patient/*.read, etc.) with OpenID Connect | Patterns: `smart|fhir|openid`, `scope.*patient`, `authorization_endpoint`, `token_endpoint`, `registration_endpoint` |
| D1.5 | Bulk FHIR Export | No bulk export capability | Basic export but not NDJSON | $export operation with NDJSON output | Patterns: `\$export|export\$`, `bulk[-_]?export`, `ndjson`, `application/fhir\+ndjson` |

## D2: WHO SMART Guidelines (8 pts, 4 criteria)

| ID | Name | 0 Score | 1 Score | 2 Score | Detection Logic |
|----|------|---------|---------|---------|----------------|
| D2.1 | Clinical Decision Support Rules | No CQL/clinical decision support | Some decision logic but not CQL | CQL files or clinical rule engine | File extensions `.cql`, `Clinical Reasoning`, `DecisionSupportService`, `CQL Engine`, `elm` |
| D2.2 | L2/L3 Guideline Representation | No guideline formats | Documentation only OR executable artifacts only (not both) | BOTH documentation AND executable artifacts present | Documentation patterns: `smart[-_]?guideline|dak|guideline[-_]?definition`. Executable artifacts: `fhir/PlanDefinition|fhir/ActivityDefinition|\.cql`. Score 2 only if BOTH documentation AND executable artifacts are present |
| D2.3 | Offline Capability & Sync | No offline/sync capability | Basic sync but not resilient | PouchDB, Service Workers, or similar offline-first patterns | Patterns: `pouchdb|indexeddb`, `service[-_]?worker`, `workmanager`, `react[-_]?offline`, `offline[-_]?first`, `sync[-_]?adapter`, `background[-_]?sync` |
| D2.4 | Adaptive Questionnaires (SDC) | No questionnaire capability | Basic forms but not SDC | FHIR Questionnaire/SDC with adaptive logic | Patterns: `questionnaire|sdc[-_]?questionnaire`, `structured[-_]?data[-_]?capture`, `item\.answer`, `fhir[-_]?questionnaire`, `questionnaire[-_]?response`. Adaptive logic check: `adaptive|linkage|itemAnswer` |

## D3: Shared Services (6 pts, 3 criteria)

| ID | Name | 0 Score | 1 Score | 2 Score | Detection Logic |
|----|------|---------|---------|---------|----------------|
| D3.1 | OpenHIE Architecture Alignment | No OpenHIE/IHE patterns | Some interoperability but not OpenHIE | OpenHIE or IHE client libraries | Patterns: `openhie|ihe[-_]?client`, `ihe[-_]?pix|pdq|xds`, `hapi[-_]?fhir[-_]?ihe`, `fhir[-_]?ihe`, `ihe[-_]?profile` |
| D3.2 | National Health ID Integration | No national health ID formats | 1 national ID scheme referenced (country + ID scheme co-occurrence) | 2+ national ID schemes referenced (country + ID scheme co-occurrence) | REMOVED: Generic "patient_id" patterns (false-positive on all health apps). Require CO-OCCURRENCE of country name with ID-scheme term in the SAME FILE. Country names: Ghana, Kenya, Nigeria, South Africa, Ethiopia, Tanzania, Uganda, Rwanda, Burundi, Zambia, Zimbabwe, Mozambique, Malawi, Botswana, Namibia, Lesotho, Eswatini, DRC, Congo, Cameroon, Senegal, Mali, Burkina Faso, Niger, Chad, Sudan, South Sudan, Egypt, Libya, Tunisia, Algeria, Morocco, Mauritania, Gambia, Guinea-Bissau, Guinea, Sierra Leone, Liberia, Côte d'Ivoire, Benin, Togo, Central African Republic, CAR. ID-scheme terms: `ghana[-_]?card|nia|national[-_]?identification[-_]?authority`, `national[-_]?identity[-_]?card|ecowas[-_]?card|sadc[-_]?id`, `nrcn|national[-_]?registration[-_]?council[-_]?number` |
| D3.3 | Facility Registry Integration | No facility registry integration | Basic facility info but not FHIR | FHIR Location/Organization resources with registry integration | Patterns: `location|organization`, `facility[-_]?registry|health[-_]?facility`, `facility[-_]?manager|site[-_]?registry`. FHIR resource check: `resourceType.*Location|Organization` |

## D4: Security & Privacy (10 pts, 5 criteria)

| ID | Name | 0 Score | 1 Score | 2 Score | Detection Logic |
|----|------|---------|---------|---------|----------------|
| D4.1 | Data Encryption | No encryption | Some encryption but gaps | AES-256 at-rest + TLS for transport | Has fail = `/no encryption|unencrypted|violation|plain ?text/i.test(finding)`. Score = hasFail ? 0 : (warnings.length > 0 ? 1 : 2) |
| D4.2 | Access Control/Auth Middleware | No auth middleware | Basic auth but missing RBAC | RBAC with role-based permissions | Has fail = `/no audit|no logging/i.test(finding)`. Score = hasFail ? 0 : (warnings.length > 0 ? 1 : 2) |
| D4.3 | Audit Logging (ATNA) | No audit logging | Limited logging | Comprehensive audit trail (IHE ATNA) | Has fail = `/no consent|no deletion|no export/i.test(finding)`. Score = hasFail ? 0 : (warnings.length > 0 ? 1 : 2) |
| D4.4 | Patient Consent Management | No consent management | Basic consent but no granular control | Granular consent with data sharing controls | Has fail = `/hardcoded|no policy|no disclosure/i.test(finding)`. Score = hasFail ? 0 : (warnings.length > 0 ? 1 : 2) |
| D4.5 | Vulnerability Disclosure Policy | No security policy | Policy exists but no disclosure process | Published vulnerability disclosure policy | Not implemented - default to 0 (needs specific detection logic) |

## D5: Africa Operational Readiness (10 pts, 5 criteria)

| ID | Name | 0 Score | 1 Score | 2 Score | Detection Logic |
|----|------|---------|---------|---------|----------------|
| D5.1 | Resource-Constrained Environment Support | No low-resource optimizations | Some optimizations | Image compression, bandwidth detection, lite-mode builds | REMOVED: Generic cache/offline/lightweight patterns (false-positive on modern apps). Specific detection: Image compression (`sharp|imagemin|tinypng|optimizilla|mozjpeg`), Bandwidth detection (`navigator\.connection|connection\.effectiveType|bandwidth|latency`), Lite-mode builds (`lite|lite[-_]?mode|low[-_]?res|performance[-_]?mode`) |
| D5.2 | USSD/SMS Fallback | No offline channels | Basic SMS but not full | USSD/SMS integration with health app fallback | Patterns: `ussd`, `sms[-_]?gateway|sms[-_]?api`, `twilio|africa'?s[-_]?talking|africas[-_]?talking`, `clickatell|infobip`, `bulk[-_]?sms|text[-_]?local` |
| D5.3 | Local Deployment Support | Cloud-only deployment | Some local support | Docker Compose, self-hosted, air-gapped deployment | Patterns: `dockerfile|docker[-_]?compose`, `\.github\/workflows`, `\.gitlab-ci`, `jenkinsfile`, `kubernetes|k8s`, `deployment\.yml|deployment\.yaml` |
| D5.4 | CHW Workflow Support | No CHW patterns | Some CHW features | CHW-specific workflows with task lists | REMOVED: Generic "workflow" or "task-list" patterns (false-positive on all software). Require CO-OCCURRENCE of CHW terms with workflow terms in the SAME FILE. CHW terms: `chw|community[-_]?health[-_]?worker|health[-_]?extension[-_]?worker`, `field[-_]?worker|mobile[-_]?health[-_]?worker`, `village[-_]?health[-_]?worker`, `outreach[-_]?worker`, `community[-_]?health[-_]?volunteer`. Workflow terms: `workflow|task[-_]?list|job[-_]?list|mobile[-_]?task|household[-_]?visit` |
| D5.5 | Country-Specific Regulatory Compliance | No country-specific compliance | 1 African country referenced (country + regulatory body co-occurrence) | 2+ African countries referenced (country + regulatory body co-occurrence) | REMOVED: Standalone country-name matching (false-positive on README/locale/marketing text). Require CO-OCCURRENCE of country name with regulatory-body term in the SAME FILE. Country names: Ghana, Kenya, Nigeria, South Africa, Ethiopia, Tanzania, Uganda, Rwanda, Burundi, Zambia, Zimbabwe, Mozambique, Malawi, Botswana, Namibia, Lesotho, Eswatini, DRC, Congo, Cameroon, Senegal, Mali, Burkina Faso, Niger, Chad, Sudan, South Sudan, Egypt, Libya, Tunisia, Algeria, Morocco, Mauritania, Gambia, Guinea-Bissau, Guinea, Sierra Leone, Liberia, Côte d'Ivoire, Benin, Togo, Central African Republic, CAR. Regulatory-body terms: `moh|ministry[-_]?of[-_]?health|nmc|pharmacy[-_]?council|nra|fcc|fda.*ghana|fda.*nigeria|medical[-_]?council|health[-_]?regulatory[-_]?authority` |

## Total: 44 points maximum

## Scoring Architecture

### Primary: Deterministic/Rule-Based Scoring
- All 22 criteria are scored deterministically by the respective engine files (d1Engine, whoSmartEngine/d2, sharedServicesEngine/d3, d4Engine, africaReadinessEngine/d5)
- Each engine produces criterion-level results with scores (0, 1, or 2) and justifications
- This is the PRIMARY scoring mechanism and produces reproducible results regardless of external API availability

### Optional: AI Explanation Enhancement
- The Groq/Hugging Face AI call is strictly OPTIONAL and used ONLY for:
  - Enhancing the justification text for low-scoring criteria
  - Providing human-readable explanations
  - Adding remediation suggestions
- AI calls do NOT affect the numeric scores
- If AI is unavailable or rate-limited, the numeric scores remain unchanged (only justification text may be generic)

### Reproducibility Guarantee
- A repo will score identically whether or not the AI explanation layer succeeds
- The AF-HIT SCORE result is completely unaffected by external API availability
- This addresses the reproducibility problem identified in the thesis
