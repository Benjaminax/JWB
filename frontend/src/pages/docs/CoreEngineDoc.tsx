import React from "react";

export function CoreEngineDoc() {
  return (
    <div className="text-[#c9d1d9] leading-relaxed max-w-3xl">
      <div className="mb-10">
        <div className="text-[#58a6ff] text-sm font-semibold mb-2">Core Engine</div>
        <h1 className="text-4xl font-bold text-white tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>Validation Logic</h1>
        <p className="text-[#8b949e] text-lg">
          Deep-dive into how JWB CORE scans your codebase — from FHIR resource checking to clinical decision logic and privacy compliance.
        </p>
      </div>

      <div className="border-t border-[#1a1a1a] pt-10 mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">FHIR R4 Scanner</h2>
        <p className="mb-4">
          The FHIR R4 Scanner is the backbone of JWB CORE. It parses your repository looking for REST API definitions, JSON payloads, and any declared resource types. Each resource is validated against the official HL7 FHIR R4 specification in real time.
        </p>
        <div className="bg-[#0d1117] border border-[#1e2a3a] rounded-xl p-5 my-6">
          <div className="text-[#58a6ff] text-xs font-mono font-bold mb-3 uppercase tracking-wider">What gets scanned</div>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <span className="text-[#3fb950] mt-0.5 text-xs font-bold">✓</span>
              <span><strong className="text-white">Resource Type Conformance</strong> — Ensures your Patient, Observation, and Condition resources match R4 profiles exactly.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-[#3fb950] mt-0.5 text-xs font-bold">✓</span>
              <span><strong className="text-white">REST Endpoint Mapping</strong> — Validates CRUD operations on FHIR resources match expected HTTP verbs and status codes.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-[#3fb950] mt-0.5 text-xs font-bold">✓</span>
              <span><strong className="text-white">Cardinality & Required Fields</strong> — Checks mandatory fields are not missing or null across all FHIR resource definitions.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-[#3fb950] mt-0.5 text-xs font-bold">✓</span>
              <span><strong className="text-white">SMART Auth Scopes</strong> — Confirms your app declares correct OAuth2 scopes (e.g. <code className="text-[#f97316] bg-[#1a1a2e] px-1 py-0.5 rounded text-xs">patient/Patient.read</code>) on launch.</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#1a1a1a] pt-10 mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">WHO SMART Guidelines</h2>
        <p className="mb-4">
          JWB CORE evaluates the clinical decision logic of your application against the WHO SMART Guidelines framework, which defines safe, evidence-based protocols for digital health tools used in Africa and beyond.
        </p>
        <div className="bg-[#0d1117] border border-[#1e2a3a] rounded-xl p-5 my-6">
          <div className="text-[#58a6ff] text-xs font-mono font-bold mb-3 uppercase tracking-wider">How it works</div>
          <ol className="space-y-3 text-sm list-decimal pl-5">
            <li>JWB CORE extracts all <strong className="text-white">CQL (Clinical Quality Language)</strong> logic files from your repository.</li>
            <li>Each logic block is matched against known WHO SMART Guideline patterns for dosing, triage, and referral criteria.</li>
            <li>Any deviations from safe clinical thresholds are flagged with severity levels: <span className="text-red-400 font-semibold">Critical</span>, <span className="text-yellow-400 font-semibold">Warning</span>, or <span className="text-blue-400 font-semibold">Info</span>.</li>
            <li>A detailed line-by-line report is generated for your developer and clinical teams to remediate.</li>
          </ol>
        </div>
      </div>

      <div className="border-t border-[#1a1a1a] pt-10 mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">Privacy Engine</h2>
        <p className="mb-4">
          Health apps handle the most sensitive category of personal data. The JWB CORE Privacy Engine runs over 40 automated checks designed specifically for HIPAA, GDPR, and African data sovereignty laws.
        </p>
        <div className="grid grid-cols-2 gap-4 my-6">
          {[
            { label: "Encryption at Rest", desc: "Validates database fields holding PHI are encrypted." },
            { label: "Secure Transmission", desc: "Checks all API calls route over TLS 1.2+ only." },
            { label: "Auth Token Storage", desc: "Ensures tokens are not stored in insecure localStorage." },
            { label: "PII Exposure in Logs", desc: "Scans log outputs for accidental patient data leakage." },
          ].map((item) => (
            <div key={item.label} className="bg-[#0d1117] border border-[#1e2a3a] rounded-xl p-4">
              <div className="text-white font-semibold text-sm mb-1">{item.label}</div>
              <div className="text-[#8b949e] text-xs leading-relaxed">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
