import type { WalkedFile } from '../fileWalker.js';
import { logger } from '../../utils/logger.js';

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

const FDA_510K_PATTERN = /\bK[0-9]{6}\b/gi;

export async function runOpenFdaEngine(files: WalkedFile[]): Promise<EngineRawResult> {
  const result: EngineRawResult = {
    engineId: 'openfda',
    findings: {
      passed: [],
      failed: [],
      warnings: [],
    },
    evidence: [],
    filesSampled: files.length,
    rawScore: 50,
  };

  const foundKNumbers: Array<{ kNumber: string; file: string; line?: number; snippet: string }> = [];

  for (const file of files) {
    const text = file.sanitizedContent || file.content;
    if (!text) continue;
    const lines = file.content.split('\n');

    lines.forEach((lineText, idx) => {
      const kMatches = lineText.match(/\bK[0-9]{6}\b/gi);
      if (kMatches) {
        kMatches.forEach((kNum) => {
          foundKNumbers.push({
            kNumber: kNum.toUpperCase(),
            file: file.relativePath,
            line: idx + 1,
            snippet: lineText.trim().slice(0, 120),
          });
        });
      }
    });
  }

  if (foundKNumbers.length === 0) {
    result.findings.warnings.push('No FDA 510(k) clearance identifiers (e.g. K123456) detected in repository source files or documentation.');
    return result;
  }

  // Deduplicate K-numbers (cap at 5)
  const uniqueK = Array.from(new Set(foundKNumbers.map((item) => item.kNumber))).slice(0, 5);

  let verifiedCount = 0;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s shared timeout

  try {
    const fetchPromises = uniqueK.map(async (kNum) => {
      const matchedEvidence = foundKNumbers.find((item) => item.kNumber === kNum);
      const url = `https://api.fda.gov/device/510k.json?search=k_number:"${kNum}"&limit=1`;
      
      const response = await fetch(url, { signal: controller.signal });
      if (response.ok) {
        const data: any = await response.json();
        const deviceRecord = data.results?.[0];
        if (deviceRecord) {
          return {
            status: 'verified' as const,
            kNum,
            applicant: deviceRecord.applicant || 'Unknown Applicant',
            deviceName: deviceRecord.device_name || 'Medical Device',
            decisionDate: deviceRecord.decision_date || 'N/A',
            matchedEvidence,
          };
        } else {
          return { status: 'not_found' as const, kNum };
        }
      } else {
        return { status: 'http_error' as const, kNum, httpStatus: response.status };
      }
    });

    const results = await Promise.allSettled(fetchPromises);
    clearTimeout(timeoutId);

    for (const res of results) {
      if (res.status === 'fulfilled') {
        const val = res.value;
        if (val.status === 'verified') {
          verifiedCount++;
          result.findings.passed.push(`[FDA 510(k) Verified] ${val.kNum}: "${val.deviceName}" by ${val.applicant} (Cleared: ${val.decisionDate})`);
          if (val.matchedEvidence) {
            result.evidence.push({
              file: val.matchedEvidence.file,
              line: val.matchedEvidence.line,
              snippet: val.matchedEvidence.snippet,
              note: `Verified on openFDA database: K-Number ${val.kNum} (${val.deviceName} - ${val.applicant})`,
            });
          }
        } else if (val.status === 'not_found') {
          result.findings.warnings.push(`Claimed FDA 510(k) number ${val.kNum} found in code, but no matching record returned by openFDA.`);
        } else {
          result.findings.warnings.push(`openFDA API lookup returned status ${val.httpStatus} for ${val.kNum}.`);
        }
      } else {
        const err = res.reason;
        if (err?.name === 'AbortError') {
          result.findings.warnings.push('openFDA API lookup timed out after 5 seconds.');
        } else {
          logger.warn('openFDA fetch error:', err?.message || err);
          result.findings.warnings.push('openFDA API lookup skipped due to network error.');
        }
      }
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    logger.warn('openFDA engine error:', err?.message || err);
    result.findings.warnings.push('openFDA API lookup skipped due to network timeout/unavailability.');
  }

  result.rawScore = verifiedCount > 0 ? 100 : (foundKNumbers.length > 0 ? 70 : 50);

  return result;
}
