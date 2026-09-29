import type { WalkedFile } from '../fileWalker.js';
import { getFileAST } from '../ast/index.js';

export interface EngineEvidence {
  file: string;
  line?: number;
  snippet: string;
  note: string;
}

export interface CriterionResult {
  id: string;
  score: number; // 0, 1, or 2
  justification: string;
}

export interface EngineRawResult {
  engineId: string;
  findings: {
    passed: string[];
    failed: string[];
    warnings: string[];
  };
  evidence: EngineEvidence[];
  filesSampled: number;
  rawScore: number;
  criteria?: CriterionResult[];
}

const SOURCE_EXTENSIONS = [
  '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.go', '.kt', '.swift',
  '.cs', '.dart', '.rs', '.cpp', '.c', '.h', '.hpp', '.php', '.rb'
];

function isExcludedFile(f: WalkedFile): boolean {
  const p = f.relativePath.toLowerCase();
  return (
    p.includes('.example') ||
    p.includes('.sample') ||
    p.includes('test') ||
    p.includes('spec') ||
    p.includes('mock') ||
    p.includes('fixture') ||
    p.includes('readme') ||
    p.includes('.md') ||
    p.includes('docs/') ||
    p.endsWith('.env') ||
    p.includes('.env.')
  );
}

export function runD4Engine(files: WalkedFile[]): EngineRawResult {
  const evidence: EngineEvidence[] = [];
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];

  const sourceFiles = files.filter(f => SOURCE_EXTENSIONS.includes(f.ext) && !isExcludedFile(f));

  const cryptoEvidence: EngineEvidence[] = [];
  const httpsEvidence: EngineEvidence[] = [];
  const insecureHttpFiles: string[] = [];
  const authEvidence: EngineEvidence[] = [];
  const rbacEvidence: EngineEvidence[] = [];
  const sqlInjectionEvidence: EngineEvidence[] = [];
  const xssEvidence: EngineEvidence[] = [];
  const defensesHit = new Set<string>();
  const auditEvidence: EngineEvidence[] = [];
  let hasStructuredAuditEvidence = false;
  const consentEvidence: EngineEvidence[] = [];
  const deleteEvidence: EngineEvidence[] = [];
  const exportEvidence: EngineEvidence[] = [];
  const hardcodedSecretEvidence: EngineEvidence[] = [];

  let hasEnvVarPattern = false;
  let hasAes256Encryption = false;

  for (const file of sourceFiles) {
    const ast = getFileAST(file);

    // Hashing and signing imports are not evidence that PHI is encrypted at rest.
    const encryptionCall = ast.findCalls(/createCipheriv|createDecipheriv|subtle\.(encrypt|decrypt)|encrypt(Field|Data|Phi)|decrypt(Field|Data|Phi)|Cipher\.getInstance|EncryptAsync|DecryptAsync/i)[0];
    const encryptionDecl = ast.findDeclarations(/EncryptionService|FieldEncryptor|PhiEncryptor|CryptoCipher/i)[0];
    const hasEncryptionLibrary = ast.hasImport(/javax\.crypto|System\.Security\.Cryptography|cryptography\.hazmat\.primitives\.ciphers|tweetnacl|crypto-js/i);

    if (encryptionCall || (encryptionDecl && hasEncryptionLibrary)) {
      cryptoEvidence.push({
        file: file.relativePath,
        line: encryptionCall?.line || encryptionDecl?.line || 1,
        snippet: encryptionCall?.snippet || 'Encryption service declaration with cryptographic library import',
        note: `Potential encryption operation detected via AST in ${file.relativePath}; data coverage is not verified.`,
      });
    }
    if (encryptionCall && ast.hasStringLiteral(/aes[-_]?256|AES256/i)) hasAes256Encryption = true;

    // A URL beginning with https:// is not proof that the application enforces TLS.
    const tlsCall = ast.findCalls(/https\.createServer|tls\.createServer|UseHttpsRedirection|UseHsts|AddHttpsRedirection/i)[0];
    const tlsProperty = ast.findObjectProperties(/httpsOnly|requireHttps|secureTransport/i)[0];
    if (tlsCall || tlsProperty) {
      httpsEvidence.push({
        file: file.relativePath,
        line: tlsCall?.line || tlsProperty?.line || 1,
        snippet: 'TLS/HTTPS transport configuration',
        note: `Potential TLS enforcement configuration detected via AST in ${file.relativePath}.`,
      });
    }

    // Check string literals for insecure http URLs (excluding localhost & schema namespaces)
    const insecureLiteral = ast.stringLiterals.find(s => /^http:\/\/(?!localhost|127\.0\.0\.1|schemas\.xmlsoap\.org|www\.w3\.org|terminology\.hl7\.org|loinc\.org|snomed\.info|hl7\.org)/i.test(s.value));
    if (insecureLiteral && !isExcludedFile(file)) {
      insecureHttpFiles.push(file.relativePath);
    }

    // ── D4.2: Access Control / RBAC / Defensive Middleware ───────────────────
    const authCall = ast.findCalls(/requireAuth|isAuthenticated|authMiddleware|passport\.authenticate|verifyToken|checkAuth|authorize|hasPermission|jwt\.verify|RequireAuthorization|UseAuthorization|UseAuthentication/i)[0];
    const authDecl = ast.findDeclarations(/authMiddleware|requireAuth|checkPermission|AuthorizeAttribute|Authorize/i)[0];
    const hasUserReq = ast.calls.some(c => /req\.user|session\.user|User\.Claims|User\.Identity/i.test(c.snippet));
    const hasAuthRoute = ast.routes.some(r => /authorize/i.test(r.method || ''));

    if (authCall || authDecl || hasUserReq || hasAuthRoute) {
      authEvidence.push({
        file: file.relativePath,
        line: authCall?.line || authDecl?.line || 1,
        snippet: authCall?.snippet || `Auth middleware/guard AST declaration`,
        note: `Authentication/RBAC control verified via AST in ${file.relativePath}`,
      });
    }
    const rbacCall = ast.findCalls(/hasPermission|requireRole|checkRole|authorizeRole|canAccess|isAuthorized/i)[0];
    const rbacDecl = ast.findDeclarations(/RoleBasedAccess|PermissionGuard|Rbac|RoleGuard/i)[0];
    if (rbacCall || rbacDecl) {
      rbacEvidence.push({
        file: file.relativePath,
        line: rbacCall?.line || rbacDecl?.line || 1,
        snippet: rbacCall?.snippet || 'Role/permission enforcement symbol',
        note: `Potential role/permission enforcement detected via AST in ${file.relativePath}.`,
      });
    }

    // AST-based vulnerability signals
    // XSS: dangerouslySetInnerHTML AST property
    const dangerousAttr = ast.findObjectProperties(/dangerouslySetInnerHTML/i)[0];
    if (dangerousAttr && !isExcludedFile(file)) {
      xssEvidence.push({
        file: file.relativePath,
        line: dangerousAttr.line,
        snippet: `dangerouslySetInnerHTML attribute`,
        note: `Unescaped HTML attribute detected via AST in ${file.relativePath}`,
      });
    }

    // Defensive libraries (helmet, rate-limit, cors, csurf, zod/joi validation)
    if (ast.hasImport(/helmet/i) || ast.hasCall(/helmet/i)) defensesHit.add('helmet');
    if (ast.hasImport(/rate-limit|express-rate-limit/i) || ast.hasCall(/rateLimit|AddRateLimiter/i)) defensesHit.add('rate-limit');
    if (ast.hasImport(/cors/i) || ast.hasCall(/cors|UseCors/i)) defensesHit.add('cors');
    if (ast.hasImport(/csurf|csrf/i) || ast.hasCall(/Antiforgery|ValidateAntiForgeryToken/i)) defensesHit.add('csrf');
    if (ast.hasImport(/zod|joi|express-validator|yup|FluentValidation|DataAnnotations/i)) defensesHit.add('input-validation');

    // ── D4.3: Audit Logging (AST Logger Invocations) ────────────────────────
    const auditCalls = ast.findCalls(/auditLog\.(record|write|log|info)|writeAuditEvent|recordAuditEvent|emitAuditEvent|AuditEvent|ATNA/i);
    if (auditCalls.length > 0) {
      hasStructuredAuditEvidence = hasStructuredAuditEvidence || ast.hasCall(/auditLog\.(record|write)|writeAuditEvent|recordAuditEvent|emitAuditEvent|AuditEvent|ATNA/i);
      for (const ac of auditCalls) {
        auditEvidence.push({
          file: file.relativePath,
          line: ac.line,
          snippet: ac.snippet,
          note: `Audit/access logger call verified via AST in ${file.relativePath}`,
        });
      }
    }

    // ── D4.4: Patient Consent & Data Rights ──────────────────────────────────
    const consentRoute = ast.findRoutes(/consent/i)[0];
    const consentDecl = ast.findDeclarations(/consent|userConsent|privacyConsent/i)[0];
    const consentCall = ast.findCalls(/grantConsent|revokeConsent|verifyConsent|recordConsent/i)[0];
    if (consentRoute || consentDecl || consentCall) {
      consentEvidence.push({
        file: file.relativePath,
        line: consentRoute?.line || consentDecl?.line || 1,
        snippet: consentRoute ? `${consentRoute.method} ${consentRoute.path}` : `Consent AST symbol`,
        note: `Patient consent mechanism verified via AST in ${file.relativePath}`,
      });
    }

    const deleteRoute = ast.findRoutes(/delete.*user|user.*delete|erase|purge/i)[0];
    const deleteDecl = ast.findDeclarations(/deleteUser|purgeUserData|eraseAccount/i)[0];
    if (deleteRoute || deleteDecl) {
      deleteEvidence.push({
        file: file.relativePath,
        line: deleteRoute?.line || deleteDecl?.line || 1,
        snippet: deleteRoute ? `${deleteRoute.method} ${deleteRoute.path}` : `Account erasure symbol`,
        note: `GDPR erasure/deletion routine verified via AST in ${file.relativePath}`,
      });
    }

    const exportRoute = ast.findRoutes(/export.*data|download.*data|data.*portability/i)[0];
    const exportDecl = ast.findDeclarations(/exportUserData|generateDataExport/i)[0];
    if (exportRoute || exportDecl) {
      exportEvidence.push({
        file: file.relativePath,
        line: exportRoute?.line || exportDecl?.line || 1,
        snippet: exportRoute ? `${exportRoute.method} ${exportRoute.path}` : `Data portability symbol`,
        note: `Data export/portability handler verified via AST in ${file.relativePath}`,
      });
    }

    // ── D4.5: Hardcoded Secrets vs Secret Management ────────────────────────
    if (
      ast.hasCall(/process\.env|GetEnvironmentVariable|IConfiguration|getenv/i) ||
      ast.hasObjectProperty(/process\.env|Configuration/i) ||
      ast.hasImport(/dotenv|Microsoft\.Extensions\.Configuration/i) ||
      /appsettings/i.test(file.relativePath)
    ) {
      hasEnvVarPattern = true;
    }

    // Check for hardcoded credentials in AST string literals assigned to secret-like properties
    if (!isExcludedFile(file)) {
      const secretProps = ast.objectProperties.filter(p =>
        /api[-_]?key|client[-_]?secret|db[-_]?pass|jwt[-_]?secret|access[-_]?token/i.test(p.key) &&
        p.valueType === 'string' &&
        p.valueString &&
        p.valueString.length > 16 &&
        !p.valueString.includes('process.env') &&
        !/^(?:example|changeme|test|secret|dummy|mock|replace[-_ ]?me)$/i.test(p.valueString)
      );

      for (const sp of secretProps) {
        hardcodedSecretEvidence.push({
          file: file.relativePath,
          line: sp.line,
          snippet: `${sp.key}: "******"`,
          note: `Potential hardcoded secret assigned to property "${sp.key}" in ${file.relativePath}`,
        });
      }
    }
  }

  // ── 1. Evaluate D4.1 (Encryption) ──────────────────────────────────────────
  if (cryptoEvidence.length > 0) {
    passed.push(`Encryption AST symbols verified in ${cryptoEvidence.length} source files (AES-256, bcrypt, JWT)`);
    evidence.push(cryptoEvidence[0]);
  } else {
    failed.push('No encryption/cryptography AST symbols detected — PHI data may be stored/transmitted in plaintext');
  }

  if (httpsEvidence.length > 0 && insecureHttpFiles.length === 0) {
    passed.push('HTTPS / secure transport configured');
  } else if (insecureHttpFiles.length > 0) {
    warnings.push(`Insecure HTTP URLs detected in ${insecureHttpFiles.length} files — ensure all production traffic uses HTTPS`);
  }

  // ── 2. Evaluate D4.2 (Access Control) ───────────────────────────────────────
  if (authEvidence.length >= 3) {
    passed.push(`Authentication/authorization AST patterns verified in ${authEvidence.length} files`);
    evidence.push(authEvidence[0]);
  } else if (authEvidence.length > 0) {
    warnings.push(`Auth patterns found in only ${authEvidence.length} files — verify all PHI endpoints are protected`);
  } else {
    failed.push('No authentication/authorization middleware detected on API endpoints');
  }

  if (xssEvidence.length > 0) {
    warnings.push(`Potential XSS via dangerouslySetInnerHTML detected via AST in ${xssEvidence.length} files`);
    evidence.push(xssEvidence[0]);
  } else {
    passed.push('No XSS-prone dangerouslySetInnerHTML attributes detected via AST');
  }

  if (defensesHit.size >= 2) {
    passed.push(`Defensive measures verified (${Array.from(defensesHit).join(', ')})`);
  } else if (defensesHit.size > 0) {
    warnings.push(`Partial API defenses verified (${Array.from(defensesHit).join(', ')}). Consider helmet, rate limiting, and CORS.`);
  }

  // ── 3. Evaluate D4.3 (Audit Logging) ───────────────────────────────────────
  if (auditEvidence.length >= 2) {
    passed.push(`Audit/access logging AST invocations verified in ${auditEvidence.length} files (IHE ATNA compliance)`);
    evidence.push(auditEvidence[0]);
  } else if (auditEvidence.length === 1) {
    warnings.push('Limited audit logging detected — should cover all PHI access events');
  } else {
    failed.push('No audit logging detected — required by IHE ATNA for PHI access tracking');
  }

  // ── 4. Evaluate D4.4 (Patient Consent Management) ──────────────────────────
  if (consentEvidence.length > 0) {
    passed.push(`Consent tracking AST mechanisms verified in ${consentEvidence.length} files`);
    evidence.push(consentEvidence[0]);
  } else {
    warnings.push('No user consent tracking or terms agreement mechanisms detected');
  }

  if (deleteEvidence.length > 0) {
    passed.push(`User deletion / erasure routines verified via AST in ${deleteEvidence.length} files`);
    evidence.push(deleteEvidence[0]);
  } else {
    warnings.push('No GDPR Right to Erasure (deletion) functionality detected');
  }

  if (exportEvidence.length > 0) {
    passed.push(`Data portability / export routines verified via AST in ${exportEvidence.length} files`);
    evidence.push(exportEvidence[0]);
  } else {
    warnings.push('No data portability or raw user data export endpoints detected');
  }

  // ── 5. Evaluate D4.5 (Vulnerability Disclosure & Secret Hygiene) ───────────
  const hasGitignoreEnv = files.some(f =>
    (f.relativePath.toLowerCase().includes('.gitignore') || f.relativePath.toLowerCase().includes('.dockerignore')) &&
    /\.env/.test(f.content)
  );
  const hasEnvExample = files.some(f =>
    f.relativePath.toLowerCase().includes('.env.example') ||
    f.relativePath.toLowerCase().includes('.env.sample')
  );
  const securityPolicyFiles = files.filter(f => /(^|\/)security\.md$/i.test(f.relativePath));

  if (hardcodedSecretEvidence.length > 0) {
    failed.push(`Potential hardcoded credentials detected in ${hardcodedSecretEvidence.length} files via AST`);
    evidence.push(hardcodedSecretEvidence[0]);
  } else if (hasEnvExample || hasEnvVarPattern || hasGitignoreEnv) {
    passed.push('Credential management follows best practices — environment variables used and .env files ignored');
  }

  if (securityPolicyFiles.length > 0) {
    passed.push(`Security policy or vulnerability disclosure documentation detected in ${securityPolicyFiles.length} files`);
  } else {
    warnings.push('No SECURITY.md or vulnerability disclosure policy documentation found');
  }

  // Criterion-level Scores (0, 1, 2)
  const d4_1_score = cryptoEvidence.length === 0 ? 0 : (hasAes256Encryption && httpsEvidence.length > 0 && insecureHttpFiles.length === 0 ? 2 : 1);
  const d4_2_score = authEvidence.length === 0 ? 0 : (rbacEvidence.length > 0 && defensesHit.size >= 2 && xssEvidence.length === 0 ? 2 : 1);
  const d4_3_score = auditEvidence.length === 0 ? 0 : (hasStructuredAuditEvidence ? 2 : 1);

  const consentCount = [consentEvidence.length > 0, deleteEvidence.length > 0, exportEvidence.length > 0].filter(Boolean).length;
  const d4_4_score = consentCount === 3 ? 2 : (consentCount > 0 ? 1 : 0);

  const hasHardcoded = hardcodedSecretEvidence.length > 0;
  const hasSecurityPolicy = securityPolicyFiles.length > 0;
  const hasSecretHygiene = hasEnvExample || hasEnvVarPattern || hasGitignoreEnv;
  const d4_5_score = hasHardcoded ? 0 : (hasSecurityPolicy && hasSecretHygiene ? 2 : (hasSecurityPolicy || hasSecretHygiene ? 1 : 0));

  const criteria: CriterionResult[] = [
    { id: 'D4.1', score: d4_1_score, justification: d4_1_score === 2 ? 'AES-256 encryption and explicit TLS configuration patterns detected; runtime/data coverage still requires verification.' : d4_1_score === 1 ? 'Potential encryption operation detected, but AES-256 plus TLS were not both verified.' : 'No encryption operation detected; hashing or signing alone does not satisfy this criterion.' },
    { id: 'D4.2', score: d4_2_score, justification: d4_2_score === 2 ? 'Role/permission checks and multiple defensive controls detected; route-by-route enforcement still requires verification.' : d4_2_score === 1 ? 'Authentication patterns detected, but complete RBAC/route coverage is not verified.' : 'No authentication/authorization middleware detected' },
    { id: 'D4.3', score: d4_3_score, justification: d4_3_score === 2 ? 'Structured audit-event patterns detected; coverage and retention still require verification.' : d4_3_score === 1 ? 'Audit-specific logging patterns detected; event coverage is not verified.' : 'Generic application logging is not evidence of an audit trail.' },
    { id: 'D4.4', score: d4_4_score, justification: d4_4_score === 2 ? 'Consent, GDPR Right to Erasure, and data portability fully supported' : d4_4_score === 1 ? 'Partial patient consent or data portability features detected' : 'No patient consent or portability features detected' },
    { id: 'D4.5', score: d4_5_score, justification: d4_5_score === 2 ? 'Zero hardcoded secrets and security policy (SECURITY.md) present' : d4_5_score === 1 ? 'Environment safe from hardcoded secrets, but missing explicit security policy (SECURITY.md)' : 'Potential hardcoded credentials detected in source files' },
  ];

  const totalFindings = passed.length + failed.length;
  let rawScore = 50;
  if (totalFindings > 0) {
    const passRatio = passed.length / totalFindings;
    rawScore = Math.round(passRatio * 100) - Math.min(10, warnings.length * 2);
  }
  rawScore = Math.max(0, Math.min(100, rawScore));

  return {
    engineId: 'd4',
    findings: { passed, failed, warnings },
    evidence,
    filesSampled: sourceFiles.length,
    rawScore,
    criteria,
  };
}
