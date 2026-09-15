# JWB3 Static Analysis Scanner - Scope Boundaries

## Static Analysis Limitations

This scanner performs static repository analysis. Some compliance requirements cannot be verified through source code inspection alone. The following checks have known scope boundaries:

### App Store Compliance Evidence Pack

**APP-7: Organization Account Requirement (Google Play)**
- **Limitation:** Cannot verify via static repository analysis — this is a developer account setting in Google Play Console, not source code.
- **Behavior:** Reports as "Unable to verify" unless positive evidence found (e.g., explicit "individual developer" mention in build scripts or documentation).
- **Required Action:** Confirm directly in Google Play Console account settings before submission.

**APP-8: Proof of Regulatory Approval (Google Play)**
- **Limitation:** Cannot verify via static repository analysis — regulatory approval documentation (FDA 510(k), CE mark, MHRA approval, EUDAMED listing) may exist without being referenced in the repository.
- **Behavior:** Reports as "Unable to verify" unless positive evidence found (e.g., regulatory clearance references in documentation).
- **Required Action:** Confirm regulatory documentation is available for Play Console submission, even if not referenced in this repository.

**APP-6: Regulated Medical Device Status (Apple App Store)**
- **Limitation:** Conditional check — severity depends on EEA/UK/US targeting signals, which may not be reliably detected in all repositories.
- **Behavior:** Reports as Blocking if EEA/UK/US targeting signals detected, Advisory otherwise.
- **Required Action:** Verify target markets for regulated medical device status requirements in App Store Connect.

### General Limitations

- **Runtime Configuration:** Environment variables, secrets, and runtime configuration files may not be visible in the codebase.
- **Platform-Specific Metadata:** App Store Connect and Play Console-specific metadata (regional targeting, pricing, age ratings) are submission artifacts, not source code.
- **External Dependencies:** Third-party service configurations (API keys, authentication tokens) are typically excluded from repositories for security reasons.
- **Deployment Infrastructure:** CI/CD pipeline configurations, server-side encryption settings, and network security configurations may exist outside the scanned repository.

### AF-HIT SCORE Framework Heuristic Limitations

- **D1.3 (FHIR Terminology Binding):** Heuristic detection of CodeSystem/ValueSet usage may not capture all terminology binding implementations.
- **D1.5 (Bulk FHIR Export):** Heuristic detection of $export operation may not capture all bulk export implementations.
- **D5.5 (Country-Specific Regulatory Compliance):** Country-specific regulatory references may not be reliably detected across all jurisdictions.

## Methodology Documentation

These scope boundaries are disclosed to users in the ResultsPage under "Static Analysis Scope Boundaries" and in the thesis methodology chapter. Items marked as "Unverifiable" require manual verification in the respective developer console before submission.

## References

- policyReferences.ts: Verified policy citations and effective dates for Apple App Store and Google Play Store compliance requirements.
- thesis Section 12.1: Google Play Health Content and Services policy effective dates.
- thesis Section 12.2: Apple App Store regulated medical device disclosure requirements.
