/**
 * Policy References for App Store Compliance Evidence Pack
 * 
 * This file contains verified policy citations and effective dates for
 * Apple App Store and Google Play Store compliance requirements.
 * 
 * Static Analysis Scope Boundaries:
 * - APP-7 (Organization Account) and APP-8 (Regulatory Approval) cannot be reliably
 *   verified via static repository analysis as they are developer account settings
 *   and submission artifacts, not source code. These checks report as "Unable to verify"
 *   unless positive evidence is found in the repository.
 * 
 * - APP-6 (Regulated Medical Device Status) severity is conditional based on EEA/UK/US
 *   targeting signals, which may not be reliably detected in all repositories. Reports
 *   as Advisory when no targeting signals are detected.
 * 
 * - General limitation: This scanner performs static repository analysis. Runtime
 *   configuration, environment variables, and platform-specific metadata (App Store
 *   Connect, Play Console) may not be visible in the codebase.
 */

export interface PolicyReference {
  checkId: string;
  checkName: string;
  platform: 'Apple' | 'Google' | 'Both';
  severity: 'Blocking' | 'Advisory' | 'Conditional' | 'Unverifiable';
  policy: string;
  effectiveDate: string;
  remediation: string;
  staticAnalysisLimitation?: string;
}

export const POLICY_REFERENCES: Record<string, PolicyReference> = {
  'APP-1': {
    checkId: 'APP-1',
    checkName: 'HealthKit Usage Descriptions',
    platform: 'Apple',
    severity: 'Blocking',
    policy: 'Apple App Store Review Guidelines — HealthKit requirement (general requirement, exact clause not verified)',
    effectiveDate: 'Pre-existing requirement',
    remediation: 'Add NSHealthShareUsageDescription and NSHealthUpdateUsageDescription keys to Info.plist with clear descriptions of health data usage.',
  },
  'APP-2': {
    checkId: 'APP-2',
    checkName: 'Apple Privacy Manifest',
    platform: 'Apple',
    severity: 'Blocking',
    policy: 'Apple Privacy Manifest enforcement — PrivacyInfo.xcprivacy required for privacy-impacting SDKs',
    effectiveDate: 'May 1, 2024',
    remediation: 'Create PrivacyInfo.xcprivacy file in your app bundle and declare all privacy-impacting SDKs and required reason APIs.',
  },
  'APP-3': {
    checkId: 'APP-3',
    checkName: 'In-App Account Deletion',
    platform: 'Apple',
    severity: 'Blocking',
    policy: 'Apple App Store Review Guidelines — Account deletion requirement (general requirement, exact clause not verified)',
    effectiveDate: 'Pre-existing requirement',
    remediation: 'Implement in-app account deletion functionality that allows users to permanently delete their account and associated data.',
  },
  'APP-4A': {
    checkId: 'APP-4A',
    checkName: 'Health Apps Declaration Form',
    platform: 'Google',
    severity: 'Blocking',
    policy: 'Google Play Health apps declaration form requirement',
    effectiveDate: 'April 2024 (deadline August 31, 2024)',
    remediation: 'Complete the Health apps declaration form in Play Console (App content > Policy > App content) for all published apps.',
  },
  'APP-4B': {
    checkId: 'APP-4B',
    checkName: 'Medical App Disclaimer',
    platform: 'Google',
    severity: 'Advisory',
    policy: 'Google Play Health Content and Services — medical device disclaimer requirement',
    effectiveDate: 'April 15, 2026',
    remediation: 'Add a clear disclaimer in your app description stating that the app is "not a medical device and does not diagnose, treat, cure, or prevent any medical condition."',
  },
  'APP-5': {
    checkId: 'APP-5',
    checkName: 'Health Connect Integration',
    platform: 'Google',
    severity: 'Advisory',
    policy: 'Google Play Health and Fitness data guidelines — Android 16 granular permissions, new high-sensitivity data types (Menstrual Cycle Phases, Alcohol Consumption, Symptoms)',
    effectiveDate: 'April 15, 2026',
    remediation: 'Use granular android.permission.health.* permissions instead of broad BODY_SENSORS. Declare specific purpose for each sensitive data type used (e.g., READ_MENSTRUAL_CYCLE_PHASE, READ_ALCOHOL_CONSUMPTION, READ_SYMPTOM_*).',
  },
  'APP-6': {
    checkId: 'APP-6',
    checkName: 'Regulated Medical Device Status',
    platform: 'Apple',
    severity: 'Conditional',
    policy: 'Apple Developer News — Regulated medical device apps in EEA, UK, US',
    effectiveDate: 'March 26, 2026',
    remediation: 'Provide regulated medical device status in App Store Connect for apps distributed in EEA, UK, or US if: (1) primary/secondary category is Health & Fitness or Medical, or (2) marked as containing frequent Medical/Treatment Information in Age Rating questionnaire.',
  },
  'APP-7': {
    checkId: 'APP-7',
    checkName: 'Organization Account Requirement',
    platform: 'Google',
    severity: 'Unverifiable',
    policy: 'Google Play Developer Program Policy — Individual accounts cannot publish Medical/Health category apps',
    effectiveDate: 'April 15, 2026',
    remediation: 'Confirm directly in Google Play Console account settings. Ensure your developer account is an organization account if publishing apps in Medical/Health category.',
    staticAnalysisLimitation: 'Cannot verify via static repository analysis — this is a developer account setting, not source code. Reports as "Unable to verify" unless positive evidence found.',
  },
  'APP-8': {
    checkId: 'APP-8',
    checkName: 'Proof of Regulatory Approval',
    platform: 'Google',
    severity: 'Unverifiable',
    policy: 'Google Play Health Content and Services — Medical-device apps must provide regulatory approval proof',
    effectiveDate: 'April 15, 2026',
    remediation: 'Confirm regulatory documentation is available for App Store Connect / Play Console submission, even if not referenced in this repository. Provide proof of FDA 510(k), CE mark, MHRA approval, or EUDAMED listing if claiming medical-device status.',
    staticAnalysisLimitation: 'Cannot verify via static repository analysis — regulatory approval documentation may exist without being referenced in the repo. Reports as "Unable to verify" unless positive evidence found.',
  },
};

export const STATIC_ANALYSIS_LIMITATIONS = [
  'APP-7 (Organization Account Requirement): Cannot verify via static repository analysis — this is a developer account setting, not source code.',
  'APP-8 (Proof of Regulatory Approval): Cannot verify via static repository analysis — regulatory approval documentation may exist without being referenced in the repo.',
  'APP-6 (Regulated Medical Device Status): Conditional check — severity depends on EEA/UK/US targeting signals, which may not be reliably detected in all repos.',
];
