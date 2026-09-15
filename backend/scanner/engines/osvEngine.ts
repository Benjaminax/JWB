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

interface ParsedDep {
  name: string;
  version: string;
  ecosystem: 'npm' | 'PyPI' | 'Go' | 'Cargo' | 'Maven';
  file: string;
  line?: number;
}

/**
 * Parse dependency manifests from walked files.
 */
function extractDependencies(files: WalkedFile[]): ParsedDep[] {
  const deps: ParsedDep[] = [];

  for (const file of files) {
    const relPath = file.relativePath.toLowerCase();
    const content = file.content;
    if (!content) continue;

    // 1. package.json (npm)
    if (relPath.endsWith('package.json') && !relPath.includes('node_modules')) {
      try {
        const parsed = JSON.parse(content);
        const allDeps = {
          ...parsed.dependencies,
          ...parsed.devDependencies,
        };

        const lines = content.split('\n');
        for (const [pkgName, versionSpec] of Object.entries(allDeps)) {
          if (typeof versionSpec !== 'string') continue;
          // Clean version (e.g. "^4.17.2" -> "4.17.2", "~1.0.0" -> "1.0.0")
          const cleanVersion = versionSpec.replace(/[\^~>=<]/g, '').trim();
          if (!cleanVersion || !/^\d+\.\d+/.test(cleanVersion)) continue;

          // Find line number
          const lineIdx = lines.findIndex((l) => l.includes(`"${pkgName}"`));
          deps.push({
            name: pkgName,
            version: cleanVersion,
            ecosystem: 'npm',
            file: file.relativePath,
            line: lineIdx >= 0 ? lineIdx + 1 : undefined,
          });
        }
      } catch (err) {
        logger.debug(`Failed to parse ${file.relativePath} for OSV scan:`, err);
      }
    }

    // 2. requirements.txt (PyPI)
    else if (relPath.endsWith('requirements.txt')) {
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return;

        // Match package==1.2.3 or package>=1.2.3
        const match = trimmed.match(/^([a-zA-Z0-9_\-\.]+)\s*==\s*([0-9a-zA-Z\.\-_]+)/);
        if (match) {
          deps.push({
            name: match[1],
            version: match[2],
            ecosystem: 'PyPI',
            file: file.relativePath,
            line: idx + 1,
          });
        }
      });
    }

    // 3. go.mod (Go)
    else if (relPath.endsWith('go.mod')) {
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        const match = line.trim().match(/^require\s+([a-zA-Z0-9_\-\.\/]+)\s+v?([0-9\.]+)/);
        if (match) {
          deps.push({
            name: match[1],
            version: match[2],
            ecosystem: 'Go',
            file: file.relativePath,
            line: idx + 1,
          });
        }
      });
    }

    // 4. Cargo.toml (Cargo)
    else if (relPath.endsWith('cargo.toml')) {
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        const match = line.trim().match(/^([a-zA-Z0-9_\-]+)\s*=\s*"([0-9\.]+)"/);
        if (match && !['name', 'version', 'edition'].includes(match[1])) {
          deps.push({
            name: match[1],
            version: match[2],
            ecosystem: 'Cargo',
            file: file.relativePath,
            line: idx + 1,
          });
        }
      });
    }
  }

  // Deduplicate and cap to 50 deps to prevent massive payload timeouts
  const uniqueMap = new Map<string, ParsedDep>();
  for (const dep of deps) {
    const key = `${dep.ecosystem}:${dep.name}:${dep.version}`;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, dep);
    }
  }

  return Array.from(uniqueMap.values()).slice(0, 50);
}

/**
 * Run OSV.dev vulnerability engine on parsed dependencies.
 */
export async function runOsvEngine(files: WalkedFile[]): Promise<EngineRawResult> {
  const deps = extractDependencies(files);

  const result: EngineRawResult = {
    engineId: 'osv',
    findings: {
      passed: [],
      failed: [],
      warnings: [],
    },
    evidence: [],
    filesSampled: deps.length,
    rawScore: 100,
  };

  if (deps.length === 0) {
    result.findings.passed.push('No external dependency manifests found or parsed.');
    return result;
  }

  try {
    const queries = deps.map((dep) => ({
      package: {
        name: dep.name,
        ecosystem: dep.ecosystem,
      },
      version: dep.version,
    }));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

    const response = await fetch('https://api.osv.dev/v1/querybatch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ queries }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      logger.warn(`OSV API returned status ${response.status}`);
      result.findings.warnings.push(`OSV vulnerability database lookup returned HTTP ${response.status}`);
      return result;
    }

    const data: any = await response.json();
    const resultsList = data.results || [];

    let totalVulns = 0;

    resultsList.forEach((res: any, idx: number) => {
      const dep = deps[idx];
      if (!dep) return;

      const vulns = res.vulns || [];
      if (vulns.length === 0) {
        result.findings.passed.push(`Clean dependency: ${dep.name}@${dep.version} (${dep.ecosystem})`);
      } else {
        totalVulns += vulns.length;
        vulns.forEach((vuln: any) => {
          const vulnId = vuln.id || 'CVE-UNKNOWN';
          const summary = vuln.summary || vuln.details || 'Known vulnerability reported in OSV database';
          
          result.findings.failed.push(`[${vulnId}] ${dep.name}@${dep.version}: ${summary}`);
          result.evidence.push({
            file: dep.file,
            line: dep.line,
            snippet: `${dep.name}: "${dep.version}"`,
            note: `Vulnerability ${vulnId}: ${summary} (Ref: https://osv.dev/vulnerability/${vulnId})`,
          });
        });
      }
    });

    // Score deduction: -15 per vulnerability found, min 0 score
    result.rawScore = Math.max(0, 100 - totalVulns * 15);

    if (totalVulns > 0) {
      result.findings.warnings.push(`Identified ${totalVulns} security vulnerability advisories across scanned dependencies.`);
    } else {
      result.findings.passed.push(`Checked ${deps.length} package dependencies against OSV.dev database with zero reported CVEs.`);
    }
  } catch (err: any) {
    if (err.name === 'AbortError') {
      logger.warn('OSV API query timed out after 5 seconds.');
      result.findings.warnings.push('OSV vulnerability API query timed out (scan continued without failing).');
    } else {
      logger.warn('Failed to query OSV API:', err.message || err);
      result.findings.warnings.push('OSV vulnerability check skipped due to network/API unavailability.');
    }
  }

  return result;
}
