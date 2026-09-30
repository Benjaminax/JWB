import { Activity, ArrowLeft, Cpu, Save } from "lucide-react";

type EngineBuilderTabProps = {
  isDark: boolean;
  selectedRepo: string;
  engineName: string;
  onEngineNameChange: (value: string) => void;
  onNavigate: (tab: string) => void;
  onSaveEngine: () => void;
  onShowToast: (message: string) => void;
};

export function EngineBuilderTab({
  isDark,
  selectedRepo,
  engineName,
  onEngineNameChange,
  onNavigate,
  onSaveEngine,
  onShowToast,
}: EngineBuilderTabProps) {
  return (
    <div
      className="flex-1 flex flex-col h-full animate-in fade-in duration-300"
      style={{
        backgroundColor: isDark ? "#070709" : "#ffffff",
        color: isDark ? "#f5f5f5" : "#111827"
      }}
    >
      <div
        className="px-8 py-6 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)" }}
      >
        <div>
          <button onClick={() => onNavigate('engines')} className="flex items-center gap-2 transition-colors mb-2 text-xs font-semibold" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>
            <ArrowLeft size={14} /> Back to Engines
          </button>
          <h1 className="text-2xl font-bold tracking-tight" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>Custom Engine Builder</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onShowToast("Rule execution is not implemented; no test was run.")} className="px-4 py-2 text-xs font-bold rounded-xl transition-colors" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}>Test Run unavailable</button>
          <button
            onClick={onSaveEngine}
            className="px-4 py-2 text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-2"
            style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
          >
            <Save size={14} /> Save unavailable
          </button>
        </div>
      </div>
      <div className="flex-1 flex overflow-hidden">
        <div className="w-1/3 border-r p-6 overflow-y-auto custom-scrollbar" style={{ backgroundColor: isDark ? "#0a0a0a" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.05)" : "#e5e7eb" }}>
          <h3 className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>Configuration</h3>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold mb-1.5 block" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>Engine Name</label>
              <input id="input-engine-name" name="engineName" type="text" value={engineName} onChange={(event) => onEngineNameChange(event.target.value)} placeholder="e.g. NDPR Privacy Check" className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500" style={{ backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }} />
            </div>
            <div>
              <label className="text-xs font-semibold mb-1.5 block" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>Base Image / Template</label>
              <select id="select-engine-template" name="engineTemplate" className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500 appearance-none" style={{ backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}>
                <option>Privacy Engine (Standard)</option>
                <option>FHIR Validation (R4)</option>
                <option>Blank Canvas</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold mb-1.5 block" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>Target Repository</label>
              <input id="input-engine-repo" name="targetRepository" type="text" value={selectedRepo} readOnly className="w-full rounded-xl px-3 py-2 text-sm cursor-not-allowed" style={{ backgroundColor: isDark ? "#0a0a0c" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.05)" : "#e5e7eb", color: isDark ? "#9ca3af" : "#6b7280" }} />
            </div>
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider mb-4 mt-8" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>Rule Modules</h3>
          <div className="space-y-2">
            {['Data Residency Checks', 'PHI Masking Verification', 'Consent Log Audit'].map((rule, index) => (
              <div key={index} className="flex items-center gap-3 p-3 rounded-xl border cursor-move" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                <Activity size={14} style={{ color: isDark ? "#60a5fa" : "#3b82f6" }} />
                <span className="text-xs font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{rule}</span>
              </div>
            ))}
            <button onClick={() => onShowToast("Rule-module persistence is not implemented; no module was added.")} className="w-full py-3 border border-dashed rounded-xl text-xs font-semibold transition-colors" style={{ borderColor: isDark ? "rgba(255,255,255,0.2)" : "#d1d5db", color: isDark ? "#e5e7eb" : "#6b7280", backgroundColor: "transparent" }}>
              Rule library unavailable
            </button>
          </div>
        </div>
        <div className="flex-1 p-6 overflow-y-auto flex items-center justify-center" style={{ backgroundColor: isDark ? "#0a0a0c" : "#ffffff" }}>
          <div className="text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
              <Cpu size={24} style={{ color: isDark ? "#9ca3af" : "#6b7280" }} />
            </div>
            <h4 className="font-bold mb-2" style={{ color: isDark ? "#ffffff" : "#000000" }}>Visual Workflow Canvas</h4>
            <p className="text-xs max-w-sm mx-auto" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Drag and drop rule modules here to compose your custom compliance evaluation engine.</p>
          </div>
        </div>
      </div>
    </div>
  );
}