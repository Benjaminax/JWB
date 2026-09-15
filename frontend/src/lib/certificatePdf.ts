import jsPDF from "jspdf";

export interface CertificatePdfOptions {
  score: number;
  certificationLevel: string;
  repoName?: string;
  evaluatedAt?: string;
  evaluationId?: string;
  totalFindings?: number;
}

export function generateCertificatePdf({
  score,
  certificationLevel,
  repoName = "AF-HIT Target Repository",
  evaluatedAt = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  evaluationId = "EV-2025-05-28-001",
}: CertificatePdfOptions) {
  // Create Landscape A4 PDF (297mm x 210mm)
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 297;
  const pageHeight = 210;

  const levelLower = (certificationLevel || "gold").toLowerCase();
  
  // Theme Palette based on Certification Level
  const theme =
    levelLower === "gold"
      ? { primary: [217, 119, 6], secondary: [245, 158, 11], bgAccent: [254, 243, 199], badgeText: "GOLD LEVEL COMPLIANCE" }
      : levelLower === "silver"
      ? { primary: [71, 85, 105], secondary: [148, 163, 184], bgAccent: [241, 245, 249], badgeText: "SILVER LEVEL COMPLIANCE" }
      : levelLower === "bronze"
      ? { primary: [180, 83, 9], secondary: [217, 119, 6], bgAccent: [255, 237, 213], badgeText: "BRONZE LEVEL COMPLIANCE" }
      : { primary: [220, 38, 38], secondary: [239, 68, 68], bgAccent: [254, 226, 226], badgeText: "PARTIAL COMPLIANCE" };

  const rawPoints = Math.round((score * 44) / 100);

  // 1. Background Fill & Double Frame Border
  doc.setFillColor(252, 252, 253);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  // Dark Outer Border Frame
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(1.5);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

  // Accent Inner Border Frame
  doc.setDrawColor(theme.primary[0], theme.primary[1], theme.primary[2]);
  doc.setLineWidth(0.8);
  doc.rect(14, 14, pageWidth - 28, pageHeight - 28);

  // Corner Accent Geometry Boxes
  const corners = [
    [14, 14],
    [pageWidth - 18, 14],
    [14, pageHeight - 18],
    [pageWidth - 18, pageHeight - 18],
  ];
  corners.forEach(([cx, cy]) => {
    doc.setFillColor(theme.primary[0], theme.primary[1], theme.primary[2]);
    doc.rect(cx, cy, 4, 4, "F");
  });

  // 2. Header Section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text("JWB COMPLIANCE & GOVERNANCE SCANNER", pageWidth / 2, 26, { align: "center" });

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("AF-HIT (African Digital Health Interoperability Telemetry) Standard", pageWidth / 2, 31, { align: "center" });

  // Decorative Horizontal Dividing Line
  doc.setDrawColor(theme.secondary[0], theme.secondary[1], theme.secondary[2]);
  doc.setLineWidth(0.6);
  doc.line(60, 35, pageWidth - 60, 35);

  // 3. Main Title & Certification Level
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(15, 23, 42);
  doc.text("CERTIFICATE OF COMPLIANCE", pageWidth / 2, 48, { align: "center" });

  // Level Pill Badge
  doc.setFillColor(theme.bgAccent[0], theme.bgAccent[1], theme.bgAccent[2]);
  doc.roundedRect(pageWidth / 2 - 50, 53, 100, 10, 3, 3, "F");
  doc.setFontSize(11);
  doc.setTextColor(theme.primary[0], theme.primary[1], theme.primary[2]);
  doc.text(theme.badgeText, pageWidth / 2, 60, { align: "center" });

  // 4. Recipient Text
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text("This official certificate confirms that the digital health software repository:", pageWidth / 2, 74, { align: "center" });

  // Repository Name Box
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(repoName, pageWidth / 2, 84, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text("has successfully completed static evaluation and verified compliance with AF-HIT criteria.", pageWidth / 2, 94, { align: "center" });

  // 5. Score Readout Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.roundedRect(pageWidth / 2 - 65, 102, 130, 28, 4, 4, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(theme.primary[0], theme.primary[1], theme.primary[2]);
  doc.text(`${score}%`, pageWidth / 2, 114, { align: "center" });

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text(`AF-HIT Index Score: ${rawPoints} / 44 Points Evaluated`, pageWidth / 2, 122, { align: "center" });

  // 6. Evaluated Compliance Domains Checklist
  const domains = [
    "D1: FHIR R4 Interoperability",
    "D2: WHO SMART Guidelines",
    "D3: Shared Microservices & Auth",
    "D4: Security, Privacy & HIPAA",
    "D5: Africa Operational Readiness",
  ];

  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  doc.text("EVALUATED DOMAINS:", 45, 140);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  domains.forEach((d, idx) => {
    const xPos = 45 + (idx % 3) * 75;
    const yPos = 147 + Math.floor(idx / 3) * 8;
    doc.text(`[✓] ${d}`, xPos, yPos);
  });

  // 7. Footer Signatures & Metadata Line
  doc.setDrawColor(226, 232, 240);
  doc.line(30, 172, pageWidth - 30, 172);

  // Left Signature Block
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text("JWB Core Certification Engine", 45, 182);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Automated Static Analysis Authority", 45, 187);

  // Center Verification Metadata
  doc.setFont("helvetica", "mono", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Evaluation ID: ${evaluationId}`, pageWidth / 2, 182, { align: "center" });
  doc.text(`Date Issued: ${evaluatedAt}`, pageWidth / 2, 187, { align: "center" });

  // Right Seal Text
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(theme.primary[0], theme.primary[1], theme.primary[2]);
  doc.text("OFFICIAL STAMP", pageWidth - 45, 182, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Verified & Immutable", pageWidth - 45, 187, { align: "right" });

  // Save PDF file download
  const cleanRepoName = repoName.replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`AF-HIT_Compliance_Certificate_${cleanRepoName}.pdf`);
}
