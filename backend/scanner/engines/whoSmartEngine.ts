import type { WalkedFile } from '../fileWalker.js';
import type { EngineRawResult, EngineEvidence, CriterionResult } from './d4Engine.js';
import { getFileAST } from '../ast/index.js';

export type { EngineRawResult, EngineEvidence, CriterionResult } from './d4Engine.js';

const SOURCE_EXTENSIONS = [
  '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.go', '.kt', '.swift',
  '.cs', '.dart', '.rs', '.cpp', '.c', '.h', '.hpp', '.php', '.rb',
  '.json', '.xml', '.cql', '.html', '.css'
];

export function runWhoSmartEngine(files: WalkedFile[]): EngineRawResult {
  const evidence: EngineEvidence[] = [];
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];

  const sourceFiles = files.filter(f => SOURCE_EXTENSIONS.includes(f.ext));

  const cqlEvidence: EngineEvidence[] = [];
  const cdsEvidence: EngineEvidence[] = [];
  const guidelineEvidence: EngineEvidence[] = [];
  const executableEvidence: EngineEvidence[] = [];
  const smartClientEvidence: EngineEvidence[] = [];
  const offlineEvidence: EngineEvidence[] = [];
  const sdcEvidence: EngineEvidence[] = [];

  let hasPouchOrSW = false;
  let hasAdaptiveSDC = false;

  for (const file of sourceFiles) {
    const isCqlFile = file.relativePath.toLowerCase().endsWith('.cql');
    const ast = getFileAST(file);

    // ── D2.1: Clinical Decision Support & CQL ────────────────────────────────
    if (isCqlFile) {
      cqlEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'Clinical Quality Language (.cql) file',
        note: `CQL clinical decision support artifact in ${file.relativePath}`,
      });
    }

    const cdsCall = ast.findCalls(/cds[-_]?service|prefetch|cdsHooks|evaluateCql|executeMeasure|EvaluateMeasure|Evaluate/i)[0];
    const cdsDecl = ast.findDeclarations(/ClinicalReasoning|DecisionSupport|CdsService|CdsHook|RuleEngine|Evaluator|MeasureReport/i)[0];
    const cdsImport = ast.hasImport(/ClinicalReasoning|CdsHooks|CQL/i);
    if (cdsCall || cdsDecl || cdsImport) {
      cdsEvidence.push({
        file: file.relativePath,
        line: cdsCall?.line || cdsDecl?.line || 1,
        snippet: cdsCall?.snippet || 'CDS Hooks / Clinical Decision Support AST symbol',
        note: `Clinical decision support system verified via AST in ${file.relativePath}`,
      });
    }

    // ── D2.2: L2/L3 Guideline Representation ────────────────────────────────
    const hasGuidelineDoc = ast.hasStringLiteral(/smart[-_]?guideline|digital atlas of health|dak[-_]?guideline/i);
    if (hasGuidelineDoc) {
      guidelineEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'WHO SMART Guidelines / DAK reference',
        note: `SMART Guideline reference verified via AST in ${file.relativePath}`,
      });
    }

    const execDecl = ast.findDeclarations(/PlanDefinition|ActivityDefinition|Measure/i)[0];
    const execProp = ast.findObjectProperties('resourceType', /PlanDefinition|ActivityDefinition|Measure/i)[0];
    const execImport = ast.hasImport(/PlanDefinition|ActivityDefinition|Measure/i);
    if (execDecl || execProp || execImport || isCqlFile) {
      executableEvidence.push({
        file: file.relativePath,
        line: execDecl?.line || execProp?.line || 1,
        snippet: 'Executable FHIR Artifact (PlanDefinition / ActivityDefinition / CQL)',
        note: `Executable L3 guideline artifact verified via AST in ${file.relativePath}`,
      });
    }

    const smartClientCall = ast.findCalls(/fhirclient|smart\.authorize|SMART\.authorize|AddSmartOnFhir/i)[0];
    if (smartClientCall) {
      smartClientEvidence.push({
        file: file.relativePath,
        line: smartClientCall.line,
        snippet: smartClientCall.snippet,
        note: `SMART on FHIR client integration detected via AST in ${file.relativePath}`,
      });
    }

    // ── D2.3: Offline Capability & Sync ─────────────────────────────────────
    const swCall = ast.findCalls(/navigator\.serviceWorker\.register|registerRoute|workbox/i)[0];
    const pouchCall = ast.findCalls(/new PouchDB|new Dexie|indexedDB\.open/i)[0];
    const pouchImp = ast.hasImport(/pouchdb|dexie|workbox|localforage/i);
    if (swCall || pouchCall || pouchImp) {
      hasPouchOrSW = true;
      offlineEvidence.push({
        file: file.relativePath,
        line: swCall?.line || pouchCall?.line || 1,
        snippet: swCall?.snippet || pouchCall?.snippet || 'Client-side offline storage / service worker AST symbol',
        note: `Client-side offline storage or service-worker pattern detected via AST in ${file.relativePath}`,
      });
    } else {
      const basicOfflineImp = ast.hasImport(/@react-native-async-storage\/async-storage|react-offline|@react-native-community\/netinfo/i);
      const basicOfflineCall = ast.findCalls(/navigator\.onLine|backgroundSync|offlineSync|syncQueue|WorkManager/i)[0];
      const basicOfflineDecl = ast.findDeclarations(/OfflineQueue|SyncManager|OfflineStore/i)[0];
      if (basicOfflineImp || basicOfflineCall || basicOfflineDecl) {
        offlineEvidence.push({
          file: file.relativePath,
          line: basicOfflineCall?.line || basicOfflineDecl?.line || 1,
          snippet: basicOfflineCall?.snippet || 'Basic client offline/sync indicator AST symbol',
          note: `Basic client offline or background-sync indicator detected via AST in ${file.relativePath}`,
        });
      }
    }

    // ── D2.4: Adaptive Questionnaires (SDC) ──────────────────────────────────
    const sdcProp = ast.findObjectProperties('resourceType', /Questionnaire|QuestionnaireResponse/i)[0];
    const sdcCall = ast.findCalls(/<Questionnaire|<SDCQuestionnaire|populateQuestionnaire|QuestionnaireProcessor/i)[0];
    const sdcDecl = ast.findDeclarations(/Questionnaire|QuestionnaireResponse|SDC/i)[0];
    const hasAdaptiveProp = ast.hasObjectProperty(/adaptive|itemAnswer|enableWhen/i);

    if (hasAdaptiveProp) hasAdaptiveSDC = true;

    if (sdcProp || sdcCall || sdcDecl) {
      sdcEvidence.push({
        file: file.relativePath,
        line: sdcProp?.line || sdcCall?.line || 1,
        snippet: sdcCall?.snippet || 'FHIR Questionnaire / SDC Structure',
        note: `FHIR Structured Data Capture (SDC) verified via AST in ${file.relativePath}`,
      });
    }
  }

  // ── 1. Evaluate D2.1 (CDS & CQL) ──────────────────────────────────────────
  const d2_1_score = cqlEvidence.length > 0 ? 2 : cdsEvidence.length > 0 ? 1 : 0;
  if (cqlEvidence.length > 0) {
    passed.push(`CQL (Clinical Quality Language) files or libraries verified in ${cqlEvidence.length} files`);
    evidence.push(cqlEvidence[0]);
  } else if (cdsEvidence.length > 0) {
    passed.push(`CDS Hooks or clinical decision support AST symbols verified in ${cdsEvidence.length} files`);
    evidence.push(cdsEvidence[0]);
  } else {
    warnings.push('No CQL files or clinical decision support (CDS hooks) detected');
  }

  // ── 2. Evaluate D2.2 (L2/L3 Guidelines) ────────────────────────────────────
  const hasDoc = guidelineEvidence.length > 0;
  const hasExec = executableEvidence.length > 0;
  const hasSmart = smartClientEvidence.length > 0;
  const d2_2_score = (hasDoc && hasExec) || (hasSmart && (hasDoc || hasExec)) ? 2 : (hasDoc || hasExec || hasSmart ? 1 : 0);

  if (hasDoc) {
    passed.push(`SMART Guidelines or DAK documentation references verified in ${guidelineEvidence.length} files`);
    evidence.push(guidelineEvidence[0]);
  }
  if (hasExec) {
    passed.push(`Executable FHIR artifacts (PlanDefinition/ActivityDefinition/.cql) verified in ${executableEvidence.length} files`);
    evidence.push(executableEvidence[0]);
  }
  if (hasSmart) {
    passed.push(`SMART on FHIR client integration verified via AST in ${smartClientEvidence.length} files`);
    evidence.push(smartClientEvidence[0]);
  }
  if (!hasDoc && !hasExec && !hasSmart) {
    warnings.push('No SMART Guidelines, L2/L3 guideline representation, or SMART patterns detected');
  }

  // ── 3. Evaluate D2.3 (Offline Sync) ───────────────────────────────────────
  const d2_3_score = hasPouchOrSW ? 2 : (offlineEvidence.length > 0 ? 1 : 0);
  if (offlineEvidence.length > 0) {
    passed.push(`Offline sync capability verified via AST (PouchDB, IndexedDB, Service Workers) in ${offlineEvidence.length} files`);
    evidence.push(offlineEvidence[0]);
  } else {
    warnings.push('No offline sync capability detected (PouchDB, Service Workers, etc.)');
  }

  // ── 4. Evaluate D2.4 (Adaptive Questionnaires) ─────────────────────────────
  const d2_4_score = hasAdaptiveSDC ? 2 : (sdcEvidence.length > 0 ? 1 : 0);
  if (sdcEvidence.length > 0) {
    passed.push(`FHIR Questionnaire / SDC (Structured Data Capture) verified via AST in ${sdcEvidence.length} files`);
    evidence.push(sdcEvidence[0]);
  } else {
    warnings.push('No FHIR Questionnaire or SDC adaptive questionnaire patterns detected');
  }

  const criteria: CriterionResult[] = [
    { id: 'D2.1', score: d2_1_score, justification: d2_1_score === 2 ? 'CQL files or clinical rule engine verified via AST' : d2_1_score === 1 ? 'CDS hooks or clinical decision support patterns detected' : 'No CQL or clinical decision support detected' },
    { id: 'D2.2', score: d2_2_score, justification: d2_2_score === 2 ? 'SMART Guidelines with documentation and executable artifacts (L3) or strong SMART implementation' : d2_2_score === 1 ? 'SMART Guidelines documentation, executable artifacts, or SMART patterns detected (L2 or partial L3)' : 'No guideline formats or SMART patterns detected' },
    { id: 'D2.3', score: d2_3_score, justification: d2_3_score === 2 ? 'PouchDB or Service Workers with offline-first AST patterns' : d2_3_score === 1 ? 'Basic sync capability detected' : 'No offline sync capability detected' },
    { id: 'D2.4', score: d2_4_score, justification: d2_4_score === 2 ? 'FHIR Questionnaire/SDC with adaptive logic' : d2_4_score === 1 ? 'FHIR Questionnaire or SDC structures verified via AST' : 'No questionnaire capability detected' },
  ];

  const totalFindings = passed.length + failed.length;
  let rawScore = 0;
  if (totalFindings > 0) {
    const passRatio = passed.length / totalFindings;
    rawScore = Math.round(passRatio * 100) - Math.min(10, warnings.length * 2);
  }
  rawScore = Math.max(0, Math.min(100, rawScore));

  return {
    engineId: 'd2',
    findings: { passed, failed, warnings },
    evidence,
    filesSampled: sourceFiles.length,
    rawScore,
    criteria,
  };
}
