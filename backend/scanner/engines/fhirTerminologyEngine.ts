import type { WalkedFile } from '../fileWalker.js';
import { getFileAST } from '../ast/index.js';

export interface EngineEvidence {
  file: string;
  line?: number;
  snippet: string;
  note: string;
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
}

const STANDARD_CODING_SYSTEMS = [
  { name: 'LOINC', system: 'http://loinc.org', pattern: /loinc\.org/i },
  { name: 'RxNorm', system: 'http://www.nlm.nih.gov/research/umls/rxnorm', pattern: /rxnorm/i },
  { name: 'SNOMED CT', system: 'http://snomed.info/sct', pattern: /snomed\.info\/sct/i },
  { name: 'ICD-10', system: 'http://hl7.org/fhir/sid/icd-10', pattern: /icd-10/i },
  { name: 'UCUM', system: 'http://unitsofmeasure.org', pattern: /unitsofmeasure\.org/i },
];

export function runFhirTerminologyEngine(files: WalkedFile[]): EngineRawResult {
  const result: EngineRawResult = {
    engineId: 'fhirTerminology',
    findings: {
      passed: [],
      failed: [],
      warnings: [],
    },
    evidence: [],
    filesSampled: files.length,
    rawScore: 0,
  };

  const detectedSystems = new Set<string>();
  let fhirResourceFilesCount = 0;

  for (const file of files) {
    const ast = getFileAST(file);
    const isFhirJson = file.relativePath.toLowerCase().endsWith('.json') &&
      (ast.hasObjectProperty('resourceType') || ast.hasDeclaration(/ValueSet|CodeSystem/i));
    const isFhirCode = ast.hasDeclaration(/ValueSet|CodeSystem|FHIR/i) || ast.hasObjectProperty('resourceType');

    if (isFhirJson || isFhirCode) {
      fhirResourceFilesCount++;
      for (const sys of STANDARD_CODING_SYSTEMS) {
        const hasLiteral = ast.hasStringLiteral(sys.pattern);
        const hasProp = ast.hasObjectProperty('system', sys.pattern);

        if (hasLiteral || hasProp) {
          detectedSystems.add(sys.name);
          result.evidence.push({
            file: file.relativePath,
            line: 1,
            snippet: `Standard terminology binding: ${sys.name} (${sys.system})`,
            note: `FHIR Resource in ${file.relativePath} binds standard clinical coding system ${sys.name}`,
          });
        }
      }
    }
  }

  if (fhirResourceFilesCount === 0) {
    result.findings.warnings.push('No FHIR R4 JSON schemas, ValueSets, or CodeSystem resources detected for terminology evaluation.');
    result.rawScore = 50;
    return result;
  }

  if (detectedSystems.size >= 2) {
    result.findings.passed.push(`FHIR Terminology Binding (D1.3): Found ${detectedSystems.size} standard coding systems (${Array.from(detectedSystems).join(', ')})`);
    result.rawScore = 100;
  } else if (detectedSystems.size === 1) {
    result.findings.passed.push(`FHIR Terminology Binding (D1.3): Found 1 standard coding system (${Array.from(detectedSystems)[0]})`);
    result.rawScore = 75;
  } else {
    result.findings.failed.push('FHIR resources detected but lack standard clinical terminology bindings (LOINC, RxNorm, SNOMED CT, ICD-10).');
    result.rawScore = 30;
  }

  return result;
}
