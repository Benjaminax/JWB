import React from "react";
import { ArrowRight, Scan, CheckCircle2, Shield, FileCheck, Award, GitBranch, Github, ChevronRight, Zap, Lock, Globe } from "lucide-react";
import { Footer } from "../components/layout/Footer";

interface ProductsPageProps { 
  onNavigate: (page: string) => void; 
  initialHash?: string;
}

const products = [
  {
    category: "CORE ENGINE",
    color: "bg-blue-50 border-blue-100 text-blue-700",
    dot: "bg-blue-500",
    items: [
      {
        id: "fhir-scanner",
        icon: Scan,
        name: "FHIR R4 Scanner",
        badge: null,
        tagline: "Validate every resource. Ship with confidence.",
        desc: "Our FHIR R4 Scanner parses your entire REST API surface and validates each resource type against official HL7 R4 profiles in real time. It catches cardinality violations, binding errors, missing required fields, and incorrect data types before they block your app store submission.",
        facts: ["500+ FHIR R4 resource profiles covered", "Concurrent endpoint validation", "Inline code diffs for every failure", "SMART on FHIR auth scope verification"],
      },
      {
        id: "smart-guidelines",
        icon: CheckCircle2,
        name: "WHO SMART Guidelines",
        badge: null,
        tagline: "Clinical logic that meets international safety standards.",
        desc: "JWB CORE extracts your CQL (Clinical Quality Language) logic and runs it against WHO SMART Guideline patterns for dosing, triage, referral, and contraindication criteria. Every deviation is graded by severity so your engineering and clinical teams know exactly what to fix.",
        facts: ["WHO SMART Guidelines 2023 library", "CQL logic extraction & analysis", "Severity grading: Critical / Warning / Info", "Mandatory for AF-HIT Level 3 & 4"],
      },
      {
        id: "privacy-engine",
        icon: Shield,
        name: "Privacy Engine",
        badge: null,
        tagline: "40+ automated checks. Zero PII leakage.",
        desc: "Health apps are the highest-risk category for data breaches. Our Privacy Engine runs over 40 automated scans mapped to HIPAA, GDPR Article 9, and the Nigerian Data Protection Regulation — covering encryption, token storage, PII log leakage, and third-party SDK auditing.",
        facts: ["HIPAA, GDPR & NDPR mapped checks", "AES-256 encryption validation", "OAuth token storage inspection", "Third-party analytics SDK flagging"],
      },
    ],
  },
  {
    category: "APP STORE READY",
    color: "bg-green-50 border-green-100 text-green-700",
    dot: "bg-green-500",
    items: [
      {
        id: "evidence-packs",
        icon: FileCheck,
        name: "Evidence Packs",
        badge: "NEW",
        tagline: "One-click compliance documents for app store reviewers.",
        desc: "Once your app passes all five compliance domains, JWB CORE generates a structured PDF evidence bundle formatted to exactly match Apple App Store Health and Google Play Medical reviewer checklists — covering FHIR conformance, privacy assessments, clinical safety, and AF-HIT certification.",
        facts: ["Apple HealthKit & Health Records compliant", "Google Play Sensitive Permissions formatted", "Includes HIPAA BAA reference template", "Downloadable in PDF + JSON formats"],
      },
      {
        id: "afhit-certs",
        icon: Award,
        name: "AF-HIT Certs",
        badge: null,
        tagline: "Official Africa Health IT certification across 4 tiers.",
        desc: "AF-HIT (Africa Health IT) certification is the recognised health app standard across major African health ministries. JWB CORE issues signed digital certificates at four levels — from basic API conformance up to full SMART guidelines and national data sovereignty compliance.",
        facts: ["Recognised by 14+ African health ministries", "4 certification tiers (Level 1–4)", "Digitally signed & verifiable", "Annual renewal with continuous monitoring"],
      },
    ],
  },
  {
    category: "DEVELOPER",
    color: "bg-purple-50 border-purple-100 text-purple-700",
    dot: "bg-purple-500",
    items: [
      {
        id: "cicd-actions",
        icon: GitBranch,
        name: "CI/CD Actions",
        badge: "NEW",
        tagline: "Compliance checks on every commit. Catch regressions instantly.",
        desc: "Install the JWB CORE GitHub Action in your repository and every push automatically triggers a compliance scan. PRs get inline compliance annotations and a pass/fail gate before merging. Never accidentally ship a FHIR regression to production again.",
        facts: ["GitHub Actions & GitLab CI supported", "PR-level inline annotations", "Configurable pass/fail merge gates", "Zero additional infrastructure required"],
      },
      {
        id: "cli-tool",
        icon: Github,
        name: "CLI Tool",
        badge: null,
        tagline: "Run validations locally, offline, in your own terminal.",
        desc: "The JWB CORE CLI lets developers run the full compliance scan suite from their local machine — ideal for pre-commit checks, offline development, or integrating into custom build pipelines. MIT licensed and open source.",
        facts: ["MIT licensed open source", "macOS, Linux & Windows supported", "Offline mode with cached profiles", "JSON & HTML report output formats"],
      },
    ],
  },
];

export function ProductsPage({ onNavigate, initialHash }: ProductsPageProps) {
  React.useEffect(() => {
    if (initialHash) {
      setTimeout(() => {
        const el = document.getElementById(initialHash);
        if (el) {
          const y = el.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [initialHash]);

  return (
    <div className="min-h-screen bg-[color:var(--background)]" style={{ fontFamily: "var(--font-body)" }}>
      {/* Top Nav Bar */}
      <div className="h-14 border-b border-[color:var(--border)] sticky top-0 bg-[color:var(--card)] backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-4">
          <button onClick={() => onNavigate("landing")} className="flex items-center gap-2 text-sm text-[color:var(--muted-foreground)] hover:text-[color:var(--jwb-heading)] transition-colors font-medium">
            <ChevronRight size={14} className="rotate-180" /> JWB CORE
          </button>
          <ChevronRight size={12} className="text-[color:var(--muted-foreground)]" />
          <span className="text-sm font-semibold text-[color:var(--jwb-heading)]">Products</span>
        </div>
      </div>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pt-20 pb-16">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-[#f0f4ff] text-[#1a56db] text-xs font-semibold px-3 py-1 rounded-full mb-6">
            <Zap size={11} /> Platform Overview
          </div>
          <h1 className="text-5xl font-black text-[color:var(--jwb-heading)] tracking-tight mb-6 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
            Every tool you need to<br /> ship compliant health apps.
          </h1>
          <p className="text-xl text-[color:var(--muted-foreground)] leading-relaxed max-w-2xl">
            JWB CORE combines automated FHIR validation, WHO clinical logic auditing, privacy scanning, and App Store evidence generation into a single, unified platform.
          </p>
        </div>

        {/* Stats strip */}
        <div className="flex flex-wrap gap-12 mt-14 pt-10 border-t border-[color:var(--border)]">
          {[
            { value: "22", label: "Compliance Criteria" },
            { value: "5", label: "Health Domains" },
            { value: "40+", label: "Privacy Checks" },
            { value: "14+", label: "Recognised Ministries" },
          ].map((s) => (
            <div key={s.label}>
              <div className="text-3xl font-black text-[color:var(--jwb-heading)]" style={{ fontFamily: "var(--font-display)" }}>{s.value}</div>
              <div className="text-sm text-[color:var(--muted-foreground)] mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Products */}
      {products.map((group) => (
        <section key={group.category} className="border-t border-[#f0f0f0] py-20">
          <div className="max-w-6xl mx-auto px-8 lg:px-16">
            <div className="flex items-center gap-3 mb-12">
              <div className={`w-2 h-2 rounded-full ${group.dot}`} />
              <h2 className="text-xs font-bold tracking-[0.2em] text-[#9e9e9e] uppercase">{group.category}</h2>
            </div>
            <div className="grid grid-cols-1 gap-10">
              {group.items.map((item, i) => {
                const Icon = item.icon;
                return (
                  <div id={item.id} key={item.name} className={`grid grid-cols-1 lg:grid-cols-2 gap-10 items-start ${i > 0 ? "pt-10 border-t border-[color:var(--border)]" : ""}`}>
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 border border-[color:var(--border)] rounded-xl flex items-center justify-center bg-[color:var(--card)] shadow-sm">
                          <Icon size={18} strokeWidth={1.5} className="text-[color:var(--muted-foreground)]" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-[color:var(--jwb-heading)]">{item.name}</h3>
                            {item.badge && <span className="text-[9px] bg-[#e3f2fd] text-[#1976d2] px-2 py-0.5 rounded font-bold tracking-wider">{item.badge}</span>}
                          </div>
                          <div className="text-sm text-[color:var(--muted-foreground)] mt-0.5">{item.tagline}</div>
                        </div>
                      </div>
                      <p className="text-[color:var(--muted-foreground)] leading-relaxed text-sm">{item.desc}</p>
                    </div>
                    <div className={`border rounded-2xl p-6 ${group.color}`}>
                      <h4 className="text-xs font-bold uppercase tracking-widest mb-4 opacity-60">Key Capabilities</h4>
                      <ul className="space-y-3">
                        {item.facts.map((f) => (
                          <li key={f} className="flex items-start gap-2.5 text-sm font-medium">
                            <CheckCircle2 size={14} className="mt-0.5 flex-shrink-0 opacity-70" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ))}

      {/* CTA */}
      <section className="border-t border-[#f0f0f0] py-20">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 text-center">
          <h2 className="text-3xl font-black text-[#111111] mb-4" style={{ fontFamily: "var(--font-display)" }}>Ready to certify your app?</h2>
          <p className="text-[#616161] mb-8 max-w-md mx-auto">Connect your repository and get a full compliance report in under 5 minutes.</p>
          <button onClick={() => onNavigate("signup")} className="inline-flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#222] transition-colors">
            Start Free Evaluation <ArrowRight size={15} />
          </button>
        </div>
      </section>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
