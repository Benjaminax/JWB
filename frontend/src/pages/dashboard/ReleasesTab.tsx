import { CheckCircle2, ChevronRight, Download, Plus, RefreshCw, Rocket, Shield, TrendingUp } from 'lucide-react';

type ReleasesTabProps = Record<string, any>;

export function ReleasesTab(props: ReleasesTabProps) {
  const { isDark, releases, setActiveTab, showToast } = props;
  const prodRelease = releases.find((r: any) => r.target === "Production");
  const stagingRelease = releases.find((r: any) => r.target === "Staging");
  const devRelease = releases.find((r: any) => r.target === "Development");
  const envCards = [
      {
        label: "Production",
        release: prodRelease,
        icon: CheckCircle2,
        iconColor: prodRelease ? "text-emerald-400" : "text-neutral-500",
        ringColor: prodRelease ? "border-emerald-500/20 bg-emerald-500/5" : "border-white/10",
        statusColor: (s: string) => s === 'Deployed' ? 'text-emerald-400' : s === 'Blocked' ? 'text-rose-400' : 'text-amber-400',
      },
      {
        label: "Staging",
        release: stagingRelease,
        icon: Shield,
        iconColor: stagingRelease ? "text-blue-400" : "text-neutral-500",
        ringColor: stagingRelease ? "border-blue-500/20 bg-blue-500/5" : "border-white/10",
        statusColor: (s: string) => s === 'Deployed' ? 'text-emerald-400' : s === 'Blocked' ? 'text-rose-400' : 'text-amber-400',
      },
      {
        label: "Development",
        release: devRelease,
        icon: RefreshCw,
        iconColor: devRelease ? "text-violet-400" : "text-neutral-500",
        ringColor: devRelease ? "border-violet-500/20 bg-violet-500/5" : "border-white/10",
        statusColor: (s: string) => s === 'Deployed' ? 'text-emerald-400' : s === 'Blocked' ? 'text-rose-400' : 'text-amber-400',
      },
    ];
  return (
      <div className="flex-1 p-6 md:p-8 overflow-y-auto animate-in fade-in duration-300 custom-scrollbar">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Releases</h1>
            <p className={`text-sm mt-1 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>Track deployment status and compliance validation across environments</p>
            <p className={`text-xs mt-2 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>Live deployment history is unavailable until a deployment provider is connected.</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('submit-review')}
              className={`px-4 py-2 border text-sm font-medium rounded-xl flex items-center gap-2 transition-colors ${isDark ? 'bg-white/5 border-white/10 text-white hover:bg-white/10' : 'bg-gray-100 border-gray-200 text-gray-900 hover:bg-gray-200'}`}
            >
              <Rocket size={15} /> Submit for Review
            </button>
            <button
              type="button"
              disabled
              title="Connect a deployment provider before creating a release."
              className="px-4 py-2 text-sm font-bold rounded-xl flex items-center gap-2 opacity-50 cursor-not-allowed"
              style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
            >
              <Plus size={15} /> Provider not connected
            </button>
          </div>
        </div>

        {/* Environment cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 max-w-5xl">
          {envCards.map(({ label, release, icon: EnvIcon, iconColor, ringColor, statusColor }) => (
            <div key={label} className={`p-5 rounded-3xl border ${isDark ? 'bg-neutral-950' : 'bg-white border-gray-200'} ${ringColor}`}>
              <div className="flex items-center justify-between mb-4">
                <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>{label}</span>
                <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'} ${iconColor}`}>
                  <EnvIcon size={15} />
                </div>
              </div>
              <div className={`text-2xl font-black mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{release?.version || '\u2014'}</div>
              {release ? (
                <>
                  <div className={`text-xs font-bold mb-3 ${statusColor(release.status)}`}>{release.status}</div>
                  <div className={`w-full h-1 rounded-full overflow-hidden mb-1 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                    <div className={`h-full rounded-full ${isDark ? 'bg-white/30' : 'bg-gray-400'}`} style={{ width: `${release.score}%` }} />
                  </div>
                  <div className={`flex justify-between text-[10px] ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>
                    <span>Readiness</span>
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{release.score}%</span>
                  </div>
                </>
              ) : (
                <p className={`text-xs mt-1 ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>No deployment yet</p>
              )}
            </div>
          ))}
        </div>

        {/* Compliance trend banner */}
        {releases.length > 0 && (
          <div className={`max-w-5xl mb-8 p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center gap-4 ${isDark ? 'border-white/10 bg-neutral-950' : 'border-gray-200 bg-white'}`}>
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
              <TrendingUp size={18} className="text-emerald-400" />
            </div>
            <div className="flex-1">
              <p className={`text-sm font-bold mb-0.5 ${isDark ? 'text-white' : 'text-gray-900'}`}>Compliance trend</p>
              <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>Average readiness score across all deployments: <span className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{Math.round(releases.reduce((acc: number, r: any) => acc + r.score, 0) / releases.length)}%</span></p>
            </div>
            <div className="flex items-center gap-4">
              {(['Deployed', 'Pending Review', 'Blocked'] as const).map((status) => (
                <div key={status} className="text-center">
                  <div className={`text-base font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{releases.filter((r: any) => r.status === status).length}</div>
                  <div className={`text-[9px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{status}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Deployment history */}
        <div className="max-w-5xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white">Deployment History</h3>
            <span className="text-xs text-neutral-500">{releases.length} total</span>
          </div>
          <div className="space-y-3">
            {releases.length === 0 ? (
              <div className={`text-center py-16 border rounded-2xl ${isDark ? 'border-white/10 bg-neutral-950' : 'border-gray-200 bg-white'}`}>
                <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                  <Rocket size={26} className={isDark ? 'text-neutral-400' : 'text-gray-500'} />
                </div>
                <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>No deployment data available</h3>
                <p className={`text-xs mb-5 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>A compliance pass does not create a store release. Connect a deployment provider to see real release history.</p>
                <button
                  onClick={() => setActiveTab('overview')}
                  className="px-4 py-2 text-xs font-bold rounded-xl transition-colors"
                  style={{
                    backgroundColor: isDark ? "#ffffff" : "#000000",
                    color: isDark ? "#000000" : "#ffffff",
                  }}
                >
                  Run a Scan
                </button>
              </div>
            ) : (
              releases.map((rel: any, i: number) => (
                <div key={i} className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-0 ${isDark ? 'bg-neutral-950 border-white/10 hover:border-white/20' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                  {/* Version + target */}
                  <div className="flex items-center gap-4 w-full md:w-1/3">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${isDark ? 'bg-white/5 border-white/10 text-neutral-400' : 'bg-gray-100 border-gray-200 text-gray-500'}`}>
                      <Rocket size={14} />
                    </div>
                    <div>
                      <div className={`text-sm font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{rel.version}</div>
                      <div className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{rel.target} Â· {rel.date}</div>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="w-full md:w-1/5 flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${rel.status === 'Deployed' ? 'bg-emerald-400' :
                        rel.status === 'Blocked' ? 'bg-rose-400' : 'bg-amber-400'
                      }`} />
                    <span className={`text-xs font-bold ${rel.status === 'Deployed' ? 'text-emerald-400' :
                        rel.status === 'Blocked' ? 'text-rose-400' : 'text-amber-300'
                      }`}>{rel.status}</span>
                  </div>

                  {/* Readiness bar */}
                  <div className="w-full md:w-1/4 px-0 md:px-6">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>Readiness</span>
                      <span className={`text-xs font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{rel.score}%</span>
                    </div>
                    <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                      <div
                        className={`h-full rounded-full transition-all ${rel.score >= 80 ? 'bg-emerald-500' : rel.score >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                        style={{ width: `${rel.score}%` }}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="ml-auto flex items-center gap-3">
                    <button
                      onClick={() => showToast(`Viewing ${rel.changes} commits for ${rel.version}`)}
                      className={`text-[11px] font-bold flex items-center gap-1 transition-colors ${isDark ? 'text-neutral-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
                    >
                      {rel.changes} commits <ChevronRight size={11} />
                    </button>
                    <button
                      onClick={() => showToast(`Downloading evidence pack for ${rel.version}...`)}
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${isDark ? 'bg-white/5 border-white/10 text-neutral-400 hover:text-white hover:bg-white/10' : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-200'}`}
                    >
                      <Download size={13} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
}
