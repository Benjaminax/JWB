import type { WalkedFile } from '../fileWalker.js';
import type { EngineRawResult, EngineEvidence, CriterionResult } from './d4Engine.js';
import { getFileAST } from '../ast/index.js';

export type { EngineRawResult, EngineEvidence, CriterionResult } from './d4Engine.js';

const SOURCE_EXTENSIONS = [
  '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.go', '.kt', '.swift',
  '.cs', '.dart', '.rs', '.cpp', '.c', '.h', '.hpp', '.php', '.rb',
  '.json', '.xml'
];

const COUNTRY_NAMES = [
  'ghana', 'kenya', 'nigeria', 'south[-_]?africa', 'ethiopia', 'tanzania', 'uganda', 'rwanda', 'burundi', 'zambia', 'zimbabwe', 'mozambique', 'malawi', 'botswana', 'namibia', 'lesotho', 'eswatini', 'drc', 'congo', 'cameroon', 'senegal', 'mali', 'burkina[-_]?faso', 'niger', 'chad', 'sudan', 'south[-_]?sudan', 'egypt', 'libya', 'tunisia', 'algeria', 'morocco', 'mauritania', 'gambia', 'guinea[-_]?bissau', 'guinea', 'sierra[-_]?leone', 'liberia', 'cote[-_]?divoire', 'benin', 'togo', 'central[-_]?african[-_]?republic', 'car',
];

const ID_SCHEME_TERMS = [
  /ghana[-_]?card|nia|national[-_]?identification[-_]?authority/i,
  /national[-_]?identity[-_]?card|ecowas[-_]?card|sadc[-_]?id/i,
  /nrcn|national[-_]?registration[-_]?council[-_]?number/i,
  /ministry[-_]?of[-_]?health.*patient[-_]?identifier/i,
];

export function runSharedServicesEngine(files: WalkedFile[]): EngineRawResult {
  const evidence: EngineEvidence[] = [];
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];

  const sourceFiles = files.filter(f => SOURCE_EXTENSIONS.includes(f.ext));

  const openhieEvidence: EngineEvidence[] = [];
  const matchedCountries = new Set<string>();
  let nationalIdEvidence: EngineEvidence | null = null;
  const facilityEvidence: EngineEvidence[] = [];
  let hasFhirFacilityResources = false;
  let hasFacilityRegistryIntegration = false;

  for (const file of sourceFiles) {
    const ast = getFileAST(file);

    // ── D3.1: OpenHIE / IHE Client Libraries ────────────────────────────────
    const openhieCall = ast.findCalls(/openhie|ihe[-_]?client|ihe[-_]?pix|pdq|xds|mhd|mcsd|svcm/i)[0];
    const openhieImp = ast.hasImport(/openhie|@openhie|ihe[-_.]/i);
    const openhieDecl = ast.findDeclarations(/OpenHIE|IheClient|IhePix|Pdq|Xds|Mcsd/i)[0];
    const openhieRoute = ast.findRoutes(/ihe[-_]?pix|openhie|pdq|xds|ihe/i)[0];

    if (openhieCall || openhieImp || openhieDecl || openhieRoute) {
      openhieEvidence.push({
        file: file.relativePath,
        line: openhieCall?.line || openhieDecl?.line || openhieRoute?.line || 1,
        snippet: openhieCall?.snippet || openhieRoute ? `${openhieRoute?.method} ${openhieRoute?.path}` : 'OpenHIE / IHE Profile AST symbol',
        note: `OpenHIE architecture / IHE profile integration verified via AST in ${file.relativePath}`,
      });
    }

    // ── D3.2: National Health ID Schemes ────────────────────────────────────
    const hasPatientIdentifier = ID_SCHEME_TERMS.some((term) =>
      ast.stringLiterals.some((literal) => term.test(literal.value)) ||
      ast.declarations.some((declaration) => term.test(declaration.name)) ||
      ast.objectProperties.some((property) => term.test(property.key) || term.test(property.valueString || ''))
    ) || ast.hasObjectProperty(/system|identifier/i, /urn:oid:|http:\/\/.*\/sid\//i);

    const countryMatchesInFile: string[] = [];
    for (const cName of COUNTRY_NAMES) {
      const cRegex = new RegExp(cName, 'i');
      if (ast.hasStringLiteral(cRegex) || ast.hasDeclaration(cRegex) || ast.hasObjectProperty(cRegex)) {
        countryMatchesInFile.push(cName);
      }
    }

    if (hasPatientIdentifier && countryMatchesInFile.length > 0) {
      for (const country of countryMatchesInFile) matchedCountries.add(country);
      if (!nationalIdEvidence) {
        nationalIdEvidence = {
          file: file.relativePath,
          line: 1,
          snippet: `FHIR Patient Identifier system AST symbol`,
          note: `National/Regional health ID scheme and FHIR identifier system verified via AST in ${file.relativePath}`,
        };
      }
    }

    // ── D3.3: Facility Registry Integration ─────────────────────────────────
    const hasLocationProp = ast.hasObjectProperty('resourceType', /Location|Organization/i);
    const hasLocationDecl = ast.findDeclarations(/FacilityRegistry|HealthFacility|LocationService|OrganizationService|LocationController|OrganizationController|Location|Organization/i)[0];
    const hasFacilityCall = ast.findCalls(/getFacility|fetchLocation|findFacility|Location|Organization/i)[0];
    const hasLocationImport = ast.hasImport(/Location|Organization|Facility/i);
    const hasRegistrySignal = ast.hasCall(/facilityRegistry|healthFacilityRegistry|siteRegistry|facilityManager/i) ||
      ast.hasImport(/facilityRegistry|healthFacilityRegistry|siteRegistry/i) ||
      ast.hasObjectProperty(/facilityRegistry|healthFacilityRegistry|siteRegistry|facilityManager/i);

    if (hasLocationProp) {
      hasFhirFacilityResources = true;
    }
    if (hasRegistrySignal) hasFacilityRegistryIntegration = true;

    if (hasLocationProp || hasLocationDecl || hasFacilityCall || hasLocationImport) {
      facilityEvidence.push({
        file: file.relativePath,
        line: hasFacilityCall?.line || ast.findObjectProperties('resourceType')[0]?.line || 1,
        snippet: hasFacilityCall?.snippet || 'FHIR Location / Facility Registry AST symbol',
        note: `Facility registry integration / FHIR Location resource verified via AST in ${file.relativePath}`,
      });
    }
  }

  // ── 1. Evaluate D3.1 (OpenHIE) ─────────────────────────────────────────────
  const d3_1_score = openhieEvidence.length > 0 ? 2 : 0;
  if (openhieEvidence.length > 0) {
    passed.push(`OpenHIE or IHE client library AST symbols verified in ${openhieEvidence.length} files`);
    evidence.push(openhieEvidence[0]);
  } else {
    warnings.push('No OpenHIE or IHE client library patterns detected');
  }

  // ── 2. Evaluate D3.2 (National Health ID) ──────────────────────────────────
  const distinctCoOccurrences = matchedCountries.size;
  const d3_2_score = distinctCoOccurrences >= 2 ? 2 : (distinctCoOccurrences === 1 ? 1 : 0);

  if (distinctCoOccurrences > 0) {
    passed.push(`${distinctCoOccurrences} national health ID scheme${distinctCoOccurrences > 1 ? 's' : ''} verified via AST co-occurrence`);
    if (nationalIdEvidence) evidence.push(nationalIdEvidence);
  } else {
    warnings.push('No national health ID scheme co-occurrence detected (country + ID scheme required in same file)');
  }

  // ── 3. Evaluate D3.3 (Facility Registry) ───────────────────────────────────
  const d3_3_score = hasFhirFacilityResources && hasFacilityRegistryIntegration ? 2 : (facilityEvidence.length > 0 ? 1 : 0);
  if (facilityEvidence.length > 0) {
    passed.push(`FHIR Location/Organization or facility registry patterns detected in ${facilityEvidence.length} files`);
    evidence.push(facilityEvidence[0]);
  } else {
    warnings.push('No FHIR Location/Organization or facility registry integration patterns detected');
  }

  const criteria: CriterionResult[] = [
    { id: 'D3.1', score: d3_1_score, justification: d3_1_score === 2 ? 'OpenHIE or IHE client libraries verified via AST' : 'No OpenHIE or IHE patterns detected' },
    { id: 'D3.2', score: d3_2_score, justification: d3_2_score === 2 ? `${distinctCoOccurrences} national health ID schemes verified via AST co-occurrence` : d3_2_score === 1 ? '1 national health ID scheme detected via co-occurrence' : 'No national health ID scheme co-occurrence detected' },
    { id: 'D3.3', score: d3_3_score, justification: d3_3_score === 2 ? 'FHIR Location/Organization resources with registry integration' : d3_3_score === 1 ? 'Basic facility registry patterns detected' : 'No facility registry integration detected' },
  ];

  const totalFindings = passed.length + failed.length;
  let rawScore = 0;
  if (totalFindings > 0) {
    const passRatio = passed.length / totalFindings;
    rawScore = Math.round(passRatio * 100) - Math.min(10, warnings.length * 2);
  }
  rawScore = Math.max(0, Math.min(100, rawScore));

  return {
    engineId: 'd3',
    findings: { passed, failed, warnings },
    evidence,
    filesSampled: sourceFiles.length,
    rawScore,
    criteria,
  };
}
