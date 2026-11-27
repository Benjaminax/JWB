import { logger } from './logger.js';

export interface PDFReportData {
  id: string;
  repoName: string;
  overallScore: number;
  certificationLevel: string;
  completedAt: Date | string;
  scanTimestamp?: Date | string;
  commitSha?: string;
  toolVersions?: {
    node?: string;
    babelParser?: string;
    bearer?: string;
    osv?: string;
  };
  filesScanned?: number;
  totalIssues?: number;
  domainScores: Array<{ domainId: string; score: number; maxScore: number }>;
  fileIssues?: Array<{ path: string; line: number; message: string; severity: string; engine: string }>;
  restrictedFiles?: Array<{ relativePath: string; reason: string; details: string }>;
}

/**
 * Escape text for PDF string literals
 */
function pdfEscape(str: string): string {
  if (!str) return '';
  return str
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[\r\n]+/g, ' ');
}

/**
 * Generates a clean, valid PDF 1.4 document buffer containing executive summary, score cards, domain breakdown, and issue list.
 */
export function generateScanPDFReport(data: PDFReportData): Buffer {
  try {
    const title = `JWB CORE - Static Readiness Report`;
    const repo = pdfEscape(data.repoName);
    const score = data.overallScore;
    const cert = pdfEscape(data.certificationLevel);
    const dateStr = pdfEscape(new Date(data.scanTimestamp || data.completedAt).toISOString());
    const shaStr = pdfEscape(data.commitSha || 'Not available');
    const tv = data.toolVersions;
    const versionsStr = pdfEscape(
      tv ? `Node ${tv.node || 'n/a'} | Babel ${tv.babelParser || 'n/a'} | Bearer ${tv.bearer || 'n/a'} | OSV ${tv.osv || 'n/a'}` : 'Not recorded'
    );
    
    // Format domain scores
    const domainLabels: Record<string, string> = {
      D1: 'D1: Interoperability & FHIR',
      D2: 'D2: WHO SMART Guidelines',
      D3: 'D3: Shared Services',
      D4: 'D4: Security & HIPAA',
      D5: 'D5: Operational Readiness',
    };

    const domainLines = (data.domainScores || []).map(d => {
      const label = domainLabels[d.domainId] || d.domainId;
      const pct = d.maxScore > 0 ? Math.round((d.score / d.maxScore) * 100) : d.score;
      return `${pdfEscape(label)}: ${d.score}/${d.maxScore} (${pct}%)`;
    });

    // Format top issues (up to 8)
    const topIssues = (data.fileIssues || []).slice(0, 8).map((issue, idx) => {
      return `${idx + 1}. [${pdfEscape(issue.severity.toUpperCase())}] ${pdfEscape(pathBasename(issue.path))} (Line ${issue.line || 1}): ${pdfEscape(issue.message.slice(0, 80))}`;
    });

    // Format restricted file notes
    const restrictedNotes = (data.restrictedFiles || []).slice(0, 4).map((rf, idx) => {
      return `* ${pdfEscape(pathBasename(rf.relativePath))} (${pdfEscape(rf.reason)}): ${pdfEscape(rf.details.slice(0, 75))}`;
    });

    // Assemble text stream lines for PDF page
    const streamContent: string[] = [];
    
    streamContent.push('BT');
    streamContent.push('/F1 22 Tf');
    streamContent.push('50 740 Td');
    streamContent.push(`(${title}) Tj`);
    
    streamContent.push('/F1 12 Tf');
    streamContent.push('0 -25 Td');
    streamContent.push(`(Repository: ${repo} | Commit: ${shaStr}) Tj`);
    streamContent.push('0 -18 Td');
    streamContent.push(`(Scan Timestamp: ${dateStr} | Evaluation ID: ${pdfEscape(data.id)}) Tj`);
    streamContent.push('0 -16 Td');
    streamContent.push(`(Tool Versions: ${versionsStr}) Tj`);
    
    streamContent.push('/F1 16 Tf');
    streamContent.push('0 -28 Td');
    streamContent.push(`(Overall Readiness Score: ${score}/100   |   Readiness Band: ${cert}) Tj`);
    
    streamContent.push('/F1 12 Tf');
    streamContent.push('0 -22 Td');
    const filesScanned = typeof data.filesScanned === 'number' ? String(data.filesScanned) : 'Not available';
    const totalIssues = typeof data.totalIssues === 'number' ? String(data.totalIssues) : 'Not available';
    streamContent.push(`(Files Scanned: ${filesScanned}   |   Total Surfaced Issues: ${totalIssues}) Tj`);
    
    streamContent.push('/F1 14 Tf');
    streamContent.push('0 -35 Td');
    streamContent.push('(--- AF-HIT SCORE Domain Performance ---) Tj');
    
    streamContent.push('/F1 11 Tf');
    for (const dLine of domainLines) {
      streamContent.push('0 -18 Td');
      streamContent.push(`(${dLine}) Tj`);
    }

    if (topIssues.length > 0) {
      streamContent.push('/F1 14 Tf');
      streamContent.push('0 -30 Td');
      streamContent.push('(--- Key Findings & Violations ---) Tj');
      streamContent.push('/F1 10 Tf');
      for (const issueLine of topIssues) {
        streamContent.push('0 -16 Td');
        streamContent.push(`(${issueLine}) Tj`);
      }
    }

    if (restrictedNotes.length > 0) {
      streamContent.push('/F1 14 Tf');
      streamContent.push('0 -28 Td');
      streamContent.push('(--- GitHub Upload & File Restrictions ---) Tj');
      streamContent.push('/F1 10 Tf');
      for (const rfLine of restrictedNotes) {
        streamContent.push('0 -16 Td');
        streamContent.push(`(${rfLine}) Tj`);
      }
    }

    streamContent.push('/F1 10 Tf');
    streamContent.push('0 -30 Td');
    streamContent.push('(Static readiness indicator, not certification. Generated by JWB CORE.) Tj');
    streamContent.push('ET');

    const streamText = streamContent.join('\n');
    const streamLen = Buffer.byteLength(streamText, 'ascii');

    const pdfObjects = [
      '%PDF-1.4',
      '1 0 obj',
      '<< /Type /Catalog /Pages 2 0 R >>',
      'endobj',
      '2 0 obj',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      'endobj',
      '3 0 obj',
      '<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>',
      'endobj',
      '4 0 obj',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      'endobj',
      '5 0 obj',
      `<< /Length ${streamLen} >>`,
      'stream',
      streamText,
      'endstream',
      'endobj',
      'xref',
      '0 6',
      '0000000000 65535 f ',
      '0000000009 00000 n ',
      '0000000058 00000 n ',
      '0000000115 00000 n ',
      '0000000223 00000 n ',
      '0000000311 00000 n ',
      'trailer',
      '<< /Size 6 /Root 1 0 R >>',
      'startxref',
      '450',
      '%%EOF'
    ];

    return Buffer.from(pdfObjects.join('\n'), 'binary');
  } catch (err: any) {
    logger.error('Error generating PDF report:', err);
    throw err;
  }
}

function pathBasename(p: string): string {
  if (!p) return '';
  const parts = p.replace(/\\/g, '/').split('/');
  return parts[parts.length - 1] || p;
}
