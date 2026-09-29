import type { ReactNode } from 'react';
import { Award, CheckCircle2, FileCheck, RefreshCw, Shield, Users } from 'lucide-react';

type KnowledgeDoc = { title: string; category: string; content: ReactNode };

export function createKnowledgeDocs(isDark: boolean): Record<string, KnowledgeDoc> {
  return {
    "getting-started": {
      title: "Getting Started",
      category: "Core Platform",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Getting Started</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 2 days ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Welcome to the JWB CORE Knowledge Base. This documentation covers how the platform evaluates repositories for compliance readiness across various healthcare frameworks (HIPAA, GDPR, FHIR R4).
          </p>

          <div className={`border rounded-2xl p-5 mb-8 shadow-sm ${isDark ? 'bg-neutral-950 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <h4 className={`text-sm font-bold mb-2 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}><Award size={16} className={isDark ? 'text-white' : 'text-gray-700'} /> Beta Notice</h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
              The automated compliance scanning features are currently in beta. Please ensure you manually verify all generated evidence packs before formal submission to regulatory bodies.
            </p>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Core Architecture</h3>
          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The platform relies on isolated <strong>Engines</strong> to run specific validation checks. Each engine executes a series of tests against a connected repository and produces a normalized score (0-100).
          </p>

          <ul className="space-y-4 mb-8">
            {[
              { title: "Privacy Engine", desc: "Scans codebase for hardcoded secrets, PII leakage vectors, and GDPR-compliant data deletion flows." },
              { title: "FHIR Scanner", desc: "Validates all exposed REST endpoints against FHIR R4 JSON schemas and checks operation outcomes." },
              { title: "Evidence Generator", desc: "Compiles passing test results into a cryptographic audit trail suitable for HIPAA/HITRUST certification." }
            ].map((item, i) => (
              <li key={i} className="flex gap-3 items-start">
                <div className="mt-1 w-1.5 h-1.5 rounded-full bg-[#1a56db] shrink-0" />
                <div>
                  <span className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.title}:</span>
                  <span className={`text-sm ml-1 ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>{item.desc}</span>
                </div>
              </li>
            ))}
          </ul>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Connecting a Repository</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            To start analyzing a new application, you must link its GitHub repository via the <span className="font-mono text-xs bg-[#f5f5f5] px-1.5 py-0.5 rounded text-rose-400">Dashboard &gt; Settings</span> menu. JWB CORE requires read-only access to source code and CI/CD artifacts.
          </p>
        </div>
      )
    },
    "architecture": {
      title: "Architecture Overview",
      category: "Core Platform",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Architecture Overview</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 1 week ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            JWB CORE is built on a modular microservices architecture designed for scalability, security, and compliance. The platform consists of several key components that work together to provide comprehensive health tech compliance evaluation.
          </p>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>System Components</h3>

          <div className="space-y-4 mb-8">
            {[
              { name: "API Gateway", desc: "Handles authentication, rate limiting, and request routing to microservices. Implements JWT-based authentication and CSRF protection." },
              { name: "Evaluation Engine", desc: "Core service that orchestrates compliance checks across multiple engines. Manages task queues and execution scheduling." },
              { name: "Privacy Scanner", desc: "Specialized service for detecting PII, secrets, and data privacy violations in source code." },
              { name: "FHIR Validator", desc: "Validates REST endpoints against FHIR R4 specifications and schemas." },
              { name: "Evidence Generator", desc: "Compiles scan results into cryptographically signed audit trails for regulatory submission." },
              { name: "Database Layer", desc: "MongoDB for document storage, Redis for caching, and PostgreSQL for relational data." }
            ].map((comp, i) => (
              <div key={i} className={`border rounded-xl p-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                <h4 className={`font-bold text-sm mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{comp.name}</h4>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>{comp.desc}</p>
              </div>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Data Flow</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            When a repository is submitted for evaluation, the following process occurs:
          </p>
          <ol className={`space-y-3 mb-8 list-decimal list-inside text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li>Repository is cloned to a secure sandbox environment</li>
            <li>Evaluation Engine triggers all configured compliance engines</li>
            <li>Each engine runs its specific checks and reports results</li>
            <li>Results are aggregated and normalized into a compliance score</li>
            <li>Evidence pack is generated with full audit trail</li>
            <li>Results are stored and made available in the dashboard</li>
          </ol>
        </div>
      )
    },
    "security": {
      title: "Security Model",
      category: "Core Platform",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Security Model</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Security Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 3 days ago</span>
          </div>

          <div className={`border rounded-2xl p-5 mb-8 ${isDark ? 'bg-rose-500/10 border-rose-500/20' : 'bg-rose-100 border-rose-300'}`}>
            <h4 className={`text-sm font-bold mb-2 flex items-center gap-2 ${isDark ? 'text-rose-400' : 'text-rose-700'}`}><Shield size={16} /> Security First</h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-rose-300' : 'text-rose-800'}`}>
              All source code is processed in isolated sandbox environments. No code is persisted beyond the evaluation lifecycle. All credentials are encrypted at rest and in transit.
            </p>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Authentication & Authorization</h3>
          <ul className={`space-y-3 mb-8 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> JWT-based authentication with refresh tokens</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> OAuth 2.0 integration for GitHub and Google</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Role-based access control (RBAC)</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Email verification required for all accounts</li>
          </ul>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Data Protection</h3>
          <ul className={`space-y-3 mb-8 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> AES-256 encryption for sensitive data at rest</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> TLS 1.3 for all data in transit</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Automatic credential rotation</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> HIPAA-compliant data handling procedures</li>
          </ul>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Rate Limiting & Abuse Prevention</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The platform implements multiple layers of rate limiting to prevent abuse and ensure fair usage:
          </p>
          <ul className={`space-y-3 mb-8 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> IP-based rate limiting (100 requests/minute)</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> User-based rate limiting (50 requests/minute)</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Account lockout after 5 failed login attempts</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> CSRF protection on all state-changing endpoints</li>
          </ul>
        </div>
      )
    },
    "privacy-scanner": {
      title: "Privacy Scanner",
      category: "Engine Modules",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Privacy Scanner</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 5 days ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The Privacy Scanner engine detects potential privacy violations and data protection risks in your codebase. It helps ensure compliance with HIPAA, GDPR, and other data protection regulations.
          </p>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Detection Capabilities</h3>

          <div className="space-y-4 mb-8">
            {[
              { severity: "Critical", checks: ["Hardcoded API keys and secrets", "Database credentials in code", "Private keys in repositories"] },
              { severity: "High", checks: ["PII in log statements", "Unencrypted sensitive data storage", "Missing data anonymization"] },
              { severity: "Medium", checks: ["Insufficient data retention policies", "Missing consent management", "Inadequate data deletion flows"] },
              { severity: "Low", checks: ["Verbose error messages exposing data", "Non-compliant cookie policies", "Missing privacy policy links"] }
            ].map((level, i) => (
              <div key={i} className={`border rounded-xl p-4 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${level.severity === "Critical" ? "bg-rose-200 text-rose-700" :
                    level.severity === "High" ? "bg-orange-200 text-orange-700" :
                      level.severity === "Medium" ? "bg-yellow-200 text-yellow-700" :
                        "bg-blue-200 text-blue-700"
                    }`}>{level.severity}</span>
                </div>
                <ul className={`space-y-1 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
                  {level.checks.map((check, j) => (
                    <li key={j} className="flex gap-2"><div className={`w-1 h-1 rounded-full mt-1.5 shrink-0 ${isDark ? 'bg-[#757575]' : 'bg-gray-500'}`} />{check}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Supported Frameworks</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The Privacy Scanner supports detection across multiple frameworks and languages:
          </p>
          <div className="flex flex-wrap gap-2 mb-8">
            {["HIPAA", "GDPR", "CCPA", "PDPA", "LGPD", "NDPR"].map((fw, i) => (
              <span key={i} className={`px-3 py-1 border rounded-full text-xs font-semibold ${isDark ? 'bg-[#f5f5f5] border-white/10 text-neutral-300' : 'bg-gray-100 border-gray-200 text-gray-700'}`}>{fw}</span>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Configuration</h3>
          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            You can configure the Privacy Scanner to ignore certain patterns or files through the dashboard settings. Custom rules can be added for project-specific requirements.
          </p>
        </div>
      )
    },
    "fhir-validation": {
      title: "FHIR Validation",
      category: "Engine Modules",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>FHIR Validation</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 1 week ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The FHIR Validation engine ensures your healthcare API endpoints comply with HL7 FHIR R4 specifications. It validates resource structures, operation outcomes, and conformance to standard profiles.
          </p>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Validation Checks</h3>

          <div className="space-y-4 mb-8">
            {[
              { title: "Resource Structure", desc: "Validates JSON structure against FHIR R4 schemas" },
              { title: "Required Fields", desc: "Ensures all mandatory fields are present and correctly typed" },
              { title: "Value Sets", desc: "Checks coded values against standard FHIR value sets" },
              { title: "References", desc: "Validates inter-resource references and resolveability" },
              { title: "Operation Outcomes", desc: "Verifies proper error handling and response codes" },
              { title: "Profile Conformance", desc: "Checks compliance with implementation guides and profiles" }
            ].map((check, i) => (
              <div key={i} className={`border rounded-xl p-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                <h4 className={`font-bold text-sm mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{check.title}</h4>
                <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>{check.desc}</p>
              </div>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Supported Resources</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The validator supports all FHIR R4 resources including:
          </p>
          <div className="grid grid-cols-2 gap-2 mb-8">
            {["Patient", "Observation", "Condition", "MedicationRequest", "Encounter", "Practitioner", "Organization", "Location", "Device", "Procedure"].map((res, i) => (
              <span key={i} className={`px-3 py-1 border rounded-lg text-xs font-semibold ${isDark ? 'bg-blue-500/10 border-blue-500/20 text-blue-300' : 'bg-blue-100 border-blue-300 text-blue-700'}`}>{res}</span>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Implementation Guides</h3>
          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Custom implementation guides can be uploaded to validate against specific regional or organizational FHIR profiles. Contact support for assistance with custom IG integration.
          </p>
        </div>
      )
    },
    "evidence-generation": {
      title: "Evidence Generation",
      category: "Engine Modules",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Evidence Generation</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 4 days ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The Evidence Generation engine compiles all compliance check results into a comprehensive, cryptographically signed audit trail suitable for regulatory submission to bodies like HIPAA, HITRUST, and app stores.
          </p>

          <div className={`border rounded-2xl p-5 mb-8 ${isDark ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-100 border-emerald-300'}`}>
            <h4 className={`text-sm font-bold mb-2 flex items-center gap-2 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}><Award size={16} /> Audit Trail Integrity</h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
              All evidence packs are digitally signed and include cryptographic hashes to ensure tamper-evidence. Any modification to the evidence pack will invalidate the signature.
            </p>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Evidence Pack Contents</h3>

          <div className="space-y-4 mb-8">
            {[
              { item: "Executive Summary", desc: "High-level overview of compliance status and key findings" },
              { item: "Detailed Findings", desc: "Complete list of all issues with severity and remediation guidance" },
              { item: "Test Results", desc: "Raw output from all engine runs with timestamps" },
              { item: "Code References", desc: "Specific file paths and line numbers for each finding" },
              { item: "Remediation Steps", desc: "Step-by-step guidance for resolving identified issues" },
              { item: "Compliance Matrix", desc: "Mapping of findings to specific regulatory requirements" },
              { item: "Digital Signature", desc: "Cryptographic signature for authenticity verification" }
            ].map((content, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-emerald-50' : 'bg-emerald-100'}`}>
                  <FileCheck size={16} className={isDark ? 'text-emerald-500' : 'text-emerald-600'} />
                </div>
                <div>
                  <h4 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{content.item}</h4>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>{content.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Export Formats</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Evidence packs can be exported in multiple formats for different submission requirements:
          </p>
          <div className="flex flex-wrap gap-2 mb-8">
            {["PDF", "JSON", "XML", "CSV"].map((fmt, i) => (
              <span key={i} className={`px-3 py-1 border rounded-full text-xs font-semibold ${isDark ? 'bg-[#f5f5f5] border-white/10 text-neutral-300' : 'bg-gray-100 border-gray-200 text-gray-700'}`}>{fmt}</span>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Regulatory Submission</h3>
          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Evidence packs are formatted to meet submission requirements for HIPAA Security Rule assessments, HITRUST CSF certifications, and App Store compliance reviews. Custom templates can be created for additional regulatory bodies.
          </p>
        </div>
      )
    },
    "custom-engines": {
      title: "Creating Custom Engines",
      category: "Engine Modules",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Creating Custom Engines</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 6 days ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            JWB CORE supports creating custom compliance engines for project-specific or region-specific requirements. Custom engines can be composed from existing engines or built from scratch using our engine SDK.
          </p>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Engine Composition</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            You can create custom engines by combining and configuring existing built-in engines:
          </p>

          <div className={`border rounded-xl p-4 mb-8 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <h4 className={`font-bold text-sm mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Example: NDPR Privacy Check</h4>
            <p className={`text-xs mb-3 ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>Combines Privacy Scanner with additional Nigerian Data Protection Regulation rules</p>
            <div className="space-y-2">
              <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}><CheckCircle2 size={14} className="text-emerald-400" /> Base: Privacy Scanner</div>
              <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}><CheckCircle2 size={14} className="text-emerald-400" /> Add: Data residency checks</div>
              <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}><CheckCircle2 size={14} className="text-emerald-400" /> Add: Local consent requirements</div>
              <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}><CheckCircle2 size={14} className="text-emerald-400" /> Add: NDPR-specific data breach reporting</div>
            </div>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Custom Engine SDK</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            For advanced use cases, you can build engines from scratch using our TypeScript SDK:
          </p>

          <div className="bg-[#1e1e1e] rounded-xl p-4 mb-8 overflow-x-auto">
            <pre className="text-xs text-[#d4d4d4] font-mono">
              <code>{`import { Engine, CheckResult } from '@jwb/core-sdk';

class CustomEngine extends Engine {
  async run(context: Context): Promise<CheckResult[]> {
    // Your custom logic here
    const results: CheckResult[] = [];
    
    // Perform checks
    // ...
    
    return results;
  }
}

export default CustomEngine;`}</code>
            </pre>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Best Practices</h3>
          <ul className={`space-y-3 mb-8 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Keep engines focused on a single compliance area</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Provide clear, actionable remediation guidance</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Include severity levels for all findings</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Test engines against known compliant and non-compliant codebases</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Document all checks and their regulatory mappings</li>
          </ul>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Sharing Custom Engines</h3>
          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Custom engines can be shared within your organization or published to the JWB CORE marketplace for community use. Contact our team for information on engine distribution and monetization.
          </p>
        </div>
      )
    }
  };
}
