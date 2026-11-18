import AndroidIcon from '@mui/icons-material/Android';
import AppleIcon from '@mui/icons-material/Apple';
import { ArrowLeft, ArrowRight, Cpu, Plus } from 'lucide-react';

type EnginesTabProps = Record<string, any>;

export function EnginesTab(props: EnginesTabProps) {
  const { AndroidIcon, AppleIcon, ArrowLeft, ArrowRight, Cpu, Plus, engines, isDark, navigateToEngine, setActiveTab, setModalContent, setModalOpen } = props;
  return (
    <div className="flex-1 p-8 overflow-y-auto animate-in fade-in duration-300">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-1 tracking-tight" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#111827" }}>Evaluation Engines</h1>
        <p className="text-sm mb-8 max-w-2xl leading-relaxed" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>
          Reusable logic definitions for JWB CORE. Built-in engines ship with the platform â€” compose custom variants with project-specific guidance.
        </p>

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>Built-in Engines</h2>
          <span className="text-xs" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>Read-only Â· Customize to create a variant</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          {engines.length === 0 ? (
            <div
              className="col-span-full rounded-2xl p-8 border text-center"
              style={{
                backgroundColor: isDark ? "#0a0a0c" : "#ffffff",
                borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                boxShadow: isDark ? "0 2px 12px rgba(255,255,255,0.05)" : "0 1px 3px 0 rgba(0,0,0,0.05)"
              }}
            >
              <div
                className="w-12 h-12 rounded-xl border flex items-center justify-center mx-auto mb-4"
                style={{
                  backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                  borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"
                }}
              >
                <Cpu size={24} style={{ color: isDark ? "#e5e7eb" : "#4b5563" }} />
              </div>
              <h3 className="text-sm font-semibold mb-2" style={{ color: isDark ? "#ffffff" : "#111827" }}>No engines available</h3>
              <p className="text-xs mb-4" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>Connect a repository and run a scan to populate engine data.</p>
              <button
                onClick={() => setActiveTab("overview")}
                className="px-4 py-2 text-sm font-bold rounded-xl flex items-center gap-2 transition-all shadow-sm mx-auto"
                style={{
                  backgroundColor: isDark ? "#ffffff" : "#000000",
                  color: isDark ? "#000000" : "#ffffff",
                }}
              >
                <ArrowLeft size={14} /> Go to Overview
              </button>
            </div>
          ) : (
            engines.map((engine: any) => (
              <div
                key={engine.id}
                onClick={() => navigateToEngine(engine.id)}
                className="border rounded-2xl p-5 transition-all flex flex-col group cursor-pointer relative overflow-hidden"
                style={{
                  backgroundColor: isDark ? "#0a0a0c" : "#ffffff",
                  borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                  boxShadow: isDark ? "0 2px 12px rgba(255,255,255,0.05)" : "0 1px 3px 0 rgba(0,0,0,0.05)"
                }}
              >
                <div
                  className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                  style={{ background: `radial-gradient(circle at top right, ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.03)"}, transparent 70%)` }}
                />
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className={engine.id === 'appstore' || engine.id === 'appStore' || engine.name === 'App Store Readiness'
                      ? "flex items-center justify-center"
                      : "w-9 h-9 rounded-xl flex items-center justify-center"}
                    style={engine.id === 'appstore' || engine.id === 'appStore' || engine.name === 'App Store Readiness'
                      ? undefined
                      : { backgroundColor: isDark ? "#111827" : "#f3f4f6" }}
                  >
                    {engine.id === 'appstore' || engine.id === 'appStore' || engine.name === 'App Store Readiness' ? (
                      <div className="flex items-center gap-1">
                        <AppleIcon aria-label="Apple App Store" sx={{ fontSize: 17 }} />
                        <AndroidIcon aria-label="Google Play Store" sx={{ fontSize: 17 }} />
                      </div>
                    ) : (
                      <engine.icon size={17} style={{ color: isDark ? "#ffffff" : "#111827" }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm" style={{ color: isDark ? "#ffffff" : "#111827" }}>{engine.name}</h3>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <div
                        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: engine.status === 'pass' && engine.issueCount === 0 ? '#10b981' : '#f59e0b' }}
                      />
                      <span className="text-[10px] font-semibold" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>{engine.score}/100</span>
                      {engine.issueCount > 0 && (
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)', color: isDark ? '#d1d5db' : '#4b5563' }}
                        >
                          {engine.issueCount} issue{engine.issueCount !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <p className="text-xs leading-relaxed flex-1 mb-4" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>{engine.desc}</p>
                <div className="flex items-center justify-between text-xs font-semibold border-t pt-3 mt-auto" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}>
                  <span className="flex items-center gap-1" style={{ color: isDark ? "rgba(255,255,255,0.75)" : "#374151" }}>Use in task <ArrowRight size={12} /></span>
                  <button
                    onClick={(e) => { e.stopPropagation(); setModalContent({ title: "Customize Engine", action: "This will open the Engine Builder to customize this engine's rules.", onConfirm: () => setActiveTab("engine-builder") }); setModalOpen(true); }}
                    className="transition-colors cursor-pointer"
                    style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}
                  >
                    Customize
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>Custom Engines</h2>
          <span className="text-xs" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>Your variants Â· Full control</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            className="col-span-full rounded-2xl p-8 border-dashed border text-center"
            style={{
              backgroundColor: isDark ? "#0a0a0c" : "#ffffff",
              borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
              boxShadow: isDark ? "none" : "0 1px 3px 0 rgba(0,0,0,0.05)"
            }}
          >
            <div
              className="w-12 h-12 rounded-xl border flex items-center justify-center mx-auto mb-4"
              style={{
                backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"
              }}
            >
              <Plus size={24} style={{ color: isDark ? "#e5e7eb" : "#4b5563" }} />
            </div>
            <h3 className="text-sm font-semibold mb-2" style={{ color: isDark ? "#ffffff" : "#111827" }}>No custom engines yet</h3>
            <p className="text-xs mb-4 max-w-md mx-auto" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>Create custom engines to tailor compliance checks to your specific requirements and regulations.</p>
            <button
              onClick={() => setActiveTab('engine-builder')}
              className="px-4 py-2 text-sm font-bold rounded-xl flex items-center gap-2 transition-all shadow-sm mx-auto"
              style={{
                backgroundColor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff",
              }}
            >
              <Plus size={14} /> Create Custom Engine
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
