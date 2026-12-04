import { parseJsTs } from '../../backend/scanner/ast/jsTsParser.js';
import { parsePython, parseJson } from '../../backend/scanner/ast/polyglotParser.js';
import { runD1Engine } from '../../backend/scanner/engines/d1Engine.js';
import { runD4Engine } from '../../backend/scanner/engines/d4Engine.js';
import { runWhoSmartEngine } from '../../backend/scanner/engines/whoSmartEngine.js';
import { runSharedServicesEngine } from '../../backend/scanner/engines/sharedServicesEngine.js';
import { runAfricaReadinessEngine } from '../../backend/scanner/engines/africaReadinessEngine.js';
import { runFhirTerminologyEngine } from '../../backend/scanner/engines/fhirTerminologyEngine.js';
import { runHipaaComplianceEngine } from '../../backend/scanner/engines/hipaaComplianceEngine.js';
import { runBearerEngine } from '../../backend/scanner/engines/bearerEngine.js';
import type { WalkedFile } from '../../backend/scanner/fileWalker.js';

console.log('====================================================');
console.log('  AST-BASED STATIC SCANNER VALIDATION SUITE');
console.log('====================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string) {
  totalTests++;
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  [FAIL] ${testName}`);
    process.exitCode = 1;
  }
}

// ── Test 1: Comments vs AST Syntax Separation ─────────────────────────────────
console.log('1. Testing Comments vs Executable AST Distinction:');
const commentCode = `
// import { Patient } from '@types/fhir';
// TODO: Use bcrypt.hash('password', 10);
/*
  class Observation {
    resourceType = 'Observation';
  }
  crypto.createCipheriv('aes-256-gcm', key, iv);
*/
const dummyMessage = "Patient observation data is confidential";
console.log(dummyMessage);
`;

const parsedComments = parseJsTs(commentCode, 'dummy.ts');
assert(!parsedComments.hasDeclaration('Observation'), 'No AST class declaration found for commented-out Observation');
assert(!parsedComments.hasCall(/createCipheriv|hash/i), 'No AST calls found inside comments');
assert(!parsedComments.hasImport(/fhir/i), 'No AST imports found inside comments');
assert(parsedComments.comments.length >= 2, 'Comments captured in comments array');
assert(parsedComments.hasStringLiteral(/Patient observation/i), 'String literal detected in stringLiterals array');

// ── Test 2: Real AST Declarations, Imports & Calls ───────────────────────────
console.log('\n2. Testing Real AST Symbol Extraction (TS/JSX):');
const realTsCode = `
import { Patient, Observation } from '@types/fhir';
import bcrypt from 'bcrypt';
import express from 'express';

export interface ClinicalRecord {
  patientId: string;
  condition: string;
}

export class FhirService {
  async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 12);
  }
}

const app = express();
app.get('/fhir/Patient/:id', (req, res) => {
  res.json({ resourceType: 'Patient', id: req.params.id });
});
`;

const parsedReal = parseJsTs(realTsCode, 'service.ts');
assert(parsedReal.hasImport('bcrypt'), 'Import "bcrypt" detected via AST');
assert(parsedReal.hasImport('@types/fhir'), 'Import "@types/fhir" detected via AST');
assert(parsedReal.hasDeclaration('ClinicalRecord', 'interface'), 'Interface "ClinicalRecord" detected via AST');
assert(parsedReal.hasDeclaration('FhirService', 'class'), 'Class "FhirService" detected via AST');
assert(parsedReal.hasCall(/bcrypt\.hash/i), 'Call "bcrypt.hash" detected via AST');
assert(parsedReal.hasRoute('/fhir/Patient/:id', 'GET'), 'Route "GET /fhir/Patient/:id" detected via AST');
assert(parsedReal.hasObjectProperty('resourceType', 'Patient'), 'Object property "resourceType: Patient" detected via AST');

// ── Test 3: Python AST & Docstring Handling ──────────────────────────────────
console.log('\n3. Testing Python AST Parser & Docstrings:');
const pythonCode = `
"""
Module Docstring:
crypto.createCipheriv should not be detected here
class FakePatient: pass
"""
import bcrypt
from cryptography.hazmat.primitives.ciphers import Cipher

# Single line comment: def fake_func(): pass

class PatientRepository:
    def encrypt_phi(self, data):
        """Docstring inside function"""
        cipher = Cipher.algorithms.AES(key)
        return bcrypt.hashpw(data, salt)
`;

const parsedPy = parsePython(pythonCode, 'repo.py');
assert(parsedPy.hasImport('bcrypt'), 'Python import "bcrypt" detected');
assert(parsedPy.hasDeclaration('PatientRepository', 'class'), 'Python class "PatientRepository" detected');
assert(parsedPy.hasDeclaration('encrypt_phi', 'function'), 'Python function "encrypt_phi" detected');
assert(!parsedPy.hasDeclaration('FakePatient'), 'Docstring class "FakePatient" ignored');
assert(parsedPy.hasCall(/bcrypt\.hashpw/i), 'Python method call "bcrypt.hashpw" detected');

// ── Test 4: JSON AST Parsing (FHIR Schema) ───────────────────────────────────
console.log('\n4. Testing JSON AST Parser (FHIR Resource):');
const jsonCode = JSON.stringify({
  resourceType: 'ValueSet',
  id: 'adverse-event-type',
  url: 'http://hl7.org/fhir/ValueSet/adverse-event-type',
  compose: {
    include: [
      {
        system: 'http://snomed.info/sct',
        concept: [{ code: '370847001' }]
      }
    ]
  }
}, null, 2);

const parsedJson = parseJson(jsonCode, 'valueset.json');
assert(parsedJson.hasDeclaration('ValueSet', 'type'), 'JSON resourceType "ValueSet" detected as declaration');
assert(parsedJson.hasObjectProperty('system', /snomed\.info/i), 'JSON system "snomed.info" detected');

// ── Test 5: End-to-End Engine Validation ──────────────────────────────────────
console.log('\n5. Testing Scanner Engines with Mock WalkedFiles:');
const mockFiles: WalkedFile[] = [
  {
    absolutePath: '/app/src/fhir/patient.ts',
    relativePath: 'src/fhir/patient.ts',
    ext: '.ts',
    content: realTsCode,
    sanitizedContent: realTsCode,
    sizeBytes: realTsCode.length,
    truncated: false,
  },
  {
    absolutePath: '/app/src/security/auth.ts',
    relativePath: 'src/security/auth.ts',
    ext: '.ts',
    content: `
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import https from 'https';
import { logger } from '../logger';

export function authMiddleware(req, res, next) {
  const token = req.headers.authorization;
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const tlsServer = https.createServer(tlsOptions, app);
  logger.info('User authenticated: ' + decoded.id);
  auditLog.record({ action: 'user.authenticated', subjectId: decoded.id });
  next();
}

export function deleteUserData(userId: string) {
  logger.warn('Purging user data: ' + userId);
}
`,
    sanitizedContent: '',
    sizeBytes: 300,
    truncated: false,
  },
  {
    absolutePath: '/app/src/sync/offline.ts',
    relativePath: 'src/sync/offline.ts',
    ext: '.ts',
    content: `
import PouchDB from 'pouchdb';
const localDb = new PouchDB('health_records');
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
`,
    sanitizedContent: '',
    sizeBytes: 200,
    truncated: false,
  },
  {
    absolutePath: '/app/src/channels/ussd.ts',
    relativePath: 'src/channels/ussd.ts',
    ext: '.ts',
    content: `
import africasTalking from 'africastalking';
export async function sendChwSms(to: string, message: string) {
  const sms = africasTalking.SMS;
  await sms.send({ to: [to], message });
}
`,
    sanitizedContent: '',
    sizeBytes: 250,
    truncated: false,
  },
  {
    absolutePath: '/app/resources/valueset.json',
    relativePath: 'resources/valueset.json',
    ext: '.json',
    content: jsonCode,
    sanitizedContent: jsonCode,
    sizeBytes: jsonCode.length,
    truncated: false,
  }
];

const d1Result = runD1Engine(mockFiles);
assert(d1Result.criteria?.find(c => c.id === 'D1.1')?.score! >= 1, 'D1.1 (FHIR Resources) scored via AST');
assert(d1Result.criteria?.find(c => c.id === 'D1.2')?.score! >= 1, 'D1.2 (FHIR REST API) scored via AST');

const d4Result = runD4Engine(mockFiles);
assert(d4Result.criteria?.find(c => c.id === 'D4.1')?.score! >= 1, 'D4.1 (Encryption) scored via AST');
assert(d4Result.criteria?.find(c => c.id === 'D4.2')?.score! >= 1, 'D4.2 (RBAC / Auth) scored via AST');
assert(d4Result.criteria?.find(c => c.id === 'D4.3')?.score! >= 1, 'D4.3 (Audit Logging) scored via AST');

const d2Result = runWhoSmartEngine(mockFiles);
assert(d2Result.criteria?.find(c => c.id === 'D2.3')?.score! >= 1, 'D2.3 (Offline Sync) scored via AST');

const d5Result = runAfricaReadinessEngine(mockFiles);
assert(d5Result.criteria?.find(c => c.id === 'D5.2')?.score! >= 1, 'D5.2 (USSD / SMS) scored via AST');

const fhirTermResult = runFhirTerminologyEngine(mockFiles);
assert(fhirTermResult.rawScore >= 70, 'FHIR Terminology Engine parsed SNOMED binding');

const hipaaResult = runHipaaComplianceEngine(mockFiles);
assert(hipaaResult.rawScore >= 60, 'HIPAA Compliance Engine assessed AST symbols');

const makeNegativeControlFile = (relativePath: string, content: string): WalkedFile => ({
  absolutePath: `/negative-control/${relativePath}`,
  relativePath,
  ext: '.ts',
  content,
  sanitizedContent: content,
  sizeBytes: Buffer.byteLength(content, 'utf8'),
  truncated: false,
});

const databaseOnlyFile = makeNegativeControlFile('src/database.ts', `import { MongoClient } from 'mongodb'; const client = new MongoClient(uri);`);
const genericFhirRouteFile = makeNegativeControlFile('src/routes.ts', `app.get('/fhir/Patient/:id', handler);`);
const locationOnlyFile = makeNegativeControlFile('src/location.ts', `export const location = { resourceType: 'Location', id: 'clinic' };`);
const genericTaskFile = makeNegativeControlFile('src/task.ts', `export interface Task { id: string; status: string; }`);
const hashAndJwtOnlyFile = makeNegativeControlFile('src/auth.ts', `import bcrypt from 'bcrypt'; import jwt from 'jsonwebtoken'; bcrypt.hash(password, 12); jwt.sign(payload, key);`);
const loggerOnlyFile = makeNegativeControlFile('src/logger.ts', `logger.info('patient request completed');`);
const terminologyTypeOnlyFile = makeNegativeControlFile('src/terminology.ts', `import { ValueSet, CodeSystem } from '@types/fhir';`);
const questionnaireOnlyFile = makeNegativeControlFile('src/forms.ts', `export interface PatientQuestionnaire { resourceType: 'Questionnaire'; items: unknown[]; }`);
const genericQueueFile = makeNegativeControlFile('src/queue.ts', `import { RabbitMQ } from 'rabbitmq'; class BackgroundService { async sendMessage() {} }`);

const databaseOnlyScore = runWhoSmartEngine([databaseOnlyFile]).criteria?.find((criterion) => criterion.id === 'D2.3')?.score;
assert(databaseOnlyScore === 0, 'D2.3 does not treat server database persistence as offline sync');
const genericFhirRouteScore = runSharedServicesEngine([genericFhirRouteFile]).criteria?.find((criterion) => criterion.id === 'D3.1')?.score;
assert(genericFhirRouteScore === 0, 'D3.1 does not treat a generic FHIR route as OpenHIE/IHE');
const locationOnlyScore = runSharedServicesEngine([locationOnlyFile]).criteria?.find((criterion) => criterion.id === 'D3.3')?.score;
assert(locationOnlyScore === 1, 'D3.3 requires registry evidence for full credit');
const genericTaskScore = runAfricaReadinessEngine([genericTaskFile]).criteria?.find((criterion) => criterion.id === 'D5.4')?.score;
assert(genericTaskScore === 0, 'D5.4 does not treat a generic task type as a CHW workflow');
const hashAndJwtScore = runD4Engine([hashAndJwtOnlyFile]).criteria?.find((criterion) => criterion.id === 'D4.1')?.score;
assert(hashAndJwtScore === 0, 'D4.1 does not treat hashing or JWT signing as data encryption');
const loggerOnlyScore = runD4Engine([loggerOnlyFile]).criteria?.find((criterion) => criterion.id === 'D4.3')?.score;
assert(loggerOnlyScore === 0, 'D4.3 does not treat ordinary application logs as an audit trail');
const terminologyImportScore = runD1Engine([terminologyTypeOnlyFile]).criteria?.find((criterion) => criterion.id === 'D1.3')?.score;
assert(terminologyImportScore === 0, 'D1.3 requires terminology binding evidence, not type imports alone');
const questionnaireGuidelineScore = runWhoSmartEngine([questionnaireOnlyFile]).criteria?.find((criterion) => criterion.id === 'D2.2')?.score;
assert(questionnaireGuidelineScore === 0, 'D2.2 does not treat a generic Questionnaire as a guideline artifact');
const genericQueueSmsScore = runAfricaReadinessEngine([genericQueueFile]).criteria?.find((criterion) => criterion.id === 'D5.2')?.score;
assert(genericQueueSmsScore === 0, 'D5.2 does not treat generic messaging infrastructure as USSD/SMS fallback');

const basicOfflineFile = makeNegativeControlFile('src/syncQueue.ts', `export class OfflineQueue { check() { return navigator.onLine; } }`);
const basicOfflineScore = runWhoSmartEngine([basicOfflineFile]).criteria?.find((criterion) => criterion.id === 'D2.3')?.score;
assert(basicOfflineScore === 1, 'D2.3 awards intermediate score 1 for non-SW/PouchDB client offline indicators');

// ── 5b. Testing walkRepo coverage (.cql, .github, dotfiles, sorted order) ────
const fs = await import('fs/promises');
const os = await import('os');
const path = await import('path');
const { walkRepo } = await import('../../backend/scanner/fileWalker.js');
const tmpWalkDir = await fs.mkdtemp(path.join(os.tmpdir(), 'jwb-walker-test-'));
try {
  await fs.mkdir(path.join(tmpWalkDir, '.github', 'workflows'), { recursive: true });
  await fs.mkdir(path.join(tmpWalkDir, '.git'), { recursive: true });
  await fs.mkdir(path.join(tmpWalkDir, 'cql'), { recursive: true });
  await fs.mkdir(path.join(tmpWalkDir, 'src'), { recursive: true });
  await fs.writeFile(path.join(tmpWalkDir, '.github', 'workflows', 'ci.yml'), 'name: CI\non: [push]\n');
  await fs.writeFile(path.join(tmpWalkDir, '.git', 'HEAD'), 'ref: refs/heads/main\n');
  await fs.writeFile(path.join(tmpWalkDir, '.gitignore'), 'node_modules/\n.env\n');
  await fs.writeFile(path.join(tmpWalkDir, '.env.example'), 'JWT_SECRET=placeholder\n');
  await fs.writeFile(path.join(tmpWalkDir, 'cql', 'anc.cql'), "library ANC version '1.0.0'\n");
  await fs.writeFile(path.join(tmpWalkDir, 'src', 'z.ts'), 'export const z = 1;\n');
  await fs.writeFile(path.join(tmpWalkDir, 'src', 'a.ts'), 'export const a = 1;\n');

  const walked = await walkRepo(tmpWalkDir);
  const relPaths = walked.files.map((f) => f.relativePath);
  assert(relPaths.includes('cql/anc.cql'), 'walkRepo collects .cql files');
  assert(relPaths.includes('.github/workflows/ci.yml'), 'walkRepo collects .github/workflows CI files');
  assert(relPaths.includes('.gitignore') && relPaths.includes('.env.example'), 'walkRepo collects .gitignore and .env.example');
  assert(!relPaths.some((p) => p.startsWith('.git/')), 'walkRepo continues to skip .git');
  assert(relPaths.indexOf('src/a.ts') < relPaths.indexOf('src/z.ts'), 'walkRepo sorts entries deterministically');
  assert(runWhoSmartEngine(walked.files).criteria?.find((c) => c.id === 'D2.1')?.score === 2, 'Walked .cql file enables D2.1 score 2');
  assert(runAfricaReadinessEngine(walked.files).criteria?.find((c) => c.id === 'D5.3')?.score === 1, 'Walked .github/workflows enables D5.3 score 1');
  assert(runD4Engine(walked.files).criteria?.find((c) => c.id === 'D4.5')?.score === 1, 'Walked .gitignore/.env.example enables D4.5 score 1');
} finally {
  await fs.rm(tmpWalkDir, { recursive: true, force: true });
}

// ── 6. Testing Bearer HIPAA & Privacy Data-Flow Scanner ───────────────────────
console.log('\n6. Testing Bearer HIPAA Data-Flow & Privacy Analysis:');
const bearerCleanResult = await runBearerEngine('/mock/clean', mockFiles);
assert(bearerCleanResult.engineId === 'bearer', 'Bearer engine returns canonical engineId "bearer"');
assert(bearerCleanResult.rawScore >= 70, 'Bearer engine scores clean codebase >= 70');

const phiLoggerLeakFile = makeNegativeControlFile('src/leak.ts', `
  export function logPatient(patient: { ssn: string; name: string }) {
    console.log("Processing patient:", patient.ssn);
    logger.info("Patient data:", patient);
  }
`);
const bearerLeakResult = await runBearerEngine('/mock/leak', [phiLoggerLeakFile]);
assert(bearerLeakResult.findings.failed.length > 0, 'Bearer flags PHI flowing into unencrypted log sinks');
assert(bearerLeakResult.evidence.some(e => e.note.includes('HIPAA §164.312(b)')), 'Bearer evidence cites HIPAA §164.312(b) for log leaks');

const phiAnalyticsLeakFile = makeNegativeControlFile('src/telemetry.ts', `
  import analytics from 'analytics';
  export function trackDiagnosis(patientId: string, diagnosis: string) {
    analytics.track("patient_diagnosis", { patientId, diagnosis });
  }
`);
const bearerAnalyticsResult = await runBearerEngine('/mock/analytics', [phiAnalyticsLeakFile]);
assert(bearerAnalyticsResult.findings.failed.some(f => f.includes('analytics/telemetry')), 'Bearer flags PHI sent to third-party analytics sinks');

const hardcodedSecretFile = makeNegativeControlFile('src/config.ts', `
  export const config = {
    apiKey: "AIzaSyD-untrusted-secret-key-12345678",
  };
`);
const bearerSecretResult = await runBearerEngine('/mock/secret', [hardcodedSecretFile]);
assert(bearerSecretResult.findings.failed.some(f => f.includes('hardcoded secret')), 'Bearer flags hardcoded credentials');

console.log('\n====================================================');
console.log(`  ALL TESTS COMPLETED: ${passedTests} / ${totalTests} PASSED`);
console.log('====================================================\n');
