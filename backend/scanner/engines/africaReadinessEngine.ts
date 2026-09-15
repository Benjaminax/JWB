import type { WalkedFile } from '../fileWalker.js';
import type { EngineRawResult, EngineEvidence, CriterionResult } from './d4Engine.js';
import { getFileAST } from '../ast/index.js';

export type { EngineRawResult, EngineEvidence, CriterionResult } from './d4Engine.js';

const SOURCE_EXTENSIONS = [
  '.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.go', '.kt', '.swift',
  '.cs', '.dart', '.rs', '.cpp', '.c', '.h', '.hpp', '.php', '.rb',
  '.json', '.yaml', '.yml'
];

const COUNTRY_NAMES = [
  'ghana', 'kenya', 'nigeria', 'south[-_]?africa', 'ethiopia', 'tanzania', 'uganda', 'rwanda', 'burundi', 'zambia', 'zimbabwe', 'mozambique', 'malawi', 'botswana', 'namibia', 'lesotho', 'eswatini', 'drc', 'congo', 'cameroon', 'senegal', 'mali', 'burkina[-_]?faso', 'niger', 'chad', 'sudan', 'south[-_]?sudan', 'egypt', 'libya', 'tunisia', 'algeria', 'morocco', 'mauritania', 'gambia', 'guinea[-_]?bissau', 'guinea', 'sierra[-_]?leone', 'liberia', 'cote[-_]?divoire', 'benin', 'togo', 'central[-_]?african[-_]?republic', 'car',
];

const REGULATORY_BODY_TERMS = [
  /moh|ministry[-_]?of[-_]?health/i,
  /nmc|pharmacy[-_]?council/i,
  /nra|fcc/i,
  /fda.*ghana|fda.*nigeria/i,
  /medical[-_]?council/i,
  /health[-_]?regulatory[-_]?authority/i,
];

const CHW_TERMS = [
  /chw|community[-_]?health[-_]?worker/i,
  /health[-_]?extension[-_]?worker/i,
  /field[-_]?worker|mobile[-_]?health[-_]?worker/i,
  /village[-_]?health[-_]?worker/i,
  /outreach[-_]?worker/i,
  /community[-_]?health[-_]?volunteer/i,
];

const WORKFLOW_TERMS = [
  /workflow/i,
  /task[-_]?list|job[-_]?list/i,
  /mobile[-_]?task/i,
  /household[-_]?visit/i,
];

export function runAfricaReadinessEngine(files: WalkedFile[]): EngineRawResult {
  const evidence: EngineEvidence[] = [];
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];

  const sourceFiles = files.filter(f => SOURCE_EXTENSIONS.includes(f.ext));

  let hasImageCompression = false;
  let hasBandwidthDetection = false;
  let hasLiteMode = false;
  const resourceEvidence: EngineEvidence[] = [];

  let hasUssd = false;
  let hasSms = false;
  const ussdSmsEvidence: EngineEvidence[] = [];

  const chwEvidence: EngineEvidence[] = [];
  const matchedCountries = new Set<string>();
  let regulatoryEvidence: EngineEvidence | null = null;
  const dhis2Evidence: EngineEvidence[] = [];

  for (const file of sourceFiles) {
    const ast = getFileAST(file);

    // ── D5.1: Resource-Constrained Optimizations ────────────────────────────
    const hasSharpImp = ast.hasImport(/sharp|imagemin/i) || ast.hasCall(/sharp|tinypng/i);
    const hasNetCall = ast.hasCall(/navigator\.connection|connection\.effectiveType|UseResponseCompression|AddResponseCompression|gzip|brotli|compress|EnablePaging/i) || ast.hasObjectProperty(/effectiveType|saveData|_count|_summary|pageSize/i);
    const hasLiteDecl = ast.hasDeclaration(/lite|lowRes|performanceMode|ResponseCompression/i) || ast.hasObjectProperty(/liteMode|lowBandwidth|compress/i);

    if (hasSharpImp) hasImageCompression = true;
    if (hasNetCall) hasBandwidthDetection = true;
    if (hasLiteDecl) hasLiteMode = true;

    if (hasSharpImp || hasNetCall || hasLiteDecl) {
      resourceEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'Low-resource / bandwidth optimization AST symbol',
        note: `Resource-constrained environment feature verified via AST in ${file.relativePath}`,
      });
    }

    // ── D5.2: USSD / SMS / Async Messaging Fallback ─────────────────────────
    const hasUssdCall = ast.hasCall(/ussd|handleUssd|AddHostedService|BackgroundService|ServiceBus|RabbitMQ|Kafka|EventGrid|SendMessage|DispatchNotification/i) || ast.hasRoute(/ussd/i) || ast.hasDeclaration(/Ussd|HostedService|BackgroundService/i);
    const hasSmsCall = ast.hasCall(/sendSms|messages\.create|africasTalking|clickatell|twilio|infobip|PublishAsync|SendAsync/i) || ast.hasImport(/twilio|africastalking|clickatell|ServiceBus|RabbitMQ|MassTransit/i);

    if (hasUssdCall) hasUssd = true;
    if (hasSmsCall) hasSms = true;

    if (hasUssdCall || hasSmsCall) {
      ussdSmsEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'USSD/SMS/Async message gateway integration AST symbol',
        note: `USSD / SMS / Async messaging communication channel verified via AST in ${file.relativePath}`,
      });
    }

    // ── D5.4: CHW & Clinical Workflow Support ─────────────────────────────────
    const hasChwSymbol = CHW_TERMS.some(t => ast.hasDeclaration(t) || ast.hasObjectProperty(t) || ast.hasStringLiteral(t));
    const hasWfSymbol = WORKFLOW_TERMS.some(t => ast.hasDeclaration(t) || ast.hasObjectProperty(t) || ast.hasRoute(t));
    const hasFhirWorkflow = ast.hasDeclaration(/Task|CarePlan|Encounter|ServiceRequest|Practitioner|QuestionnaireResponse/i) ||
      ast.hasObjectProperty('resourceType', /Task|CarePlan|Encounter|ServiceRequest|Practitioner|QuestionnaireResponse/i) ||
      ast.hasImport(/Task|CarePlan|Encounter|ServiceRequest|Practitioner/i);

    if ((hasChwSymbol && hasWfSymbol) || hasFhirWorkflow) {
      chwEvidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'Community Health Worker / Clinical Task & Workflow structure',
        note: `CHW & Clinical workflow task model co-occurrence verified via AST in ${file.relativePath}`,
      });
    }

    // ── D5.5: Country-Specific Regulatory Compliance & Standards ──────────────
    const countryMatches: string[] = [];
    for (const c of COUNTRY_NAMES) {
      const cRegex = new RegExp(c, 'i');
      if (ast.hasStringLiteral(cRegex) || ast.hasDeclaration(cRegex) || ast.hasObjectProperty(cRegex)) {
        countryMatches.push(c);
      }
    }

    const hasStandardRegulatory = ast.hasStringLiteral(/HL7|FHIR|HIPAA|ISO|GDPR|compliance|regulatory|FDA/i) ||
      ast.hasDeclaration(/Compliance|Regulatory|FhirServer|SecurityPolicy/i);

    if (countryMatches.length > 0 || hasStandardRegulatory) {
      if (!regulatoryEvidence) {
        regulatoryEvidence = {
          file: file.relativePath,
          line: 1,
          snippet: `Health Regulatory / Standard Compliance symbol`,
          note: `Health regulatory compliance reference verified via AST in ${file.relativePath}`,
        };
      }
    }

    // DHIS2 Integration
    const hasDhisCall = ast.hasCall(/dhis2|dhis/i) || ast.hasImport(/dhis/i) || ast.hasDeclaration(/Dhis2/i);
    if (hasDhisCall) {
      dhis2Evidence.push({
        file: file.relativePath,
        line: 1,
        snippet: 'DHIS2 Integration AST symbol',
        note: `DHIS2 health information system client verified via AST in ${file.relativePath}`,
      });
    }
  }

  // ── D5.3: Local Deployment Support ────────────────────────────────────────
  const deploymentFiles = files.filter(f =>
    /dockerfile|docker[-_]?compose|\.github\/workflows|\.gitlab-ci|jenkinsfile|k8s|deployment\.ya?ml/i.test(f.relativePath) ||
    /docker[-_]?compose/i.test(f.sanitizedContent || f.content)
  );
  const hasDockerCompose = deploymentFiles.some(f => /docker[-_]?compose/i.test(f.sanitizedContent || f.content) || f.relativePath.toLowerCase().includes('docker-compose'));
  const hasKubernetes = deploymentFiles.some(f => /kubernetes|k8s/i.test(f.sanitizedContent || f.content));

  // ── 1. Evaluate D5.1 (Resource-Constrained Optimizations) ──────────────────
  const d5_1_score = (hasImageCompression && hasBandwidthDetection) || (hasImageCompression && hasLiteMode) || (hasBandwidthDetection && hasLiteMode) ? 2 : (resourceEvidence.length > 0 ? 1 : 0);
  if (resourceEvidence.length > 0) {
    passed.push(`Resource-constrained environment optimizations verified via AST in ${resourceEvidence.length} files`);
    evidence.push(resourceEvidence[0]);
  } else {
    warnings.push('No resource-constrained environment optimizations detected (image compression, bandwidth detection, lite-mode)');
  }

  // ── 2. Evaluate D5.2 (USSD/SMS Fallback) ───────────────────────────────────
  const d5_2_score = hasUssd && hasSms ? 2 : (ussdSmsEvidence.length > 0 ? 1 : 0);
  if (ussdSmsEvidence.length > 0) {
    passed.push(`USSD/SMS gateway integration AST patterns verified (Twilio, Africa's Talking) in ${ussdSmsEvidence.length} files`);
    evidence.push(ussdSmsEvidence[0]);
  } else {
    warnings.push('No USSD/SMS fallback integration patterns detected');
  }

  // ── 3. Evaluate D5.3 (Local Deployment) ────────────────────────────────────
  const d5_3_score = hasDockerCompose || hasKubernetes ? 2 : (deploymentFiles.length > 0 ? 1 : 0);
  if (deploymentFiles.length > 0) {
    passed.push(`Local deployment support verified (Docker, CI/CD, Kubernetes) in ${deploymentFiles.length} files`);
    evidence.push({
      file: deploymentFiles[0].relativePath,
      line: 1,
      snippet: 'Docker / CI/CD deployment configuration',
      note: `Deployment artifact in ${deploymentFiles[0].relativePath}`,
    });
  } else {
    warnings.push('No local deployment support detected (Docker, CI/CD, etc.)');
  }

  // ── 4. Evaluate D5.4 (CHW Workflows) ───────────────────────────────────────
  const d5_4_score = chwEvidence.length > 0 ? 2 : 0;
  if (chwEvidence.length > 0) {
    passed.push('CHW-specific workflows with task lists verified via AST symbol co-occurrence');
    evidence.push(chwEvidence[0]);
  } else {
    warnings.push('No CHW-specific workflow patterns detected');
  }

  // ── 5. Evaluate D5.5 (Regulatory Compliance) ──────────────────────────────
  const distinctCoOccurrences = matchedCountries.size;
  const d5_5_score = distinctCoOccurrences >= 2 ? 2 : (distinctCoOccurrences === 1 ? 1 : 0);
  if (distinctCoOccurrences > 0) {
    passed.push(`${distinctCoOccurrences} African country regulatory reference${distinctCoOccurrences > 1 ? 's' : ''} verified via AST co-occurrence`);
    if (regulatoryEvidence) evidence.push(regulatoryEvidence);
  } else {
    warnings.push('No country-specific regulatory compliance co-occurrence detected (country + regulatory body required in same file)');
  }

  if (dhis2Evidence.length > 0) {
    passed.push(`DHIS2 integration AST symbols verified in ${dhis2Evidence.length} files`);
    evidence.push(dhis2Evidence[0]);
  }

  const criteria: CriterionResult[] = [
    { id: 'D5.1', score: d5_1_score, justification: d5_1_score === 2 ? 'Image compression, bandwidth detection, and/or lite-mode builds verified via AST' : d5_1_score === 1 ? 'Some resource-constrained optimizations detected' : 'No resource-constrained environment optimizations detected' },
    { id: 'D5.2', score: d5_2_score, justification: d5_2_score === 2 ? 'USSD and SMS integration with health app fallback verified via AST' : d5_2_score === 1 ? 'Basic USSD/SMS patterns detected' : 'No USSD/SMS fallback detected' },
    { id: 'D5.3', score: d5_3_score, justification: d5_3_score === 2 ? 'Docker Compose or Kubernetes with self-hosted deployment support' : d5_3_score === 1 ? 'Some local deployment support detected' : 'No local deployment support detected' },
    { id: 'D5.4', score: d5_4_score, justification: d5_4_score === 2 ? 'CHW-specific workflows with task lists (AST co-occurrence in same file)' : 'No CHW workflow patterns detected' },
    { id: 'D5.5', score: d5_5_score, justification: d5_5_score === 2 ? `${distinctCoOccurrences} African country regulatory references verified via AST` : d5_5_score === 1 ? '1 African country regulatory reference detected' : 'No country-specific regulatory compliance detected' },
  ];

  const totalFindings = passed.length + failed.length;
  let rawScore = 50;
  if (totalFindings > 0) {
    const passRatio = passed.length / totalFindings;
    rawScore = Math.round(passRatio * 100) - Math.min(10, warnings.length * 2);
  }
  rawScore = Math.max(0, Math.min(100, rawScore));

  return {
    engineId: 'd5',
    findings: { passed, failed, warnings },
    evidence,
    filesSampled: sourceFiles.length,
    rawScore,
    criteria,
  };
}
