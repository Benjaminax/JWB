import type { WalkedFile } from '../fileWalker.js';
import type { EngineRawResult, EngineEvidence } from './d4Engine.js';
import { getFileAST } from '../ast/index.js';

const SOURCE_EXTENSIONS = [
  '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.go', '.kt', '.swift',
  '.cs', '.dart', '.rs', '.cpp', '.c', '.h', '.hpp', '.php', '.rb'
];

const STRICT_PHI_PATTERNS = [
  /\b(ssn|mrn|social_security|medical_record|medicalrecord|insurance_id|insuranceid|beneficiary)\b/i,
  /\bpatient[_\-.]?(id|name|email|phone|address|dob|dateofbirth)\b/i,
  /\b(diagnosis|treatment|medication|prescription|health_plan|healthplan)\b/i
];

export function runHipaaComplianceEngine(files: WalkedFile[]): EngineRawResult {
  const evidence: EngineEvidence[] = [];
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];

  const sourceFiles = files.filter(f => SOURCE_EXTENSIONS.includes(f.ext));

  const phiEvidence: EngineEvidence[] = [];
  const encryptionEvidence: EngineEvidence[] = [];
  const httpsEvidence: EngineEvidence[] = [];
  const insecureHttpFiles: string[] = [];
  const authEvidence: EngineEvidence[] = [];
  const auditEvidence: EngineEvidence[] = [];
  const baaEvidence: EngineEvidence[] = [];
  const breachEvidence: EngineEvidence[] = [];
  const minNecessaryEvidence: EngineEvidence[] = [];

  for (const file of sourceFiles) {
    const pathLower = file.relativePath.toLowerCase();
    if (pathLower.includes('test') || pathLower.includes('mock') || pathLower.includes('spec') || pathLower.includes('node_modules')) {
      continue;
    }

    const ast = getFileAST(file);

    // ── HIPAA-1: PHI Field Name Detection via AST Declarations & Object Properties ──
    for (const phiPat of STRICT_PHI_PATTERNS) {
      const phiProp = ast.findObjectProperties(phiPat)[0];
      const phiDecl = ast.findDeclarations(phiPat)[0];

      if (phiProp || phiDecl) {
        phiEvidence.push({
          file: file.relativePath,
          line: phiProp?.line || phiDecl?.line || 1,
          snippet: phiProp ? `Property: ${phiProp.key}` : `Declaration: ${phiDecl?.name}`,
          note: `PHI schema field declared in ${file.relativePath}`,
        });
        break;
      }
    }

    // ── HIPAA-2: Encryption ──
    const hasCryptoImp = ast.hasImport(/crypto|bcrypt|jsonwebtoken|jose|argon2|scrypt/i);
    const cryptoCall = ast.findCalls(/createCipher|createCipheriv|AES\.encrypt|bcrypt\.hash|encrypt/i)[0];
    if (hasCryptoImp || cryptoCall) {
      encryptionEvidence.push({
        file: file.relativePath,
        line: cryptoCall?.line || 1,
        snippet: cryptoCall?.snippet || 'Cryptographic module import',
        note: `Encryption verified via AST in ${file.relativePath}`,
      });
    }

    // ── HIPAA-3: Transport Security ──
    if (ast.hasObjectProperty(/ssl|secure|https/i, /true|https/i) || ast.hasCall(/https\.createServer/i)) {
      httpsEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'HTTPS Transport Configuration',
        note: `Secure transport verified via AST in ${file.relativePath}`,
      });
    }

    const insecureLiteral = ast.stringLiterals.find(s => /^http:\/\/(?!localhost|127\.0\.0\.1|schemas\.xmlsoap\.org|www\.w3\.org|terminology\.hl7\.org|loinc\.org|snomed\.info)/i.test(s.value));
    if (insecureLiteral) {
      insecureHttpFiles.push(file.relativePath);
    }

    // ── HIPAA-4: Access Control / Auth Middleware ──
    const authCall = ast.findCalls(/requireAuth|isAuthenticated|authMiddleware|passport\.authenticate|verifyToken|jwt\.verify|authorize|checkPermission/i)[0];
    if (authCall) {
      authEvidence.push({
        file: file.relativePath,
        line: authCall.line,
        snippet: authCall.snippet,
        note: `Authentication / authorization middleware verified via AST in ${file.relativePath}`,
      });
    }

    // ── HIPAA-5: Audit Logging ──
    const auditCall = ast.findCalls(/logger\.(info|warn|error|debug)|winston|bunyan|pino|auditLog/i)[0];
    if (auditCall) {
      auditEvidence.push({
        file: file.relativePath,
        line: auditCall.line,
        snippet: auditCall.snippet,
        note: `Audit logging call verified via AST in ${file.relativePath}`,
      });
    }

    // ── HIPAA-6: BAA & Agreements ──
    const hasBaa = ast.hasStringLiteral(/business[-_]?associate[-_]?agreement|BAA|data[-_]?processing[-_]?agreement/i) ||
      ast.hasDeclaration(/BusinessAssociateAgreement|BaaService/i);
    if (hasBaa) {
      baaEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'Business Associate Agreement reference',
        note: `BAA reference verified via AST in ${file.relativePath}`,
      });
    }

    // ── HIPAA-7: Breach Notification ──
    const hasBreach = ast.hasDeclaration(/BreachNotification|SecurityIncident|IncidentResponse/i) ||
      ast.hasRoute(/incident|breach/i);
    if (hasBreach) {
      breachEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'Breach notification / Incident response symbol',
        note: `Breach response handler verified via AST in ${file.relativePath}`,
      });
    }

    // ── HIPAA-8: Minimum Necessary Access ──
    const hasMinAccess = ast.hasDeclaration(/LeastPrivilege|DataMinimization|RoleBasedAccess/i) ||
      ast.hasCall(/hasPermission|checkScope|filterPhiFields/i);
    if (hasMinAccess) {
      minNecessaryEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'Minimum necessary access control symbol',
        note: `Data minimization access check verified via AST in ${file.relativePath}`,
      });
    }
  }

  // Summarize Findings
  if (phiEvidence.length > 0 && encryptionEvidence.length === 0) {
    failed.push(`PHI field names detected in ${phiEvidence.length} files without encryption (HIPAA §164.312 violation)`);
    evidence.push(phiEvidence[0]);
  } else if (phiEvidence.length > 0 && encryptionEvidence.length > 0) {
    passed.push(`PHI field names verified in ${phiEvidence.length} files with encryption protection`);
    evidence.push(phiEvidence[0]);
  } else if (phiEvidence.length === 0) {
    warnings.push('No PHI field names detected in AST schemas (may not be a health app)');
  }

  if (encryptionEvidence.length > 0) {
    passed.push(`Encryption AST patterns verified in ${encryptionEvidence.length} source files`);
    evidence.push(encryptionEvidence[0]);
  } else {
    failed.push('No encryption/cryptography AST symbols detected — PHI data may be stored/transmitted in plaintext');
  }

  if (httpsEvidence.length > 0 && insecureHttpFiles.length === 0) {
    passed.push('HTTPS / secure transport configured');
  } else if (insecureHttpFiles.length > 0) {
    failed.push(`Insecure HTTP URLs detected in ${insecureHttpFiles.length} files — ensure all production traffic uses HTTPS`);
  }

  if (authEvidence.length >= 3) {
    passed.push(`Authentication/authorization AST patterns verified in ${authEvidence.length} files`);
    evidence.push(authEvidence[0]);
  } else if (authEvidence.length > 0) {
    warnings.push(`Auth patterns found in only ${authEvidence.length} files — verify all PHI endpoints are protected`);
  } else {
    failed.push('No authentication/authorization middleware detected on API endpoints');
  }

  if (auditEvidence.length >= 2) {
    passed.push(`Audit/access logging AST symbols verified in ${auditEvidence.length} files (IHE ATNA compliance)`);
    evidence.push(auditEvidence[0]);
  } else if (auditEvidence.length === 1) {
    warnings.push('Limited audit logging detected — should cover all PHI access events');
  } else {
    failed.push('No audit logging detected — required by HIPAA Security Rule for PHI access tracking');
  }

  if (baaEvidence.length > 0) {
    passed.push(`Business Associate Agreement references verified in ${baaEvidence.length} files`);
    evidence.push(baaEvidence[0]);
  } else {
    warnings.push('No Business Associate Agreement references detected — ensure third-party PHI handlers have BAA in place');
  }

  if (breachEvidence.length > 0) {
    passed.push(`Breach notification readiness AST patterns verified in ${breachEvidence.length} files`);
    evidence.push(breachEvidence[0]);
  } else {
    warnings.push('No breach notification readiness patterns detected — HIPAA requires breach notification procedures');
  }

  if (minNecessaryEvidence.length > 0) {
    passed.push(`Minimum necessary access AST patterns verified in ${minNecessaryEvidence.length} files`);
    evidence.push(minNecessaryEvidence[0]);
  } else {
    warnings.push('No minimum necessary access patterns detected — HIPAA requires data minimization principles');
  }

  const totalVerifiable = passed.length + failed.length;
  let rawScore: number;
  if (totalVerifiable === 0) {
    rawScore = 50;
  } else {
    const passRatio = passed.length / totalVerifiable;
    const baseScore = Math.round(passRatio * 100);
    const failPenalty = Math.min(30, failed.length * 8);
    const warnPenalty = Math.min(15, warnings.length * 3);
    rawScore = Math.max(0, Math.min(100, baseScore - failPenalty - warnPenalty));
  }

  return {
    engineId: 'hipaaCompliance',
    findings: { passed, failed, warnings },
    evidence,
    filesSampled: sourceFiles.length,
    rawScore,
  };
}
