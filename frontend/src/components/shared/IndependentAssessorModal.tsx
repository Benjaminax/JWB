import React, { useState, useEffect } from "react";
import { X, CheckCircle2, AlertTriangle, ShieldCheck, Scale, Award, FileText, Send } from "lucide-react";
import { Button, Toast } from "../ui";
import { api } from "../../lib/api";

interface CriterionReviewState {
  criterionId: string;
  domain: string;
  name?: string;
  automatedScore: number;
  assessorScore: number | null;
  status: "agreed" | "adjusted" | "flagged";
  notes: string;
}

interface IndependentAssessorModalProps {
  isOpen: boolean;
  onClose: () => void;
  evaluationId?: string | null;
  scanData?: any;
  isDark?: boolean;
}

const DEFAULT_CRITERIA = [
  { id: "D1.1", domain: "D1", name: "FHIR R4 Base Resource Compliance" },
  { id: "D1.2", domain: "D1", name: "FHIR RESTful API Endpoints" },
  { id: "D1.3", domain: "D1", name: "FHIR Terminology Binding" },
  { id: "D1.4", domain: "D1", name: "SMART on FHIR Authorization" },
  { id: "D1.5", domain: "D1", name: "Bulk FHIR Export" },
  { id: "D2.1", domain: "D2", name: "Clinical Decision Support Rules (CQL)" },
  { id: "D2.2", domain: "D2", name: "L2/L3 Guideline Representation" },
  { id: "D2.3", domain: "D2", name: "Offline Capability & Sync" },
  { id: "D2.4", domain: "D2", name: "Adaptive Questionnaires (SDC)" },
  { id: "D3.1", domain: "D3", name: "OpenHIE Architecture Alignment" },
  { id: "D3.2", domain: "D3", name: "National Health ID Integration" },
  { id: "D3.3", domain: "D3", name: "Facility Registry Integration" },
  { id: "D4.1", domain: "D4", name: "Data Encryption & Transport Security" },
  { id: "D4.2", domain: "D4", name: "Access Control / RBAC Middleware" },
  { id: "D4.3", domain: "D4", name: "Structured Audit Logging (ATNA)" },
  { id: "D4.4", domain: "D4", name: "Patient Consent & Data Rights" },
  { id: "D4.5", domain: "D4", name: "Vulnerability Disclosure Policy" },
  { id: "D5.1", domain: "D5", name: "Resource-Constrained Optimization" },
  { id: "D5.2", domain: "D5", name: "USSD / SMS Fallback Support" },
  { id: "D5.3", domain: "D5", name: "Local & Container Deployment" },
  { id: "D5.4", domain: "D5", name: "CHW Workflow & Task Support" },
  { id: "D5.5", domain: "D5", name: "Country-Specific Health Regulation" },
];

export const IndependentAssessorModal: React.FC<IndependentAssessorModalProps> = ({
  isOpen,
  onClose,
  evaluationId,
  scanData,
  isDark = true,
}) => {
  const [reviews, setReviews] = useState<CriterionReviewState[]>([]);
  const [organization, setOrganization] = useState("Independent Health IT Review Board");
  const [assessorRole, setAssessorRole] = useState("Senior Health Informatics Auditor");
  const [executiveSummary, setExecutiveSummary] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"criteria" | "benchmark">("criteria");

  // Initialize review criteria (blinded: assessorScore starts null until submitted)
  useEffect(() => {
    if (!isOpen) return;
    setHasSubmitted(false);

    // Build automated score map from scanData (kept hidden until submission)
    const autoScoreMap: Record<string, number> = {};
    if (scanData?.engines) {
      Object.values(scanData.engines).forEach((eng: any) => {
        if (Array.isArray(eng?.criteria)) {
          eng.criteria.forEach((c: any) => {
            if (c?.id) autoScoreMap[c.id] = Number(c.score ?? 0);
          });
        }
      });
    }

    const initialCriteria: CriterionReviewState[] = DEFAULT_CRITERIA.map((crit) => {
      const autoScore = autoScoreMap[crit.id] ?? 0;
      return {
        criterionId: crit.id,
        domain: crit.domain,
        name: crit.name,
        automatedScore: autoScore,
        assessorScore: null,
        status: "agreed",
        notes: "",
      };
    });

    setReviews(initialCriteria);

    // Fetch existing review from backend only if already submitted by this assessor
    if (evaluationId) {
      api.get<{ reviews: any[] }>(`/api/reviews/evaluation/${evaluationId}`)
        .then((res) => {
          if (res?.reviews && res.reviews.length > 0) {
            const existing = res.reviews[0];
            const isFinal = existing.status === "submitted" || existing.status === "verified";
            if (isFinal) setHasSubmitted(true);
            if (existing.organization) setOrganization(existing.organization);
            if (existing.assessorRole) setAssessorRole(existing.assessorRole);
            if (existing.executiveSummary) setExecutiveSummary(existing.executiveSummary);
            if (existing.recommendations) setRecommendations(existing.recommendations);
            if (Array.isArray(existing.criterionReviews)) {
              setReviews((prev) =>
                prev.map((item) => {
                  const match = existing.criterionReviews.find((r: any) => r.criterionId === item.criterionId);
                  if (match) {
                    return {
                      ...item,
                      assessorScore: match.assessorScore ?? null,
                      status: match.status ?? (match.assessorScore === item.automatedScore ? "agreed" : "adjusted"),
                      notes: match.notes || "",
                    };
                  }
                  return item;
                })
              );
            }
          }
        })
        .catch(() => {
          // Non-blocking if review not found or user is not logged in
        });
    }
  }, [isOpen, evaluationId, scanData]);

  if (!isOpen) return null;

  // Calculate live metrics (comparison metrics only revealed after submission)
  const scoredReviews = reviews.filter((r) => r.assessorScore !== null);
  const totalCriteria = scoredReviews.length || 1;
  const matchingCount = scoredReviews.filter((r) => r.assessorScore === r.automatedScore).length;
  const agreementRate = scoredReviews.length > 0 ? Math.round((matchingCount / totalCriteria) * 100) : 0;
  const totalAutoScore = reviews.reduce((sum, r) => sum + r.automatedScore, 0);
  const totalAssessorScore = scoredReviews.reduce((sum, r) => sum + (r.assessorScore ?? 0), 0);
  const scoreDelta = totalAssessorScore - totalAutoScore;

  const handleScoreChange = (criterionId: string, newScore: number) => {
    setReviews((prev) =>
      prev.map((r) => {
        if (r.criterionId !== criterionId) return r;
        const isAgreed = newScore === r.automatedScore;
        return {
          ...r,
          assessorScore: newScore,
          status: isAgreed ? "agreed" : r.status === "flagged" ? "flagged" : "adjusted",
        };
      })
    );
  };

  const handleStatusChange = (criterionId: string, newStatus: "agreed" | "adjusted" | "flagged") => {
    setReviews((prev) =>
      prev.map((r) => (r.criterionId === criterionId ? { ...r, status: newStatus } : r))
    );
  };

  const handleNotesChange = (criterionId: string, notes: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.criterionId === criterionId ? { ...r, notes } : r))
    );
  };

  const handleSubmit = async (status: "submitted" | "verified" = "submitted") => {
    if (!evaluationId) {
      setToastMessage("Evaluation ID not available to persist to backend.");
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    if (scoredReviews.length < reviews.length) {
      setToastMessage(`Please score all ${reviews.length} criteria before submitting (${scoredReviews.length}/${reviews.length} scored).`);
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post(`/api/reviews/${evaluationId}`, {
        organization,
        assessorRole,
        executiveSummary,
        recommendations,
        status,
        criterionReviews: reviews,
      });

      setHasSubmitted(true);
      setToastMessage(`Independent assessment successfully ${status === "verified" ? "verified" : "submitted"}!`);
      setTimeout(() => {
        setToastMessage(null);
      }, 2000);
    } catch (err: any) {
      setToastMessage(err.message || "Failed to submit review. Ensure you are logged in with assessor or admin privileges.");
      setTimeout(() => setToastMessage(null), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50">
          <Toast message={toastMessage} type="info" onClose={() => setToastMessage(null)} />
        </div>
      )}

      <div
        className={`relative w-full max-w-5xl max-h-[90vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? "bg-[#0c0c0e] border-white/10 text-white"
            : "bg-white border-gray-200 text-gray-900"
        }`}
      >
        {/* Modal Header */}
        <div className={`p-6 border-b flex items-center justify-between ${isDark ? "border-white/10" : "border-gray-200"}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Scale size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">Independent Assessor Audit & Review</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  SPEC Reference Model
                </span>
              </div>
              <p className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                Objective secondary verification matrix matching Stallings SPEC CPU2017 benchmark principles
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors ${
              isDark ? "hover:bg-white/10 text-gray-400" : "hover:bg-gray-100 text-gray-500"
            }`}
          >
            <X size={18} />
          </button>
        </div>

        {/* Metrics Banner */}
        <div
          className={`grid grid-cols-2 md:grid-cols-4 gap-4 p-5 border-b text-center ${
            isDark ? "bg-white/[0.02] border-white/10" : "bg-gray-50 border-gray-200"
          }`}
        >
          <div className="flex flex-col items-center">
            <span className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>Inter-Rater Agreement</span>
            <div className="flex items-center gap-1.5 mt-1">
              <span className={`text-2xl font-black ${hasSubmitted ? (agreementRate >= 80 ? "text-emerald-400" : "text-amber-400") : "text-gray-400"}`}>
                {hasSubmitted ? `${agreementRate}%` : "Blinded"}
              </span>
              {hasSubmitted && <ShieldCheck size={16} className={agreementRate >= 80 ? "text-emerald-400" : "text-amber-400"} />}
            </div>
            <span className="text-[11px] text-gray-400 mt-0.5">
              {hasSubmitted ? `${matchingCount} / ${totalCriteria} criteria matched` : "Revealed after submission"}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>Automated Baseline (AST)</span>
            <span className="text-2xl font-black text-blue-400 mt-1">{hasSubmitted ? `${totalAutoScore} / 44` : "Hidden"}</span>
            <span className="text-[11px] text-gray-400 mt-0.5">{hasSubmitted ? "Deterministic rule score" : "Blinded until submitted"}</span>
          </div>

          <div className="flex flex-col items-center">
            <span className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>Independent Assessor Score</span>
            <span className="text-2xl font-black text-purple-400 mt-1">{totalAssessorScore} / 44</span>
            <span className="text-[11px] text-gray-400 mt-0.5">{scoredReviews.length} / {reviews.length} criteria scored</span>
          </div>

          <div className="flex flex-col items-center">
            <span className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>Score Variance Delta</span>
            <span className={`text-2xl font-black mt-1 ${!hasSubmitted ? "text-gray-400" : scoreDelta === 0 ? "text-emerald-400" : scoreDelta > 0 ? "text-blue-400" : "text-amber-400"}`}>
              {hasSubmitted ? `${scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta} pts` : "Hidden"}
            </span>
            <span className="text-[11px] text-gray-400 mt-0.5">
              {!hasSubmitted ? "Blinded until submitted" : scoreDelta === 0 ? "Perfect alignment" : `${Math.abs(scoreDelta)} pts deviation`}
            </span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className={`flex border-b px-6 ${isDark ? "border-white/10" : "border-gray-200"}`}>
          <button
            onClick={() => setActiveTab("criteria")}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "criteria"
                ? "border-emerald-500 text-emerald-400"
                : isDark ? "border-transparent text-gray-400 hover:text-white" : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <CheckCircle2 size={14} /> Criterion-by-Criterion Evaluation ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab("benchmark")}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "benchmark"
                ? "border-emerald-500 text-emerald-400"
                : isDark ? "border-transparent text-gray-400 hover:text-white" : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <Award size={14} /> Audit Metadata & SPEC Methodology
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeTab === "criteria" ? (
            <div className="space-y-3">
              {reviews.map((item) => {
                const isAgreed = item.assessorScore === item.automatedScore;
                return (
                  <div
                    key={item.criterionId}
                    className={`p-4 rounded-xl border transition-all ${
                      isDark
                        ? isAgreed
                          ? "bg-white/[0.02] border-white/5 hover:border-white/10"
                          : "bg-amber-500/[0.03] border-amber-500/20"
                        : isAgreed
                          ? "bg-gray-50 border-gray-200"
                          : "bg-amber-50/50 border-amber-200"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 font-semibold">
                            {item.criterionId}
                          </span>
                          <span className="font-medium text-sm">{item.name || item.criterionId}</span>
                        </div>
                      </div>

                      {/* Scores & Controls */}
                      <div className="flex items-center gap-4 flex-wrap">
                        {hasSubmitted && (
                          <div className="flex items-center gap-2">
                            <span className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>AST Auto:</span>
                            <span className="font-mono font-bold text-blue-400 px-2 py-0.5 rounded bg-blue-500/10">
                              {item.automatedScore} pts
                            </span>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <span className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>Assessor:</span>
                          <div className="flex rounded-lg overflow-hidden border border-white/10">
                            {[0, 1, 2].map((score) => (
                              <button
                                key={score}
                                type="button"
                                onClick={() => handleScoreChange(item.criterionId, score)}
                                className={`px-2.5 py-1 text-xs font-mono font-bold transition-colors ${
                                  item.assessorScore === score
                                    ? "bg-purple-600 text-white"
                                    : isDark
                                      ? "bg-white/5 text-gray-300 hover:bg-white/10"
                                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                              >
                                {score}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Status badge (shown only after submission to preserve blinding) */}
                        {hasSubmitted && (
                          <div className="flex items-center gap-1">
                            {isAgreed ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                <CheckCircle2 size={12} /> Agreed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                <AlertTriangle size={12} /> Adjusted
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Assessor note input */}
                    {((hasSubmitted && !isAgreed) || item.notes) && (
                      <div className="mt-3 pt-3 border-t border-white/5 flex flex-col gap-1.5">
                        <label className={`text-[11px] ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                          Assessor Justification & Evidence Note:
                        </label>
                        <input
                          type="text"
                          value={item.notes}
                          onChange={(e) => handleNotesChange(item.criterionId, e.target.value)}
                          placeholder="State reason for score adjustment or specific code reference..."
                          className={`text-xs px-3 py-1.5 rounded-lg border focus:outline-none focus:border-purple-500 transition-colors ${
                            isDark ? "bg-black/30 border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                          }`}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Organization & Auditor info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`text-xs font-semibold block mb-1.5 ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                    Auditing Organization
                  </label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border focus:outline-none focus:border-purple-500 ${
                      isDark ? "bg-black/30 border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                    }`}
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1.5 ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                    Assessor Role & Designation
                  </label>
                  <input
                    type="text"
                    value={assessorRole}
                    onChange={(e) => setAssessorRole(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border focus:outline-none focus:border-purple-500 ${
                      isDark ? "bg-black/30 border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                    }`}
                  />
                </div>
              </div>

              {/* Executive Summary */}
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                  Executive Assessment Summary
                </label>
                <textarea
                  rows={3}
                  value={executiveSummary}
                  onChange={(e) => setExecutiveSummary(e.target.value)}
                  placeholder="Provide qualitative audit synthesis of the digital health codebase..."
                  className={`w-full text-xs p-3 rounded-lg border focus:outline-none focus:border-purple-500 ${
                    isDark ? "bg-black/30 border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                  }`}
                />
              </div>

              {/* Recommendations */}
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                  Assessor Remediation Recommendations
                </label>
                <textarea
                  rows={3}
                  value={recommendations}
                  onChange={(e) => setRecommendations(e.target.value)}
                  placeholder="Specific actions required prior to clinical deployment or national health ID integration..."
                  className={`w-full text-xs p-3 rounded-lg border focus:outline-none focus:border-purple-500 ${
                    isDark ? "bg-black/30 border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                  }`}
                />
              </div>

              {/* Theoretical alignment card */}
              <div className={`p-4 rounded-xl border ${isDark ? "bg-purple-950/20 border-purple-500/20" : "bg-purple-50 border-purple-200"}`}>
                <h4 className="text-xs font-bold text-purple-400 mb-1 flex items-center gap-1.5">
                  <FileText size={14} /> SPEC CPU2017 Academic Alignment (Stallings Sec. 2.6/2.7)
                </h4>
                <p className={`text-xs leading-relaxed ${isDark ? "text-gray-300" : "text-gray-600"}`}>
                  In computer architecture, the Standard Performance Evaluation Corporation (SPEC) established standardized benchmark programs and strict base metrics to eliminate vendor-reported bias. JWB Core applies this exact dual-layer methodology to health applications: Layer 1 provides deterministic AST base metrics, and Layer 2 provides independent assessor audits to verify findings and calculate inter-rater agreement rates objectively.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={`p-4 border-t flex items-center justify-between gap-4 ${isDark ? "border-white/10 bg-black/40" : "border-gray-200 bg-gray-50"}`}>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>{hasSubmitted ? "Agreement:" : "Progress:"}</span>
            <span className="font-bold text-emerald-400">
              {hasSubmitted ? `${agreementRate}%` : `${scoredReviews.length}/${reviews.length} scored`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleSubmit("submitted")}
              disabled={isSubmitting}
              className="flex items-center gap-1.5"
            >
              <Send size={14} /> Submit Audit Review
            </Button>
            <Button
              variant="primary"
              onClick={() => handleSubmit("verified")}
              disabled={isSubmitting}
              className="bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5"
            >
              <CheckCircle2 size={14} /> Verify & Approve
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IndependentAssessorModal;
