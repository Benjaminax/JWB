import AndroidIcon from '@mui/icons-material/Android';
import AppleIcon from '@mui/icons-material/Apple';
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronDown, ExternalLink, Play, RefreshCw, Scan } from 'lucide-react';
import type { ScanFileIssue } from './DashboardData';

type EngineDetailTabProps = Record<string, any>;

export function EngineDetailTab(props: EngineDetailTabProps) {
  const { AlertTriangle, AndroidIcon, AppleIcon, ArrowLeft, CheckCircle2, ChevronDown, ExternalLink, Play, RefreshCw, Scan, engineData, engineFileIssues, getEngineImprovementDetails, isDark, isScanning, modalContent, mobilePanels, navigateToIssueFile, runScan, scanFileIssues, scanHistory, selectedRepo, setActiveTab, setModalContent, setModalOpen, togglePanel } = props;
  if (!engineData) {
      return (
        <div className="flex-1 p-8 overflow-y-auto animate-in fade-in duration-300">
          <div className="max-w-5xl mx-auto">
            <h1 className="text-2xl font-bold mb-1 tracking-tight" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#111827" }}>Engine Not Found</h1>
            <p className="text-sm mb-8 max-w-2xl leading-relaxed" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>
              No engine data available. Please connect a repository and run a scan to populate engine data.
            </p>
            <button
              onClick={() => setActiveTab("overview")}
              className="px-4 py-2 text-sm font-bold rounded-xl flex items-center gap-2 transition-all shadow-sm"
              style={{
                backgroundColor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff",
              }}
            >
              <ArrowLeft size={14} /> Back to Overview
            </button>
          </div>
        </div>
      );
    }
  const scoreHistory = Array.isArray(engineData.history) && engineData.history.length > 0 ? engineData.history : [engineData.score ?? 0];
  const chartWidth = 380;
  const chartHeight = 110;
  const maxScore = Math.max(...scoreHistory);
  const minScore = Math.min(...scoreHistory);
  const range = maxScore - minScore || 1;
  const points = scoreHistory
      .map((value: any, index: number) => {
        // handle single-point history by centering the point to avoid division by zero
        const x = scoreHistory.length > 1 ? (index / (scoreHistory.length - 1)) * chartWidth : chartWidth / 2;
        const y = chartHeight - ((value - minScore) / range) * chartHeight;
        return `${x},${y}`;
      })
      .join(" ");
  const areaPath = `M0,${chartHeight} L${points.replace(/ /g, " L")} L${chartWidth},${chartHeight} Z`;
  const trendDelta = scoreHistory.length > 1 ? scoreHistory[scoreHistory.length - 1] - scoreHistory[scoreHistory.length - 2] : 0;
  const trendLabel = trendDelta > 0 ? `+${trendDelta}` : trendDelta < 0 ? `${trendDelta}` : "0";
  const trendText = trendDelta > 0 ? "Improving" : trendDelta < 0 ? "Declining" : "Stable";
  const improvementDetails = getEngineImprovementDetails(engineData.id, engineData.score);
  return (
      <div className="flex flex-col xl:flex-row h-full overflow-y-auto xl:overflow-hidden animate-in fade-in duration-300">
        <div className="flex-1 p-5 md:p-8 shrink-0 xl:shrink xl:overflow-y-auto">
          {/* Back */}
          <button
            onClick={() => setActiveTab("engines")}
            className="flex items-center gap-1.5 text-xs font-semibold transition-colors mb-6"
            style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}
          >
            â† Back to Engines
          </button>

          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div
                className={engineData.id === "appstore"
                  ? "flex items-center justify-center"
                  : "w-11 h-11 rounded-2xl flex items-center justify-center border"}
                style={engineData.id === "appstore"
                  ? undefined
                  : {
                    backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                    borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"
                  }}
              >
                {engineData.id === "appstore" ? (
                  <div className="flex items-center gap-1.5" aria-label="Apple App Store and Google Play">
                    <AppleIcon aria-label="Apple App Store" sx={{ fontSize: 21 }} />
                    <AndroidIcon aria-label="Google Play Store" sx={{ fontSize: 21 }} />
                  </div>
                ) : (
                  <engineData.icon size={20} style={{ color: isDark ? "rgba(255,255,255,0.7)" : "#374151" }} />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#111827" }}>{engineData.name}</h1>
                <p className="text-xs mt-0.5" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>App Store & Compliance review readiness</p>
              </div>
            </div>
            <button
              onClick={() => { setModalContent({ title: `Run ${engineData.name}`, action: `Starting a new run for ${engineData.name} on ${selectedRepo}...`, onConfirm: () => runScan(engineData.id) }); setModalOpen(true); }}
              className="px-4 py-2 text-sm font-semibold rounded-xl flex items-center gap-2 transition-colors border"
              style={{
                backgroundColor: isDark ? "#ffffff" : "#000000",
                borderColor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff"
              }}
            >
              {isScanning && modalContent?.title?.includes("Scanning") ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />} Run Scan
            </button>
          </div>

          {/* Score over time */}
          <div
            className="border rounded-2xl p-6 shadow-sm mb-5"
            style={{
              backgroundColor: isDark ? "#0a0a0c" : "#ffffff",
              borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
              backdropFilter: "blur(8px)",
              boxShadow: isDark ? "0 2px 12px rgba(255,255,255,0.05)" : "0 1px 3px 0 rgba(0,0,0,0.05)"
            }}
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-4">
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-widest mb-0.5" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>Score Over Time</h4>
                <div className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>
                  {trendText} <span className="font-normal" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>Â· {scoreHistory.length} checkpoints</span>
                </div>
              </div>
              <div className="text-3xl font-black" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#111827" }}>
                {engineData.score}<span className="text-lg font-light" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>/100</span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center">
              <div className="flex-1 w-full min-w-0">
                <div className="h-32 relative pt-2">
                  <svg width="100%" height="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none" className="overflow-visible">
                    <defs>
                      <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={isDark ? "#ffffff" : "#111827"} stopOpacity="0.8" />
                        <stop offset="100%" stopColor={isDark ? "#ffffff" : "#111827"} stopOpacity="0.1" />
                      </linearGradient>
                    </defs>

                    {/* Grid lines */}
                    {[0, 1, 2].map(i => (
                      <line key={i} x1="0" y1={i * (chartHeight / 2)} x2={chartWidth} y2={i * (chartHeight / 2)} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"} strokeWidth="1" strokeDasharray="4 4" />
                    ))}

                    {/* Bars */}
                    {scoreHistory.length > 0 ? scoreHistory.map((point: any, index: number) => {
                      const barWidth = (chartWidth / scoreHistory.length) * 0.4;
                      const spacing = (chartWidth / scoreHistory.length) * 0.6;
                      const x = index * (chartWidth / scoreHistory.length) + (spacing / 2);
                      const barHeight = (point / 100) * chartHeight;
                      const y = chartHeight - barHeight;

                      return (
                        <g key={index} className="group cursor-pointer">
                          <rect x={x - (spacing / 2)} y={0} width={barWidth + spacing} height={chartHeight} fill="transparent" />
                          <rect
                            x={x}
                            y={y}
                            width={barWidth}
                            height={barHeight}
                            fill="url(#barGrad)"
                            rx="4"
                            className="transition-all duration-300 group-hover:brightness-150 group-hover:scale-y-105 origin-bottom"
                          />
                          <circle
                            cx={x + (barWidth / 2)}
                            cy={y - 8}
                            r="4"
                            fill="#ffffff"
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                            style={{ filter: "drop-shadow(0 0 6px rgba(255,255,255,0.8))" }}
                          />
                        </g>
                      );
                    }) : (
                      <text x={chartWidth / 2} y={chartHeight / 2} textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="12">
                        No score history available
                      </text>
                    )}
                  </svg>
                </div>

                {/* X-Axis Labels */}
                {scoreHistory.length > 0 && (
                  <div className="flex items-center justify-between mt-3">
                    {scoreHistory.map((_: any, i: number) => (
                      <div key={i} className="text-[10px] text-neutral-300 font-bold uppercase tracking-wider text-center" style={{ width: `${100 / scoreHistory.length}%` }}>
                        {i === scoreHistory.length - 1 ? "Today" : `T-${scoreHistory.length - 1 - i}`}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-3 text-xs text-neutral-200">
                {scoreHistory.length > 0 ? (
                  <>
                    {scoreHistory.slice(-3).map((score: any, index: number) => (
                      <div key={index} className="flex items-center justify-between">
                        <span>{index === scoreHistory.length - 3 ? "2 days ago" : index === scoreHistory.length - 2 ? "Yesterday" : "Today"}</span>
                        <span className="font-semibold text-white">{score}</span>
                      </div>
                    ))}
                    <div className="rounded-2xl bg-white/5 p-3 text-[11px] text-neutral-200">
                      Most recent checkpoint shows the engine is {trendText.toLowerCase()} by {Math.abs(trendDelta)} points.
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl bg-white/5 p-3 text-[11px] text-neutral-200">
                    No score history available yet. Run scans to build history.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Issues Table */}
          {(() => {
            const engineFileIssues = scanFileIssues.filter((i: any) =>
              engineData.id === 'appstore' ? (i.engine === 'appstore' || i.engine === 'appStore' || i.engine === 'AppStore') :
                engineData.id === 'hipaa' ? (i.engine === 'hipaa' || i.engine === 'hipaaCompliance') :
                  i.engine === engineData.id
            );

            const errIssues = engineFileIssues.filter((i: any) => i.severity === 'error');
            const warnIssues = engineFileIssues.filter((i: any) => i.severity === 'warning');

            // Determine if an issue is a synthetic compliance finding (no real file location)
            const isSyntheticFinding = (issue: ScanFileIssue) =>
              issue.line === 0 || issue.path === 'hipaa-compliance' || issue.path.startsWith('appstore/');

            const renderIssueRow = (issue: ScanFileIssue, idx: number) => {
              const isSynthetic = isSyntheticFinding(issue);
              return (
                <div
                  key={idx}
                  className={`p-4 flex items-start gap-3 transition-colors ${isSynthetic ? '' : 'cursor-pointer group'}`}
                  style={{ backgroundColor: 'transparent' }}
                  onClick={isSynthetic ? undefined : () => navigateToIssueFile(issue.path, issue.line)}
                  onMouseEnter={isSynthetic ? undefined : e => (e.currentTarget.style.backgroundColor = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)')}
                  onMouseLeave={isSynthetic ? undefined : e => (e.currentTarget.style.backgroundColor = 'transparent')}
                  title={isSynthetic ? issue.message : `Click to open ${issue.path} in IDE`}
                >
                  <AlertTriangle size={16} className={issue.severity === 'error' ? 'text-rose-500 shrink-0 mt-0.5' : 'text-amber-500 shrink-0 mt-0.5'} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {isSynthetic ? (
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider"
                          style={{ backgroundColor: issue.severity === 'error' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)', color: issue.severity === 'error' ? '#ef4444' : '#f59e0b' }}
                        >
                          Compliance Finding
                        </span>
                      ) : (
                        <span className="text-xs font-semibold font-mono truncate group-hover:underline" style={{ color: isDark ? "#60a5fa" : "#2563eb" }}>{issue.path}:{issue.line}</span>
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${issue.severity === 'error' ? 'bg-rose-500/10 text-rose-400' : 'bg-amber-500/10 text-amber-400'}`}>
                        {issue.severity.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs mt-1 leading-relaxed" style={{ color: isDark ? "#cbd5e1" : "#4b5563" }}>{issue.message}</p>
                    {!isSynthetic && (
                      <ExternalLink size={12} className="shrink-0 mt-1 opacity-0 group-hover:opacity-60 transition-opacity inline-block ml-1" style={{ color: isDark ? "#60a5fa" : "#2563eb" }} />
                    )}
                  </div>
                </div>
              );
            };

            return (
              <div className="rounded-2xl overflow-hidden shadow-sm mb-5 border" style={{ backgroundColor: isDark ? "#090a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                  <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Issues Detected</h3>
                  <div className="flex gap-2">
                    {errIssues.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>
                        {errIssues.length} error{errIssues.length !== 1 ? 's' : ''}
                      </span>
                    )}
                    {warnIssues.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
                        {warnIssues.length} warning{warnIssues.length !== 1 ? 's' : ''}
                      </span>
                    )}
                    {engineFileIssues.length === 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ backgroundColor: 'rgba(16,185,129,0.12)', color: '#10b981' }}>All clear</span>
                    )}
                  </div>
                </div>
                {engineFileIssues.length === 0 ? (
                  <div className="p-8 text-center">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6" }}>
                      <CheckCircle2 size={20} style={{ color: "#10b981" }} />
                    </div>
                    <p className="text-xs" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>No issues detected for this engine</p>
                    <p className="text-[10px] mt-1" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Engine passed all static code compliance rules</p>
                  </div>
                ) : (
                  <div className="divide-y" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                    {/* Errors first */}
                    {errIssues.length > 0 && (
                      <>
                        <div className="px-4 py-2" style={{ backgroundColor: isDark ? 'rgba(239,68,68,0.05)' : 'rgba(239,68,68,0.04)' }}>
                          <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#ef4444' }}>
                            {errIssues.length} Blocking Error{errIssues.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        {errIssues.map((issue: any, idx: number) => renderIssueRow(issue, idx))}
                      </>
                    )}
                    {/* Warnings next */}
                    {warnIssues.length > 0 && (
                      <>
                        <div className="px-4 py-2" style={{ backgroundColor: isDark ? 'rgba(245,158,11,0.05)' : 'rgba(245,158,11,0.04)' }}>
                          <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#f59e0b' }}>
                            {warnIssues.length} Advisory Warning{warnIssues.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        {warnIssues.map((issue: any, idx: number) => renderIssueRow(issue, errIssues.length + idx))}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Improvement Guidance */}
          <div className="rounded-2xl p-5 mb-5 shadow-sm" style={{ backgroundColor: isDark ? "#090a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            <h3 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>What this engine lacks</h3>
            <p className="text-sm leading-relaxed mb-4" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{improvementDetails.lacks}</p>
            <h3 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>How to improve the score</h3>
            <p className="text-sm leading-relaxed" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{improvementDetails.improve}</p>
          </div>

          {/* History Table */}
          <h3 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Scan History</h3>
          <div className="rounded-2xl overflow-hidden shadow-sm" style={{ backgroundColor: isDark ? "#090a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            {scanHistory.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                  <RefreshCw size={20} style={{ color: isDark ? "#e5e7eb" : "#9ca3af" }} />
                </div>
                <p className="text-xs" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>No scan history available</p>
                <p className="text-[10px] mt-1" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Run scans to build history</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                    {["Date", "Source", "Score", "Issues", ""].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {scanHistory.map((row: any, i: number) => (
                    <tr key={i} className="border-t hover:transition-colors last:border-0 hover:bg-white/5" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                      <td className="px-5 py-3 text-xs font-medium" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>{row.date}</td>
                      <td className="px-5 py-3 text-xs" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>{row.source}</td>
                      <td className="px-5 py-3 text-xs font-bold" style={{ color: isDark ? "#ffffff" : "#000000" }}>{row.score}</td>
                      <td className="px-5 py-3 text-xs" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>{row.issues} {row.issues === 1 ? "issue" : "issues"}</td>
                      <td className="px-5 py-3 text-right text-xs font-semibold">
                        <button
                          onClick={() => { setModalContent({ title: "View Scan Results", action: `Loading historical scan results for ${row.date}...`, onConfirm: () => setActiveTab("tasks") }); setModalOpen(true); }}
                          className="hover:underline cursor-pointer"
                          style={{ color: "#3b82f6" }}
                        >
                          View â†’
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="w-full xl:w-72 border-t xl:border-t-0 xl:border-l flex flex-col shrink-0 xl:overflow-hidden" style={{ backgroundColor: isDark ? "#070709" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
          <button onClick={() => togglePanel('engine')} className="w-full px-6 py-4 flex items-center justify-between border-b transition-colors focus:outline-none xl:cursor-default" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? "#ffffff" : "#000000" }}>Engine Details</span>
            <ChevronDown size={16} className={`transition-transform xl:hidden ${mobilePanels['engine'] !== false ? 'rotate-180' : ''}`} style={{ color: isDark ? "#ffffff" : "#000000" }} />
          </button>
          <div className={`flex-col gap-8 p-7 xl:flex xl:overflow-y-auto ${mobilePanels['engine'] !== false ? 'flex' : 'hidden'}`} style={{ backgroundColor: isDark ? "#070709" : "#f9fafb" }}>
            <div>
              <div className="flex items-end gap-1 mb-1">
                <span className="text-5xl font-black" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>{engineData.score}</span>
                <span className="pb-2 text-xl font-light" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>/ 100</span>
              </div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: engineData.status === 'pass' ? '#10b981' : '#fb8c00' }} />
                <span className="text-xs font-bold" style={{ color: engineData.status === 'pass' ? '#10b981' : '#fb8c00' }}>
                  {engineData.status === 'pass' ? 'Static checks pass' : 'Action Required'}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                <div className="h-full rounded-full" style={{ width: `${engineData.score}%`, background: engineData.status === 'pass' ? '#10b981' : '#fb8c00' }} />
              </div>
            </div>

            {(() => {
              const engineFileIssues = scanFileIssues.filter((i: any) =>
                engineData.id === 'appstore' ? (i.engine === 'appstore' || i.engine === 'appStore' || i.engine === 'AppStore') :
                  engineData.id === 'hipaa' ? (i.engine === 'hipaa' || i.engine === 'hipaaCompliance') :
                    i.engine === engineData.id
              );
              const errCount = engineFileIssues.filter((i: any) => i.severity === 'error').length;
              const warnCount = engineFileIssues.filter((i: any) => i.severity === 'warning').length;

              return (
                <>
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-wider mb-4" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Issues by Severity</h4>
                    <div className="space-y-3">
                      {[
                        { label: "Critical / Error", color: "#e53935", count: errCount },
                        { label: "Warning / Advisory", color: "#fb8c00", count: warnCount },
                      ].map((s, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>
                            <div className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                            {s.label}
                          </div>
                          <span className="text-xs font-bold" style={{ color: s.count > 0 ? (isDark ? "#ffffff" : "#000000") : (isDark ? "#9ca3af" : "#9ca3af") }}>{s.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 pt-6 border-t" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                    <h4 className="text-[10px] font-bold uppercase tracking-wider" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>Meta</h4>
                    {[
                      { label: "Last scan", value: scanHistory.length > 0 ? "Just now" : "Never" },
                      { label: "Rejection risk", value: engineData.score >= 80 ? "Low" : engineData.score >= 60 ? "Medium" : "High" },
                      { label: "Total issues", value: String(engineFileIssues.length) },
                      { label: "Platform", value: "App Store + Play" },
                      { label: "Engine version", value: "v2.4.1" },
                    ].map((m, i) => (
                      <div key={i} className="flex justify-between items-center text-xs">
                        <span style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>{m.label}</span>
                        <span className="font-semibold" style={{ color: isDark ? "#ffffff" : "#000000" }}>{m.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </div>
    );
}
