import type { WalkedFile } from '../fileWalker.js';
import type { EngineRawResult, EngineEvidence } from './d4Engine.js';
import { POLICY_REFERENCES } from './policyReferences.js';

// ── Public Types ──────────────────────────────────────────────────────────────

export interface CodeIssue {
  file: string;
  line: number;
  snippet: string;
  explanation: string;
  severity: 'error' | 'warning' | 'info';
}

export interface GapAnalysisItem {
  checkId: string;
  checkName: string;
  platform: 'Apple' | 'Google' | 'Both';
  severity: 'Blocking' | 'Advisory' | 'Conditional' | 'Unverifiable';
  status: 'pass' | 'fail' | 'unverifiable';
  policy: string;
  effectiveDate: string;
  remediation: string;
  evidence?: EngineEvidence;
  /** Per-file code issues: exact file, line, snippet, explanation */
  codeIssues?: CodeIssue[];
  staticAnalysisLimitation?: string;
}

export interface AppStoreEngineResult extends EngineRawResult {
  gapAnalysis: {
    blocking: GapAnalysisItem[];
    advisory: GapAnalysisItem[];
    unverifiable: GapAnalysisItem[];
    passed: GapAnalysisItem[];
  };
  platformReadiness: {
    apple: 'ready' | 'advisory' | 'blocking';
    google: 'ready' | 'advisory' | 'blocking';
  };
  /** Flat list of all per-file code issues from every check */
  allCodeIssues: CodeIssue[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getLineNumber(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

interface PatternHit {
  file: string;
  line: number;
  snippet: string;
}

function findAllHits(files: WalkedFile[], patterns: RegExp[]): PatternHit[] {
  const results: PatternHit[] = [];
  for (const file of files) {
    // H4 Fix: Compute line numbers and slice snippets against textToSearch (sanitizedContent || content)
    // which is the actual text being matched by the regex. Computing m.index on sanitizedContent
    // while evaluating line numbers or slicing on file.content leads to offset corruption.
    const textToSearch = file.sanitizedContent || file.content;
    for (const pat of patterns) {
      const re = new RegExp(pat.source, pat.flags.includes('g') ? pat.flags : pat.flags + 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(textToSearch)) !== null) {
        const start = Math.max(0, m.index - 40);
        const end = Math.min(textToSearch.length, m.index + 120);
        results.push({
          file: file.relativePath,
          line: getLineNumber(textToSearch, m.index),
          snippet: textToSearch.slice(start, end).replace(/\n/g, ' ').trim(),
        });
        if (m[0].length === 0) break;
      }
    }
  }
  return results;
}

function findFirstEvidence(files: WalkedFile[], patterns: RegExp[]): EngineEvidence | null {
  for (const file of files) {
    const textToSearch = file.sanitizedContent || file.content;
    for (const pattern of patterns) {
      const match = pattern.exec(textToSearch);
      if (match) {
        const lines = textToSearch.slice(0, match.index).split('\n');
        return {
          file: file.relativePath,
          line: lines.length,
          snippet: textToSearch.slice(Math.max(0, match.index - 20), Math.min(textToSearch.length, match.index + 100)).trim(),
          note: `Pattern matched: "${pattern.source}"`,
        };
      }
    }
  }
  return null;
}

// ── Pattern Definitions ───────────────────────────────────────────────────────

const HEALTHKIT_USAGE_PATS = [/NSHealthShareUsageDescription/i, /NSHealthUpdateUsageDescription/i, /NSHealthClinicalHealthRecordsShareUsageDescription/i];
const PRIVACY_MANIFEST_PATS = [/NSPrivacyAccessedAPITypes/i, /NSPrivacyCollectedDataTypes/i, /PrivacyInfo\.xcprivacy/i, /NSPrivacyTrackingDomains/i];
const ACCOUNT_DELETION_PATS = [/deleteAccount|delete_account|delete-account/i, /removeAccount|remove_account/i, /deactivateAccount|purgeUser|eraseUser/i, /account.*delete|delete.*account/i];
const ATS_VIOLATION_PATS = [/NSAllowsArbitraryLoads\s*=\s*YES|NSAllowsArbitraryLoads\s*<true\/>/i, /NSExceptionAllowsInsecureHTTPLoads\s*<true\/>/i];
const SAFE_AREA_PATS = [/safeAreaInsets|safeAreaLayoutGuide|SafeAreaView|useSafeAreaInsets/i, /viewSafeAreaInsetsDidChange|additionalSafeAreaInsets/i];
const ATT_PATS = [/AppTrackingTransparency|ATTrackingManager|requestTrackingAuthorization/i, /NSUserTrackingUsageDescription/i];
const SIGN_IN_APPLE_PATS = [/ASAuthorizationAppleIDProvider|SignInWithApple|signInWithApple/i, /com\.apple\.developer\.applesignin/i];
const THIRD_PARTY_OAUTH_PATS = [/signInWithGoogle|GoogleSignIn|OAuthProvider|FacebookLogin|signInWithFacebook/i, /auth\.signInWithPopup|auth0.*login|okta.*login/i];
const CRASHLYTICS_PATS = [/Crashlytics|FirebaseCrashlytics|Sentry\.captureException|Bugsnag/i];
const ENCRYPTION_PATS = [/AES|RSA|CryptoKit|CommonCrypto|javax\.crypto|Cipher\.getInstance/i];
const ENCRYPTION_DECL_PATS = [/ITSEncryptionExportComplianceCode|ITSAppUsesNonExemptEncryption/i];
const PRIVACY_POLICY_PATS = [/privacyPolicyUrl|privacy_policy_url|privacy-policy-url/i, /privacyPolicy.*https?|https?.*privacy.*policy/i, /privacyPolicy['":\s]/i];
const TOS_PATS = [/termsOfService|terms_of_service|termsUrl|tos_url/i, /terms.*conditions.*url|terms.*service.*url/i];
const ACCESSIBILITY_PATS = [/accessibilityLabel|contentDescription/i, /accessible.*true|aria-label|role=.*button/i, /UIAccessibility|isAccessibilityElement/i];
const DATA_SAFETY_PATS = [/data.*safety|dataSafety|DATA_SAFETY/i, /play.*health.*declaration|health.*apps.*declaration/i, /health[-_]?content|health[-_]?fitness/i];
const MEDICAL_DISCLAIMER_PATS = [/not.*a.*medical.*device|does.*not.*diagnose/i, /not.*a.*substitute.*for.*medical/i, /does.*not.*treat|does.*not.*cure/i, /consult.*physician|consult.*doctor/i];
const HEALTH_CONNECT_PATS = [/androidx\.health\.connect|HealthConnectClient/i, /android\.permission\.health\./i, /READ_HEART_RATE|READ_STEPS|READ_SLEEP/i];
const BROAD_SENSOR_PATS = [/android\.permission\.BODY_SENSORS(?!_BACKGROUND)/];
const DANGEROUS_PERM_PATS = [/android\.permission\.(READ_CONTACTS|ACCESS_FINE_LOCATION|RECORD_AUDIO|CAMERA|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE)/];
const PERM_RATIONALE_PATS = [/shouldShowRequestPermissionRationale|onRequestPermissionsResult/i, /permissionRationale|showRationale/i];
const NETWORK_STATE_PATS = [/NetInfo|NetworkInfo|ConnectivityManager|isConnected|reachability/i];
const REGIONAL_TARGETING_PATS = [/eea|european[-_]?economic[-_]?area/i, /united[-_]?kingdom|mhra/i, /eudamed|510k|ce[-_]?mark/i];
const ORG_ACCOUNT_PATS = [/individual[-_]?developer|individual[-_]?account/i];
const REGULATORY_APPROVAL_PATS = [/regulatory[-_]?approval|regulatory[-_]?clearance/i, /510\(k\)|CE[-_]?mark|MHRA.*approval|EUDAMED/i, /not[-_]?a[-_]?medical[-_]?device/i];

// ── Main Engine ───────────────────────────────────────────────────────────────

export function runAppStoreEngine(files: WalkedFile[]): AppStoreEngineResult {
  const evidence: EngineEvidence[] = [];
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];
  const allCodeIssues: CodeIssue[] = [];
  const gaps: GapAnalysisItem[] = [];

  const srcFiles = files.filter(f =>
    ['.ts', '.tsx', '.js', '.jsx', '.swift', '.kt', '.java', '.xml', '.plist', '.xcprivacy', '.json', '.yaml', '.yml', '.gradle', '.md', '.txt', '.cs', '.dart', '.rs', '.cpp', '.c', '.h', '.hpp', '.php', '.rb'].includes(f.ext)
  );
  const plistFiles = files.filter(f => f.ext === '.plist' || f.relativePath.toLowerCase().includes('info.plist'));
  const androidFiles = files.filter(f =>
    f.ext === '.xml' || f.ext === '.kt' || f.ext === '.java' || f.ext === '.gradle' ||
    f.relativePath.toLowerCase().includes('android/')
  );
  const hasMobile = files.some(f => {
    const p = f.relativePath.toLowerCase();
    return p.includes('ios/') || p.includes('android/') || p.includes('react-native') ||
           p.includes('flutter') || p.includes('expo') || p.endsWith('.swift') || p.endsWith('.kt');
  });
  const hasIos = files.some(f => f.relativePath.toLowerCase().includes('ios/') || f.ext === '.swift');
  const hasAndroid = files.some(f => f.relativePath.toLowerCase().includes('android/') || f.ext === '.kt' || f.ext === '.java');

  // helper to push gap + code issues
  function addGap(gap: GapAnalysisItem, issues: CodeIssue[]) {
    gap.codeIssues = issues;
    gaps.push(gap);
    allCodeIssues.push(...issues);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // APPLE CHECKS
  // ─────────────────────────────────────────────────────────────────────────────

  // APP-1 HealthKit Usage Descriptions
  {
    const hits = findAllHits(plistFiles, HEALTHKIT_USAGE_PATS);
    if (hits.length > 0) {
      passed.push('Apple HealthKit usage description keys detected in Info.plist');
      hits.slice(0, 2).forEach(h => evidence.push({ file: h.file, line: h.line, snippet: h.snippet, note: 'HealthKit usage key present' }));
      addGap({ ...POLICY_REFERENCES['APP-1'], status: 'pass' }, []);
    } else if (hasMobile) {
      const issues: CodeIssue[] = [{
        file: 'ios/<App>/Info.plist — NOT FOUND',
        line: 0,
        snippet: '<key>NSHealthShareUsageDescription</key>  <!-- MISSING -->',
        explanation: 'Apple rejects any app that reads HealthKit data without NSHealthShareUsageDescription in Info.plist. Add the key with a human-readable reason (e.g. "We read your steps to display your daily activity"). Same applies to NSHealthUpdateUsageDescription if writing data.',
        severity: 'error',
      }];
      failed.push('Missing NSHealthShareUsageDescription / NSHealthUpdateUsageDescription in Info.plist');
      addGap({ ...POLICY_REFERENCES['APP-1'], status: 'fail' }, issues);
    } else {
      passed.push('APP-1: Apple HealthKit usage description — Not applicable (non-mobile codebase)');
      addGap({ ...POLICY_REFERENCES['APP-1'], status: 'pass', remediation: 'N/A for non-mobile codebase' }, []);
    }
  }

  // APP-2 Apple Privacy Manifest
  {
    const manifest = files.find(f => f.relativePath.toLowerCase().includes('privacyinfo.xcprivacy'));
    if (manifest) {
      passed.push('Apple Privacy Manifest (PrivacyInfo.xcprivacy) detected');
      evidence.push({ file: manifest.relativePath, snippet: 'PrivacyInfo.xcprivacy', note: 'Apple Privacy Manifest declared' });
      addGap({ ...POLICY_REFERENCES['APP-2'], status: 'pass' }, []);
    } else if (hasMobile) {
      const issues: CodeIssue[] = [{
        file: 'ios/<App>/PrivacyInfo.xcprivacy — NOT FOUND',
        line: 0,
        snippet: '<!-- PrivacyInfo.xcprivacy file absent from repository -->',
        explanation: 'Since May 1 2024, Apple requires all apps (and any third-party SDKs you bundle) to ship a PrivacyInfo.xcprivacy file declaring which privacy-impacting APIs are accessed, what data types are collected, and whether tracking domains are used. Without it your app will be rejected at upload.',
        severity: 'error',
      }];
      failed.push('Apple Privacy Manifest (PrivacyInfo.xcprivacy) not found');
      addGap({ ...POLICY_REFERENCES['APP-2'], status: 'fail' }, issues);
    } else {
      passed.push('APP-2: Apple Privacy Manifest — Not applicable (non-mobile codebase)');
      addGap({ ...POLICY_REFERENCES['APP-2'], status: 'pass', remediation: 'N/A for non-mobile codebase' }, []);
    }
  }

  // APP-3 In-App Account Deletion
  {
    const hits = findAllHits(srcFiles, ACCOUNT_DELETION_PATS);
    if (hits.length > 0) {
      passed.push(`In-app account deletion found in ${new Set(hits.map(h => h.file)).size} file(s)`);
      evidence.push({ file: hits[0].file, line: hits[0].line, snippet: hits[0].snippet, note: 'Account deletion flow detected' });
      addGap({ ...POLICY_REFERENCES['APP-3'], status: 'pass' }, []);
    } else {
      const issues: CodeIssue[] = [{
        file: 'src/* — NO deleteAccount() FOUND',
        line: 0,
        snippet: '// Expected: async function deleteAccount() { await api.delete("/user"); }',
        explanation: 'Apple requires that every app allowing account creation must also provide an in-app way to permanently delete the account and all associated data. The review team tests this during submission. Add a deleteAccount() function reachable from the app\'s settings screen.',
        severity: 'error',
      }];
      failed.push('In-app account deletion not found — Apple App Store Review Guideline 5.1.1');
      addGap({ ...POLICY_REFERENCES['APP-3'], status: 'fail' }, issues);
    }
  }

  // APP-ATS: App Transport Security
  {
    const violations = findAllHits(plistFiles, ATS_VIOLATION_PATS);
    const base = {
      checkId: 'APP-ATS', checkName: 'App Transport Security (ATS)',
      platform: 'Apple' as const, severity: 'Blocking' as const,
      policy: 'Apple App Store Review Guideline 5.1.1 — Data Collection and Storage',
      effectiveDate: 'iOS 9+',
      remediation: 'Remove NSAllowsArbitraryLoads. All connections must use HTTPS. Use NSExceptionDomains with TLSMinimumSupportedProtocol for specific HTTP domains only if absolutely required.',
    };
    if (violations.length > 0) {
      const issues: CodeIssue[] = violations.map(v => ({
        file: v.file, line: v.line, snippet: v.snippet,
        explanation: 'NSAllowsArbitraryLoads = YES disables App Transport Security, allowing unencrypted HTTP traffic. This is a security vulnerability. Apple may reject apps with arbitrary loads enabled — especially health apps that handle sensitive data. Remove this key.',
        severity: 'error' as const,
      }));
      failed.push(`ATS disabled (NSAllowsArbitraryLoads) in ${new Set(violations.map(v => v.file)).size} Info.plist file(s)`);
      addGap({ ...base, status: 'fail' }, issues);
    } else {
      passed.push('No ATS violations detected');
      addGap({ ...base, status: 'pass' }, []);
    }
  }

  // APP-SAFE-AREA: Safe Area / Dynamic Island
  {
    const hits = findAllHits(srcFiles, SAFE_AREA_PATS);
    const base = {
      checkId: 'APP-SAFE-AREA', checkName: 'Safe Area / Dynamic Island Support',
      platform: 'Apple' as const, severity: 'Advisory' as const,
      policy: 'Apple Human Interface Guidelines — Layout',
      effectiveDate: 'iOS 11 / iPhone X+',
      remediation: 'Wrap root views in <SafeAreaView> (React Native) or constrain to view.safeAreaLayoutGuide (UIKit). Never hardcode top/bottom insets — they differ per device.',
    };
    if (hits.length > 0) {
      passed.push('Safe area layout support detected');
      addGap({ ...base, status: 'pass' }, []);
    } else if (hasIos || hasMobile) {
      const issues: CodeIssue[] = [{
        file: 'src/screens/* — NO SafeAreaView FOUND',
        line: 0,
        snippet: '// Missing: import { SafeAreaView } from "react-native-safe-area-context"',
        explanation: 'No SafeAreaView or safeAreaLayoutGuide usage detected. On iPhone X, 12, 14 Pro, 15, and Dynamic Island models, content without safe-area handling is clipped by the notch, status bar, or home indicator. Apple reviewers screenshot these issues.',
        severity: 'warning',
      }];
      warnings.push('No safe area support detected — may cause UI clipping on iPhone notch / Dynamic Island');
      addGap({ ...base, status: 'fail' }, issues);
    } else {
      passed.push('APP-SAFE-AREA: Safe Area Support — Not applicable (non-mobile codebase)');
      addGap({ ...base, status: 'pass', remediation: 'N/A for non-mobile codebase' }, []);
    }
  }

  // APP-SIGN-IN: Sign In with Apple
  {
    const hasThirdParty = findFirstEvidence(srcFiles, THIRD_PARTY_OAUTH_PATS);
    const hasAppleSignIn = findFirstEvidence(srcFiles, SIGN_IN_APPLE_PATS);
    const base = {
      checkId: 'APP-SIGN-IN', checkName: 'Sign In with Apple',
      platform: 'Apple' as const, severity: 'Blocking' as const,
      policy: 'Apple App Store Review Guideline 4.8',
      effectiveDate: 'June 30, 2020',
      remediation: 'Add ASAuthorizationAppleIDProvider alongside any Google/Facebook sign-in. Present the Apple button at the same prominence as other social login buttons.',
    };
    if (hasThirdParty && !hasAppleSignIn && hasMobile) {
      const issues: CodeIssue[] = [{
        file: hasThirdParty.file!, line: hasThirdParty.line ?? 0, snippet: hasThirdParty.snippet,
        explanation: 'Third-party login (Google/Facebook/OAuth) detected without Sign In with Apple. Apple Guideline 4.8 mandates that apps offering third-party social login must also present Sign In with Apple as an equal option. Apps are rejected if this is missing.',
        severity: 'error',
      }];
      failed.push('Third-party OAuth without Sign In with Apple — Guideline 4.8 violation');
      addGap({ ...base, status: 'fail' }, issues);
    } else if (hasAppleSignIn) {
      passed.push('Sign In with Apple detected');
      addGap({ ...base, status: 'pass' }, []);
    } else {
      passed.push('Sign In with Apple not required or already compliant (non-mobile context)');
      addGap({ ...base, status: 'pass' }, []);
    }
  }

  // APP-ATT: App Tracking Transparency
  {
    const hasThirdParty = findFirstEvidence(srcFiles, THIRD_PARTY_OAUTH_PATS);
    const hasATT = findFirstEvidence(srcFiles, ATT_PATS);
    const base = {
      checkId: 'APP-ATT', checkName: 'App Tracking Transparency (ATT)',
      platform: 'Apple' as const, severity: 'Advisory' as const,
      policy: 'Apple App Store Review Guideline 5.1.2 — Data Use and Sharing',
      effectiveDate: 'April 26, 2021',
      remediation: 'Call ATTrackingManager.requestTrackingAuthorization() before accessing IDFA or cross-app tracking data. Add NSUserTrackingUsageDescription to Info.plist explaining why you track.',
    };
    if (hasATT) {
      passed.push('ATT framework usage detected');
      addGap({ ...base, status: 'pass' }, []);
    } else if (hasThirdParty && hasMobile) {
      const issues: CodeIssue[] = [{
        file: hasThirdParty.file!, line: hasThirdParty.line ?? 0, snippet: hasThirdParty.snippet,
        explanation: 'Third-party auth/analytics detected but no ATTrackingManager.requestTrackingAuthorization call found. If analytics SDKs or advertising networks track users across apps, you must request ATT permission first or Apple will reject the app.',
        severity: 'warning',
      }];
      warnings.push('Third-party OAuth/analytics found without ATT request — may be required');
      addGap({ ...base, status: 'fail' }, issues);
    } else {
      passed.push('APP-ATT: App Tracking Transparency — Not applicable (non-mobile codebase)');
      addGap({ ...base, status: 'pass' }, []);
    }
  }

  // APP-CRASH: Crash Reporting
  {
    const hits = findAllHits(srcFiles, CRASHLYTICS_PATS);
    const base = {
      checkId: 'APP-CRASH', checkName: 'Crash Reporting Integration',
      platform: 'Apple' as const, severity: 'Advisory' as const,
      policy: 'Apple App Store Connect — Crash-free rate signal',
      effectiveDate: 'Ongoing',
      remediation: 'Integrate Firebase Crashlytics, Sentry, or Bugsnag. Monitor and fix crashes before release. Apple surfaces crash-free rate in App Store Connect and can remove apps with sustained high crash rates.',
    };
    if (hits.length > 0) {
      passed.push('Crash reporting SDK detected');
      addGap({ ...base, status: 'pass' }, []);
    } else if (hasMobile) {
      const issues: CodeIssue[] = [{
        file: 'src/* — NO crash SDK detected',
        line: 0,
        snippet: '// Missing: import * as Sentry from "@sentry/react-native"',
        explanation: 'No crash reporting SDK detected. Apple tracks crash-free sessions for every app in App Store Connect. Apps with high crash rates are flagged and can be removed. Integrate Crashlytics or Sentry before submission and triage crashes post-launch.',
        severity: 'warning',
      }];
      warnings.push('No crash reporting SDK detected — recommended before App Store submission');
      addGap({ ...base, status: 'fail' }, issues);
    } else {
      passed.push('APP-CRASH: Crash Reporting — Not applicable (non-mobile codebase)');
      addGap({ ...base, status: 'pass' }, []);
    }
  }

  // APP-ENCRYPT: Encryption Export Compliance
  {
    const usesEncryption = findFirstEvidence(srcFiles, ENCRYPTION_PATS);
    const hasDecl = findFirstEvidence(plistFiles, ENCRYPTION_DECL_PATS);
    const base = {
      checkId: 'APP-ENCRYPT', checkName: 'Encryption Export Compliance',
      platform: 'Both' as const, severity: 'Blocking' as const,
      policy: 'Apple App Store Connect — US Export Administration Regulations (EAR)',
      effectiveDate: 'Ongoing',
      remediation: 'Add ITSAppUsesNonExemptEncryption = NO to Info.plist if you only use standard HTTPS/TLS. If you implement custom or non-standard encryption, set YES and provide an Encryption Registration Number (ERN) or ENC.',
    };
    if (hasDecl) {
      passed.push('Encryption export compliance declared in Info.plist');
      addGap({ ...base, status: 'pass' }, []);
    } else if (usesEncryption && hasMobile) {
      const issues: CodeIssue[] = [{
        file: usesEncryption.file!, line: usesEncryption.line ?? 0, snippet: usesEncryption.snippet,
        explanation: 'Encryption APIs detected but ITSAppUsesNonExemptEncryption is not declared in Info.plist. Apple requires every app that uses encryption to answer export compliance questions. For apps using only HTTPS, add: <key>ITSAppUsesNonExemptEncryption</key><false/>',
        severity: 'error',
      }];
      failed.push('Encryption used but ITSAppUsesNonExemptEncryption not declared in Info.plist');
      addGap({ ...base, status: 'fail' }, issues);
    } else {
      passed.push('Encryption export compliance not required or already configured');
      addGap({ ...base, status: 'pass' }, []);
    }
  }

  // APP-PRIVACY-POLICY: Privacy Policy
  {
    const hits = findAllHits(srcFiles, PRIVACY_POLICY_PATS);
    const base = {
      checkId: 'APP-PRIVACY-POLICY', checkName: 'Privacy Policy URL',
      platform: 'Both' as const, severity: 'Blocking' as const,
      policy: 'Apple App Store Guideline 5.1.1 & Google Play — Privacy policy required for all apps',
      effectiveDate: 'Ongoing',
      remediation: 'Add your privacy policy URL to App Store Connect and Google Play Console. Expose the link inside the app (Settings screen or onboarding). The policy must cover data collected, how it is used, with whom it is shared, and user deletion rights.',
    };
    if (hits.length > 0) {
      passed.push(`Privacy policy reference detected in ${new Set(hits.map(h => h.file)).size} file(s)`);
      addGap({ ...base, status: 'pass' }, []);
    } else {
      const issues: CodeIssue[] = [{
        file: 'src/* — NO privacy policy URL found',
        line: 0,
        snippet: '// Missing: const PRIVACY_POLICY_URL = "https://yourapp.com/privacy"',
        explanation: 'No privacy policy URL reference detected. Both Apple and Google reject health apps that do not have a privacy policy linked in the store listing AND accessible within the app. The policy must specifically cover health data collection and user rights.',
        severity: 'error',
      }];
      failed.push('No privacy policy URL reference — required by both Apple and Google for health apps');
      addGap({ ...base, status: 'fail' }, issues);
    }
  }

  // APP-A11Y: Accessibility
  {
    const hits = findAllHits(srcFiles, ACCESSIBILITY_PATS);
    const base = {
      checkId: 'APP-A11Y', checkName: 'Accessibility Support',
      platform: 'Both' as const, severity: 'Advisory' as const,
      policy: 'Apple HIG Accessibility / Google Play Accessibility Guidelines',
      effectiveDate: 'Ongoing',
      remediation: 'Add accessibilityLabel to every interactive iOS element and contentDescription to every Android interactive element. Test with VoiceOver (iOS) and TalkBack (Android). Health apps are particularly scrutinised for accessibility.',
    };
    if (hits.length > 0) {
      passed.push('Accessibility attributes detected in source');
      addGap({ ...base, status: 'pass' }, []);
    } else {
      const issues: CodeIssue[] = [{
        file: 'src/components/* — NO accessibilityLabel / contentDescription FOUND',
        line: 0,
        snippet: '// Missing: <Button accessibilityLabel="Submit health data" />',
        explanation: 'No accessibility labels or content descriptions detected. Apple reviewers test health apps with VoiceOver — unlabelled buttons and images cause rejections. Google Play also flags accessibility issues. Add accessibilityLabel (iOS) / contentDescription (Android) to all interactive and informational elements.',
        severity: 'warning',
      }];
      warnings.push('No accessibility attributes found — advisory for health app submissions');
      addGap({ ...base, status: 'fail' }, issues);
    }
  }

  // APP-TOS: Terms of Service
  {
    const hits = findAllHits(srcFiles, TOS_PATS);
    const base = {
      checkId: 'APP-TOS', checkName: 'Terms of Service',
      platform: 'Both' as const, severity: 'Advisory' as const,
      policy: 'Apple / Google — Store listing requirements for health apps',
      effectiveDate: 'Ongoing',
      remediation: 'Add a Terms of Service URL to App Store Connect and Play Console. Surface the link in onboarding and settings. Health apps must state user rights, data use limitations, and indemnification for medical decisions.',
    };
    if (hits.length > 0) {
      passed.push('Terms of service reference detected');
      addGap({ ...base, status: 'pass' }, []);
    } else {
      const issues: CodeIssue[] = [{
        file: 'src/* — NO termsOfService URL found',
        line: 0,
        snippet: '// Missing: const TERMS_URL = "https://yourapp.com/terms"',
        explanation: 'No Terms of Service reference detected. Health apps that collect data or provide wellness guidance are expected to present ToS during onboarding. A missing ToS is a common soft rejection reason and leaves you legally exposed if users make medical decisions based on your app.',
        severity: 'warning',
      }];
      warnings.push('No Terms of Service reference found');
      addGap({ ...base, status: 'fail' }, issues);
    }
  }

  // APP-6: Regulated Medical Device (Apple, Conditional)
  {
    const regionalFiles = srcFiles.filter(f => REGIONAL_TARGETING_PATS.some(p => p.test(f.content)));
    if (regionalFiles.length > 0 && hasMobile) {
      const issues: CodeIssue[] = regionalFiles.slice(0, 3).map(f => {
        const pat = REGIONAL_TARGETING_PATS.find(p => p.test(f.content))!;
        const m = pat.exec(f.content)!;
        return {
          file: f.relativePath, line: getLineNumber(f.content, m.index),
          snippet: f.content.slice(Math.max(0, m.index - 40), m.index + 100).replace(/\n/g, ' ').trim(),
          explanation: 'EEA/UK/US targeting signal detected. Since March 26 2026, Apple requires apps distributed in these regions whose primary category is Health & Fitness or Medical to declare regulated medical device status in App Store Connect. Failure blocks publishing.',
          severity: 'error' as const,
        };
      });
      warnings.push(`EEA/UK/US targeting detected in ${regionalFiles.length} file(s) — Apple regulated medical device declaration required`);
      addGap({ ...POLICY_REFERENCES['APP-6'], status: 'fail', severity: 'Blocking' }, issues);
    } else {
      passed.push('APP-6: Apple regulated medical device status not required or no targeting signals');
      addGap({ ...POLICY_REFERENCES['APP-6'], status: 'pass', severity: 'Advisory' }, []);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // GOOGLE PLAY CHECKS
  // ─────────────────────────────────────────────────────────────────────────────

  // APP-4A Health Apps Declaration (Google)
  {
    const hits = findAllHits(srcFiles, DATA_SAFETY_PATS);
    if (hits.length > 0) {
      passed.push('Google Play Data Safety / Health declaration patterns detected');
      addGap({ ...POLICY_REFERENCES['APP-4A'], status: 'pass' }, []);
    } else if (hasMobile) {
      const issues: CodeIssue[] = [{
        file: 'src/* — NO health declaration / data safety references found',
        line: 0,
        snippet: '// Missing: dataSafety, health_declaration, healthAppsDeclaration references',
        explanation: 'Google Play requires all health apps to complete the Health Apps Declaration form in Play Console (App content > Policy > Health apps declaration) AND to complete the Data Safety section accurately. No code references to these were detected. The declaration is mandatory and blocking.',
        severity: 'error',
      }];
      failed.push('Google Play Health Apps Declaration not detected');
      addGap({ ...POLICY_REFERENCES['APP-4A'], status: 'fail' }, issues);
    } else {
      passed.push('APP-4A: Google Play Health Declaration — Not applicable (non-mobile codebase)');
      addGap({ ...POLICY_REFERENCES['APP-4A'], status: 'pass' }, []);
    }
  }

  // APP-4B Medical Disclaimer (Google)
  {
    const hits = findAllHits(srcFiles, MEDICAL_DISCLAIMER_PATS);
    if (hits.length > 0) {
      passed.push('Medical disclaimer language detected');
      evidence.push({ file: hits[0].file, line: hits[0].line, snippet: hits[0].snippet, note: 'Medical disclaimer found' });
      addGap({ ...POLICY_REFERENCES['APP-4B'], status: 'pass' }, []);
    } else if (hasMobile) {
      const issues: CodeIssue[] = [{
        file: 'src/* — NO medical disclaimer text found',
        line: 0,
        snippet: '// Missing: "This app is not a medical device and does not diagnose, treat, or prevent any condition."',
        explanation: 'Google Play (effective April 15 2026) requires health apps to display a clear disclaimer that the app is not a medical device and cannot diagnose, treat, cure, or prevent any condition. Add this to your app description, onboarding screen, and settings. Absence is a rejection reason.',
        severity: 'error',
      }];
      failed.push('Medical disclaimer not found — Google Play Health Content Policy (April 2026)');
      addGap({ ...POLICY_REFERENCES['APP-4B'], status: 'fail' }, issues);
    } else {
      passed.push('APP-4B: Google Play Medical Disclaimer — Not applicable (non-mobile codebase)');
      addGap({ ...POLICY_REFERENCES['APP-4B'], status: 'pass' }, []);
    }
  }

  // APP-5 Health Connect (Google)
  {
    const hits = findAllHits(androidFiles, HEALTH_CONNECT_PATS);
    if (hits.length > 0) {
      passed.push('Android Health Connect API usage detected');
      evidence.push({ file: hits[0].file, line: hits[0].line, snippet: hits[0].snippet, note: 'Health Connect usage detected' });
      addGap({ ...POLICY_REFERENCES['APP-5'], status: 'pass' }, []);

      // Sub-check: broad BODY_SENSORS
      const broadHits = findAllHits(androidFiles, BROAD_SENSOR_PATS);
      if (broadHits.length > 0) {
        const issues: CodeIssue[] = broadHits.map(h => ({
          file: h.file, line: h.line, snippet: h.snippet,
          explanation: 'android.permission.BODY_SENSORS is deprecated for Android 16+ (April 2026). Replace with granular android.permission.health.READ_HEART_RATE, READ_STEPS, READ_SLEEP, etc. Google Play will reject new submissions using this broad permission.',
          severity: 'error' as const,
        }));
        failed.push(`Broad BODY_SENSORS permission used in ${broadHits.length} location(s) — must be replaced with granular health permissions`);
        allCodeIssues.push(...issues);
        gaps.push({
          checkId: 'APP-5B', checkName: 'Granular Health Permissions (Android 16+)',
          platform: 'Google', severity: 'Blocking', status: 'fail',
          policy: 'Google Play Health & Fitness — Granular Permissions (Android 16)',
          effectiveDate: 'April 15, 2026',
          remediation: 'Replace android.permission.BODY_SENSORS with specific android.permission.health.READ_* permissions.',
          codeIssues: issues,
        });
      }
    } else if (hasAndroid || hasMobile) {
      const issues: CodeIssue[] = [{
        file: 'android/app/src/main/* — NO Health Connect integration found',
        line: 0,
        snippet: '// Missing: implementation "androidx.health.connect:connect-client:..."',
        explanation: 'No Health Connect API (androidx.health.connect) detected. Google Play now requires Android health apps to migrate away from raw SensorManager/ContentResolver health data to Health Connect. Without this migration, new Play Store submissions for health data access may be rejected.',
        severity: 'warning',
      }];
      warnings.push('No Android Health Connect integration detected');
      addGap({ ...POLICY_REFERENCES['APP-5'], status: 'fail' }, issues);
    } else {
      passed.push('APP-5: Android Health Connect — Not applicable (non-mobile codebase)');
      addGap({ ...POLICY_REFERENCES['APP-5'], status: 'pass' }, []);
    }
  }

  // APP-PERM-RATIONALE: Dangerous Permission Rationale (Google)
  {
    const permHits = findAllHits(androidFiles, DANGEROUS_PERM_PATS);
    const hasRationale = findFirstEvidence(srcFiles, PERM_RATIONALE_PATS);
    const base = {
      checkId: 'APP-PERM-RATIONALE', checkName: 'Dangerous Permission Rationale',
      platform: 'Google' as const, severity: 'Advisory' as const,
      policy: 'Google Play — Permission Best Practices for Health Apps',
      effectiveDate: 'Ongoing',
      remediation: 'For each dangerous permission, show a rationale dialog using shouldShowRequestPermissionRationale() before calling requestPermissions(). Explain specifically why the health feature needs that permission.',
    };
    if (permHits.length > 0 && !hasRationale && hasMobile) {
      const issues: CodeIssue[] = permHits.slice(0, 5).map(h => ({
        file: h.file, line: h.line, snippet: h.snippet,
        explanation: `Dangerous Android permission declared without a corresponding shouldShowRequestPermissionRationale() call. Google Play requires health apps to contextually explain why each sensitive permission (CAMERA, CONTACTS, LOCATION, MICROPHONE) is needed before requesting it.`,
        severity: 'warning' as const,
      }));
      warnings.push(`${permHits.length} dangerous permission(s) declared without rationale dialogs`);
      addGap({ ...base, status: 'fail' }, issues);
    } else {
      passed.push('Dangerous permissions rationale compliant or not applicable');
      addGap({ ...base, status: 'pass' }, []);
    }
  }

  // APP-NETWORK: Offline / Network State (Google)
  {
    const hits = findAllHits(srcFiles, NETWORK_STATE_PATS);
    const base = {
      checkId: 'APP-NETWORK', checkName: 'Offline / Network State Handling',
      platform: 'Google' as const, severity: 'Advisory' as const,
      policy: 'Google Play — Health App Stability Requirements',
      effectiveDate: 'Ongoing',
      remediation: 'Use NetInfo (React Native) or ConnectivityManager (Android) to detect network state. Queue health data sync when offline and retry when connectivity is restored. Apps must not crash or silently lose data when the network drops.',
    };
    if (hits.length > 0) {
      passed.push('Network connectivity handling detected');
      addGap({ ...base, status: 'pass' }, []);
    } else if (hasMobile) {
      const issues: CodeIssue[] = [{
        file: 'src/* — NO network state checking found',
        line: 0,
        snippet: '// Missing: NetInfo.addEventListener() / ConnectivityManager.registerDefaultNetworkCallback()',
        explanation: 'No network state monitoring detected. Health apps that sync vitals, medication records, or appointments to a backend must handle offline gracefully — queuing data and retrying on reconnection. Crash-on-network-loss is a common Play Store rejection for health apps.',
        severity: 'warning',
      }];
      warnings.push('No offline/network state handling detected');
      addGap({ ...base, status: 'fail' }, issues);
    } else {
      passed.push('APP-NETWORK: Network connectivity handling compliant or not applicable');
      addGap({ ...base, status: 'pass' }, []);
    }
  }

  // APP-7: Organization Account (Google, Unverifiable)
  {
    const orgFiles = srcFiles.filter(f => ORG_ACCOUNT_PATS.some(p => p.test(f.content)));
    if (orgFiles.length > 0 && /individual[-_]?developer|individual[-_]?account/i.test(orgFiles[0].content)) {
      const issues: CodeIssue[] = [{
        file: orgFiles[0].relativePath, line: 1,
        snippet: '"individual developer" reference detected',
        explanation: 'References to an individual developer account detected. Google Play (April 15 2026) requires Medical/Health category apps to be published under an organization account. Individual accounts are blocked from publishing in this category.',
        severity: 'error',
      }];
      failed.push('Individual account references detected — organization account required for Google Play Health');
      addGap({ ...POLICY_REFERENCES['APP-7'], status: 'fail', severity: 'Blocking' }, issues);
    } else {
      addGap({ ...POLICY_REFERENCES['APP-7'], status: hasMobile ? 'unverifiable' : 'pass', staticAnalysisLimitation: POLICY_REFERENCES['APP-7'].staticAnalysisLimitation }, []);
    }
  }

  // APP-8: Regulatory Approval (Google, Unverifiable)
  {
    const hits = findAllHits(srcFiles, REGULATORY_APPROVAL_PATS);
    if (hits.length > 0) {
      passed.push('Regulatory approval references detected');
      evidence.push({ file: hits[0].file, line: hits[0].line, snippet: hits[0].snippet, note: 'Regulatory approval reference found' });
      addGap({ ...POLICY_REFERENCES['APP-8'], status: 'pass' }, []);
    } else {
      addGap({ ...POLICY_REFERENCES['APP-8'], status: hasMobile ? 'unverifiable' : 'pass', staticAnalysisLimitation: POLICY_REFERENCES['APP-8'].staticAnalysisLimitation }, []);
    }
  }

  // ── Platform Readiness ────────────────────────────────────────────────────────
  const appleBlocking = gaps.some(g => (g.platform === 'Apple' || g.platform === 'Both') && g.severity === 'Blocking' && g.status === 'fail');
  const appleAdvisory = gaps.some(g => (g.platform === 'Apple' || g.platform === 'Both') && g.severity === 'Advisory' && g.status === 'fail');
  const googleBlocking = gaps.some(g => (g.platform === 'Google' || g.platform === 'Both') && g.severity === 'Blocking' && g.status === 'fail');
  const googleAdvisory = gaps.some(g => (g.platform === 'Google' || g.platform === 'Both') && g.severity === 'Advisory' && g.status === 'fail');

  // ── Derive a meaningful 0–100 rawScore from gap analysis ─────────────────────
  // Only count verifiable items (passed + blocking-fail + advisory-fail).
  // Unverifiable items are excluded — cannot be held against a repo.
  const verifiableGaps = gaps.filter(g => g.status !== 'unverifiable');
  const totalVerifiable = verifiableGaps.length;
  let rawScore = 50; // sensible baseline when there is nothing verifiable
  if (totalVerifiable > 0) {
    const passedCount = verifiableGaps.filter(g => g.status === 'pass').length;
    const blockingFails = verifiableGaps.filter(g => g.severity === 'Blocking' && g.status === 'fail').length;
    const advisoryFails = verifiableGaps.filter(g => g.severity === 'Advisory' && g.status === 'fail').length;
    // Score: each passed item earns full weight; advisory failure = 0.5 penalty; blocking = full penalty
    const effectivePassed = passedCount + advisoryFails * 0.5; // advisory not passing gets half credit removed
    const weightedScore = (passedCount / totalVerifiable) * 100;
    // Deduct extra for blocking: each blocking failure costs an additional 5 pts beyond proportional loss
    const blockingPenalty = Math.min(30, blockingFails * 5);
    rawScore = Math.max(0, Math.min(100, Math.round(weightedScore - blockingPenalty)));
    void effectivePassed; // suppress unused warning
  }

  return {
    engineId: 'appstore',
    findings: { passed, failed, warnings },
    evidence,
    filesSampled: srcFiles.length,
    rawScore,
    gapAnalysis: {
      blocking: gaps.filter(g => g.severity === 'Blocking' && g.status === 'fail'),
      advisory: gaps.filter(g => g.severity === 'Advisory' && g.status === 'fail'),
      unverifiable: gaps.filter(g => g.status === 'unverifiable'),
      passed: gaps.filter(g => g.status === 'pass'),
    },
    platformReadiness: {
      apple: appleBlocking ? 'blocking' : appleAdvisory ? 'advisory' : 'ready',
      google: googleBlocking ? 'blocking' : googleAdvisory ? 'advisory' : 'ready',
    },
    allCodeIssues,
  };
}

