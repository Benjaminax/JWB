import { logger } from '../../backend/utils/logger.js';
import type { EngineRawResult } from '../../backend/scanner/engines/d4Engine.js';

const GROQ_MODEL = 'llama-3.3-70b-versatile';

export interface CriterionResult {
  id: string;
  score: number; // 0, 1, or 2
  justification: string;
}

export interface EngineResult {
  score: number;
  status: 'pass' | 'fail';
  criteria: CriterionResult[];
}

export interface ScanScores {
  overallScore: number;
  engines: {
    d1: EngineResult;
    d2: EngineResult;
    d3: EngineResult;
    d4: EngineResult;
    d5: EngineResult;
  };
  hipaaCompliance?: {
    score: number;
    status: 'pass' | 'fail' | 'partial';
    findings: {
      passed: string[];
      failed: string[];
      warnings: string[];
    };
  };
  appStoreReadiness?: {
    platformReadiness: {
      apple: 'ready' | 'advisory' | 'blocking';
      google: 'ready' | 'advisory' | 'blocking';
    };
    gapAnalysis: {
      blocking: Array<{
        checkId: string;
        checkName: string;
        platform: string;
        severity: string;
        policy: string;
        effectiveDate: string;
        remediation: string;
      }>;
      advisory: Array<{
        checkId: string;
        checkName: string;
        platform: string;
        severity: string;
        policy: string;
        effectiveDate: string;
        remediation: string;
      }>;
      unverifiable: Array<{
        checkId: string;
        checkName: string;
        platform: string;
        severity: string;
        policy: string;
        effectiveDate: string;
        remediation: string;
        staticAnalysisLimitation?: string;
      }>;
    };
  };
}

// ── Criteria Matrix (AF-HIT SCORE: 5 domains, 22 criteria) ─────────────────────
export const ALL_CRITERIA = [
  // D1: Interoperability & FHIR (10 pts, 5 criteria)
  { id: 'D1.1', domain: 'D1', name: 'FHIR R4 Base Resource Compliance', desc: 'Health records use standard HL7 FHIR R4 schema layouts.' },
  { id: 'D1.2', domain: 'D1', name: 'FHIR RESTful API Endpoints', desc: 'Exposes compliant endpoints supporting standard HTTP operations.' },
  { id: 'D1.3', domain: 'D1', name: 'FHIR Terminology Binding', desc: 'Uses CodeSystem/ValueSet/SNOMED/LOINC for semantic interoperability.' },
  { id: 'D1.4', domain: 'D1', name: 'SMART on FHIR Authorization', desc: 'Implements EHR-integrated authorization and clinical scopes.' },
  { id: 'D1.5', domain: 'D1', name: 'Bulk FHIR Export', desc: 'Supports $export operation or NDJSON output for large-scale data exchange.' },
  
  // D2: WHO SMART Guidelines (8 pts, 4 criteria)
  { id: 'D2.1', domain: 'D2', name: 'Clinical Decision Support Rules', desc: 'Implements CQL-based clinical decision support rules.' },
  { id: 'D2.2', domain: 'D2', name: 'L2/L3 Guideline Representation', desc: 'Uses WHO SMART Guidelines or DAK guideline formats.' },
  { id: 'D2.3', domain: 'D2', name: 'Offline Capability & Sync', desc: 'Supports offline operation with sync capabilities (PouchDB, Service Workers).' },
  { id: 'D2.4', domain: 'D2', name: 'Adaptive Questionnaires (SDC)', desc: 'Implements FHIR Questionnaire/SDC for adaptive forms.' },
  
  // D3: Shared Services (6 pts, 3 criteria)
  { id: 'D3.1', domain: 'D3', name: 'OpenHIE Architecture Alignment', desc: 'Uses OpenHIE or IHE client libraries for interoperability.' },
  { id: 'D3.2', domain: 'D3', name: 'National Health ID Integration', desc: 'Supports national health ID formats and identifier systems.' },
  { id: 'D3.3', domain: 'D3', name: 'Facility Registry Integration', desc: 'Integrates with facility registries via FHIR Location/Organization.' },
  
  // D4: Security & Privacy (10 pts, 5 criteria)
  { id: 'D4.1', domain: 'D4', name: 'Data Encryption', desc: 'Encrypts PHI fields at-rest using AES-256 and enforces TLS for transport.' },
  { id: 'D4.2', domain: 'D4', name: 'RBAC', desc: 'Implements role-based access control with hardened input validation.' },
  { id: 'D4.3', domain: 'D4', name: 'Audit Logging (IHE ATNA)', desc: 'Logs all creation, read, edit, or deletion events of clinical data.' },
  { id: 'D4.4', domain: 'D4', name: 'Patient Consent Management', desc: 'Supports granular consent tracking, withdrawal, and data portability.' },
  { id: 'D4.5', domain: 'D4', name: 'Vulnerability Disclosure Policy', desc: 'Has security policy, secret management, and vulnerability disclosure process.' },
  
  // D5: Africa Operational Readiness (10 pts, 5 criteria)
  { id: 'D5.1', domain: 'D5', name: 'Low-Bandwidth Optimization', desc: 'Implements image compression, lazy loading, and bandwidth-aware design.' },
  { id: 'D5.2', domain: 'D5', name: 'USSD/SMS Fallback', desc: 'Supports USSD or SMS gateways for low-connectivity areas.' },
  { id: 'D5.3', domain: 'D5', name: 'Local Deployment Support', desc: 'Has Docker, CI/CD, or local deployment configuration.' },
  { id: 'D5.4', domain: 'D5', name: 'CHW Workflows', desc: 'Implements workflows specifically designed for Community Health Workers.' },
  { id: 'D5.5', domain: 'D5', name: 'Country-Specific Regulatory Compliance', desc: 'Supports country-specific regulatory requirements (not yet implemented).' }
];

const CRITERION_ENGINE_MAP: Record<string, string> = {
  'D1.1': 'd1', 'D1.2': 'd1', 'D1.3': 'd1', 'D1.4': 'd1', 'D1.5': 'd1',
  'D2.1': 'd2', 'D2.2': 'd2', 'D2.3': 'd2', 'D2.4': 'd2',
  'D3.1': 'd3', 'D3.2': 'd3', 'D3.3': 'd3',
  'D4.1': 'd4', 'D4.2': 'd4', 'D4.3': 'd4', 'D4.4': 'd4', 'D4.5': 'd4',
  'D5.1': 'd5', 'D5.2': 'd5', 'D5.3': 'd5', 'D5.4': 'd5', 'D5.5': 'd5'
};

// Fallback logic if Groq fails or API key is missing
function computeRuleBasedCriterion(criterionId: string, engineResults: Record<string, EngineRawResult>): CriterionResult {
  const engineId = CRITERION_ENGINE_MAP[criterionId] || 'governance';

  // Helper to find engine by canonical or variant key (case/sep-insensitive)
  const normalizeKey = (k: string) => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const target = normalizeKey(engineId);
  let engine: EngineRawResult | undefined = undefined;
  if (engineResults[engineId]) engine = engineResults[engineId];
  else {
    for (const [k, v] of Object.entries(engineResults)) {
      if (normalizeKey(k) === target) {
        engine = v;
        break;
      }
    }
  }

  if (!engine) {
    // H2 Fix: When engine results are missing, assign score 0 (not 1) with an explicit UNVERIFIABLE justification.
    // Fallback score of 1 without engine execution silently inflates scores and breaks the reproducibility guarantee.
    return {
      id: criterionId,
      score: 0,
      justification: `UNVERIFIABLE: Required static analysis engine (${engineId}) did not execute or return results for criterion ${criterionId}. Score set to 0 to preserve reproducibility.`,
    };
  }

  // Ensure findings/evidence arrays exist
  engine.findings = engine.findings || { passed: [], failed: [], warnings: [] } as any;
  engine.evidence = engine.evidence || [] as any;

  // Base scoring on whether engine passed/failed/warned
  let score = 2;

  // Custom static rule mappings (deterministic heuristics - accurate scoring)
  try {
    if (criterionId === 'D4.1') { // Data Encryption
      const hasFail = (engine.findings.failed || []).some((f: string) => /no encryption|unencrypted|violation|plain ?text/i.test(f));
      score = hasFail ? 0 : (engine.findings.warnings.length > 0 ? 1 : 2);
    } else if (criterionId === 'D4.3') { // Audit Logging
      const hasFail = (engine.findings.failed || []).some((f: string) => /no audit|no logging/i.test(f));
      score = hasFail ? 0 : (engine.findings.warnings.length > 0 ? 1 : 2);
    } else if (criterionId === 'D4.4') { // Patient Consent Management
      const hasFail = (engine.findings.failed || []).some((f: string) => /no consent|no deletion|no export/i.test(f));
      score = hasFail ? 0 : (engine.findings.warnings.length > 0 ? 1 : 2);
    } else if (criterionId === 'D4.5') { // Vulnerability Disclosure Policy
      const hasFail = (engine.findings.failed || []).some((f: string) => /hardcoded|no policy|no disclosure/i.test(f));
      score = hasFail ? 0 : (engine.findings.warnings.length > 0 ? 1 : 2);
    } else {
      // H2 Fix: Deterministic scoring strictly evaluating passed/failed/warnings
      const passedCount = engine.findings.passed?.length || 0;
      const failedCount = engine.findings.failed?.length || 0;
      const warningCount = engine.findings.warnings?.length || 0;
      const totalFindings = passedCount + failedCount + warningCount;

      if (totalFindings === 0) {
        score = 0; // No evidence found by engine -> 0
      } else if (passedCount > 0 && failedCount === 0) {
        score = (warningCount === 0 || passedCount >= warningCount) ? 2 : 1; // Full compliance when passing evidence outweighs warnings
      } else if (passedCount > 0) {
        score = 1; // Partial compliance: passing evidence present alongside some failures/warnings
      } else {
        score = 0; // Only failures or no passing evidence
      }
    }
  } catch (err) {
    logger.logError(err, { context: 'Rule-based criterion scoring', criterionId });
    score = 0; // Conservative 0 fallback on error to preserve reproducibility guarantee
  }

  // Generate justification based on engine findings
  const relevantFinds = engine.findings.passed?.slice(0, 2) || [];
  const justification = relevantFinds.length > 0 
    ? `Based on engine evidence: ${relevantFinds[0]}${relevantFinds.length > 1 ? ' + ' + relevantFinds[1] : ''}`
    : (score === 0 ? 'No passing static analysis evidence found for this criterion.' : 'Limited engine evidence - partial score assigned');

  return { id: criterionId, score, justification };
}

export interface LLMMessage {
  role: 'system' | 'user';
  content: string;
}

/**
 * Robust LLM call helper that prefers Groq and falls back to Hugging Face.
 * Handles API keys, model configuration, prompts, and returns raw text responses.
 */
async function callLLMWithFallback(
  messages: LLMMessage[],
  temperature: number = 0.1,
  responseFormatObject: boolean = false
): Promise<string> {
  const enableExternal = process.env.ENABLE_EXTERNAL_LLMS !== 'false';
  const groqKey = process.env.GROQ_API_KEY;
  const hfKey = process.env.HUGGINGFACE_API_KEY;
  const hfModel = process.env.HUGGINGFACE_MODEL || 'gpt2';
  const groqModel = process.env.GROQ_MODEL || GROQ_MODEL;

  if (!enableExternal) {
    throw new Error('External LLMs are disabled via configuration');
  }

  // 1. Try Groq
  if (groqKey) {
    try {
      logger.info(`[aiAnalyzer] Attempting call to Groq API using model ${groqModel}...`);
      const bodyPayload: any = {
        model: groqModel,
        messages,
        max_tokens: 1500,
        temperature,
      };
      if (responseFormatObject) {
        bodyPayload.response_format = { type: 'json_object' };
      }

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bodyPayload)
      });

      if (response.ok) {
        const resData: any = await response.json();
        const rawText = resData.choices?.[0]?.message?.content || '';
        if (rawText.trim()) {
          logger.info('[aiAnalyzer] Groq API call successful');
          return rawText;
        }
      } else {
        const bodyText = await response.text().catch(() => '<no body>');
        logger.warn(`[aiAnalyzer] Groq API returned status ${response.status}: ${bodyText}`);
      }
    } catch (err: any) {
      logger.warn(`[aiAnalyzer] Groq API call threw an error: ${err?.message || err}`);
    }
  }

  // 2. Try Hugging Face fallback
  if (hfKey) {
    try {
      logger.info(`[aiAnalyzer] Falling back to Hugging Face API (model: ${hfModel})...`);
      const systemMsg = messages.find(m => m.role === 'system')?.content || '';
      const userMsg = messages.find(m => m.role === 'user')?.content || '';
      const combinedPrompt = systemMsg ? `${systemMsg}\n\n${userMsg}` : userMsg;

      const response = await fetch(`https://api-inference.huggingface.co/models/${hfModel}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${hfKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: combinedPrompt,
          parameters: {
            max_new_tokens: 1200,
            temperature,
          }
        })
      });

      if (response.ok) {
        const hfData: any = await response.json();
        let rawText = '';
        if (Array.isArray(hfData) && hfData[0]?.generated_text) {
          rawText = hfData[0].generated_text;
        } else if (typeof hfData?.generated_text === 'string') {
          rawText = hfData.generated_text;
        } else if (typeof hfData === 'string') {
          rawText = hfData;
        } else {
          rawText = JSON.stringify(hfData);
        }

        if (rawText.startsWith(combinedPrompt)) {
          rawText = rawText.substring(combinedPrompt.length).trim();
        }

        if (rawText.trim()) {
          logger.info('[aiAnalyzer] Hugging Face API call successful');
          return rawText;
        }
      } else {
        const bodyText = await response.text().catch(() => '<no body>');
        logger.warn(`[aiAnalyzer] Hugging Face API returned status ${response.status}: ${bodyText}`);
      }
    } catch (err: any) {
      logger.warn(`[aiAnalyzer] Hugging Face API call threw an error: ${err?.message || err}`);
    }
  }

  throw new Error('All external LLM API providers failed or are unconfigured');
}

/**
 * Runs the AI deep scan by sending static findings to LLM for OPTIONAL explanation enhancement.
 * PRIMARY scoring is deterministic from engine criteria results; AI only adds explanations.
 */
export async function runAIDeepScan(
  engineResults: Record<string, EngineRawResult>
): Promise<ScanScores> {
  // ── 1. PRIMARY: Use deterministic engine criteria results ─────────────
  const finalCriteriaResults: CriterionResult[] = [];
  
  // Extract criteria results from engines that provide them (d1, d2, d3, d5)
  for (const [engineId, engine] of Object.entries(engineResults)) {
    if (engine.criteria && Array.isArray(engine.criteria)) {
      finalCriteriaResults.push(...engine.criteria);
    }
  }
  
  // For engines without criteria results (d4), use rule-based fallback
  const criteriaWithoutResults = ALL_CRITERIA.filter(c => 
    !finalCriteriaResults.some(r => r.id === c.id)
  );
  
  for (const c of criteriaWithoutResults) {
    finalCriteriaResults.push(computeRuleBasedCriterion(c.id, engineResults));
  }
  
  // ── 2. OPTIONAL: AI for explanation enhancement only ─────────────────
  const enableExternal = process.env.ENABLE_EXTERNAL_LLMS !== 'false';
  const hasKeys = !!(process.env.GROQ_API_KEY || process.env.HUGGINGFACE_API_KEY);
  
  if (enableExternal && hasKeys) {
    try {
      // Format all findings & evidence into context
      const findingsList: string[] = [];
      const evidenceList: string[] = [];

      for (const [engineId, res] of Object.entries(engineResults)) {
        findingsList.push(`[${engineId.toUpperCase()} ENGINE]`);
        findingsList.push(`Passed: ${res.findings.passed.join('; ')}`);
        findingsList.push(`Failed: ${res.findings.failed.join('; ')}`);
        findingsList.push(`Warnings: ${res.findings.warnings.join('; ')}`);

        for (const ev of res.evidence) {
          evidenceList.push(`- File: ${ev.file}${ev.line ? ` L${ev.line}` : ''} | Snippet: "${ev.snippet}" | Reason: ${ev.note}`);
        }
      }

      const findingsText = findingsList.join('\n');
      const evidenceText = evidenceList.join('\n');

      logger.info(`[aiAnalyzer] Requesting LLM for explanation enhancement...`);

      // Call AI to get better justifications (scores ignored, only justifications used)
      const explanationPrompt = `You are JWB CORE Compliance AI.
We have already computed deterministic scores for compliance criteria. Your task is ONLY to provide improved, human-readable justifications for the scores.
Do NOT change the scores - use the provided scores.

Static Analysis Findings:
${findingsText}

Code Evidence Snippets:
${evidenceText}

For each criterion below, provide a 1-2 sentence professional explanation of why the assigned score makes sense. Use specific file references if available in the evidence.

Current criteria scores to explain:
${finalCriteriaResults.map(c => `- ${c.id}: Score ${c.score} (${c.justification})`).join('\n')}

Your response MUST be a valid JSON object in this format:
{
  "justifications": [
    { "id": "D1.1", "justification": "Enhanced explanation text..." }
  ]
}
DO NOT return any other text, markdown blocks, or explanation outside the JSON object.`;

      try {
        const rawText = await callLLMWithFallback(
          [
            { role: 'system', content: explanationPrompt }
          ],
          0.1,
          true // request json_object format
        );

        if (rawText) {
          try {
            const parsed = JSON.parse(rawText);
            let justificationsArray: any[] = [];

            if (parsed && typeof parsed === 'object') {
              if (Array.isArray(parsed.justifications)) {
                justificationsArray = parsed.justifications;
              } else if (Array.isArray(parsed.criteria)) {
                justificationsArray = parsed.criteria;
              } else if (Array.isArray(parsed.results)) {
                justificationsArray = parsed.results;
              } else if (Array.isArray(parsed)) {
                justificationsArray = parsed;
              } else {
                const firstArrayKey = Object.keys(parsed).find(k => Array.isArray(parsed[k]));
                if (firstArrayKey) {
                  justificationsArray = parsed[firstArrayKey];
                }
              }
            }

            if (Array.isArray(justificationsArray) && justificationsArray.length > 0) {
              // Update justifications from AI, keep original scores
              for (const aiResult of justificationsArray) {
                const existing = finalCriteriaResults.find(r => r.id === aiResult.id);
                if (existing && aiResult.justification) {
                  existing.justification = aiResult.justification;
                }
              }
              logger.info('[aiAnalyzer] AI explanation enhancement successful');
            } else {
              logger.warn('[aiAnalyzer] AI response parsed successfully but no justifications array found');
            }
          } catch (err) {
            logger.warn(`[aiAnalyzer] Failed to parse AI explanation JSON: ${String(err)} - raw response was: ${rawText}`);
          }
        }
      } catch (err: any) {
        logger.warn(`[aiAnalyzer] AI explanation enhancement call failed: ${err?.message || err} - using original justifications`);
      }
    } catch (err: any) {
      logger.warn(`[aiAnalyzer] AI explanation process failed: ${err?.message || err} - using original justifications`);
    }
  } else {
    logger.info('[aiAnalyzer] AI explanation enhancement skipped (no API keys configured or external LLMs disabled)');
  }

  const mapCriteriaToResult = (criteriaSubset: typeof ALL_CRITERIA) => {
    return criteriaSubset.map(c => {
      const match = finalCriteriaResults.find(f => f.id === c.id);
      if (match) {
        return { id: c.id, score: match.score, justification: match.justification };
      }
      // If AI didn't produce a result for this criterion, compute a rule-based fallback
      const fallback = computeRuleBasedCriterion(c.id, engineResults);
      return { id: c.id, score: fallback.score, justification: fallback.justification || 'Fallback rule-based scoring.' };
    });
  };

  // ── 3. Group and aggregate scores into 5 domains (D1-D5) ─────────────────
  const domainScores: Record<string, EngineResult> = {
    d1: { score: 0, status: 'fail', criteria: mapCriteriaToResult(ALL_CRITERIA.filter(c => c.domain === 'D1')) },
    d2: { score: 0, status: 'fail', criteria: mapCriteriaToResult(ALL_CRITERIA.filter(c => c.domain === 'D2')) },
    d3: { score: 0, status: 'fail', criteria: mapCriteriaToResult(ALL_CRITERIA.filter(c => c.domain === 'D3')) },
    d4: { score: 0, status: 'fail', criteria: mapCriteriaToResult(ALL_CRITERIA.filter(c => c.domain === 'D4')) },
    d5: { score: 0, status: 'fail', criteria: mapCriteriaToResult(ALL_CRITERIA.filter(c => c.domain === 'D5')) },
  };

  // AF-HIT SCORE: 22 criteria total, each worth 2 points (44 points max)
  const MAX_SCORE = 44;
  let totalScore = 0;

  for (const result of finalCriteriaResults) {
    totalScore += result.score;
  }

  // Calculate domain percentages (based on their max points)
  const domainMaxPoints: Record<string, number> = {
    d1: 10, // 5 criteria × 2 points
    d2: 8,  // 4 criteria × 2 points
    d3: 6,  // 3 criteria × 2 points
    d4: 10, // 5 criteria × 2 points
    d5: 10, // 5 criteria × 2 points
  };

  for (const [domainId, domain] of Object.entries(domainScores)) {
    const domainScore = domain.criteria.reduce((sum, c) => sum + c.score, 0);
    const domainMax = domainMaxPoints[domainId] || 10;
    // Calculate domain score as percentage
    domain.score = Math.round((domainScore / domainMax) * 100);
    domain.status = domain.score >= 50 ? 'pass' : 'fail'; // Standard threshold
    logger.info(`[aiAnalyzer] Domain ${domainId}: score=${domainScore}/${domainMax} (${domain.score}%), criteria=${domain.criteria.length}`);
  }

  // Overall percentage (44 points max) - no artificial boost
  const overallScore = Math.round((totalScore / MAX_SCORE) * 100);

  return {
    overallScore,
    engines: {
      d1: {
        score: domainScores.d1.score,
        status: domainScores.d1.status,
        criteria: domainScores.d1.criteria,
      },
      d2: {
        score: domainScores.d2.score,
        status: domainScores.d2.status,
        criteria: domainScores.d2.criteria,
      },
      d3: {
        score: domainScores.d3.score,
        status: domainScores.d3.status,
        criteria: domainScores.d3.criteria,
      },
      d4: {
        score: domainScores.d4.score,
        status: domainScores.d4.status,
        criteria: domainScores.d4.criteria,
      },
      d5: {
        score: domainScores.d5.score,
        status: domainScores.d5.status,
        criteria: domainScores.d5.criteria,
      },
    },
    // Add HIPAA compliance assessment (non-scored)
    hipaaCompliance: engineResults.hipaaCompliance ? {
      score: engineResults.hipaaCompliance.rawScore,
      status: engineResults.hipaaCompliance.findings.failed.length === 0 ? 'pass' : 
              engineResults.hipaaCompliance.findings.failed.length <= 2 ? 'partial' : 'fail',
      findings: engineResults.hipaaCompliance.findings,
    } : undefined,
    // Add App Store readiness gaps (non-scored)
    appStoreReadiness: engineResults.appstore && 'gapAnalysis' in engineResults.appstore ? {
      platformReadiness: (engineResults.appstore as any).platformReadiness,
      gapAnalysis: (engineResults.appstore as any).gapAnalysis,
    } : undefined,
  };
}
