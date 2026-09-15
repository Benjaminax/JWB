import { parseJsTs } from '../scanner/ast/jsTsParser.js';
import { parsePython, parseJson } from '../scanner/ast/polyglotParser.js';
import { runD1Engine } from '../scanner/engines/d1Engine.js';
import { runD4Engine } from '../scanner/engines/d4Engine.js';
import { runWhoSmartEngine } from '../scanner/engines/whoSmartEngine.js';
import { runSharedServicesEngine } from '../scanner/engines/sharedServicesEngine.js';
import { runAfricaReadinessEngine } from '../scanner/engines/africaReadinessEngine.js';
import { runFhirTerminologyEngine } from '../scanner/engines/fhirTerminologyEngine.js';
import { runHipaaComplianceEngine } from '../scanner/engines/hipaaComplianceEngine.js';
import type { WalkedFile } from '../scanner/fileWalker.js';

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
import { logger } from '../logger';

export function authMiddleware(req, res, next) {
  const token = req.headers.authorization;
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  logger.info('User authenticated: ' + decoded.id);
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

console.log('\n====================================================');
console.log(`  ALL TESTS COMPLETED: ${passedTests} / ${totalTests} PASSED`);
console.log('====================================================\n');
