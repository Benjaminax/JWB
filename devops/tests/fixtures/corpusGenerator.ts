import type { WalkedFile } from '../../../backend/scanner/fileWalker.js';

export interface BenchmarkRepo {
  id: string;
  name: string;
  category: string;
  description: string;
  files: WalkedFile[];
  expectedCriteria: {
    engine: 'd1' | 'd2' | 'd3' | 'd4' | 'd5' | 'hipaa' | 'fhirTerminology' | 'appstore';
    criterionId?: string;
    minScore?: number;
    maxScore?: number;
    exactScore?: number;
  }[];
  expectedScores: {
    d1Min?: number;
    d1Max?: number;
    d2Min?: number;
    d2Max?: number;
    d3Min?: number;
    d3Max?: number;
    d4Min?: number;
    d4Max?: number;
    d5Min?: number;
    d5Max?: number;
    overallMin?: number;
    overallMax?: number;
  };
}

function makeFile(relativePath: string, content: string): WalkedFile {
  const ext = relativePath.slice(relativePath.lastIndexOf('.')).toLowerCase();
  return {
    absolutePath: `/mock/${relativePath}`,
    relativePath,
    ext,
    content,
    sanitizedContent: content,
    sizeBytes: Buffer.byteLength(content, 'utf8'),
    truncated: false,
  };
}

export function getBenchmarkCorpus(): BenchmarkRepo[] {
  return [
    // ── 01. OpenMRS FHIR R4 Module ──────────────────────────────────────────
    {
      id: '01-openmrs-fhir-module',
      name: 'OpenMRS FHIR R4 Module',
      category: 'Clinical Core & Interoperability',
      description: 'Java FHIR R4 module defining Patient, Observation, Encounter, Condition with LOINC/SNOMED bindings and OpenHIE compatibility.',
      files: [
        makeFile('src/main/java/org/openmrs/module/fhir/api/PatientService.java', `
package org.openmrs.module.fhir.api;
import org.hl7.fhir.r4.model.Patient;
import org.hl7.fhir.r4.model.Observation;
import org.hl7.fhir.r4.model.Condition;
import org.hl7.fhir.r4.model.Encounter;
import org.hl7.fhir.r4.model.Practitioner;
import org.hl7.fhir.r4.model.Organization;

public class PatientService {
    public Patient getPatient(String id) {
        Patient patient = new Patient();
        patient.setId(id);
        return patient;
    }

  public List<Object> createClinicalResources() {
    return List.of(new Observation(), new Condition(), new Encounter(), new Practitioner(), new Organization());
  }
}
`),
        makeFile('src/main/resources/terminology/concept-map.json', `
{
  "resourceType": "ConceptMap",
  "url": "http://terminology.hl7.org/ConceptMap/openmrs-snomed",
  "group": [{
    "source": "http://loinc.org",
    "target": "http://snomed.info/sct"
  }]
}
`),
        makeFile('src/main/java/org/openmrs/module/openhie/IheClientService.java', `
package org.openmrs.module.openhie;
import org.openhie.client.IhePixManager;

public class IheClientService {
    private IhePixManager pixManager;
    public void queryPdq() {
        // OpenHIE PIX/PDQ query
    }
}
`),
      ],
      expectedCriteria: [
        { engine: 'd1', criterionId: 'D1.1', minScore: 2 }, // 5+ FHIR resources
        { engine: 'd1', criterionId: 'D1.3', minScore: 2 }, // Terminology bindings (LOINC/SNOMED)
        { engine: 'd3', criterionId: 'D3.1', minScore: 2 }, // OpenHIE IHE client
      ],
      expectedScores: {
        d1Min: 45,
        d3Min: 30,
      },
    },

    // ── 02. HAPI FHIR Server with Bulk Export ────────────────────────────────
    {
      id: '02-hapi-fhir-server',
      name: 'HAPI FHIR TypeScript Server with Bulk Export',
      category: 'FHIR Server Architecture',
      description: 'TypeScript FHIR REST server with complete CRUD, $export bulk NDJSON export, and SMART on FHIR authorization.',
      files: [
        makeFile('src/server.ts', `
import express from 'express';
import { Patient, Observation, Condition, Procedure, MedicationRequest } from '@types/fhir';
import { fhirclient } from 'fhirclient';

const app = express();

app.get('/fhir/Patient/:id', (req, res) => {
  res.json({ resourceType: 'Patient', id: req.params.id });
});

const clinicalResources = [
  { resourceType: 'Observation', id: 'obs-1' },
  { resourceType: 'Condition', id: 'condition-1' },
  { resourceType: 'Procedure', id: 'procedure-1' },
  { resourceType: 'MedicationRequest', id: 'medication-1' }
];

app.get('/fhir/$export', (req, res) => {
  res.setHeader('Content-Type', 'application/fhir+ndjson');
  res.write(JSON.stringify({ resourceType: 'Patient', id: '1' }) + '\\n');
  res.end();
});

export function authorizeSmartClient(clientId: string) {
  return fhirclient.authorize({
    clientId,
    scope: 'launch/patient patient/*.read openid fhirUser',
    redirectUri: '/callback'
  });
}
`),
      ],
      expectedCriteria: [
        { engine: 'd1', criterionId: 'D1.1', minScore: 2 }, // 5+ resources
        { engine: 'd1', criterionId: 'D1.2', minScore: 2 }, // REST endpoint
        { engine: 'd1', criterionId: 'D1.4', minScore: 2 }, // SMART on FHIR scopes
        { engine: 'd1', criterionId: 'D1.5', minScore: 2 }, // Bulk NDJSON export
      ],
      expectedScores: {
        d1Min: 55,
      },
    },

    // ── 03. Insecure PHI Client (Negative Security Baseline) ─────────────────
    {
      id: '03-unencrypted-phi-client',
      name: 'Insecure Plaintext PHI Web Client',
      category: 'Security Vulnerability Negative Baseline',
      description: 'Insecure web client storing plaintext patient records, using dangerouslySetInnerHTML, unparameterized SQL queries, and zero encryption.',
      files: [
        makeFile('src/components/PatientView.tsx', `
import React from 'react';

export function PatientRecordView({ patient }: { patient: any }) {
  return (
    <div>
      <h3>Patient: {patient.name}</h3>
      <p>SSN: {patient.ssn}</p>
      <p>Medical Record Number: {patient.medical_record}</p>
      <div dangerouslySetInnerHTML={{ __html: patient.diagnosisNotes }} />
    </div>
  );
}
`),
        makeFile('src/db/rawQuery.ts', `
export function findPatientByName(name: string) {
  const query = "SELECT * FROM patients WHERE name = '" + name + "'";
  return db.execute(query);
}
`),
      ],
      expectedCriteria: [
        { engine: 'd4', criterionId: 'D4.1', exactScore: 0 }, // No encryption
        { engine: 'd4', criterionId: 'D4.3', exactScore: 0 }, // No audit
      ],
      expectedScores: {
        d4Max: 35,
      },
    },

    // ── 04. Low-Bandwidth CHW PWA ───────────────────────────────────────────
    {
      id: '04-low-bandwidth-chw-pwa',
      name: 'Low-Bandwidth Offline-First CHW PWA',
      category: 'Global Health & Low Resource',
      description: 'PWA with service worker offline sync, sharp image compression, Network Information API bandwidth detection, and PouchDB local store.',
      files: [
        makeFile('src/serviceWorker.ts', `
import { registerRoute } from 'workbox-routing';
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
`),
        makeFile('src/sync/db.ts', `
import PouchDB from 'pouchdb';
export const localDb = new PouchDB('chw_clinic_records');
`),
        makeFile('src/utils/networkOptimizer.ts', `
import sharp from 'sharp';

export function detectNetworkQuality(): string {
  const conn = (navigator as any).connection;
  return conn?.effectiveType || '4g';
}

export async function compressMedicalImage(buffer: Buffer): Promise<Buffer> {
  return await sharp(buffer).resize(800).jpeg({ quality: 60 }).toBuffer();
}

export const liteModeConfig = {
  lowBandwidthMode: true,
  disableHeavyAnimations: true
};
`),
      ],
      expectedCriteria: [
        { engine: 'd2', criterionId: 'D2.3', minScore: 2 }, // Offline sync (PouchDB + ServiceWorker)
        { engine: 'd5', criterionId: 'D5.1', minScore: 2 }, // Low-bandwidth & compression
      ],
      expectedScores: {
        d2Min: 20,
        d5Min: 15,
      },
    },

    // ── 05. WHO SMART CDS Hooks Decision Support ────────────────────────────
    {
      id: '05-cds-hooks-decision-support',
      name: 'WHO SMART Guidelines CDS Hooks Engine',
      category: 'Clinical Decision Support',
      description: 'Clinical reasoning engine with .cql Clinical Quality Language scripts, PlanDefinition/ActivityDefinition executable artifacts, and CDS services.',
      files: [
        makeFile('cql/AntenatalCareGuideline.cql', `
library AntenatalCareGuideline version '1.0.0'
using FHIR version '4.0.1'
context Patient

define "Needs Ultrasound":
  AgeInWeeks() >= 20 and not HasRecentUltrasound()
`),
        makeFile('src/cdsService.ts', `
import express from 'express';
export interface PlanDefinitionModel {
  resourceType: 'PlanDefinition';
  id: string;
  status: 'active';
}

export const app = express();
app.post('/cds-services/anc-recommendation', (req, res) => {
  res.json({
    cards: [{
      summary: 'ANC Screening Required',
      detail: 'WHO SMART Guideline recommends second trimester ultrasound.',
      indicator: 'warning'
    }]
  });
});
`),
      ],
      expectedCriteria: [
        { engine: 'd2', criterionId: 'D2.1', minScore: 2 }, // CQL files detected
        { engine: 'd2', criterionId: 'D2.2', minScore: 1 }, // Executable artifacts (PlanDefinition/CQL)
      ],
      expectedScores: {
        d2Min: 30,
      },
    },

    // ── 06. SMART on FHIR Patient Launch App ─────────────────────────────────
    {
      id: '06-smart-on-fhir-launch',
      name: 'SMART on FHIR Patient Launch Client',
      category: 'EHR Integration',
      description: 'Certified SMART on FHIR OAuth client app with standalone and EHR launch context with OpenID Connect scopes.',
      files: [
        makeFile('src/auth/smartAuth.ts', `
import { fhirclient } from 'fhirclient';

export async function initSmartSession() {
  return await fhirclient.authorize({
    clientId: 'ehr-smart-client-id',
    scope: 'launch/patient patient/*.read openid fhirUser',
    redirectUri: '/app/dashboard',
    iss: 'https://ehr.hospital.org/fhir'
  });
}
`),
        makeFile('src/views/PatientPortal.tsx', `
import React from 'react';
import { Patient, Observation } from '@types/fhir';

export function PatientDashboard({ patient }: { patient: Patient }) {
  return <h1>Patient: {patient.name?.[0]?.family}</h1>;
}
`),
      ],
      expectedCriteria: [
        { engine: 'd1', criterionId: 'D1.4', minScore: 2 }, // SMART scopes (patient/*.read)
      ],
      expectedScores: {
        d1Min: 40,
      },
    },

    // ── 07. USSD & SMS African Clinic Gateway ───────────────────────────────
    {
      id: '07-ussd-sms-clinic-fallback',
      name: 'African Clinic SMS/USSD Gateway',
      category: 'Connectivity Fallbacks',
      description: 'Telehealth gateway supporting Africa\'s Talking SMS delivery, Twilio fallback, and interactive USSD appointment booking menus.',
      files: [
        makeFile('src/ussd/ussdHandler.ts', `
import express from 'express';
import africasTalking from 'africastalking';

const at = africasTalking({ apiKey: process.env.AT_KEY || '', username: 'sandbox' });
const sms = at.SMS;

export async function sendAppointmentReminder(phoneNumber: string, message: string) {
  return await sms.send({ to: [phoneNumber], message });
}

export function handleUssdSession(sessionId: string, text: string) {
  if (text === '') return 'CON Welcome to Clinic Portal\\n1. Check Results\\n2. Book Appointment';
  if (text === '1') return 'END Your test results are ready at the health centre.';
  return 'END Invalid option';
}
`),
      ],
      expectedCriteria: [
        { engine: 'd5', criterionId: 'D5.2', minScore: 2 }, // USSD & SMS integration
      ],
      expectedScores: {
        d5Min: 15,
      },
    },

    // ── 08. DHIS2 Tracker Aggregate Health Module ───────────────────────────
    {
      id: '08-dhis2-tracker-integration',
      name: 'DHIS2 National Health Reporting Module',
      category: 'National Health Reporting',
      description: 'National health information integration client aggregating epidemiological data for DHIS2 tracker endpoints.',
      files: [
        makeFile('src/dhis2/dhisClient.ts', `
import axios from 'axios';

export class Dhis2TrackerService {
  async submitDataValueSets(dataSet: string, orgUnit: string, values: any[]) {
    return await axios.post('/api/dataValueSets', {
      dataSet,
      orgUnit,
      dataValues: values
    });
  }
}
`),
      ],
      expectedCriteria: [
        { engine: 'd5', minScore: 10 }, // DHIS2 detected
      ],
      expectedScores: {
        d5Min: 10,
      },
    },

    // ── 09. National Health ID Ghana Portal ─────────────────────────────────
    {
      id: '09-national-id-ghana-portal',
      name: 'Ghana National Health Insurance & ID Portal',
      category: 'Identity Governance',
      description: 'Patient identification portal with Ghana Card (NIA), ECOWAS identity card verification, and Ministry of Health integration.',
      files: [
        makeFile('src/identity/ghanaCardValidator.ts', `
export interface GhanaCardPatient {
  ghana_card_number: string;
  national_identification_authority_id: string;
  patient_name: string;
  country: 'Ghana';
}

export function verifyGhanaCard(cardId: string): boolean {
  const ghanaCardRegex = /^GHA-\\d{9}-\\d$/;
  return ghanaCardRegex.test(cardId);
}

export const ministryOfHealthRegistry = {
  country: 'Ghana',
  regulatoryBody: 'Ministry of Health'
};
`),
      ],
      expectedCriteria: [
        { engine: 'd3', criterionId: 'D3.2', minScore: 1 }, // National health ID co-occurrence
        { engine: 'd5', criterionId: 'D5.5', minScore: 1 }, // Country regulatory co-occurrence
      ],
      expectedScores: {
        d3Min: 25,
        d5Min: 15,
      },
    },

    // ── 10. WHO SDC Adaptive Questionnaire Forms ────────────────────────────
    {
      id: '10-who-sdc-adaptive-forms',
      name: 'WHO SDC Adaptive Questionnaire Form Engine',
      category: 'Structured Data Capture',
      description: 'FHIR Structured Data Capture (SDC) engine with adaptive logic, enableWhen rules, and QuestionnaireResponse models.',
      files: [
        makeFile('src/forms/sdcQuestionnaire.ts', `
export interface SdcQuestionnaire {
  resourceType: 'Questionnaire';
  id: 'who-covid-screening';
  status: 'active';
  item: Array<{
    linkId: string;
    text: string;
    type: 'choice' | 'boolean' | 'string';
    enableWhen?: Array<{ question: string; operator: '='; answerBoolean: boolean }>;
  }>;
}

export function processQuestionnaireResponse(response: any) {
  return {
    resourceType: 'QuestionnaireResponse',
    questionnaire: 'http://hl7.org/fhir/Questionnaire/who-covid-screening',
    status: 'completed',
    item: response.items
  };
}
`),
      ],
      expectedCriteria: [
        { engine: 'd2', criterionId: 'D2.4', minScore: 2 }, // SDC with adaptive enableWhen
      ],
      expectedScores: {
        d2Min: 20,
      },
    },

    // ── 11. OpenHIE Interoperability Mediator ────────────────────────────────
    {
      id: '11-openhie-interop-mediator',
      name: 'OpenHIE Interoperability Layer Mediator',
      category: 'Health Information Exchange',
      description: 'OpenHIE compliant mediator supporting IHE PIX/PDQ transactions and FHIR Facility Registry Location/Organization lookup.',
      files: [
        makeFile('src/mediator/openhieMediator.ts', `
import { Router } from 'express';

export const mediatorRouter = Router();

mediatorRouter.post('/ihe-pix/query', (req, res) => {
  res.json({ status: 'success', iheProfile: 'PIX-v3' });
});

export const facilityRegistryConfig = {
  resourceType: 'Location',
  facilityManager: 'National Health Authority',
  facilityRegistryEndpoint: 'https://facility.moh.gov/fhir/Location'
};
`),
      ],
      expectedCriteria: [
        { engine: 'd3', criterionId: 'D3.1', minScore: 2 }, // OpenHIE / IHE profile
        { engine: 'd3', criterionId: 'D3.3', minScore: 2 }, // FHIR Location facility registry
      ],
      expectedScores: {
        d3Min: 30,
      },
    },

    // ── 12. Hardcoded Credentials Leak (Negative Security) ───────────────────
    {
      id: '12-hardcoded-credentials-leak',
      name: 'Hardcoded Credentials Vulnerable Microservice',
      category: 'Secret Leak Negative Baseline',
      description: 'Microservice with hardcoded database passwords, AWS credentials, and JWT secrets.',
      files: [
        makeFile('src/config/secrets.ts', `
export const dbConfig = {
  db_pass: "MyProductionSuperSecretPassword12345!",
  jwt_secret: "super-secret-jwt-token-abcdef-123456",
  api_key: "AKIAIOSFODNN7EXAMPLESECRETKEY12345"
};
`),
      ],
      expectedCriteria: [
        { engine: 'd4', criterionId: 'D4.5', exactScore: 0 }, // Hardcoded secrets failure
      ],
      expectedScores: {
        d4Max: 40,
      },
    },

    // ── 13. GDPR Patient Consent & Privacy Rights Service ───────────────────
    {
      id: '13-gdpr-consent-rights-service',
      name: 'GDPR Patient Consent & Portability Service',
      category: 'Data Rights & Compliance',
      description: 'High-assurance privacy service implementing AES-256 encryption, consent tracking, GDPR deletion, data export, and IHE ATNA audit logging.',
      files: [
        makeFile('src/privacy/consentService.ts', `
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import https from 'https';
import { logger } from '../utils/logger';

export function encryptPhiRecord(record: string, key: Buffer, iv: Buffer): string {
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const tlsServer = https.createServer(tlsOptions, app);
  return cipher.update(record, 'utf8', 'hex') + cipher.final('hex');
}

export async function hashUserSecret(pass: string): Promise<string> {
  return await bcrypt.hash(pass, 12);
}

export function authMiddleware(req: any, res: any, next: any) {
  const token = req.headers.authorization;
  req.user = jwt.verify(token, process.env.JWT_SECRET || 'fallback');
  logger.info('User access verified for consent management');
  auditLog.record({ action: 'patient.read', subjectId: req.user.id, resource: 'Patient' });
  next();
}

export function recordConsent(userId: string, purpose: string) {
  return consentStore.record({ userId, purpose, grantedAt: new Date() });
}

export async function deleteUserData(userId: string) {
  logger.warn('GDPR erasure executed for user: ' + userId);
  return { status: 'erased', timestamp: new Date() };
}

export async function exportUserData(userId: string) {
  logger.info('Data portability export generated for user: ' + userId);
  return { userId, exportedAt: new Date(), data: {} };
}
`),
        makeFile('SECURITY.md', `
# Security Policy & Vulnerability Disclosure
Please report security vulnerabilities to security@clinic.org.
`),
      ],
      expectedCriteria: [
        { engine: 'd4', criterionId: 'D4.1', minScore: 2 }, // Encryption
        { engine: 'd4', criterionId: 'D4.2', minScore: 1 }, // Auth
        { engine: 'd4', criterionId: 'D4.3', minScore: 2 }, // Audit logging
        { engine: 'd4', criterionId: 'D4.4', minScore: 2 }, // Consent + Delete + Export
        { engine: 'd4', criterionId: 'D4.5', minScore: 1 }, // SECURITY.md present
      ],
      expectedScores: {
        d4Min: 60,
      },
    },

    // ── 14. Dockerized Self-Hosted Clinic Cluster ────────────────────────────
    {
      id: '14-dockerized-airgapped-cluster',
      name: 'Dockerized Air-Gapped Clinic Cluster',
      category: 'Deployment Infrastructure',
      description: 'Fully self-hostable clinic deployment with docker-compose.yml and Kubernetes manifests for offline edge hospital servers.',
      files: [
        makeFile('docker-compose.yml', `
version: '3.8'
services:
  fhir-server:
    image: hapi-fhir/server:latest
    ports:
      - "8080:8080"
    environment:
      - DATABASE_URL=postgres://clinic:secret@db:5432/fhir
  db:
    image: postgres:15
`),
        makeFile('k8s/deployment.yaml', `
apiVersion: apps/v1
kind: Deployment
metadata:
  name: clinic-fhir-core
spec:
  replicas: 2
`),
      ],
      expectedCriteria: [
        { engine: 'd5', criterionId: 'D5.3', minScore: 2 }, // Docker Compose + Kubernetes
      ],
      expectedScores: {
        d5Min: 15,
      },
    },

    // ── 15. Apple & Google Compliant Mobile Health App ──────────────────────
    {
      id: '15-apple-google-health-app',
      name: 'Apple & Google Play Certified Health App',
      category: 'App Store Compliance Pack',
      description: 'Mobile health app complying with Apple Guideline 5.1.1/1.4.1 and Google Play Health Services policy with medical disclaimers and consent.',
      files: [
        makeFile('app.json', `
{
  "expo": {
    "name": "CardioHealthMonitor",
    "slug": "cardio-health",
    "ios": {
      "infoPlist": {
        "NSHealthShareUsageDescription": "CardioHealth reads heart rate data to display cardiovascular metrics.",
        "NSHealthUpdateUsageDescription": "CardioHealth syncs blood pressure logs to Apple Health."
      }
    }
  }
}
`),
        makeFile('src/components/DisclaimerModal.tsx', `
import React from 'react';

export function MedicalDisclaimer() {
  return (
    <div className="disclaimer-banner">
      <h4>Medical Disclaimer</h4>
      <p>This application is for informational purposes only and is not intended to diagnose, treat, or replace professional medical advice.</p>
    </div>
  );
}
`),
      ],
      expectedCriteria: [],
      expectedScores: {
        overallMax: 40,
      },
    },

    // ── 16. Minimal Non-Health Baseline Utility ──────────────────────────────
    {
      id: '16-minimal-non-health-repo',
      name: 'Minimal Non-Health Utility Tool',
      category: 'Negative Control Baseline',
      description: 'Generic math calculation utility with zero healthcare logic to verify absence of false-positive domain scores.',
      files: [
        makeFile('src/mathUtils.ts', `
export function add(a: number, b: number): number {
  return a + b;
}
export function multiply(a: number, b: number): number {
  return a * b;
}
`),
        makeFile('package.json', `
{
  "name": "simple-math-calc",
  "version": "1.0.0"
}
`),
      ],
      expectedCriteria: [],
      expectedScores: {
        d1Max: 30,
        d2Max: 30,
        d3Max: 30,
        d4Max: 30,
        d5Max: 30,
        overallMax: 35,
      },
    },
  ];
}
