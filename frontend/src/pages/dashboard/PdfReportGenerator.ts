import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ScanFileIssue } from './DashboardData';

type PdfReportOptions = {
  connectedRepo: string;
  repoMeta: { overallScore: number } | null;
  engines: any[];
  scanFileIssues: ScanFileIssue[];
  getEngineImprovementDetails: (engineId: string, score: number) => { lacks: string; improve: string };
  scoreToCertLevel: (score: number) => string;
  showToast: (message: string) => void;
};

export function generatePdfReport({ connectedRepo, repoMeta, engines, scanFileIssues, getEngineImprovementDetails, scoreToCertLevel, showToast }: PdfReportOptions) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPos = 20;
  const checkPageBreak = (requiredSpace = 20) => {
      if (yPos + requiredSpace > pageHeight - 20) {
        doc.addPage();
        yPos = 20;
      }
    };
  doc.setFillColor(45, 55, 72);
  doc.rect(0, 0, pageWidth, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('JWB CORE Compliance Report', pageWidth / 2, 20, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(`Repository: ${connectedRepo || 'Unknown'}`, pageWidth / 2, 30, { align: 'center' });
  const scanDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  doc.text(`Scan Date: ${scanDate}`, pageWidth / 2, 38, { align: 'center' });
  yPos = 55;
  doc.setTextColor(45, 55, 72);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Executive Summary', 20, yPos);
  yPos += 10;
  const overallScore = repoMeta?.overallScore || 0;
  const certLevel = scoreToCertLevel(overallScore);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const summaryText = `This report provides a comprehensive analysis of the repository's compliance status across multiple regulatory frameworks and healthcare standards. The overall compliance score is ${overallScore}%, indicating ${certLevel.toUpperCase()} level certification readiness.`;
  const splitText = doc.splitTextToSize(summaryText, pageWidth - 40);
  doc.text(splitText, 20, yPos);
  yPos += splitText.length * 7 + 10;
  checkPageBreak(40);
  doc.setFillColor(245, 247, 250);
  doc.roundedRect(20, yPos, pageWidth - 40, 35, 3, 3, 'F');
  doc.setTextColor(45, 55, 72);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Overall Compliance Score', 30, yPos + 12);
  const scoreText = `${overallScore}%`;
  const scoreColor: [number, number, number] = overallScore >= 80 ? [34, 197, 94] : overallScore >= 60 ? [245, 158, 11] : [239, 68, 68];
  const circleX = pageWidth - 50;
  doc.setFillColor(...scoreColor);
  doc.circle(circleX, yPos + 12, 14, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(scoreText, circleX, yPos + 16, { align: 'center' });
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Certification Level: ${certLevel.toUpperCase()}`, 30, yPos + 28);
  yPos += 50;
  doc.setTextColor(45, 55, 72);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Engine Analysis', 20, yPos);
  yPos += 15;
  const tableData = engines.map((engine: any) => {
      const engineIssues = Array.isArray(scanFileIssues)
        ? scanFileIssues.filter((issue: any) =>
          issue.engine === engine.id || issue.engine?.toLowerCase().includes(engine.id.toLowerCase())
        )
        : [];

      const errorCount = engineIssues.filter((i: any) => i.severity === 'error' || i.severity === 'ERROR').length;
      const warningCount = engineIssues.filter((i: any) => i.severity === 'warning' || i.severity === 'WARNING').length;

      let status = 'PASS';

      if (engine.score < 60) {
        status = 'FAIL';
      } else if (engine.score < 80) {
        status = 'WARNING';
      }

      return {
        engine: engine.name,
        score: `${engine.score}%`,
        errors: errorCount,
        warnings: warningCount,
        status
      };
    });
  checkPageBreak(80);
  autoTable(doc, {
      startY: yPos,
      head: [['Engine', 'Score', 'Errors', 'Warnings', 'Status']],
      body: tableData.map(row => [row.engine, row.score, row.errors, row.warnings, row.status]),
      theme: 'grid',
      headStyles: {
        fillColor: [45, 55, 72],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center'
      },
      columnStyles: {
        0: { cellWidth: 'auto' },
        1: { cellWidth: 25, halign: 'center' },
        2: { cellWidth: 25, halign: 'center' },
        3: { cellWidth: 30, halign: 'center' },
        4: { cellWidth: 30, halign: 'center' }
      },
      styles: {
        fontSize: 9,
        cellPadding: 2,
        overflow: 'linebreak'
      },
      didParseCell: function (data) {
        if (data.section === 'body' && data.column.index === 4) {
          const status = data.cell.raw;
          if (status === 'PASS') {
            data.cell.styles.textColor = [34, 197, 94];
          } else if (status === 'WARNING') {
            data.cell.styles.textColor = [245, 158, 11];
          } else {
            data.cell.styles.textColor = [239, 68, 68];
          }
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });
  yPos = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 15;
  engines.forEach((engine: any, index: number) => {
      checkPageBreak(60);

      const engineIssues = Array.isArray(scanFileIssues)
        ? scanFileIssues.filter((issue: any) =>
          issue.engine === engine.id || issue.engine?.toLowerCase().includes(engine.id.toLowerCase())
        )
        : [];

      // Engine Header
      doc.setFillColor(45, 55, 72);
      doc.roundedRect(20, yPos, pageWidth - 40, 25, 3, 3, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(engine.name, 30, yPos + 12);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text(`Score: ${engine.score}%`, 30, yPos + 20);

      // Status indicator circle on the right side - moved up
      let statusColor: [number, number, number] = [34, 197, 94];
      if (engine.score < 60) {
        statusColor = [239, 68, 68];
      } else if (engine.score < 80) {
        statusColor = [245, 158, 11];
      }

      const statusCircleX = pageWidth - 50;
      doc.setFillColor(...statusColor);
      doc.circle(statusCircleX, yPos + 12, 8, 'F');

      // Add percentage inside the circle
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(`${engine.score}%`, statusCircleX, yPos + 15, { align: 'center' });

      yPos += 35;

      // Engine Description
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');

      const engineDescriptions: Record<string, string> = {
        'd1': 'FHIR R4 conformance, REST API compliance, terminology binding, SMART on FHIR authorization, and bulk data export capabilities.',
        'd2': 'WHO SMART Guidelines implementation, clinical decision support, guideline representation, offline synchronization, and adaptive questionnaires.',
        'd3': 'OpenHIE architecture alignment, national health ID integration, facility registry connectivity, and health information exchange standards.',
        'd4': 'Data encryption implementation, role-based access control, audit logging, consent management, and vulnerability disclosure policies.',
        'd5': 'Resource-constrained environment support, USSD/SMS fallback mechanisms, local deployment options, CHW workflows, and regulatory compliance.',
        'hipaa': 'HIPAA security controls, PHI handling safeguards, access controls, audit trails, and encryption best practices.',
        'appstore': 'Apple App Store and Google Play Store compliance, privacy manifests, health usage declarations, and submission readiness.'
      };

      const description = engineDescriptions[engine.id] || 'Compliance analysis for this regulatory framework.';
      const descLines = doc.splitTextToSize(description, pageWidth - 60);
      doc.text(descLines, 25, yPos);
      yPos += descLines.length * 5 + 10;

      // Issues Breakdown
      if (engineIssues.length > 0) {
        checkPageBreak(40);

        doc.setTextColor(45, 55, 72);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Detected Issues', 25, yPos);
        yPos += 8;

        const errorCount = engineIssues.filter((i: any) => i.severity === 'error' || i.severity === 'ERROR').length;
        const warningCount = engineIssues.filter((i: any) => i.severity === 'warning' || i.severity === 'WARNING').length;

        // Summary stats
        doc.setFillColor(239, 68, 68, 0.1);
        doc.roundedRect(25, yPos, 80, 20, 2, 2, 'F');
        doc.setTextColor(239, 68, 68);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text(`Errors: ${errorCount}`, 30, yPos + 12);

        doc.setFillColor(245, 158, 11, 0.1);
        doc.roundedRect(115, yPos, 80, 20, 2, 2, 'F');
        doc.setTextColor(245, 158, 11);
        doc.text(`Warnings: ${warningCount}`, 120, yPos + 12);

        yPos += 30;

        // Issues table
        const issueTableData = engineIssues.slice(0, 10).map((issue: any) => [
          issue.path?.split('/').pop() || 'Unknown',
          `Line ${issue.line || 'N/A'}`,
          issue.severity || 'unknown',
          issue.message?.substring(0, 60) || 'No description'
        ]);

        if (issueTableData.length > 0) {
          autoTable(doc, {
            startY: yPos,
            head: [['File', 'Line', 'Severity', 'Issue']],
            body: issueTableData,
            theme: 'striped',
            headStyles: {
              fillColor: [45, 55, 72],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              fontSize: 8
            },
            columnStyles: {
              0: { cellWidth: 40 },
              1: { cellWidth: 20, halign: 'center' },
              2: { cellWidth: 25, halign: 'center' },
              3: { cellWidth: 'auto' }
            },
            styles: {
              fontSize: 7,
              cellPadding: 2,
              overflow: 'linebreak'
            },
            didParseCell: function (data) {
              if (data.section === 'body' && data.column.index === 2) {
                const rawValue = data.cell.raw;
                const severity = typeof rawValue === 'string' ? rawValue.toLowerCase() : '';
                if (severity === 'error') {
                  data.cell.styles.textColor = [239, 68, 68];
                  data.cell.styles.fontStyle = 'bold';
                } else if (severity === 'warning') {
                  data.cell.styles.textColor = [245, 158, 11];
                }
              }
            }
          });
          yPos = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
        }

        if (engineIssues.length > 10) {
          doc.setTextColor(71, 85, 105);
          doc.setFontSize(9);
          doc.setFont('helvetica', 'italic');
          doc.text(`... and ${engineIssues.length - 10} more issues`, 25, yPos);
          yPos += 8;
        }
      } else {
        doc.setTextColor(34, 197, 94);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('âœ“ No issues detected', 25, yPos);
        yPos += 15;
      }

      // Recommendations
      checkPageBreak(30);
      doc.setTextColor(45, 55, 72);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Recommendations', 25, yPos);
      yPos += 8;

      const improvementDetails = getEngineImprovementDetails(engine.id, engine.score);

      doc.setTextColor(71, 85, 105);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');

      const recommendations = [
        `Current Status: ${improvementDetails.lacks}`,
        `Suggested Actions: ${improvementDetails.improve}`
      ];

      recommendations.forEach(rec => {
        const recLines = doc.splitTextToSize(rec, pageWidth - 60);
        doc.text(recLines, 25, yPos);
        yPos += recLines.length * 5 + 5;
      });

      yPos += 15;

      // Separator between engines
      if (index < engines.length - 1) {
        checkPageBreak(10);
        doc.setDrawColor(200, 200, 200);
        doc.line(20, yPos, pageWidth - 20, yPos);
        yPos += 15;
      }
    });
  checkPageBreak(40);
  doc.setFillColor(245, 247, 250);
  doc.rect(0, pageHeight - 30, pageWidth, 30, 'F');
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Generated by JWB CORE Compliance Scanner', pageWidth / 2, pageHeight - 20, { align: 'center' });
  doc.text('Report ID: ' + Date.now().toString(36), pageWidth / 2, pageHeight - 12, { align: 'center' });
  const totalPages = (doc.internal as typeof doc.internal & { getNumberOfPages: () => number }).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 5, { align: 'center' });
    }
  const fileName = `JWB_Compliance_Report_${connectedRepo || 'scan'}_${Date.now()}.pdf`;
  doc.save(fileName);
  showToast(`PDF report generated: ${fileName}`);
}
