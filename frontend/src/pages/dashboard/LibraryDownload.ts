import { Document, HeadingLevel, Packer, Paragraph } from 'docx';

type LibraryDownloadItem = { title: string; ext: string };

export function downloadLibraryItem(selectedLibraryItem: LibraryDownloadItem | null) {
  if (!selectedLibraryItem) return;
  if (selectedLibraryItem.ext === "LINK") {
      window.open("https://developer.apple.com/app-store/review/guidelines/", "_blank");
      return;
    }
  let filename = selectedLibraryItem.title.replace(/\s+/g, '_');
  if (selectedLibraryItem.ext === "DOCX") {
      filename += ".docx";
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({ text: "HIPAA Security Risk Assessment Template", heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: "1. Administrative Safeguards (Â§ 164.308)", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: "1.1 Security Management Process", heading: HeadingLevel.HEADING_3 }),
            new Paragraph({ text: "Risk Analysis (Required): Conduct an accurate and thorough assessment of the potential risks and vulnerabilities to the confidentiality, integrity, and availability of electronic protected health information (ePHI) held by the covered entity or business associate.", bullet: { level: 0 } }),
            new Paragraph({ text: "Risk Management (Required): Implement security measures sufficient to reduce risks and vulnerabilities to a reasonable and appropriate level to comply with Â§ 164.306(a).", bullet: { level: 0 } }),
            new Paragraph({ text: "Sanction Policy (Required): Apply appropriate sanctions against workforce members who fail to comply with the security policies and procedures.", bullet: { level: 0 } }),
            new Paragraph({ text: "" }),
            new Paragraph({ text: "1.2 Assigned Security Responsibility", heading: HeadingLevel.HEADING_3 }),
            new Paragraph({ text: "Identify the security official who is responsible for the development and implementation of the policies and procedures required by this subpart." }),
            new Paragraph({ text: "" }),
            new Paragraph({ text: "2. Physical Safeguards (Â§ 164.310)", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: "2.1 Facility Access Controls", heading: HeadingLevel.HEADING_3 }),
            new Paragraph({ text: "Contingency Operations (Addressable): Establish procedures that allow facility access in support of restoration of lost data under the disaster recovery plan and emergency mode operations plan in the event of an emergency.", bullet: { level: 0 } }),
            new Paragraph({ text: "Facility Security Plan (Addressable): Implement policies and procedures to safeguard the facility and the equipment therein from unauthorized physical access, tampering, and theft.", bullet: { level: 0 } }),
            new Paragraph({ text: "" }),
            new Paragraph({ text: "3. Technical Safeguards (Â§ 164.312)", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: "3.1 Access Control", heading: HeadingLevel.HEADING_3 }),
            new Paragraph({ text: "Unique User Identification (Required): Assign a unique name and/or number for identifying and tracking user identity.", bullet: { level: 0 } }),
            new Paragraph({ text: "Emergency Access Procedure (Required): Establish (and implement as needed) procedures for obtaining necessary ePHI during an emergency.", bullet: { level: 0 } }),
            new Paragraph({ text: "Automatic Logoff (Addressable): Implement electronic procedures that terminate an electronic session after a predetermined time of inactivity.", bullet: { level: 0 } }),
            new Paragraph({ text: "Encryption and Decryption (Addressable): Implement a mechanism to encrypt and decrypt ePHI.", bullet: { level: 0 } }),
            new Paragraph({ text: "" }),
            new Paragraph({ text: "Note: This document provides a foundational framework. It must be customized to your specific organizational context and technical infrastructure." }),
          ],
        }],
      });
      Packer.toBlob(doc).then((blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      });
      return;
    }
  let content = "";
  let mimeType = "text/plain";
  if (selectedLibraryItem.ext === "JSON") {
      content = JSON.stringify({
        "resourceType": "StructureDefinition",
        "id": "Patient",
        "meta": { "lastUpdated": "2026-07-16T00:00:00.000Z" },
        "text": {
          "status": "generated",
          "div": "<div xmlns=\"http://www.w3.org/1999/xhtml\">FHIR R4 Patient Schema Definition</div>"
        },
        "url": "http://hl7.org/fhir/StructureDefinition/Patient",
        "version": "4.0.1",
        "name": "Patient",
        "status": "active",
        "date": "2026-07-16T00:00:00+00:00",
        "publisher": "Health Level Seven International (Patient Administration)",
        "description": "Demographics and other administrative information about an individual or animal receiving care or other health-related services.",
        "fhirVersion": "4.0.1",
        "kind": "resource",
        "abstract": false,
        "type": "Patient",
        "snapshot": {
          "element": [
            { "path": "Patient.identifier", "short": "An identifier for this patient", "definition": "An identifier for this patient.", "min": 0, "max": "*" },
            { "path": "Patient.name", "short": "A name associated with the patient", "definition": "A name associated with the individual.", "min": 0, "max": "*" },
            { "path": "Patient.telecom", "short": "A contact detail for the individual", "definition": "A contact detail (e.g. a telephone number or an email address) by which the individual may be contacted.", "min": 0, "max": "*" },
            { "path": "Patient.gender", "short": "male | female | other | unknown", "definition": "Administrative Gender - the gender that the patient is considered to have for administration and record keeping purposes.", "min": 0, "max": "1" },
            { "path": "Patient.birthDate", "short": "The date of birth for the individual", "definition": "The date of birth for the individual.", "min": 0, "max": "1" }
          ]
        }
      }, null, 2);
      mimeType = "application/json";
      filename += ".json";
    } else if (selectedLibraryItem.ext === "PDF") {
      content = `<!DOCTYPE html>
<html>
<head>
  <title>Standard Business Associate Agreement</title>
  <style>
    body { font-family: -apple-system, sans-serif; max-width: 800px; margin: 40px auto; line-height: 1.6; color: #333; }
    h1, h2 { color: #111; }
    .header { text-align: center; margin-bottom: 40px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>BUSINESS ASSOCIATE AGREEMENT</h1>
    <p>This Business Associate Agreement ("BAA") is entered into to comply with the Health Insurance Portability and Accountability Act of 1996 ("HIPAA").</p>
  </div>
  
  <h2>1. Definitions</h2>
  <p>Terms used, but not otherwise defined, in this BAA shall have the same meaning as those terms in the HIPAA Rules.</p>
  
  <h2>2. Obligations and Activities of Business Associate</h2>
  <ul>
    <li><strong>Not use or disclose</strong> protected health information (PHI) other than as permitted or required by the Agreement or as required by law.</li>
    <li><strong>Use appropriate safeguards</strong>, and comply with Subpart C of 45 CFR Part 164 with respect to electronic PHI, to prevent use or disclosure of PHI other than as provided for by the Agreement.</li>
    <li><strong>Report to Covered Entity</strong> any use or disclosure of PHI not provided for by the Agreement of which it becomes aware, including breaches of unsecured PHI.</li>
    <li><strong>Ensure that any subcontractors</strong> that create, receive, maintain, or transmit PHI on behalf of the Business Associate agree to the same restrictions, conditions, and requirements.</li>
  </ul>

  <h2>3. Permitted Uses and Disclosures</h2>
  <p>Business Associate may use or disclose PHI as necessary to perform the services set forth in the underlying Service Agreement.</p>

  <h2>4. Term and Termination</h2>
  <p>The Term of this BAA shall be effective as of the Effective Date and shall terminate when all of the PHI provided by Covered Entity to Business Associate is destroyed or returned to Covered Entity.</p>
</body>
</html>`;
      mimeType = "text/html";
      filename += ".html";
    } else if (selectedLibraryItem.ext === "XLSX") {
      content = `Control ID,Control Family,Control Description,Implementation Status,Evidence Artifact
CC1.1,Common Criteria,The entity demonstrates a commitment to integrity and ethical values.,Implemented,Code of Conduct PDF
CC1.2,Common Criteria,The board of directors demonstrates independence from management.,Implemented,Board Meeting Minutes
CC2.1,Communication,The entity generates and uses relevant, quality information.,Implemented,Data Quality Logs
CC6.1,Logical Access,The entity implements logical access security software, infrastructure, and architectures.,Implemented,AWS IAM Configurations
CC6.2,Logical Access,User system credentials are provisioned securely.,Implemented,SSO and Okta Rules
CC6.6,Physical Access,The entity implements physical access security to protect facilities.,Implemented,Office Badging Logs
CC7.1,System Operations,The entity uses detection and monitoring procedures to identify anomalies.,Implemented,Datadog Alerts Configuration
CC8.1,Change Management,The entity authorizes, designs, develops, and tests changes to software.,Implemented,GitHub Pull Request Policies
`;
      mimeType = "text/csv";
      filename += ".csv";
    } else if (selectedLibraryItem.ext === "PNG") {
      content = `# GDPR Data Deletion Workflow

\`\`\`mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Database
    participant ThirdParties

    User->>Frontend: Clicks "Delete Account & Data"
    Frontend->>API: POST /api/v1/user/delete
    API->>Database: Soft Delete Record (Retention Period start)
    API->>ThirdParties: Dispatch Erasure Webhooks
    ThirdParties-->>API: Confirm Erasure Scheduled
    API-->>Frontend: 202 Accepted
    Frontend-->>User: Show 30-Day Recovery Notice

    Note over Database: 30 Days Later...
    Database->>Database: CRON: Hard Delete Purge
    Database->>API: Purge Complete
\`\`\`

*Note: This text file contains the mermaid.js diagram representation of the workflow. You can paste this into mermaid.live to view the visual graph.*`;
      mimeType = "text/markdown";
      filename += ".md";
    }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
