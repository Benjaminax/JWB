import { AlertTriangle, ArrowLeft, CheckCircle2 } from "lucide-react";

type Engine = {
  id: string;
  name: string;
  desc: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  score: number;
  status: string;
};

type SubmitReviewTabProps = {
  engines: Engine[];
  isDark: boolean;
  onNavigate: (tab: string) => void;
  onNavigateToEngine: (engineId: string) => void;
};

export function SubmitReviewTab({ engines, isDark, onNavigate, onNavigateToEngine }: SubmitReviewTabProps) {
  const isReady = engines.length > 0 && engines.every((engine) => engine.score >= 80 && engine.status === "pass");
  const failingEngines = engines.filter((engine) => engine.score < 80 || engine.status !== "pass");

  return (
    <div className="flex-1 p-8 overflow-y-auto animate-in fade-in duration-300">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => onNavigate('overview')} className="flex items-center gap-2 transition-colors mb-6 text-sm font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>
          <ArrowLeft size={16} /> Back to Overview
        </button>

        {engines.length === 0 ? (
          <div className="p-8 rounded-3xl border text-center" style={{ backgroundColor: isDark ? "#0a0a0a" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            <div className="w-12 h-12 rounded-xl border flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
              <AlertTriangle size={24} style={{ color: isDark ? "#d1d5db" : "#6b7280" }} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight mb-2" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>No Data Available</h1>
            <p className="leading-relaxed max-w-2xl mx-auto mb-6" style={{ color: isDark ? "#d1d5db" : "#4b5563" }}>
              Connect a repository and run a scan to check compliance status before submission.
            </p>
            <button
              onClick={() => onNavigate('overview')}
              className="px-6 py-3 font-bold rounded-xl shadow-lg transition-colors"
              style={{
                backgroundColor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff",
              }}
            >
              Go to Overview
            </button>
          </div>
        ) : isReady ? (
          <div className="p-8 rounded-3xl border mb-8 flex flex-col items-start gap-4" style={{ backgroundColor: isDark ? "rgba(16,185,129,0.1)" : "#ecfdf5", borderColor: isDark ? "rgba(16,185,129,0.2)" : "#a7f3d0" }}>
            <div className="flex items-start gap-5">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: isDark ? "rgba(16,185,129,0.2)" : "#d1fae5" }}>
                <CheckCircle2 size={24} className="text-emerald-500" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight mb-2" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>Static checks passing</h1>
                <p className="leading-relaxed max-w-2xl" style={{ color: isDark ? "#d1d5db" : "#4b5563" }}>
                  All configured source checks pass. This does not verify the app binary, store metadata, developer-account settings, or store approval readiness.
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm font-semibold" style={{ color: isDark ? "#fbbf24" : "#a16207" }}>
              A store publishing integration is not connected. No release has been submitted.
            </p>
          </div>
        ) : (
          <>
            <div className="p-8 rounded-3xl border mb-8" style={{ backgroundColor: isDark ? "rgba(239,68,68,0.1)" : "#fef2f2", borderColor: isDark ? "rgba(239,68,68,0.2)" : "#fecaca" }}>
              <div className="flex items-start gap-5">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: isDark ? "rgba(239,68,68,0.2)" : "#fee2e2" }}>
                  <AlertTriangle size={24} className="text-rose-500" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight mb-2" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>Submission Blocked</h1>
                  <p className="leading-relaxed max-w-2xl" style={{ color: isDark ? "#d1d5db" : "#4b5563" }}>
                    Your application cannot be submitted for compliance review at this time. Our automated engines have detected <span className="font-bold text-rose-500">{failingEngines.length} blocking engines</span>. These must be resolved before proceeding.
                  </p>
                </div>
              </div>
            </div>

            <h3 className="text-sm font-bold uppercase tracking-wider mb-4 border-b pb-2" style={{ color: isDark ? "#ffffff" : "#000000", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>Required Actions</h3>
            <div className="space-y-4">
              {failingEngines.map((engine) => (
                <div key={engine.id} className="p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ backgroundColor: isDark ? "#0a0a0a" : "#fef2f2", borderColor: isDark ? "rgba(239,68,68,0.3)" : "#fecaca" }}>
                  <div className="flex items-start gap-3">
                    <engine.icon size={18} className="text-rose-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-bold text-sm mb-1" style={{ color: isDark ? "#ffffff" : "#000000" }}>{engine.name} Failed</h4>
                      <p className="text-xs" style={{ color: isDark ? "#d1d5db" : "#4b5563" }}>{engine.desc}</p>
                    </div>
                  </div>
                  <button onClick={() => onNavigateToEngine(engine.id)} className="shrink-0 px-4 py-2 text-xs font-bold rounded-xl transition-colors" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#fee2e2", color: isDark ? "#ffffff" : "#dc2626" }}>
                    View Engine
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}