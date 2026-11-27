import { useEffect, useState } from "react";
import { ChevronLeft, Download, Copy, Share2, UploadCloud, ChevronDown, ChevronUp, CheckCircle2, AlertTriangle, Sun, Moon, Scale, Sparkles, X } from "lucide-react";
import { Button, Card, ProgressBar, Toast, CircularProgress } from "../components/ui";
import { AnimatedScoreReveal } from "../components/shared/AnimatedScoreReveal";
import { ComplianceRadar } from "../components/shared/ComplianceRadar";
import { DiffRemediation } from "../components/shared/DiffRemediation";
import { IndependentAssessorModal } from "../components/shared/IndependentAssessorModal";
import { AiChatPanel } from "../components/ai/AiChatPanel";
import { api } from "../lib/api";
import appleStoreLogo from "../assets/logo/apple-store.png";
import playStoreLogo from "../assets/logo/play-store.png";

interface ResultsPageProps {
  onNavigate: (page: string) => void;
  scanData?: {
    overallScore?: number;
    evaluationId?: string | null;
    certificationLevel?: string;
    totalIssues?: number;
    evaluationTime?: string;
    completedAt?: string;
    engines?: Record<string, {
      score?: number;
      status?: string;
      criteria?: Array<{ id?: string; score?: number; justification?: string }>;
    }>;
    hipaaCompliance?: {
      score?: number;
      status?: string;
      findings?: {
        passed: string[];
        failed: string[];
        warnings: string[];
      };
    };
    appStoreReadiness?: {
      platformReadiness?: {
        apple: 'ready' | 'advisory' | 'blocking';
        google: 'ready' | 'advisory' | 'blocking';
      };
      gapAnalysis?: {
        blocking: Array<{
          checkId: string;
          checkName: string;
          platform: string;
          severity: string;
          policy: string;
          effectiveDate: string;
          remediation: string;
        }>;
        advisory: Array<{
          checkId: string;
          checkName: string;
          platform: string;
          severity: string;
          policy: string;
          effectiveDate: string;
          remediation: string;
        }>;
        unverifiable: Array<{
          checkId: string;
          checkName: string;
          platform: string;
          severity: string;
          policy: string;
          effectiveDate: string;
          remediation: string;
          staticAnalysisLimitation?: string;
        }>;
      };
    };
    repoName?: string;
    fileIssues?: Array<{ file?: string; path?: string; line: number; message: string; severity: string }>;
    [key: string]: any;
  };
}

const CRITERION_LABELS: Record<string, string> = {
  // D1: Interoperability & FHIR
  'D1.1': 'FHIR R4 Base Resource Compliance',
  'D1.2': 'FHIR RESTful API Endpoints',
  'D1.3': 'FHIR Terminology Binding',
  'D1.4': 'SMART on FHIR Authorization',
  'D1.5': 'Bulk FHIR Export',
  // D2: WHO SMART Guidelines
  'D2.1': 'Clinical Decision Support Rules',
  'D2.2': 'L2/L3 Guideline Representation',
  'D2.3': 'Offline Capability & Sync',
  'D2.4': 'Adaptive Questionnaires (SDC)',
  // D3: Shared Services
  'D3.1': 'OpenHIE Architecture Alignment',
  'D3.2': 'National Health ID Integration',
  'D3.3': 'Facility Registry Integration',
  // D4: Security & Privacy
  'D4.1': 'Data Encryption',
  'D4.2': 'RBAC',
  'D4.3': 'Audit Logging (IHE ATNA)',
  'D4.4': 'Patient Consent Management',
  'D4.5': 'Vulnerability Disclosure Policy',
  // D5: Africa Operational Readiness
  'D5.1': 'Low-Bandwidth Optimization',
  'D5.2': 'USSD/SMS Fallback',
  'D5.3': 'Local Deployment Support',
  'D5.4': 'CHW Workflows',
  'D5.5': 'Country-Specific Regulatory Compliance',
};

function normalizeResultDomains(scanData?: ResultsPageProps['scanData']): Array<{ name: string; score: number; max: number; criteria: Array<{ label: string; score: string; pass: boolean }> }> {
  const engineMap: Record<string, { name: string; max: number }> = {
    d1: { name: 'D1: Interoperability & FHIR', max: 10 },
    d2: { name: 'D2: WHO SMART Guidelines', max: 8 },
    d3: { name: 'D3: Shared Services', max: 6 },
    d4: { name: 'D4: Security & Privacy', max: 10 },
    d5: { name: 'D5: Africa Operational Readiness', max: 10 },
  };

  if (!scanData?.engines) {
    return [];
  }

  // Filter out 'appstore' and 'governance' engines from domain scores (appstore is non-scored evidence pack, governance is now part of D5)
  const scoredEngines = Object.entries(scanData.engines).filter(([engineId]) => 
    engineId !== 'appstore' && engineId !== 'governance'
  );

  return scoredEngines.map(([engineId, engine]) => {
    const criteria = Array.isArray(engine.criteria) ? engine.criteria : [];
    let score: number;
    if (!criteria.length) {
      // No per-criterion data available — fall back to engine-level percentage if present
      score = Math.round((engine.score ?? 0));
    } else {
      const total = criteria.length;
      const passes = criteria.filter((criterion) => (criterion.score ?? 0) >= 2).length;
      score = Math.round((passes / total) * 100);
    }

    return {
      name: engineMap[engineId]?.name || engineId,
      score,
      max: 100,
      criteria: criteria.map((criterion, index) => ({
        label: CRITERION_LABELS[criterion.id || ''] || criterion.id || `Criterion ${index + 1}`,
        score: `${Math.max(0, Number(criterion.score ?? 0))}/2`,
        pass: (criterion.score ?? 0) >= 2,
      })),
    };
  });
}

export function ResultsPage({ onNavigate, scanData }: ResultsPageProps) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set([0]));
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" } | null>(null);
  const [lightMode, setLightMode] = useState(true);
  const [isAssessorModalOpen, setIsAssessorModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [fhirJson, setFhirJson] = useState<string | null>(null);
  const isDark = !lightMode;
  const domains = normalizeResultDomains(scanData);
  const evaluationId = scanData?.evaluationId;

  useEffect(() => {
    if (!evaluationId) {
      setFhirJson(null);
      return;
    }
    let cancelled = false;
    api.get(`/evaluations/${encodeURIComponent(evaluationId)}/fhir`)
      .then((response) => {
        if (!cancelled) setFhirJson(JSON.stringify(response, null, 2));
      })
      .catch(() => {
        if (!cancelled) setFhirJson(null);
      });
    return () => {
      cancelled = true;
    };
  }, [evaluationId]);

  const downloadReport = async () => {
    if (!evaluationId) {
      showToast('A completed, saved evaluation is required before downloading a report.', 'info');
      return;
    }
    try {
      const blob = await api.getBlob(`/github/pdf/${encodeURIComponent(evaluationId)}`);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `JWB_CORE_Report_${evaluationId}.pdf`;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
      showToast('PDF analysis report downloaded.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not download the evaluation report.', 'info');
    }
  };

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Current results link copied.', 'info');
    } catch {
      showToast('Could not access the clipboard.', 'info');
    }
  };

  const toggleDomain = (i: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  const showToast = (message: string, type: "success" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const accentHeadingColor = isDark ? "#ffffff" : "#212121";

  return (
    <div
      className={`${isDark ? 'dark' : ''} min-h-screen w-full`}
      style={{
        background: isDark ? "#050505" : "#ffffff",
        color: isDark ? "#e6e6e6" : "#212121",
      }}
    >
      <style>{`
        /* Dark mode overrides for hardcoded light arbitrary classes */
        .dark .text-\\[\\#000000\\] { color: #ffffff !important; }
        .dark .text-\\[\\#212121\\] { color: #ffffff !important; }
        .dark .text-\\[\\#757575\\] { color: #9ca3af !important; }
        .dark .text-\\[\\#424242\\] { color: #e6e6e6 !important; }
        .dark .text-\\[\\#616161\\] { color: #d1d5db !important; }
        .dark .text-\\[\\#9e9e9e\\] { color: #9ca3af !important; }
        .dark .text-black { color: #ffffff !important; }
        .dark .text-white { color: #0a0a0a !important; }

        .dark .bg-\\[\\#fafafa\\],
        .dark .bg-\\[\\#f5f5f5\\] { background-color: #0f0f0f !important; color: #e6e6e6 !important; }
        .dark .bg-white { background-color: #0a0a0a !important; color: #e6e6e6 !important; }
        .dark .bg-\\[\\#fef2f2\\] { background-color: rgba(239,68,68,0.15) !important; }

        .dark .border-\\[\\#eeeeee\\] { border-color: #151515 !important; }
        .dark .border-black { border-color: #ffffff !important; }

        .dark .hover\\:bg-\\[\\#f5f5f5\\]:hover,
        .dark .hover\\:bg-\\[\\#fafafa\\]:hover { background-color: #141414 !important; }
        .dark .hover\\:text-\\[\\#212121\\]:hover { color: #ffffff !important; }
        .dark .hover\\:text-black:hover { color: #ffffff !important; }

        .dark pre,
        .dark code,
        .dark input,
        .dark textarea,
        .dark select {
          background-color: #0f0f0f !important;
          color: #e6e6e6 !important;
          border-color: #151515 !important;
        }
      `}</style>

      <div className="p-6 lg:p-8 flex flex-col gap-6">
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}

        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => onNavigate("dashboard")} className="pl-0">
            <ChevronLeft size={16} /> Back to Dashboard
          </Button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAssessorModalOpen(true)}
              className="h-8 px-3 rounded-lg border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Independent Assessor Audit & SPEC Benchmark Review"
            >
              <Scale size={13} />
              <span>Assessor Audit</span>
            </button>
            <button
              onClick={() => setIsAiModalOpen(true)}
              className="h-8 px-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Ask AI Assistant for remediation grounded in scan data and stats"
            >
              <Sparkles size={13} />
              <span>AI Remediation</span>
            </button>
            <button
              onClick={() => setLightMode(m => !m)}
              className="w-8 h-8 rounded-lg border border-[#eeeeee] flex items-center justify-center hover:bg-[#f5f5f5] transition-colors"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun size={14} strokeWidth={1.5} className="text-[#616161]" /> : <Moon size={14} strokeWidth={1.5} className="text-[#616161]" />}
            </button>
            <span className="text-xs text-[#9e9e9e]">Evaluation ID: {evaluationId || 'Not available'}</span>
          </div>
        </div>

        {/* Certification banner — Animated Score Reveal */}
        <Card>
          {typeof scanData?.overallScore === 'number' ? (
            <AnimatedScoreReveal
              score={Math.max(0, Math.min(100, scanData.overallScore))}
              certificationLevel={scanData.certificationLevel ?? 'unrated'}
              isDark={isDark}
              totalFindings={scanData.totalIssues}
            />
          ) : <p className="text-sm text-[#757575]">No completed evaluation data is available.</p>}
        </Card>

        {/* Compliance Radar Chart */}
        <Card>
          {domains.length > 0 ? <ComplianceRadar domains={domains} isDark={isDark} /> : <p className="text-sm text-[#757575]">Domain results are unavailable until a completed evaluation is loaded.</p>}
        </Card>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "AF-HIT SCORE", value: typeof scanData?.overallScore === 'number' ? `${Math.round(scanData.overallScore * 44 / 100)}/44 pts (${scanData.overallScore}%)` : 'Not available' },
            { label: "Evaluation Time", value: scanData?.evaluationTime || "Not recorded" },
            { label: "Completed", value: scanData?.completedAt || "Not recorded" },
          ].map((m) => (
            <Card key={m.label} className="text-center py-5">
              <p className="text-2xl" style={{ fontFamily: "var(--font-display)", fontWeight: 600, color: accentHeadingColor }}>{m.value}</p>
              <p className="text-xs text-[#757575] mt-1">{m.label}</p>
            </Card>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" disabled={!evaluationId} onClick={() => void downloadReport()}>
            <Download size={14} /> Download PDF Report
          </Button>
          <Button variant="secondary" disabled={!fhirJson} onClick={() => { if (fhirJson) void navigator.clipboard.writeText(fhirJson); }}>
            <Copy size={14} /> Copy FHIR Response
          </Button>
          <Button variant="ghost" onClick={() => void copyShareLink()}>
            <Share2 size={14} /> Share Results
          </Button>
          <Button variant="ghost" disabled title="No registry submission integration is connected.">
            <UploadCloud size={14} /> Registry unavailable
          </Button>
        </div>

        {/* Domain scores */}
        <div>
          <h3 className="text-[#212121] mb-4">Domain Scores</h3>
          <div className="flex flex-col gap-4">
            {domains.map((domain, i) => {
              const pct = Math.round((domain.score / domain.max) * 100);
              const open = expanded.has(i);
              return (
                <div key={i} className="cursor-pointer" onClick={() => toggleDomain(i)}>
                  <Card>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-[#212121]">{domain.name}</h4>
                      <div className="flex items-center gap-4">
                        <span className="text-lg" style={{ fontFamily: "var(--font-display)", fontWeight: 600, color: accentHeadingColor }}>
                          {domain.score}/{domain.max}
                        </span>
                        <span className="text-sm text-[#757575]">{pct}%</span>
                        {open ? <ChevronUp size={16} className="text-[#9e9e9e]" /> : <ChevronDown size={16} className="text-[#9e9e9e]" />}
                      </div>
                    </div>
                  <ProgressBar value={pct} />
                  {open && (
                    <div className="mt-4 flex flex-col gap-3 border-t border-[#eeeeee] pt-4">
                      {domain.criteria.map((c, ci) => (
                        <div key={ci}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {c.pass
                                ? <CheckCircle2 size={14} strokeWidth={1.5} className="text-[#10b981]" />
                                : <AlertTriangle size={14} strokeWidth={1.5} className="text-[#f59e0b]" />}
                              <span className="text-sm text-[#424242]">{c.label}</span>
                            </div>
                            <span className="text-xs text-[#757575]">{c.score}</span>
                          </div>
                          {!c.pass && (
                            <DiffRemediation
                              criterionLabel={c.label}
                              isDark={isDark}
                              language="typescript"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  </Card>
                </div>
              );
            })}
          </div>
        </div>

        {/* App Store Compliance Evidence Pack — Readiness Gaps (Non-Scored) */}
        <Card>
          <h3 className="text-[#212121] mb-2">App Store Compliance Evidence Pack — Readiness Gaps</h3>
          <p className="text-sm text-[#757575] mb-5">Non-scored evidence — Google Play Apple App Store submission readiness assessment</p>
          
          {scanData?.appStoreReadiness?.platformReadiness && (
            <div className="flex gap-4 mb-5">
              <div className="flex-1 flex items-center gap-2 bg-[#f9fafb] p-3 rounded-lg border border-[#eee]">
                <img src={appleStoreLogo} alt="Apple App Store" className="w-6 h-6 object-contain shrink-0" />
                <div>
                  <span className="text-xs text-[#757575] block font-medium">Apple App Store</span>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${
                    scanData.appStoreReadiness.platformReadiness.apple === 'ready' ? 'bg-[#10b981] text-white' :
                    scanData.appStoreReadiness.platformReadiness.apple === 'advisory' ? 'bg-[#f59e0b] text-white' :
                    'bg-[#ef4444] text-white'
                  }`}>
                    {scanData.appStoreReadiness.platformReadiness.apple.toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="flex-1 flex items-center gap-2 bg-[#f9fafb] p-3 rounded-lg border border-[#eee]">
                <img src={playStoreLogo} alt="Google Play Store" className="w-6 h-6 object-contain shrink-0" />
                <div>
                  <span className="text-xs text-[#757575] block font-medium">Google Play Store</span>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${
                    scanData.appStoreReadiness.platformReadiness.google === 'ready' ? 'bg-[#10b981] text-white' :
                    scanData.appStoreReadiness.platformReadiness.google === 'advisory' ? 'bg-[#f59e0b] text-white' :
                    'bg-[#ef4444] text-white'
                  }`}>
                    {scanData.appStoreReadiness.platformReadiness.google.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Blocking Issues */}
          {scanData?.appStoreReadiness?.gapAnalysis?.blocking && scanData.appStoreReadiness.gapAnalysis.blocking.length > 0 && (
            <div className="mb-6">
              <h4 className="text-[#ef4444] mb-3 font-medium">BLOCKING ISSUES</h4>
              <div className="flex flex-col gap-3">
                {scanData.appStoreReadiness.gapAnalysis.blocking.map((gap, idx) => (
                  <div key={idx} className="border-l-2 border-[#ef4444] pl-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-[#ef4444]">{gap.platform} - {gap.checkId}</span>
                      <span className="text-xs text-[#757575]">{gap.effectiveDate}</span>
                    </div>
                    <p className="text-sm text-[#212121] mb-1">{gap.checkName}</p>
                    <p className="text-xs text-[#616161] mb-2">{gap.policy}</p>
                    <p className="text-xs text-[#424242] bg-[#f5f5f5] p-2 rounded">{gap.remediation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Advisory Issues */}
          {scanData?.appStoreReadiness?.gapAnalysis?.advisory && scanData.appStoreReadiness.gapAnalysis.advisory.length > 0 && (
            <div className="mb-6">
              <h4 className="text-[#f59e0b] mb-3 font-medium">ADVISORY ISSUES</h4>
              <div className="flex flex-col gap-3">
                {scanData.appStoreReadiness.gapAnalysis.advisory.map((gap, idx) => (
                  <div key={idx} className="border-l-2 border-[#f59e0b] pl-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-[#f59e0b]">{gap.platform} - {gap.checkId}</span>
                      <span className="text-xs text-[#757575]">{gap.effectiveDate}</span>
                    </div>
                    <p className="text-sm text-[#212121] mb-1">{gap.checkName}</p>
                    <p className="text-xs text-[#616161] mb-2">{gap.policy}</p>
                    <p className="text-xs text-[#424242] bg-[#f5f5f5] p-2 rounded">{gap.remediation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Unverifiable Issues */}
          {scanData?.appStoreReadiness?.gapAnalysis?.unverifiable && scanData.appStoreReadiness.gapAnalysis.unverifiable.length > 0 && (
            <div className="mb-5">
              <h4 className="text-[#757575] mb-3 font-medium">UNVERIFIABLE VIA STATIC ANALYSIS</h4>
              <div className="flex flex-col gap-3">
                {scanData.appStoreReadiness.gapAnalysis.unverifiable.map((gap, idx) => (
                  <div key={idx} className="border-l-2 border-[#9e9e9e] pl-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-[#757575]">{gap.platform} - {gap.checkId}</span>
                      <span className="text-xs text-[#757575]">{gap.effectiveDate}</span>
                    </div>
                    <p className="text-sm text-[#212121] mb-1">{gap.checkName}</p>
                    <p className="text-xs text-[#616161] mb-2">{gap.policy}</p>
                    <p className="text-xs text-[#424242] bg-[#f5f5f5] p-2 rounded">{gap.remediation}</p>
                    {gap.staticAnalysisLimitation && (
                      <p className="text-xs text-[#ef4444] bg-[#fef2f2] p-2 rounded mt-2">{gap.staticAnalysisLimitation}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Static Analysis Scope Boundary Disclosure */}
          <div className="bg-[#f5f5f5] p-4 rounded mb-5">
            <h4 className="text-[#616161] mb-2 text-sm font-medium">Static Analysis Scope Boundaries</h4>
            <p className="text-xs text-[#757575] font-semibold mb-1">
              Static readiness indicator, not certification.
            </p>
            <p className="text-xs text-[#757575]">
              This scanner performs static repository analysis. Some requirements cannot be verified through source code inspection alone:
            </p>
            <ul className="list-disc list-inside text-xs text-[#757575] mt-2 space-y-1">
              <li>Google Play Organization Account status (developer account setting, not source code)</li>
              <li>Regulatory approval documentation (submission artifact, may exist outside repository)</li>
              <li>Apple App Store Connect regional targeting (platform-specific metadata)</li>
              <li>Runtime configuration and environment variables</li>
            </ul>
            <p className="text-xs text-[#757575] mt-2">
              Items marked as "Unverifiable" require manual verification in the respective developer console before submission.
            </p>
          </div>

          <div className="border-t border-[#eeeeee] mt-5 pt-5">
            <Button variant="secondary" fullWidth onClick={() => showToast("Gap analysis exported!")}>
              <Download size={14} /> Export Gap Analysis
            </Button>
          </div>
        </Card>

        {/* HIPAA Compliance Assessment — Informational (Non-Scored) */}
        <Card>
          <h3 className="text-[#212121] mb-2">HIPAA Compliance Assessment — Informational</h3>
          <p className="text-sm text-[#757575] mb-5">Not part of AF-HIT SCORE — standalone HIPAA Security Rule assessment</p>
          
          {scanData?.hipaaCompliance && (
            <>
              <div className="flex items-center gap-4 mb-5">
                <CircularProgress value={Math.max(0, Math.min(100, scanData.hipaaCompliance.score ?? 85))} label="HIPAA" />
                <div>
                  <h4 className="text-[#212121] font-medium">{scanData.hipaaCompliance.status === 'pass' ? 'INDICATORS PRESENT' : scanData.hipaaCompliance.status === 'fail' ? 'GAPS DETECTED' : 'PARTIAL INDICATORS'}</h4>
                  <p className="text-sm text-[#757575]">{scanData.hipaaCompliance.score ?? 0}% Score</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-5">
                <div className="text-center py-3 bg-[#10b981] bg-opacity-10 rounded">
                  <p className="text-2xl font-semibold text-[#10b981]">{scanData.hipaaCompliance.findings?.passed?.length || 0}</p>
                  <p className="text-xs text-[#757575]">Passed</p>
                </div>
                <div className="text-center py-3 bg-[#ef4444] bg-opacity-10 rounded">
                  <p className="text-2xl font-semibold text-[#ef4444]">{scanData.hipaaCompliance.findings?.failed?.length || 0}</p>
                  <p className="text-xs text-[#757575]">Failed</p>
                </div>
                <div className="text-center py-3 bg-[#f59e0b] bg-opacity-10 rounded">
                  <p className="text-2xl font-semibold text-[#f59e0b]">{scanData.hipaaCompliance.findings?.warnings?.length || 0}</p>
                  <p className="text-xs text-[#757575]">Warnings</p>
                </div>
              </div>

              {scanData.hipaaCompliance.findings?.failed && scanData.hipaaCompliance.findings.failed.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-[#ef4444] mb-2 text-sm font-medium">Failed Checks (Blocking)</h4>
                  <ul className="list-disc list-inside text-sm text-[#212121] space-y-1">
                    {scanData.hipaaCompliance.findings.failed.map((fail, idx) => (
                      <li key={idx}>{fail}</li>
                    ))}
                  </ul>
                </div>
              )}

              {scanData.hipaaCompliance.findings?.warnings && scanData.hipaaCompliance.findings.warnings.length > 0 && (
                <div>
                  <h4 className="text-[#f59e0b] mb-2 text-sm font-medium">Advisory Checks</h4>
                  <ul className="list-disc list-inside text-sm text-[#212121] space-y-1">
                    {scanData.hipaaCompliance.findings.warnings.map((warn, idx) => (
                      <li key={idx}>{warn}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </Card>

        {/* FHIR Output */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[#212121]">FHIR QuestionnaireResponse</h3>
            <Button variant="ghost" disabled={!fhirJson} onClick={() => { if (fhirJson) void navigator.clipboard.writeText(fhirJson); }}>
              <Copy size={14} /> Copy JSON
            </Button>
          </div>
          {fhirJson
            ? <pre className="bg-[#f5f5f5] rounded-lg p-4 text-xs text-[#424242] overflow-x-auto leading-5 font-mono">{fhirJson}</pre>
            : <p className="text-sm text-[#757575]">No FHIR QuestionnaireResponse is available for this evaluation.</p>}
        </Card>

        {/* Independent Assessor Audit & Benchmark Modal */}
        <IndependentAssessorModal
          isOpen={isAssessorModalOpen}
          onClose={() => setIsAssessorModalOpen(false)}
          evaluationId={evaluationId}
          scanData={scanData}
          isDark={isDark}
        />

        {/* AI Scan Remediation & Stats Assistant Modal */}
        {isAiModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className={`relative w-full max-w-4xl h-[85vh] rounded-2xl flex flex-col overflow-hidden shadow-2xl border ${isDark ? 'bg-[#121212] border-white/10' : 'bg-white border-neutral-200'}`}>
              <div className={`flex items-center justify-between px-6 py-4 border-b ${isDark ? 'border-white/10 bg-[#1a1a1a]' : 'border-neutral-200 bg-neutral-50'}`}>
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-emerald-500" />
                  <h3 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}>AI Compliance & Remediation Assistant</h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${isDark ? 'bg-white/10 text-neutral-300' : 'bg-neutral-200 text-neutral-700'}`}>
                    Grounded on Scan #{evaluationId ? evaluationId.slice(0, 8) : 'Current'}
                  </span>
                </div>
                <button
                  onClick={() => setIsAiModalOpen(false)}
                  className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-white/10 text-neutral-400' : 'hover:bg-neutral-200 text-neutral-600'}`}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                <AiChatPanel
                  compact={false}
                  className="h-full border-none"
                  placeholder="Ask about your scan results, domain scores, HIPAA findings, or how to fix issues..."
                  initialContext={`The user is analyzing scan results for evaluation ${evaluationId || 'active'}. Overall score: ${scanData?.overallScore ?? 'N/A'}/100. Certification: ${scanData?.certificationLevel ?? 'unrated'}. Provide precise, code-level guidance grounded strictly in the scan findings and stats.`}
                  repoName={evaluationId || 'evaluation-scan'}
                  repoContext={scanData}
                  issues={(scanData?.fileIssues || []).map((i: any) => ({
                    file: i.file || i.path || 'unknown',
                    line: i.line,
                    message: i.message,
                    severity: i.severity,
                  }))}
                  quickActions={[
                    { label: 'Explain deductions', prompt: 'Explain the main deductions in my scan scores and which criteria failed.' },
                    { label: 'Fix HIPAA gaps', prompt: 'What code or architecture changes are required to pass all failed HIPAA checks?' },
                    { label: 'FHIR compliance', prompt: 'How can I improve my D1 FHIR R4 compliance and terminology bindings?' },
                    { label: 'Remediation plan', prompt: 'Give me a prioritized, step-by-step remediation plan to reach Gold certification.' },
                  ]}
                  lightMode={lightMode}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
