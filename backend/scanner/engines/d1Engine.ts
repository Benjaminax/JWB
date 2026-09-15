import type { WalkedFile } from '../fileWalker.js';
import type { EngineRawResult, EngineEvidence, CriterionResult } from './d4Engine.js';
import { getFileAST } from '../ast/index.js';
import { logger } from '../../utils/logger.js';

export type { EngineRawResult, EngineEvidence, CriterionResult } from './d4Engine.js';

// Polyglot source file extensions
const SOURCE_EXTENSIONS = [
  '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.go', '.kt', '.swift',
  '.cs', '.dart', '.rs', '.cpp', '.c', '.h', '.hpp', '.php', '.rb',
  '.json', '.xml'
];

// ── FHIR R4 Resource Types ──────────────────────────────────────────────────
const UNAMBIGUOUS_FHIR_RESOURCES = [
  'Patient', 'Practitioner', 'Organization',
  'Observation', 'Condition', 'Procedure', 'MedicationRequest',
  'AllergyIntolerance', 'DiagnosticReport', 'Encounter', 'Appointment',
  'Bundle', 'QuestionnaireResponse', 'Questionnaire',
  'ExplanationOfBenefit', 'ImagingStudy', 'CarePlan', 'CareTeam',
  'Immunization', 'ServiceRequest', 'DocumentReference',
  'Medication', 'Substance',
];

const AMBIGUOUS_FHIR_RESOURCES = [
  'Location', 'Coverage', 'Claim', 'Device', 'Flag', 'Goal', 'Composition'
];

export function runD1Engine(files: WalkedFile[]): EngineRawResult {
  const evidence: EngineEvidence[] = [];
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];

  const sourceFiles = files.filter(f => SOURCE_EXTENSIONS.includes(f.ext));
  logger.info(`[d1Engine] AST analyzing ${sourceFiles.length} source files`);

  const detectedResources = new Set<string>();
  const fhirApiEvidence: EngineEvidence[] = [];
  const smartEvidence: EngineEvidence[] = [];
  const validationEvidence: EngineEvidence[] = [];
  const terminologyEvidence: EngineEvidence[] = [];
  const bulkExportEvidence: EngineEvidence[] = [];
  let hasSmartScopes = false;

  for (const file of sourceFiles) {
    const ast = getFileAST(file);

    // ── 1. AST Analysis: FHIR Resource Identification ────────────────────────
    // Check unambiguous resources via AST Declarations, Imports, ObjectProperties, and Calls
    for (const resName of UNAMBIGUOUS_FHIR_RESOURCES) {
      const hasDecl = ast.hasDeclaration(new RegExp(`^${resName}$`, 'i'));
      const hasProp = ast.hasObjectProperty('resourceType', new RegExp(`^${resName}$`, 'i'));
      const hasImp = ast.hasImport(new RegExp(`\\b${resName}\\b`, 'i'));
      const hasCall = ast.hasCall(new RegExp(`\\b${resName}\\b`, 'i'));

      if (hasDecl || hasProp || hasImp || hasCall) {
        detectedResources.add(resName);
        if (evidence.length < 5) {
          const matchedLine = ast.findDeclarations(resName)[0]?.line ||
            ast.findObjectProperties('resourceType')[0]?.line || 1;
          evidence.push({
            file: file.relativePath,
            line: matchedLine,
            snippet: `AST Symbol Match: FHIR Resource "${resName}"`,
            note: `FHIR R4 resource declaration or property "${resName}" verified via AST in ${file.relativePath}`,
          });
        }
      }
    }

    // Check ambiguous resources strictly via structural context (resourceType property, FHIR import/class)
    for (const resName of AMBIGUOUS_FHIR_RESOURCES) {
      const hasProp = ast.hasObjectProperty('resourceType', new RegExp(`^${resName}$`, 'i'));
      const hasFhirImp = ast.imports.some(i => /fhir/i.test(i.source) && i.specifiers.includes(resName));
      const hasFhirDecl = ast.declarations.some(d => /fhir/i.test(d.name) && d.name.includes(resName));

      if (hasProp || hasFhirImp || hasFhirDecl) {
        detectedResources.add(resName);
      }
    }

    // ── 2. AST Analysis: FHIR RESTful API Endpoints ─────────────────────────
    const fhirRoute = ast.findRoutes(/\/fhir\/|\/r4\//i)[0];
    const hasFhirClientCall = ast.hasCall(/fhirclient|fhir\.get|fhir\.create|hapifhir|medplum|aidbox/i);
    const hasFhirEndpointProp = ast.hasObjectProperty(/fhirEndpoint|fhirUrl|resourceType/i);

    if (fhirRoute) {
      fhirApiEvidence.push({
        file: file.relativePath,
        line: fhirRoute.line,
        snippet: `${fhirRoute.method} ${fhirRoute.path}`,
        note: `FHIR REST API endpoint route declared via AST in ${file.relativePath}`,
      });
    } else if (hasFhirClientCall || hasFhirEndpointProp) {
      fhirApiEvidence.push({
        file: file.relativePath,
        line: ast.findCalls(/fhir/i)[0]?.line || 1,
        snippet: `FHIR Client/API invocation`,
        note: `FHIR API client integration detected via AST in ${file.relativePath}`,
      });
    }

    // ── 3. AST Analysis: SMART on FHIR Authorization ────────────────────────
    const hasSmartCall = ast.hasCall(/authorize|smartClient|SMART\.authorize|fhirclient\.authorize/i);
    const hasSmartImport = ast.hasImport(/fhirclient|smart-on-fhir|openid-client/i);
    const hasSmartScopeProp = ast.hasObjectProperty(/scope|scopes/i, /patient\/|launch|openid/i);

    if (hasSmartScopeProp) {
      hasSmartScopes = true;
    }

    if (hasSmartCall || hasSmartImport || hasSmartScopeProp) {
      smartEvidence.push({
        file: file.relativePath,
        line: ast.findCalls(/authorize|smart/i)[0]?.line || 1,
        snippet: `SMART on FHIR authorization integration`,
        note: `SMART on FHIR authentication / launch protocol detected in ${file.relativePath}`,
      });
    }

    // ── 4. AST Analysis: FHIR Validation Libraries ──────────────────────────
    const hasValidationImp = ast.hasImport(/fhir-validator|fhirpath|@types\/fhir/i);
    const hasValidationCall = ast.hasCall(/validateResource|validateFhir|FhirValidator/i);

    if (hasValidationImp || hasValidationCall) {
      validationEvidence.push({
        file: file.relativePath,
        line: ast.findCalls(/validate/i)[0]?.line || 1,
        snippet: `FHIR validation AST symbol`,
        note: `FHIR schema validator detected via AST in ${file.relativePath}`,
      });
    }

    // ── 5. AST Analysis: FHIR Terminology Binding (D1.3) ────────────────────
    const hasTerminologyLiteral = ast.hasStringLiteral(/terminology\.hl7\.org|loinc\.org|snomed\.info|rxnorm/i);
    const hasTerminologyProp = ast.hasObjectProperty(/system|codesystem|valueset/i, /hl7|loinc|snomed|rxnorm|icd-10/i);
    const hasTerminologyDecl = ast.hasDeclaration(/snomed|loinc|valueset|codesystem/i);

    if (hasTerminologyLiteral || hasTerminologyProp || hasTerminologyDecl) {
      terminologyEvidence.push({
        file: file.relativePath,
        line: ast.findObjectProperties(/system|codesystem|valueset/i)[0]?.line || 1,
        snippet: `Standard terminology binding (CodeSystem / ValueSet / LOINC / SNOMED)`,
        note: `Clinical terminology standard binding verified via AST in ${file.relativePath}`,
      });
    }

    // ── 6. AST Analysis: Bulk FHIR Export (D1.5) ─────────────────────────────
    const bulkRoute = ast.findRoutes(/\$export|bulk[-_]?export/i)[0];
    const hasNdjsonProp = ast.hasObjectProperty(/contentType|accept|format/i, /ndjson|fhir\+ndjson/i);
    const hasBulkCall = ast.hasCall(/bulkExport|\$export/i);

    if (bulkRoute || hasNdjsonProp || hasBulkCall) {
      bulkExportEvidence.push({
        file: file.relativePath,
        line: bulkRoute?.line || 1,
        snippet: `$export operation / NDJSON stream handler`,
        note: `Bulk FHIR export ($export / NDJSON) verified via AST in ${file.relativePath}`,
      });
    }
  }

  const detectedList = Array.from(detectedResources);
  logger.info(`[d1Engine] AST detected ${detectedList.length} FHIR resources: ${detectedList.join(', ')}`);

  // Summarize Findings
  if (detectedList.length >= 5) {
    passed.push(`${detectedList.length} FHIR R4 resource types verified via AST declarations: ${detectedList.slice(0, 5).join(', ')}...`);
  } else if (detectedList.length >= 2) {
    warnings.push(`Only ${detectedList.length} FHIR resource types verified via AST: ${detectedList.join(', ')} — consider implementing more standard clinical resources`);
  } else if (detectedList.length === 1) {
    warnings.push(`Minimal FHIR resource usage: only "${detectedList[0]}" verified via AST`);
  } else {
    failed.push('No FHIR R4 resource types detected in codebase AST syntax');
  }

  if (fhirApiEvidence.length > 0) {
    passed.push(`FHIR REST API route/client AST patterns verified in ${fhirApiEvidence.length} files`);
    evidence.push(fhirApiEvidence[0]);
  } else {
    failed.push('No FHIR REST API endpoint patterns detected (/fhir/, resourceType, etc.)');
  }

  if (smartEvidence.length > 0) {
    passed.push(`SMART on FHIR authorization AST patterns verified in ${smartEvidence.length} files`);
    evidence.push(smartEvidence[0]);
  } else {
    warnings.push('No SMART on FHIR authorization patterns detected — required for EHR integration');
  }

  if (validationEvidence.length > 0) {
    passed.push(`FHIR resource validation libraries/methods verified in ${validationEvidence.length} files`);
  } else {
    warnings.push('No FHIR validation library detected — ensure resources conform to R4 profiles');
  }

  if (terminologyEvidence.length > 0) {
    passed.push(`FHIR terminology binding patterns verified (CodeSystem, ValueSet, SNOMED, LOINC) in ${terminologyEvidence.length} files`);
    evidence.push(terminologyEvidence[0]);
  } else {
    warnings.push('No FHIR terminology binding patterns detected (CodeSystem, ValueSet, SNOMED, LOINC) — required for semantic interoperability');
  }

  if (bulkExportEvidence.length > 0) {
    passed.push(`Bulk FHIR export AST patterns verified ($export operation, NDJSON) in ${bulkExportEvidence.length} files`);
    evidence.push(bulkExportEvidence[0]);
  } else {
    warnings.push('No bulk FHIR export patterns detected ($export operation, NDJSON output) — required for large-scale data exchange');
  }

  // Criterion-level Scores (0, 1, 2)
  const d1_1_score = (detectedList.length >= 5 ? 2 : detectedList.length >= 1 ? 1 : 0) as 0 | 1 | 2;
  const d1_2_score = (fhirApiEvidence.length > 0 ? 2 : 0) as 0 | 1 | 2;
  const d1_3_score = (terminologyEvidence.length > 0 ? 2 : 0) as 0 | 1 | 2;
  const d1_4_score = (hasSmartScopes ? 2 : smartEvidence.length > 0 ? 1 : 0) as 0 | 1 | 2;
  const d1_5_score = (bulkExportEvidence.length > 0 ? 2 : 0) as 0 | 1 | 2;

  const criteria: CriterionResult[] = [
    { id: 'D1.1', score: d1_1_score, justification: d1_1_score === 2 ? `${detectedList.length} FHIR resource types verified via AST` : d1_1_score === 1 ? `${detectedList.length} FHIR resource types verified (partial)` : 'No FHIR resource types detected' },
    { id: 'D1.2', score: d1_2_score, justification: d1_2_score === 2 ? 'Standard FHIR REST API with AST route declarations' : d1_2_score === 1 ? 'Basic FHIR REST API patterns detected' : 'No FHIR REST API patterns detected' },
    { id: 'D1.3', score: d1_3_score, justification: d1_3_score === 2 ? 'FHIR terminology binding with CodeSystem/ValueSet/SNOMED/LOINC' : d1_3_score === 1 ? 'Some FHIR terminology patterns detected' : 'No FHIR terminology binding detected' },
    { id: 'D1.4', score: d1_4_score, justification: d1_4_score === 2 ? 'SMART on FHIR with launch scopes and OpenID Connect' : d1_4_score === 1 ? 'Basic SMART on FHIR patterns detected' : 'No SMART on FHIR authorization detected' },
    { id: 'D1.5', score: d1_5_score, justification: d1_5_score === 2 ? 'Bulk FHIR export with NDJSON output verified via AST' : d1_5_score === 1 ? 'Basic bulk export patterns detected' : 'No bulk FHIR export detected' },
  ];

  let rawScore = 25;
  rawScore += passed.length * 13;
  rawScore -= failed.length * 18;
  rawScore -= warnings.length * 5;
  rawScore = Math.max(0, Math.min(100, rawScore));

  return {
    engineId: 'd1',
    findings: { passed, failed, warnings },
    evidence,
    filesSampled: sourceFiles.length,
    rawScore,
    criteria,
  };
}
