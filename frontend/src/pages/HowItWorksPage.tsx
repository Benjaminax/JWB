import React from "react";
import { ArrowRight, ChevronRight, CheckCircle2, GitBranch, Terminal, Globe, Server, FileText } from "lucide-react";
import { Footer } from "../components/layout/Footer";

interface HowItWorksPageProps { onNavigate: (page: string) => void; }

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "var(--font-body)" }}>
      {/* Top Nav */}
      <div className="h-14 border-b border-[#eeeeee] sticky top-0 bg-white/90 backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-4">
          <button onClick={() => onNavigate("landing")} className="flex items-center gap-2 text-sm text-[#757575] hover:text-black transition-colors font-medium">
            <ChevronRight size={14} className="rotate-180" /> JWB CORE
          </button>
          <ChevronRight size={12} className="text-[#bdbdbd]" />
          <span className="text-sm font-semibold text-[#212121]">How It Works</span>
        </div>
      </div>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pt-20 pb-16">
        <div className="max-w-3xl">
          <h1 className="text-5xl font-black text-[#111111] tracking-tight mb-6 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
            A compliance engine built <br />for engineering velocity.
          </h1>
          <p className="text-xl text-[#616161] leading-relaxed max-w-2xl">
            JWB CORE isn't a spreadsheet or a consulting service. It is a deterministic, automated CI/CD engine that connects directly to your source code to evaluate health compliance in minutes.
          </p>
        </div>
      </section>

      {/* Step by Step */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 py-16 border-t border-[#f0f0f0]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          
          <div className="sticky top-24">
            <h2 className="text-3xl font-bold text-[#111111] mb-6" style={{ fontFamily: "var(--font-display)" }}>The Evaluation Lifecycle</h2>
            <p className="text-[#616161] leading-relaxed mb-8">
              From repository ingestion to final evidence pack generation, every step is automated. The engine parses, compiles, and evaluates your codebase against 22 distinct compliance criteria across 5 health domains simultaneously.
            </p>
            <div className="bg-[#fafafa] border border-[#eeeeee] rounded-xl p-6">
              <h4 className="text-xs font-bold tracking-widest text-[#9e9e9e] uppercase mb-4">Under the hood</h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-sm text-[#424242] font-medium"><Server size={14} className="text-[#1a56db]" /> Rust-based AST parser</li>
                <li className="flex items-center gap-3 text-sm text-[#424242] font-medium"><Globe size={14} className="text-[#1a56db]" /> 500+ FHIR validation rules</li>
                <li className="flex items-center gap-3 text-sm text-[#424242] font-medium"><Terminal size={14} className="text-[#1a56db]" /> Zero-persistence execution (Code is dropped)</li>
              </ul>
            </div>
          </div>

          <div className="space-y-12 relative">
            <div className="absolute left-6 top-10 bottom-10 w-px bg-[#eeeeee]" />
            
            {[
              {
                num: "01",
                icon: GitBranch,
                title: "Codebase Ingestion",
                desc: "You grant JWB CORE read-only access to a specific branch of your GitHub or GitLab repository via OAuth. The engine pulls the code into an ephemeral, sandboxed environment.",
                details: ["Supports mono-repos and microservices", "Scans package.json / requirements.txt for vulnerable SDKs", "Never stores your proprietary source code"]
              },
              {
                num: "02",
                icon: CheckCircle2,
                title: "AST & Profile Extraction",
                desc: "The engine builds an Abstract Syntax Tree (AST) of your application. It extracts your REST API endpoints, database schemas, CQL logic, and OAuth configuration for analysis.",
                details: ["Identifies all FHIR resource definitions", "Extracts clinical decision trees", "Locates where PII/PHI is written to disk"]
              },
              {
                num: "03",
                icon: Server,
                title: "Concurrent Domain Validation",
                desc: "The extracted logic is simultaneously evaluated against 5 independent scoring domains. This includes HL7 FHIR conformance checking, WHO SMART Guidelines simulation, and HIPAA/GDPR static analysis.",
                details: ["FHIR R4 cardinality and binding checks", "Safe prescribing & triage threshold simulation", "Encryption at rest and TLS transmission verification"]
              },
              {
                num: "04",
                icon: FileText,
                title: "Evidence Generation",
                desc: "If the application passes the required criteria, the engine compiles the results into a cryptographically signed App Store Evidence Pack and issues an AF-HIT certification tier.",
                details: ["Apple App Store / Google Play formatted PDF", "Line-by-line failure report if rejected", "Downloadable FHIR conformance statement"]
              }
            ].map((step, idx) => (
              <div key={step.num} className="relative pl-16">
                <div className="absolute left-0 top-0 w-12 h-12 bg-white border border-[#eeeeee] rounded-xl flex items-center justify-center shadow-sm z-10">
                  <span className="font-bold text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>{step.num}</span>
                </div>
                
                <h3 className="text-xl font-bold text-[#111111] mb-3 mt-2">{step.title}</h3>
                <p className="text-[#616161] leading-relaxed mb-5">{step.desc}</p>
                
                <div className="space-y-2">
                  {step.details.map((d) => (
                    <div key={d} className="flex items-start gap-2.5 text-sm text-[#424242]">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#111111] mt-1.5 opacity-30" />
                      {d}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-[#f0f0f0] py-20 bg-[#fafafa]">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 text-center">
          <h2 className="text-3xl font-black text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>See it in action.</h2>
          <p className="text-[#616161] mb-8 max-w-md mx-auto">Skip the documentation and run a live compliance evaluation on your repository right now.</p>
          <button onClick={() => onNavigate("signup")} className="inline-flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#222] transition-colors">
            Connect your repository <ArrowRight size={15} />
          </button>
        </div>
      </section>
      
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
