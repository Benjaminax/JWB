import type { WalkedFile } from '../fileWalker.js';
import type { EngineRawResult, EngineEvidence } from './d4Engine.js';

const DEPLOYMENT_PATTERNS = [
  /dockerfile|docker[-_]?compose/i,
  /\.github\/workflows/i,
  /\.gitlab-ci/i,
  /jenkinsfile/i,
  /kubernetes|k8s/i,
  /deployment\.yml|deployment\.yaml/i,
];

function findFirstMatch(files: WalkedFile[], patterns: RegExp[]): EngineEvidence | null {
  for (const file of files) {
    const textToSearch = file.sanitizedContent || file.content;
    for (const pattern of patterns) {
      const match = pattern.exec(textToSearch);
      if (match) {
        const lines = file.content.slice(0, match.index).split('\n');
        return {
          file: file.relativePath,
          line: lines.length,
          snippet: file.content.slice(Math.max(0, match.index - 20), Math.min(file.content.length, match.index + 100)).trim(),
          note: `Pattern matched: "${pattern.source}"`,
        };
      }
    }
  }
  return null;
}

export function runGovernanceEngine(files: WalkedFile[]): EngineRawResult {
  const evidence: EngineEvidence[] = [];
  const passed: string[] = [];
  const failed: string[] = [];
  const warnings: string[] = [];

  const deploymentFiles = files.filter(f => DEPLOYMENT_PATTERNS.some(p => p.test(f.relativePath) || p.test(f.sanitizedContent || f.content)));
  if (deploymentFiles.length > 0) {
    passed.push(`Local deployment support detected (Docker, CI/CD, Kubernetes) in ${deploymentFiles.length} files`);
    const ev = findFirstMatch(deploymentFiles, DEPLOYMENT_PATTERNS);
    if (ev) evidence.push(ev);
  } else {
    warnings.push('No local deployment support detected (Docker, CI/CD, etc.)');
  }

  let rawScore = deploymentFiles.length > 0 ? 100 : 50;

  return {
    engineId: 'governance',
    findings: { passed, failed, warnings },
    evidence,
    filesSampled: files.length,
    rawScore,
  };
}
