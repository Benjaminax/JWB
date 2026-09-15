import React, { useState } from "react";
import { ArrowRight, ChevronRight, X, Mail, CheckCircle2, Loader2 } from "lucide-react";
import { Footer } from "../components/layout/Footer";
import { api } from "../lib/api";

interface ChangelogPageProps { onNavigate: (page: string) => void; }

const updates = [
  {
    date: "Oct 24, 2026",
    version: "v2.4.0",
    type: "Platform",
    typeColor: "bg-[#f5f5f5] text-[#424242]",
    title: "FHIR R4 Validation Suite v2.0 — Complete Engine Rebuild",
    summary: "We've completely overhauled the FHIR validation engine from the ground up. The new engine is written in Rust for maximum performance, now supporting ultra-fast concurrent checking of 500+ resource endpoints.",
    details: [
      "New concurrent validation engine processes all FHIR resources in parallel — 4× faster than v1.",
      "Inline code snippet suggestions embedded directly in the failure report for faster remediation.",
      "Added support for FHIR OperationOutcome validation — your error responses are now checked too.",
      "Resource profiling now covers US Core, AU Base, and ZA Core national profiles in addition to base R4.",
      "New 'Quick Fix' mode automatically generates corrected JSON for common cardinality and type errors.",
    ],
  },
  {
    date: "Sep 12, 2026",
    version: "v2.3.0",
    type: "Compliance",
    typeColor: "bg-[#e8f5e9] text-[#2e7d32]",
    title: "WHO SMART Guidelines 2023 Library Integration",
    summary: "JWB CORE now automatically scans clinical decision logic against the full WHO SMART Guidelines 2023 library — including updated dosing formularies for 47 priority conditions and revised triage protocols for community health worker applications.",
    details: [
      "Full CQL (Clinical Quality Language) extraction from JavaScript, TypeScript, Python, and Java codebases.",
      "47 priority conditions from the WHO Essential Medicines List now validated against safe prescribing thresholds.",
      "New visual diff report showing your clinical logic against WHO reference implementations.",
      "IMCI (Integrated Management of Childhood Illness) protocol validation for paediatric applications.",
      "Mandatory check added for AF-HIT Level 3 and Level 4 certification — all existing certified apps re-evaluated.",
    ],
  },
  {
    date: "Aug 05, 2026",
    version: "v2.2.0",
    type: "Feature",
    typeColor: "bg-[#fff3e0] text-[#e65100]",
    title: "Automated App Store Evidence Packs — One-Click Generation",
    summary: "Passing app store health reviews just got dramatically easier. Evidence Packs are now generated automatically the moment your app achieves a full pass — no manual steps required.",
    details: [
      "PDF evidence bundle auto-generated on evaluation pass — available for download within 30 seconds.",
      "Apple App Store variant includes HealthKit justification narratives in the exact format required by App Review.",
      "Google Play variant includes Sensitive Permissions justification form pre-filled from your compliance scan data.",
      "HIPAA Business Associate Agreement (BAA) reference template included in every enterprise evidence pack.",
      "New 'Submission Tracker' dashboard feature to log and track your app store submission status.",
    ],
  },
  {
    date: "Jul 18, 2026",
    version: "v2.1.0",
    type: "Developer",
    typeColor: "bg-[#e3f2fd] text-[#1976d2]",
    title: "CI/CD GitHub Actions & GitLab CI Integration — Now in Beta",
    summary: "The JWB CORE GitHub Action is now available in public beta. Install it in any repository and every push automatically triggers a full compliance scan with inline PR annotations.",
    details: [
      "Install with a single YAML step — no additional infrastructure or service accounts required.",
      "PRs receive inline compliance annotations showing exactly which lines introduced a regression.",
      "Configurable pass/fail merge gate prevents non-compliant code from reaching your main branch.",
      "GitLab CI integration available via our official Docker runner image.",
      "Scan results cached intelligently — unchanged files are not re-scanned, keeping CI times under 60 seconds.",
    ],
  },
  {
    date: "Jun 03, 2026",
    version: "v2.0.0",
    type: "Platform",
    typeColor: "bg-[#f5f5f5] text-[#424242]",
    title: "JWB CORE 2.0 — Dashboard Redesign & AF-HIT Level 4 Certification",
    summary: "The biggest release in JWB CORE history. Version 2.0 ships with a completely redesigned dashboard, real-time evaluation streaming, and adds the new AF-HIT Level 4 certification tier for nationally recognised health applications.",
    details: [
      "Full dashboard redesign with real-time domain evaluation streaming via WebSocket.",
      "New AF-HIT Level 4 certification tier — the highest tier, recognised by health ministries in 14 African nations.",
      "Repository history view shows compliance score trends across every commit over 90 days.",
      "Multi-user team support — invite your engineering and clinical teams to a shared organisation workspace.",
      "API v2 launched with GraphQL support alongside the existing REST endpoints.",
    ],
  },
];

export function ChangelogPage({ onNavigate }: ChangelogPageProps) {
  const [showModal, setShowModal] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  return (
    <div className="min-h-screen bg-[color:var(--background)]" style={{ fontFamily: "var(--font-body)" }}>
      {/* Top Nav */}
      <div className="h-14 border-b border-[color:var(--border)] sticky top-0 bg-[color:var(--card)] backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-8 lg:px-16 h-full flex items-center gap-4">
          <button onClick={() => onNavigate("landing")} className="flex items-center gap-2 text-sm text-[color:var(--muted-foreground)] hover:text-[color:var(--jwb-heading)] transition-colors font-medium">
            <ChevronRight size={14} className="rotate-180" /> JWB CORE
          </button>
          <ChevronRight size={12} className="text-[color:var(--muted-foreground)]" />
          <span className="text-sm font-semibold text-[color:var(--jwb-heading)]">Latest Updates</span>
        </div>
      </div>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 pt-16 pb-14 border-b border-[color:var(--border)]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-5xl font-black text-[color:var(--jwb-heading)] tracking-tight mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Latest Updates
            </h1>
            <p className="text-lg text-[color:var(--muted-foreground)] max-w-xl leading-relaxed">
              Track every enhancement to the JWB CORE platform — new compliance standards, validation engine updates, and developer tooling.
            </p>
          </div>
          <button onClick={() => setShowModal(true)} className="inline-flex items-center gap-2 text-sm font-semibold text-[color:var(--jwb-heading)] border border-[color:var(--border)] px-4 py-2 rounded-xl hover:bg-[color:var(--card)] transition-colors whitespace-nowrap">
            Subscribe to updates <ArrowRight size={13} />
          </button>
        </div>
      </section>

      {/* Updates feed */}
      <section className="max-w-6xl mx-auto px-8 lg:px-16 py-16">
        <div className="relative">
          {/* Vertical timeline line */}
          <div className="absolute left-[7px] top-2 bottom-0 w-px bg-[color:var(--border)]" />

          <div className="flex flex-col gap-14">
            {updates.map((u, i) => (
              <div key={u.version} className="flex gap-8">
                {/* Timeline dot */}
                <div className="flex-shrink-0 w-4 h-4 rounded-full border-2 border-[color:var(--jwb-heading)] bg-[color:var(--card)] mt-1.5 relative z-10" />

                <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                    <span className="text-xs font-semibold text-[color:var(--muted-foreground)] font-mono">{u.date}</span>
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded ${u.typeColor}`}>{u.type}</span>
                    <span className="text-xs font-mono text-[color:var(--muted-foreground)]">{u.version}</span>
                  </div>

                  <h2 className="text-xl font-bold text-[color:var(--jwb-heading)] mb-3 leading-snug" style={{ fontFamily: "var(--font-display)" }}>
                    {u.title}
                  </h2>
                  <p className="text-[color:var(--muted-foreground)] text-sm leading-relaxed mb-5">{u.summary}</p>

                  <div className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-xl p-5">
                    <h4 className="text-xs font-bold text-[color:var(--muted-foreground)] uppercase tracking-widest mb-4">What's included</h4>
                    <ul className="space-y-2.5">
                      {u.details.map((d) => (
                        <li key={d} className="flex items-start gap-2.5 text-sm text-[color:var(--muted-foreground)]">
                          <span className="text-green-500 font-bold text-xs mt-0.5 flex-shrink-0">+</span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[200] bg-black/20 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setShowModal(false)} 
              className="absolute top-4 right-4 text-[#9e9e9e] hover:text-black transition-colors"
            >
              <X size={20} />
            </button>
            
            {!subscribed ? (
              <div className="p-8">
                <div className="w-12 h-12 bg-[#f5f5f5] rounded-full flex items-center justify-center mb-6">
                  <Mail size={24} className="text-[#111111]" />
                </div>
                <h3 className="text-2xl font-bold text-[#111111] mb-2" style={{ fontFamily: "var(--font-display)" }}>
                  Stay in the loop
                </h3>
                <p className="text-[#616161] text-sm leading-relaxed mb-6">
                  Get notified about new compliance features, standard updates, and JWB CORE releases. No spam, just the important stuff.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setLoading(true);
                    setError("");
                    try {
                      await api.post("/newsletter/subscribe", { email });
                      setSubscribed(true);
                    } catch (err: any) {
                      setError(err.message || "Failed to subscribe. Please try again.");
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="flex flex-col gap-4"
                >
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-[#424242] mb-1.5">Email address</label>
                    <input
                      type="email"
                      id="email"
                      required
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      className="w-full h-11 px-4 border border-[#eeeeee] rounded-xl focus:outline-none focus:border-black focus:shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-all disabled:opacity-50"
                    />
                  </div>
                  {error && (
                    <p className="text-xs text-red-600 font-medium">{error}</p>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 bg-black text-white font-medium rounded-xl hover:bg-[#222] transition-colors mt-2 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <>Subscribe to Newsletter <ArrowRight size={16} /></>}
                  </button>
                </form>
              </div>
            ) : (
              <div className="p-8 text-center flex flex-col items-center">
                <div className="w-12 h-12 bg-[#e8f5e9] rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 size={24} className="text-[#2e7d32]" />
                </div>
                <h3 className="text-2xl font-bold text-[#111111] mb-2" style={{ fontFamily: "var(--font-display)" }}>
                  You're all set!
                </h3>
                <p className="text-[#616161] text-sm leading-relaxed mb-8">
                  Thanks for subscribing. We've sent a welcome email to your inbox to confirm your subscription.
                </p>
                <button 
                  onClick={() => setShowModal(false)} 
                  className="w-full h-11 bg-[#f5f5f5] text-[#212121] font-medium rounded-xl hover:bg-[#eeeeee] transition-colors"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
