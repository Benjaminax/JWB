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
  let hasBulkExportOperation = false;
  let hasNdjsonOutput = false;

  for (const file of sourceFiles) {
    const ast = getFileAST(file);

    // ── 1. AST Analysis: FHIR Resource Identification ────────────────────────
    // Check unambiguous resources via AST Declarations, Imports, ObjectProperties, and Calls
    for (const resName of UNAMBIGUOUS_FHIR_RESOURCES) {
      const hasDecl = ast.hasDeclaration(new RegExp(`^${resName}$`, 'i'));
      const hasProp = ast.hasObjectProperty('resourceType', new RegExp(`^${resName}$`, 'i'));
      const hasFhirImport = ast.imports.some(i =>
        /fhir/i.test(i.source) && i.specifiers.some(specifier => specifier === resName || specifier.endsWith(`.${resName}`))
      );
      const codeWithoutImports = (file.sanitizedContent ?? file.content).replace(/^\s*(?:import|using)\b.*$/gm, '');
      const hasUsedImportedType = hasFhirImport && (hasDecl || new RegExp(`\\b${resName}\\b`, 'i').test(codeWithoutImports));

      if (hasProp || hasUsedImportedType) {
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
      const hasFhirImp = ast.imports.some(i =>
        /fhir/i.test(i.source) && i.specifiers.some(specifier => specifier === resName || specifier.endsWith(`.${resName}`))
      );
      const codeWithoutImports = (file.sanitizedContent ?? file.content).replace(/^\s*(?:import|using)\b.*$/gm, '');
      const hasFhirUse = hasFhirImp && (ast.hasDeclaration(new RegExp(`^${resName}$`, 'i')) || new RegExp(`\\b${resName}\\b`, 'i').test(codeWithoutImports));

      if (hasProp || hasFhirUse) {
        detectedResources.add(resName);
      }
    }

    // ── 2. AST Analysis: FHIR RESTful API Endpoints ─────────────────────────
    const fhirRoute = ast.findRoutes(/\/(?:fhir|r4)(?:\/|$)|\/(?:metadata|capabilities)$/i)[0];
    const hasFhirClientCall = ast.hasCall(/fhirclient|fhir\.get|fhir\.create|hapifhir|medplum|aidbox|Hl7\.Fhir|FhirController|IFhirDataStore|FhirService/i);
    const hasFhirEndpointProp = ast.hasObjectProperty(/fhirEndpoint|fhirUrl|resourceType|capabilityStatement/i);
    const hasFhirImport = ast.hasImport(/Hl7\.Fhir|Microsoft\.Health\.Fhir|ca\.uhn\.fhir|medplum|aidbox/i);
    const hasFhirDecl = ast.hasDeclaration(/FhirController|FhirService|FhirDataStore|FhirServer|PatientController/i);

    if (fhirRoute) {
      fhirApiEvidence.push({
        file: file.relativePath,
        line: fhirRoute.line,
        snippet: `${fhirRoute.method} ${fhirRoute.path}`,
        note: `FHIR REST API endpoint route declared via AST in ${file.relativePath}`,
      });
    } else if (hasFhirClientCall || hasFhirEndpointProp || hasFhirImport || hasFhirDecl) {
      fhirApiEvidence.push({
        file: file.relativePath,
        line: ast.findCalls(/fhir/i)[0]?.line || 1,
        snippet: `FHIR Server/API component invocation`,
        note: `FHIR API controller/server integration detected via AST in ${file.relativePath}`,
      });
    }

    // ── 3. AST Analysis: SMART on FHIR Authorization ────────────────────────
    const hasSmartCall = ast.hasCall(/authorize|smartClient|SMART\.authorize|fhirclient\.authorize|AddSmartOnFhir|UseJwtBearer|AddAuthentication/i);
    const hasSmartImport = ast.hasImport(/fhirclient|smart-on-fhir|openid-client|Microsoft\.AspNetCore\.Authentication|Microsoft\.IdentityModel/i);
    const hasSmartScopeProp = ast.hasObjectProperty(/scope|scopes|policy/i, /patient\/|user\/|system\/|launch|openid/i);
    const hasSmartScopeLiteral = ast.hasStringLiteral(/patient\/\*\.(read|write|\*)|user\/\*\.(read|write|\*)|system\/\*\.(read|write|\*)|launch\/patient|openid fhirUser/i);

    if (hasSmartScopeProp || hasSmartScopeLiteral) {
      hasSmartScopes = true;
    }

    if (hasSmartCall || hasSmartImport || hasSmartScopeProp || hasSmartScopeLiteral) {
      smartEvidence.push({
        file: file.relativePath,
        line: ast.findCalls(/authorize|smart|auth/i)[0]?.line || 1,
        snippet: `SMART on FHIR / OAuth2 clinical scope authorization`,
        note: `SMART on FHIR authentication / launch protocol detected in ${file.relativePath}`,
      });
    }

    // ── 4. AST Analysis: FHIR Validation Libraries ──────────────────────────
    const hasValidationImp = ast.hasImport(/fhir-validator|fhirpath|@types\/fhir|Hl7\.Fhir\.Validation|ca\.uhn\.fhir\.validation/i);
    const hasValidationCall = ast.hasCall(/validateResource|validateFhir|FhirValidator|ValidateResourceAsync|Validate/i);
    const hasValidationDecl = ast.hasDeclaration(/FhirValidator|ResourceValidator|Validator/i);

    if (hasValidationImp || hasValidationCall || hasValidationDecl) {
      validationEvidence.push({
        file: file.relativePath,
        line: ast.findCalls(/validate/i)[0]?.line || 1,
        snippet: `FHIR validation AST symbol`,
        note: `FHIR schema validator detected via AST in ${file.relativePath}`,
      });
    }

    // ── 5. AST Analysis: FHIR Terminology Binding (D1.3) ────────────────────
    const hasTerminologyLiteral = ast.hasStringLiteral(/hl7\.org\/fhir|loinc\.org|snomed\.info|rxnorm|icd-10|valueset|codesystem/i);
    const hasTerminologyProp = ast.hasObjectProperty(/system|codesystem|valueset|codeSystem/i, /hl7|loinc|snomed|rxnorm|icd-10/i);
    const hasTerminologyDecl = ast.hasDeclaration(/snomed|loinc|valueset|codesystem|conceptmap/i);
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
    const hasBulkCall = ast.hasCall(/bulkExport|\$export|CreateExportJob/i);
    const hasBulkDecl = ast.hasDeclaration(/ExportJob|ExportController|BulkExport|ExportService/i);
    const hasExportOperationLiteral = ast.hasStringLiteral(/\$export/i);
    const hasNdjsonProp = ast.hasObjectProperty(/contentType|accept|format/i, /ndjson|fhir\+ndjson/i);
    const hasNdjsonLiteral = ast.hasStringLiteral(/application\/fhir\+ndjson|ndjson/i);
    const hasOperation = Boolean(bulkRoute || hasBulkCall || hasBulkDecl || hasExportOperationLiteral);
    const hasNdjson = hasNdjsonProp || hasNdjsonLiteral;

    hasBulkExportOperation ||= hasOperation;
    hasNdjsonOutput ||= hasNdjson;

    if (hasOperation || hasNdjson) {
      bulkExportEvidence.push({
        file: file.relativePath,
        line: bulkRoute?.line || 1,
        snippet: hasOperation ? `$export / bulk export operation` : 'NDJSON output format',
        note: `Partial Bulk FHIR export evidence detected via AST in ${file.relativePath}`,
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

  if (hasBulkExportOperation && hasNdjsonOutput) {
    passed.push(`Bulk FHIR export operation and NDJSON output patterns detected in ${bulkExportEvidence.length} files`);
    evidence.push(bulkExportEvidence[0]);
  } else if (bulkExportEvidence.length > 0) {
    warnings.push('Partial bulk export evidence detected; both a FHIR $export operation and NDJSON output are required for full credit');
    evidence.push(bulkExportEvidence[0]);
  } else {
    warnings.push('No bulk FHIR export patterns detected ($export operation, NDJSON output) — required for large-scale data exchange');
  }

  // Criterion-level Scores (0, 1, 2)
  const d1_1_score = (detectedList.length >= 5 ? 2 : detectedList.length >= 1 ? 1 : 0) as 0 | 1 | 2;
  const d1_2_score = (fhirApiEvidence.length > 0 ? 2 : 0) as 0 | 1 | 2;
  const d1_3_score = (terminologyEvidence.length > 0 ? 2 : 0) as 0 | 1 | 2;
  const d1_4_score = (hasSmartScopes ? 2 : smartEvidence.length > 0 ? 1 : 0) as 0 | 1 | 2;
  const d1_5_score = (hasBulkExportOperation && hasNdjsonOutput ? 2 : (hasBulkExportOperation || hasNdjsonOutput ? 1 : 0)) as 0 | 1 | 2;

  const criteria: CriterionResult[] = [
    { id: 'D1.1', score: d1_1_score, justification: d1_1_score === 2 ? `${detectedList.length} FHIR resource types verified via AST` : d1_1_score === 1 ? `${detectedList.length} FHIR resource types verified (partial)` : 'No FHIR resource types detected' },
    { id: 'D1.2', score: d1_2_score, justification: d1_2_score === 2 ? 'Standard FHIR REST API with AST route declarations' : d1_2_score === 1 ? 'Basic FHIR REST API patterns detected' : 'No FHIR REST API patterns detected' },
    { id: 'D1.3', score: d1_3_score, justification: d1_3_score === 2 ? 'FHIR terminology binding with CodeSystem/ValueSet/SNOMED/LOINC' : d1_3_score === 1 ? 'Some FHIR terminology patterns detected' : 'No FHIR terminology binding detected' },
    { id: 'D1.4', score: d1_4_score, justification: d1_4_score === 2 ? 'SMART on FHIR with launch scopes and OpenID Connect' : d1_4_score === 1 ? 'Basic SMART on FHIR patterns detected' : 'No SMART on FHIR authorization detected' },
    { id: 'D1.5', score: d1_5_score, justification: d1_5_score === 2 ? 'FHIR bulk export operation and NDJSON output patterns detected' : d1_5_score === 1 ? 'Only the bulk export operation or NDJSON output pattern was detected' : 'No bulk FHIR export evidence detected' },
  ];

  const totalFindings = passed.length + failed.length;
  let rawScore = 50;
  if (totalFindings > 0) {
    const passRatio = passed.length / totalFindings;
    rawScore = Math.round(passRatio * 100) - Math.min(10, warnings.length * 2);
  }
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
