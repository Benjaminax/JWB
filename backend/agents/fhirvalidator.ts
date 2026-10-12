/**
 * FHIR validator agent.
 *
 * Two engines:
 *  - built-in: fast structural checks on FHIR R4 resources (required elements, value sets, date formats,
 *    reference formats, bundle rules) with no external service. It is NOT a full profile validator.
 *  - HAPI: if HAPI_FHIR_BASE_URL is set, each resource is also sent to that server's $validate operation
 *    (standard FHIR). This is the route to full HL7 validation (point it at a HAPI server running the
 *    HL7 validator, for example the hapiproject/hapi docker image).
 */
import { promises as fs } from 'fs';
import * as path from 'path';
import { SENSITIVE_FILE } from '../../devops/ai-services/safety.js';
import type { AgentCheck } from './types.js';

export interface FhirIssue { severity: 'error' | 'warning' | 'information'; path: string; message: string }
export interface FoundResource { file: string; resource: any }

// ── Reference data (FHIR R4) ────────────────────────────────────────────────
const KNOWN_TYPES = new Set(('Account ActivityDefinition AdverseEvent AllergyIntolerance Appointment AppointmentResponse AuditEvent Basic Binary BiologicallyDerivedProduct BodyStructure Bundle CapabilityStatement CarePlan CareTeam CatalogEntry ChargeItem ChargeItemDefinition Claim ClaimResponse ClinicalImpression CodeSystem Communication CommunicationRequest CompartmentDefinition Composition ConceptMap Condition Consent Contract Coverage CoverageEligibilityRequest CoverageEligibilityResponse DetectedIssue Device DeviceDefinition DeviceMetric DeviceRequest DeviceUseStatement DiagnosticReport DocumentManifest DocumentReference EffectEvidenceSynthesis Encounter Endpoint EnrollmentRequest EnrollmentResponse EpisodeOfCare EventDefinition Evidence EvidenceVariable ExampleScenario ExplanationOfBenefit FamilyMemberHistory Flag Goal GraphDefinition Group GuidanceResponse HealthcareService ImagingStudy Immunization ImmunizationEvaluation ImmunizationRecommendation ImplementationGuide InsurancePlan Invoice Library Linkage List Location Measure MeasureReport Media Medication MedicationAdministration MedicationDispense MedicationKnowledge MedicationRequest MedicationStatement MedicinalProduct MessageDefinition MessageHeader MolecularSequence NamingSystem NutritionOrder Observation ObservationDefinition OperationDefinition OperationOutcome Organization OrganizationAffiliation Parameters Patient PaymentNotice PaymentReconciliation Person PlanDefinition Practitioner PractitionerRole Procedure Provenance Questionnaire QuestionnaireResponse RelatedPerson RequestGroup ResearchDefinition ResearchElementDefinition ResearchStudy ResearchSubject RiskAssessment RiskEvidenceSynthesis Schedule SearchParameter ServiceRequest Slot Specimen SpecimenDefinition StructureDefinition StructureMap Subscription Substance SupplyDelivery SupplyRequest Task TerminologyCapabilities TestReport TestScript ValueSet VerificationResult VisionPrescription').split(' '));

const REQUIRED: Record<string, string[]> = {
  Observation: ['status', 'code'], Condition: ['subject'], Encounter: ['status', 'class'],
  Procedure: ['status', 'subject'], DiagnosticReport: ['status', 'code'], AllergyIntolerance: ['patient'],
  Immunization: ['status', 'vaccineCode', 'patient'], Bundle: ['type'], Questionnaire: ['status'],
  QuestionnaireResponse: ['status'], Appointment: ['status', 'participant'], CarePlan: ['status', 'intent', 'subject'],
  Task: ['status', 'intent'], Coverage: ['status', 'beneficiary', 'payor'], ServiceRequest: ['status', 'intent', 'subject'],
  MedicationRequest: ['status', 'intent', 'subject'], Consent: ['status', 'scope', 'category'],
};
const VALUE_SETS: Record<string, Record<string, string[]>> = {
  Patient: { gender: ['male', 'female', 'other', 'unknown'] },
  Observation: { status: ['registered', 'preliminary', 'final', 'amended', 'corrected', 'cancelled', 'entered-in-error', 'unknown'] },
  Bundle: { type: ['document', 'message', 'transaction', 'transaction-response', 'batch', 'batch-response', 'history', 'searchset', 'collection'] },
  Encounter: { status: ['planned', 'arrived', 'triaged', 'in-progress', 'onleave', 'finished', 'cancelled', 'entered-in-error', 'unknown'] },
  DiagnosticReport: { status: ['registered', 'partial', 'preliminary', 'final', 'amended', 'corrected', 'appended', 'cancelled', 'entered-in-error', 'unknown'] },
};
const DATETIME = /^([0-9]([0-9]([0-9][1-9]|[1-9]0)|[1-9]00)|[1-9]000)(-(0[1-9]|1[0-2])(-(0[1-9]|[1-2][0-9]|3[0-1])(T([01][0-9]|2[0-3]):[0-5][0-9]:([0-5][0-9]|60)(\.[0-9]+)?(Z|(\+|-)((0[0-9]|1[0-3]):[0-5][0-9]|14:00)))?)?)?$/;
const FHIR_ID = /^[A-Za-z0-9\-.]{1,64}$/;
const SSN_SYSTEM = /us-ssn|ssn/i;

// ── Built-in validation ─────────────────────────────────────────────────────
export function validateResource(resource: any, basePath = ''): FhirIssue[] {
  const issues: FhirIssue[] = [];
  const add = (severity: FhirIssue['severity'], p: string, message: string) => issues.push({ severity, path: p, message });
  const type = resource?.resourceType;
  const root = basePath || String(type || 'resource');

  if (typeof type !== 'string') { add('error', root, 'resourceType is missing'); return issues; }
  if (!KNOWN_TYPES.has(type)) add('warning', `${root}.resourceType`, `"${type}" is not a FHIR R4 resource type`);
  if (resource.id !== undefined && (typeof resource.id !== 'string' || !FHIR_ID.test(resource.id))) {
    add('error', `${root}.id`, 'id must be 1-64 characters: letters, digits, "-" or "."');
  }
  for (const el of REQUIRED[type] || []) {
    if (resource[el] === undefined || resource[el] === null) add('error', `${root}.${el}`, `Required element "${el}" is missing`);
  }
  if (type === 'MedicationRequest' && resource.medicationCodeableConcept === undefined && resource.medicationReference === undefined) {
    add('error', `${root}.medication[x]`, 'medicationCodeableConcept or medicationReference is required');
  }
  for (const [el, allowed] of Object.entries(VALUE_SETS[type] || {})) {
    if (typeof resource[el] === 'string' && !allowed.includes(resource[el])) {
      add('error', `${root}.${el}`, `"${resource[el]}" is not a valid ${el} (expected one of: ${allowed.join(', ')})`);
    }
  }
  if (type === 'Patient') {
    for (const idf of Array.isArray(resource.identifier) ? resource.identifier : []) {
      if (typeof idf?.system === 'string' && SSN_SYSTEM.test(idf.system)) {
        add('warning', `${root}.identifier`, 'Patient carries a national/social-security identifier. Make sure this is fake test data, never real patient data');
      }
    }
  }
  if (type === 'Bundle' && Array.isArray(resource.entry)) {
    const seen = new Set<string>();
    resource.entry.forEach((e: any, i: number) => {
      const p = `${root}.entry[${i}]`;
      if (e?.fullUrl) {
        if (seen.has(e.fullUrl)) add('error', `${p}.fullUrl`, 'Duplicate fullUrl in bundle');
        seen.add(e.fullUrl);
      }
      if ((resource.type === 'transaction' || resource.type === 'batch') && !e?.request) add('error', `${p}.request`, `${resource.type} entries need a request`);
      if (e?.resource) issues.push(...validateResource(e.resource, `${p}.resource`));
    });
  }
  walk(resource, root, (key, value, p, parent) => {
    if ((key === 'birthDate' || key.endsWith('DateTime') || key === 'recordedDate' || key === 'authoredOn') && typeof value === 'string' && !DATETIME.test(value)) {
      add('error', p, `"${value}" is not a valid FHIR date/dateTime (use YYYY-MM-DD or ISO 8601 with a timezone)`);
    }
    if (key === 'reference' && typeof value === 'string' && parent) {
      const ok = /^(urn:uuid:|urn:oid:)\S+$/.test(value) || /^#\S+$/.test(value) || /^https?:\/\/\S+$/.test(value) || /^[A-Z][A-Za-z]+\/[A-Za-z0-9\-.]{1,64}(\/_history\/[A-Za-z0-9\-.]{1,64})?$/.test(value);
      if (!ok) add('error', p, `"${value}" is not a valid reference (expected Type/id, #id, urn:uuid:..., or an http(s) URL)`);
      else if (/^[A-Z][A-Za-z]+\//.test(value) && !KNOWN_TYPES.has(value.split('/')[0])) add('warning', p, `Reference points to unknown resource type "${value.split('/')[0]}"`);
    }
  });
  return issues;
}

function walk(node: any, p: string, visit: (key: string, value: any, path: string, parent: any) => void, depth = 0) {
  if (depth > 30 || node === null || typeof node !== 'object') return;
  if (Array.isArray(node)) { node.forEach((n, i) => walk(n, `${p}[${i}]`, visit, depth + 1)); return; }
  for (const [k, v] of Object.entries(node)) {
    if (k === 'resource' && v && typeof v === 'object' && (v as any).resourceType) continue; // validated as its own resource
    visit(k, v, `${p}.${k}`, node);
    walk(v, `${p}.${k}`, visit, depth + 1);
  }
}

// ── Finding resources in a workspace ────────────────────────────────────────
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage', '.next', 'vendor', '__pycache__', 'venv', '.venv']);
const MAX_FILES = 300;
const MAX_BYTES = 512 * 1024;

export async function findFhirResources(root: string): Promise<{ resources: FoundResource[]; filesScanned: number }> {
  const resources: FoundResource[] = [];
  let scanned = 0;
  const queue = [root];
  while (queue.length && scanned < MAX_FILES) {
    const dir = queue.shift()!;
    const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const e of entries) {
      if (e.isSymbolicLink()) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) queue.push(full); continue; }
      if (!e.isFile() || !/\.(json|ndjson)$/i.test(e.name)) continue;
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (SENSITIVE_FILE.test(rel)) continue;
      const stat = await fs.stat(full).catch(() => null);
      if (!stat || stat.size === 0 || stat.size > MAX_BYTES) continue;
      scanned++;
      const text = await fs.readFile(full, 'utf8').catch(() => '');
      const docs: any[] = [];
      try {
        if (/\.ndjson$/i.test(e.name)) text.split('\n').filter(Boolean).slice(0, 500).forEach((l) => docs.push(JSON.parse(l)));
        else docs.push(JSON.parse(text));
      } catch { continue; }
      for (const d of docs.flat()) if (d && typeof d === 'object' && typeof d.resourceType === 'string') resources.push({ file: rel, resource: d });
      if (scanned >= MAX_FILES) break;
    }
  }
  return { resources, filesScanned: scanned };
}

// ── HAPI $validate ──────────────────────────────────────────────────────────
export async function validateWithHapi(baseUrl: string, resource: any, timeoutMs = 15000): Promise<FhirIssue[]> {
  const url = `${baseUrl.replace(/\/+$/, '')}/${encodeURIComponent(resource.resourceType)}/$validate`;
  const res = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/fhir+json', Accept: 'application/fhir+json' },
    body: JSON.stringify(resource), signal: AbortSignal.timeout(timeoutMs),
  });
  const body: any = await res.json().catch(() => null);
  if (!body || body.resourceType !== 'OperationOutcome') throw new Error(`Validator returned HTTP ${res.status} without an OperationOutcome`);
  return (body.issue || []).map((i: any) => ({
    severity: i.severity === 'fatal' || i.severity === 'error' ? 'error' : i.severity === 'warning' ? 'warning' : 'information',
    path: (i.expression && i.expression[0]) || (i.location && i.location[0]) || resource.resourceType,
    message: i.diagnostics || i.details?.text || 'Validator reported an issue',
  }));
}

// ── Agent ───────────────────────────────────────────────────────────────────
export interface FhirAgentInput { found: FoundResource[]; filesScanned?: number; engine?: 'builtin' | 'hapi' | 'both'; hapiBaseUrl?: string }

export async function runFhirValidator(input: FhirAgentInput): Promise<AgentCheck[]> {
  const { found } = input;
  const checks: AgentCheck[] = [];
  const hapi = input.hapiBaseUrl;
  const engine = input.engine || (hapi ? 'both' : 'builtin');

  if (found.length === 0) {
    return [{ id: 'FHIR-001', title: 'FHIR resources found', status: 'warn', severity: 'info',
      detail: `No FHIR JSON resources were found${input.filesScanned !== undefined ? ` in ${input.filesScanned} JSON files` : ''}. Add example resources (fixtures or sample bundles) so the interface can be checked.` }];
  }
  checks.push({ id: 'FHIR-001', title: 'FHIR resources found', status: 'pass', severity: 'info',
    detail: `${found.length} resource(s) found${new Set(found.map((f) => f.file)).size > 1 ? ` in ${new Set(found.map((f) => f.file)).size} files` : ''}.` });

  const errors: string[] = []; const warnings: string[] = []; let invalid = 0;
  if (engine !== 'hapi') {
    for (const f of found) {
      const issues = validateResource(f.resource);
      const errs = issues.filter((i) => i.severity === 'error');
      if (errs.length) invalid++;
      errs.slice(0, 3).forEach((i) => errors.push(`${f.file}: ${i.path}: ${i.message}`));
      issues.filter((i) => i.severity === 'warning').slice(0, 3).forEach((i) => warnings.push(`${f.file}: ${i.path}: ${i.message}`));
    }
    checks.push({ id: 'FHIR-002', title: 'Resources are structurally valid FHIR R4', severity: 'high',
      status: invalid === 0 ? 'pass' : 'fail',
      detail: invalid === 0 ? `All ${found.length} resource(s) passed the built-in structural checks.` : `${invalid} of ${found.length} resource(s) have errors.`,
      evidence: errors.slice(0, 10) });
    const phi = warnings.filter((w) => /identifier/.test(w));
    checks.push({ id: 'FHIR-003', title: 'No real patient identifiers in sample data', severity: 'critical',
      status: phi.length ? 'warn' : 'pass',
      detail: phi.length ? 'Resources contain national or social-security identifiers. Confirm they are fake.' : 'No national identifiers found in patient resources.',
      evidence: phi.slice(0, 5) });
  }

  if (engine === 'hapi' || engine === 'both') {
    if (!hapi) {
      checks.push({ id: 'FHIR-004', title: 'Validated by a HAPI/HL7 FHIR server', status: 'skip', severity: 'info',
        detail: 'No validator is configured. Set HAPI_FHIR_BASE_URL to a FHIR server that supports $validate.' });
    } else {
      const hErr: string[] = []; let bad = 0; let unreachable = 0;
      for (const f of found.slice(0, 50)) {
        try {
          const issues = await validateWithHapi(hapi, f.resource);
          const errs = issues.filter((i) => i.severity === 'error');
          if (errs.length) { bad++; errs.slice(0, 2).forEach((i) => hErr.push(`${f.file}: ${i.path}: ${i.message}`)); }
        } catch { unreachable++; }
      }
      checks.push(unreachable === Math.min(found.length, 50)
        ? { id: 'FHIR-004', title: 'Validated by a HAPI/HL7 FHIR server', status: 'skip', severity: 'info', detail: 'The configured FHIR validator could not be reached.' }
        : { id: 'FHIR-004', title: 'Validated by a HAPI/HL7 FHIR server', severity: 'high', status: bad ? 'fail' : 'pass',
            detail: bad ? `${bad} resource(s) were rejected by the validator.` : 'The validator accepted every resource it checked.', evidence: hErr.slice(0, 10) });
    }
  }
  return checks;
}
