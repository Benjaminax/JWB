import React from "react";

export function GettingStartedDoc() {
  return (
    <div className="text-[#c9d1d9] leading-relaxed max-w-3xl">
      <div className="mb-10">
        <div className="text-[#58a6ff] text-sm font-semibold mb-2">Getting Started</div>
        <h1 className="text-4xl font-bold text-white tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>Getting Started</h1>
        <p className="text-[#8b949e] text-lg">
          Get up and running with JWB CORE — automated FHIR validation, SMART logic checks, privacy compliance scanning, and App Store certification.
        </p>
      </div>

      <div className="mb-10 border-t border-[#1a1a1a] pt-10">
        <h2 className="text-2xl font-bold text-white mb-4">Getting Started with JWB CORE</h2>
        <p className="mb-6">
          JWB CORE is a compliance platform designed for modern digital health applications. It handles FHIR REST API validations, clinical logic auditing, HIPAA/GDPR scanning, and generates evidence packs for your Apple Health and Google Play submissions — so you can focus on building your app.
        </p>

        <h3 className="text-xl font-bold text-white mb-4">What JWB CORE Does</h3>
        <div className="border-b border-[#1a1a1a] mb-6"></div>
        <ul className="space-y-4 list-disc pl-5">
          <li>
            <strong className="text-white">FHIR R4 Scanning</strong> — Automated RESTful endpoint checking that validates your resources against official HL7 strict profiles, immediately flagging non-compliant JSON payloads.
          </li>
          <li>
            <strong className="text-white">SMART Guidelines Integration</strong> — Algorithmic scanning of your clinical logic to ensure your app follows WHO safe prescribing and diagnostic protocols, essential for national certifications.
          </li>
          <li>
            <strong className="text-white">Privacy Scanning</strong> — Over 40+ automated checks across authentication protocols, database encryption flags, and local storage usage to ensure zero PII leakage.
          </li>
          <li>
            <strong className="text-white">App Store Ready Evidence</strong> — Direct, one-click PDF evidence generation explicitly formatted to pass the Apple App Store Health and Google Play Medical review boards.
          </li>
        </ul>
      </div>
    </div>
  );
}
