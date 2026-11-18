import { useEffect, useRef, useState } from 'react';
import AndroidIcon from '@mui/icons-material/Android';
import AppleIcon from '@mui/icons-material/Apple';
import { Activity, AlertTriangle, ArrowRight, Check as CheckIcon, CheckCircle2, ChevronDown, Copy as CopyIcon, Cpu, Github, RefreshCw, Shield, Upload, X, Zap } from 'lucide-react';
import { AnimatedDeleteButton } from '../../components/AnimatedDeleteButton';
import { CertBadge, scoreToCertLevel } from '../../components/ui';
import { SparkAreaChart } from '../../components/shared/SparkChart';
import { DownloadButton } from '../../components/shared/DownloadButton';
import { ReviewButton } from '../../components/shared/ReviewButton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { api } from '../../lib/api';

type OverviewTabProps = Record<string, any>;

function getFirebaseResultsUrl(storagePath?: string): string | undefined {
  if (!storagePath?.startsWith('gs://')) return undefined;
  const [bucket, ...pathParts] = storagePath.slice('gs://'.length).split('/');
  if (!bucket || pathParts.length === 0) return undefined;
  const encodedPath = pathParts.map((part) => encodeURIComponent(part)).join('/');
  return `https://console.cloud.google.com/storage/browser/${encodeURIComponent(bucket)}/${encodedPath}`;
}

export function OverviewTab(props: OverviewTabProps) {
  const { Activity, AlertTriangle, AndroidIcon, AnimatedDeleteButton, AppleIcon, ArrowRight, CertBadge, Check, CheckCircle2, ChevronDown, Copy, Cpu, DownloadButton, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Github, RefreshCw, ReviewButton, Shield, SparkAreaChart, X, Zap, activeRepoKey, appStoreActionItems, appStoreCriteria, certificationLevel, clearScanHistoryAndStats, computedLanguageBreakdown, connectSourceOpen, connectedRepo, disconnectRepository, engines, generatePDFReport, getCertificationReason, isDark, isScanning, mobilePanels, navigateToEngine, normalizeBadgeLevel, repoMeta, repositoriesList, runFullScan, scanFileIssues = [], scanHistory, scanProgress, scoreToCertLevel, selectedRepo, setActiveTab, setCompletedScanData, setConnectSourceOpen, setScanHistory, setSelectedRepo, setShowScanCompletionOverlay, showConnectRepositoryModal, togglePanel, totalScanIssues } = props;
  const [mobileRuntimeTests, setMobileRuntimeTests] = useState<any[]>(repoMeta?.mobileRuntimeTests ?? []);
  const displayedMobileRuntimeTests = mobileRuntimeTests.some((test) => test.status === 'no_artifact') && !mobileRuntimeTests.some((test) => test.platform === 'ios')
    ? [...mobileRuntimeTests, {
      platform: 'ios',
      artifact: '',
      status: 'no_artifact',
      message: 'No iOS IPA found. Runtime testing requires a built app artifact and XCTest runner.',
    }]
    : mobileRuntimeTests;
  const [uploadedArtifact, setUploadedArtifact] = useState<any>(null);
  const [uploadingArtifact, setUploadingArtifact] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [logsCopied, setLogsCopied] = useState(false);
  const artifactInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    api.get('/github/mobile-artifacts')
      .then((result) => {
        if (!cancelled && Array.isArray(result.items) && result.items.length > 0) {
          setUploadedArtifact(result.items[0]);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const uploadArtifact = async (file?: File) => {
    if (!file) return;
    if (!/\.(apk|ipa)$/i.test(file.name)) {
      setUploadError('Choose an APK or IPA file.');
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      setUploadError('The app package must be 500 MB or smaller.');
      return;
    }

    setUploadingArtifact(true);
    setUploadError('');
    try {
      const result = await api.upload('/github/mobile-artifacts', file);
      setUploadedArtifact(result);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Could not upload the app package.');
    } finally {
      setUploadingArtifact(false);
    }
  };

  useEffect(() => {
    const artifactId = uploadedArtifact?.artifactId;
    const currentStatus = uploadedArtifact?.runtimeTest?.status;
    if (!artifactId || !['submitted', 'running'].includes(currentStatus)) return;

    let cancelled = false;
    const poll = async () => {
      try {
        const result = await api.get(`/github/mobile-artifacts/${encodeURIComponent(artifactId)}`);
        if (!cancelled) setUploadedArtifact(result);
      } catch {
        // Keep the last known result visible while the service is temporarily unavailable.
      }
    };

    const timer = window.setInterval(() => void poll(), 5000);
    void poll();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [uploadedArtifact?.artifactId, uploadedArtifact?.runtimeTest?.status]);

  const thingsToKnow = scanFileIssues.slice(0, 4).map((issue: any) => ({
    title: issue.path || issue.engine || 'Compliance finding',
    detail: issue.message,
    severity: issue.severity || 'warning',
  }));
  if (totalScanIssues > thingsToKnow.length) {
    thingsToKnow.push({
      title: 'Additional findings',
      detail: `${totalScanIssues - thingsToKnow.length} more findings are available in the engine results.`,
      severity: 'info',
    });
  }
  if (thingsToKnow.length === 0) {
    thingsToKnow.push({
      title: repoMeta ? 'No findings recorded' : 'No completed scan yet',
      detail: repoMeta
        ? 'The latest scan reported no findings. Static analysis cannot verify every store or runtime requirement.'
        : 'Connect a repository and run a compliance scan to see actionable findings here.',
      severity: repoMeta ? 'success' : 'info',
    });
  }

  const agentLogItems: Array<{ title: string; detail: string; active?: boolean }> = [];
  if (repoMeta) {
    agentLogItems.push({ title: 'Repository analyzed', detail: `${repoMeta.filesScanned} source files scanned; ${repoMeta.skippedFiles} skipped.` });
    agentLogItems.push({ title: 'Compliance checks completed', detail: `${engines.length} engines reported results.` });
    agentLogItems.push({ title: 'Store readiness reviewed', detail: `${appStoreCriteria.length} App Store and Play Store criteria evaluated.` });
    agentLogItems.push({ title: 'Findings summarized', detail: `${totalScanIssues} findings recorded for this run.` });
    mobileRuntimeTests.forEach((test: any) => {
      agentLogItems.push({ title: `${test.platform === 'android' ? 'Android' : 'iOS'} runtime test`, detail: test.message });
    });
    agentLogItems.push({ title: 'Compliance report ready', detail: `Overall readiness score: ${repoMeta.overallScore}%.` });
  }
  if (isScanning && scanProgress?.stage) {
    agentLogItems.push({ title: 'Scan in progress', detail: scanProgress.stage, active: true });
  }

  const copyAgentLog = async () => {
    const log = agentLogItems.map((item, index) => `${String(index + 1).padStart(2, '0')} ${item.title}\n${item.detail}`).join('\n\n');
    try {
      await navigator.clipboard.writeText(log);
      setLogsCopied(true);
      window.setTimeout(() => setLogsCopied(false), 1500);
    } catch {
      setLogsCopied(false);
    }
  };

  const scanTrendData = scanHistory
    .filter((run: any) => Number.isFinite(Number(run.score)))
    .slice(0, 7)
    .reverse()
    .map((run: any, index: number) => ({
      run: run.date || `Scan ${index + 1}`,
      score: Number(run.score),
    }));

  useEffect(() => {
    const tests = repoMeta?.mobileRuntimeTests ?? [];
    setMobileRuntimeTests(tests);

    if (!tests.some((test: any) => test.matrixId && ['submitted', 'running'].includes(test.status))) return;

    let cancelled = false;
    let timer = 0;
    const pollStatuses = async () => {
      const updated = await Promise.all(tests.map(async (test: any) => {
        if (!test.matrixId || !['submitted', 'running'].includes(test.status)) return test;
        try {
          const status = await api.get(`/github/scan/mobile-test/${encodeURIComponent(test.matrixId)}`);
          return { ...test, ...status };
        } catch {
          return test;
        }
      }));

      if (cancelled) return;
      setMobileRuntimeTests(updated);
      if (updated.every((test: any) => !test.matrixId || !['submitted', 'running'].includes(test.status))) {
        window.clearInterval(timer);
      }
    };

    timer = window.setInterval(() => void pollStatuses(), 5000);
    void pollStatuses();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [repoMeta?.mobileRuntimeTests]);

  return (
    <div className="flex flex-col xl:flex-row h-full animate-in fade-in duration-300 overflow-y-auto xl:overflow-hidden no-scrollbar">
      <div className="flex-none xl:flex-1 p-4 md:p-8 xl:overflow-y-auto no-scrollbar">

        {/* Header */}
        <div className="flex flex-col md:flex-row items-start justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs mb-2 text-neutral-300">
              <span className="w-2 h-2 rounded-full bg-white/20 inline-block" />
              {connectedRepo}
              <span className="px-1.5 py-0.5 rounded border border-white/10 font-mono text-neutral-300">v1.0</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white" style={{ fontFamily: "var(--font-display)" }}>
              Analytics
            </h1>
            <p className="text-sm text-neutral-300 mt-1">Readiness Overview</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="input-overview-artifact"
              name="artifactUpload"
              ref={artifactInputRef}
              type="file"
              accept=".apk,.ipa,application/octet-stream"
              className="hidden"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                void uploadArtifact(file);
              }}
            />
            <button
              type="button"
              onClick={() => artifactInputRef.current?.click()}
              disabled={uploadingArtifact}
              title="Upload an APK or IPA for device testing"
              aria-label="Upload an APK or IPA for device testing"
              className="px-3 py-2 border text-sm font-medium rounded-lg flex items-center gap-2 transition-all disabled:opacity-50"
              style={{ backgroundColor: isDark ? '#090a0c' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#d1d5db', color: isDark ? '#ffffff' : '#111827' }}
            >
              {uploadingArtifact ? <span className="w-3 h-3 rounded-full border-2 border-current/30 border-t-current animate-spin" /> : <Upload size={14} />}
              {uploadingArtifact ? 'Uploading' : 'Upload app'}
            </button>
            <DropdownMenu open={connectSourceOpen} onOpenChange={setConnectSourceOpen}>
              <DropdownMenuTrigger asChild>
                <button className="px-3 py-2 border text-sm font-medium rounded-lg flex items-center gap-2 transition-all" style={{ backgroundColor: isDark ? "#ffffff" : "#000000", borderColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}>
                  <Github size={14} /> {connectedRepo || selectedRepo ? 'Repo' : 'Connect'}
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent sideOffset={8} align="end" className={`w-48 ${isDark ? 'bg-[#141416] border border-white/10 text-white' : 'bg-white border-gray-200 text-gray-900'}`}>
                <DropdownMenuItem onSelect={(event: any) => {
                  event.preventDefault();
                  setConnectSourceOpen(false);
                  showConnectRepositoryModal(selectedRepo || connectedRepo || "");
                }} className={isDark ? 'text-white hover:bg-white/5' : 'text-gray-900 hover:bg-gray-100'}>
                  Connect New
                </DropdownMenuItem>

                {(connectedRepo || selectedRepo) && (
                  <DropdownMenuItem
                    onSelect={() => {
                      setConnectSourceOpen(false);
                      disconnectRepository();
                    }}
                    className="flex items-center gap-2"
                    style={{ color: "#6b7280" }}
                  >
                    <X size={14} strokeWidth={2} />
                    Disconnect
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator className={isDark ? 'bg-white/10' : 'bg-gray-200'} />

                {repositoriesList.length === 0 ? (
                  <DropdownMenuItem disabled className={isDark ? 'text-neutral-500' : 'text-gray-500'}>No repos</DropdownMenuItem>
                ) : (
                  repositoriesList.map((repo: any) => (
                    <DropdownMenuItem key={repo} onSelect={() => {
                      setConnectSourceOpen(false);
                      setSelectedRepo(repo);
                      runFullScan(repo);
                    }} className={isDark ? 'text-white hover:bg-white/5' : 'text-gray-900 hover:bg-gray-100'}>
                      <span className="truncate">{repo}</span>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              onClick={() => runFullScan(selectedRepo || connectedRepo)}
              disabled={isScanning || !(selectedRepo || connectedRepo)}
              className="px-3 py-2 disabled:opacity-50 text-sm font-medium rounded-lg flex items-center gap-2 transition-all"
              style={{
                backgroundColor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff",
              }}
            >
              {isScanning ? (
                <span className="w-3 h-3 rounded-full border-2 border-black/30 border-t-black animate-spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              {isScanning ? 'Scanning' : 'Scan'}
            </button>
            <DownloadButton
              onClick={generatePDFReport}
              disabled={!repoMeta || engines.length === 0}
              label="Export PDF"
            />

            {(selectedRepo || connectedRepo) && (
              <ReviewButton
                onClick={() => setActiveTab('submit-review')}
                isDark={isDark}
              />
            )}
          </div>
        </div>

        {/* App Readiness dashboard*/}
        <div
          className="rounded-3xl p-5 sm:p-8 mb-6 relative overflow-hidden border"
          style={{
            backgroundColor: isDark ? "#090a0c" : "#ffffff",
            borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
            color: isDark ? "#f5f5f5" : "#111827",
            boxShadow: isDark ? "none" : "0 1px 3px 0 rgba(0,0,0,0.05)"
          }}
        >
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>App Readiness</h3>
            <div className="flex items-center gap-2">
              {engines.length > 0 && engines.every((e: any) => e.score >= 80 && e.status === "pass") ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                  <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Static checks pass</span>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 rounded-full bg-amber-500/70 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? "#ffffff" : "#111827" }}>{engines.length === 0 ? 'Not Scanned' : 'Not Ready'}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-end gap-4">
              <span className="text-5xl sm:text-6xl font-black leading-none" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#111827" }}>
                {repoMeta ? `${repoMeta.overallScore}%` : '\u2014%'}
              </span>
              <div className="flex flex-col pb-1">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  {scanTrendData.length >= 2 ? (
                    <>
                      <SparkAreaChart
                        data={scanTrendData}
                        categories={["score"]}
                        index="run"
                        colors={["#3b82f6"]}
                        className="h-12 w-48"
                        fill="gradient"
                      />
                      <span className="text-[10px] font-semibold text-blue-400">Recent scan scores</span>
                    </>
                  ) : (
                    <p className="max-w-48 text-[10px] leading-relaxed" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>
                      {scanTrendData.length === 1 ? "One scan recorded; run another to show a trend." : "Scan history will appear here after your next run."}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div
              className="flex items-center shrink-0 cursor-pointer transition-transform hover:scale-105"
              onClick={() => {
                if (repoMeta) {
                  const certLevelStr = String(normalizeBadgeLevel(repoMeta.certificationLevel) ?? scoreToCertLevel(repoMeta.overallScore));
                  setCompletedScanData({
                    score: repoMeta.overallScore,
                    certificationLevel: certLevelStr,
                    repoName: activeRepoKey || "AF-HIT Repository",
                    evaluationId: repoMeta.evaluationId || 'Not saved',
                    evaluatedAt: repoMeta.completedAt || 'Not recorded',
                    totalFindings: totalScanIssues,
                  });
                  setShowScanCompletionOverlay(true);
                }
              }}
              title="Click to view animated Certificate Plaque"
            >
              {repoMeta ? (
                <CertBadge
                  level={normalizeBadgeLevel(repoMeta.certificationLevel) ?? scoreToCertLevel(repoMeta.overallScore)}
                  large={true}
                  prefix="JWB Compliance"
                />
              ) : (
                <div className="text-xs italic" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>No certification</div>
              )}
            </div>
          </div>

          {repoMeta && (
            <div
              className="rounded-2xl border p-4 mb-6 cursor-pointer hover:border-emerald-500/40 transition-colors"
              onClick={() => {
                const certLevelStr = String(normalizeBadgeLevel(repoMeta.certificationLevel) ?? scoreToCertLevel(repoMeta.overallScore));
                setCompletedScanData({
                  score: repoMeta.overallScore,
                  certificationLevel: certLevelStr,
                  repoName: activeRepoKey || "AF-HIT Repository",
                  evaluationId: repoMeta.evaluationId || 'Not saved',
                  evaluatedAt: repoMeta.completedAt || 'Not recorded',
                  totalFindings: totalScanIssues,
                });
                setShowScanCompletionOverlay(true);
              }}
              title="Click to view animated Certificate Plaque"
            >
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>
                <span>Certification rationale</span>
                <span className="text-emerald-500 font-bold flex items-center gap-1">Click to view Certificate Plaque âœ¦</span>
              </div>
              <div className="text-sm" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>
                {getCertificationReason(normalizeBadgeLevel(repoMeta.certificationLevel) ?? certificationLevel, repoMeta.overallScore)}
              </div>
            </div>
          )}

          <div className="w-full h-1.5 rounded-full overflow-hidden mb-8" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}>
            <div className="h-full rounded-full transition-all duration-1000" style={{ width: repoMeta ? `${repoMeta.overallScore}%` : '0%', background: repoMeta ? (repoMeta.overallScore >= 80 ? '#10b981' : repoMeta.overallScore >= 60 ? '#f59e0b' : '#ef4444') : '#9ca3af' }} />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-6 border-t" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}>
            {repoMeta ? [
              { icon: Shield, label: "Privacy", value: `${repoMeta.overallScore >= 80 ? 'Pass' : 'Issues'}`, sub: repoMeta.license || 'No license' },
              { icon: Activity, label: "Language", value: repoMeta.language || 'Unknown', sub: `${repoMeta.languageBreakdown.length} detected` },
              { icon: CheckCircle2, label: "Open Issues", value: `${repoMeta.openIssues}`, sub: `${repoMeta.forks} forks` },
              { icon: Zap, label: "Stars", value: `â­ ${repoMeta.stars}`, sub: repoMeta.topics.slice(0, 2).join(', ') || 'â€”' },
            ].map((stat, i) => (
              <div key={i}>
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>
                  <stat.icon size={12} style={{ color: isDark ? "rgba(255,255,255,0.9)" : "#111827" }} /> {stat.label}
                </div>
                <div className="font-bold text-sm" style={{ color: isDark ? "#ffffff" : "#111827" }}>{stat.value}</div>
                <div className="text-[11px] mt-1" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>{stat.sub}</div>
              </div>
            )) : (
              <div className="col-span-2 lg:col-span-4 text-center py-4">
                <p className="text-xs" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>No repository data available</p>
                <p className="text-[10px] mt-1" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>Connect a repository to see detailed stats</p>
              </div>
            )}
          </div>

          {computedLanguageBreakdown.length > 0 && (
            <div className="mt-6 pt-5 border-t" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}>
              <div className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>Language Breakdown</div>
              <div className="flex rounded-full overflow-hidden h-2 w-full mb-3">
                {computedLanguageBreakdown.map((l: any, i: number) => {
                  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f43f5e', '#84cc16', '#a855f7'];
                  return <div key={i} style={{ width: `${l.percent}%`, background: COLORS[i % COLORS.length] }} title={`${l.name} ${l.percent}%`} />;
                })}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {computedLanguageBreakdown.map((l: any, i: number) => {
                  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f43f5e', '#84cc16', '#a855f7'];
                  return (
                    <div key={i} className="flex items-center gap-1.5 text-[11px]" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>
                      <span style={{ background: COLORS[i % COLORS.length] }} className="w-2 h-2 rounded-full inline-block" />
                      {l.name} <span style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>{l.percent}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {mobileRuntimeTests.length > 0 && (
          <section
            className="mb-5 border p-5"
            style={{
              backgroundColor: isDark ? "#090a0c" : "#ffffff",
              borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
              color: isDark ? "#f5f5f5" : "#111827",
            }}
            aria-labelledby="mobile-runtime-tests-heading"
          >
            <h3 id="mobile-runtime-tests-heading" className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>
              Mobile Runtime Tests
            </h3>
            <div className="divide-y" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}>
              {displayedMobileRuntimeTests.map((test: any, index: number) => (
                <div key={`${test.platform}-${test.artifact}-${index}`} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      {test.platform === 'android' ? <AndroidIcon fontSize="small" /> : <AppleIcon fontSize="small" />}
                      <span>{test.platform === 'android' ? 'Android' : 'iOS'}</span>
                      {test.artifact && <span className="font-mono text-xs font-normal opacity-70">{test.artifact}</span>}
                    </div>
                    <span className="text-xs font-semibold uppercase" style={{ color: test.status === 'passed' ? '#059669' : test.status === 'failed' ? '#dc2626' : '#b45309' }}>
                      {String(test.status).replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs" style={{ color: isDark ? "#cbd5e1" : "#4b5563" }}>{test.message}</p>
                  {test.matrixId && <p className="mt-1 font-mono text-[11px] opacity-70">Firebase matrix: {test.matrixId}</p>}
                  {getFirebaseResultsUrl(test.resultStoragePath) && (
                    <a className="mt-2 inline-flex text-xs font-medium underline underline-offset-2" href={getFirebaseResultsUrl(test.resultStoragePath)} target="_blank" rel="noreferrer">
                      Open Firebase device screenshots and videos
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {(uploadedArtifact || uploadError) && (
          <section className="mb-5 border p-5" style={{ backgroundColor: isDark ? '#090a0c' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)', color: isDark ? '#f5f5f5' : '#111827' }} aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider">Uploaded App</h3>
              {uploadedArtifact?.runtimeTest && (
                <span className="text-xs font-semibold uppercase" style={{ color: uploadedArtifact.runtimeTest.status === 'passed' ? '#059669' : uploadedArtifact.runtimeTest.status === 'failed' ? '#dc2626' : '#b45309' }}>
                  {String(uploadedArtifact.runtimeTest.status).replace(/_/g, ' ')}
                </span>
              )}
            </div>
            {uploadError ? (
              <p className="mt-2 text-sm text-red-500">{uploadError}</p>
            ) : uploadedArtifact && (
              <>
                <p className="mt-2 text-sm font-medium">{uploadedArtifact.originalName}</p>
                <p className="mt-1 text-xs" style={{ color: isDark ? '#cbd5e1' : '#4b5563' }}>{uploadedArtifact.runtimeTest?.message}</p>
                <p className="mt-2 break-all font-mono text-[11px] opacity-70">SHA-256: {uploadedArtifact.sha256}</p>
                {getFirebaseResultsUrl(uploadedArtifact.runtimeTest?.resultStoragePath) && (
                  <a className="mt-2 inline-flex text-xs font-medium underline underline-offset-2" href={getFirebaseResultsUrl(uploadedArtifact.runtimeTest.resultStoragePath)} target="_blank" rel="noreferrer">
                    Open Firebase device screenshots and videos
                  </a>
                )}
              </>
            )}
          </section>
        )}

        {/* Criteria Tabs */}

        {/* Engine Status Grid */}
        {engines.length === 0 ? (
          <div
            className="rounded-2xl p-8 border text-center mb-5"
            style={{
              backgroundColor: isDark ? "#090a0c" : "#ffffff",
              borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
              color: isDark ? "#f5f5f5" : "#111827",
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
              <Cpu size={24} style={{ color: isDark ? "#e5e7eb" : "#4b5563" }} />
            </div>
            <h3 className="text-sm font-semibold mb-2" style={{ color: isDark ? "#ffffff" : "#111827" }}>No engines available</h3>
            <p className="text-xs mb-4" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>Connect a repository and run a scan to populate engine data.</p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => {
                  showConnectRepositoryModal(selectedRepo || connectedRepo || "");
                }}
                className="px-4 py-2 text-sm font-bold rounded-xl flex items-center gap-2 transition-all shadow-sm"
                style={{
                  backgroundColor: isDark ? "#ffffff" : "#000000",
                  color: isDark ? "#000000" : "#ffffff",
                }}
              >
                <Github size={14} /> Connect Repository
              </button>
              {(connectedRepo || selectedRepo) && (
                <button
                  onClick={disconnectRepository}
                  className="px-4 py-2 border text-sm font-medium rounded-xl flex items-center gap-2 transition-all"
                  style={{
                    backgroundColor: "#6b7280",
                    color: "#ffffff",
                    border: "1px solid #6b7280",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "#4b5563";
                    e.currentTarget.style.borderColor = "#4b5563";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#6b7280";
                    e.currentTarget.style.borderColor = "#6b7280";
                  }}
                >
                  <X size={14} strokeWidth={2} />
                  Disconnect
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
            {engines.map((e: any) => (
              <button
                key={e.id}
                onClick={() => navigateToEngine(e.id)}
                className="flex items-center gap-4 p-5 rounded-2xl border transition-all text-left group relative overflow-hidden"
                style={{
                  backgroundColor: isDark ? "#090a0c" : "#ffffff",
                  borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                  boxShadow: isDark ? "none" : "0 1px 3px 0 rgba(0,0,0,0.05)",
                  color: isDark ? "#f5f5f5" : "#111827"
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border"
                  style={{
                    backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                    borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"
                  }}
                >
                  <e.icon size={18} style={{ color: isDark ? "rgba(255,255,255,0.7)" : "#374151" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold truncate" style={{ color: isDark ? "#ffffff" : "#111827" }}>{e.name}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className={`w-1.5 h-1.5 rounded-full ${e.status === 'pass' && e.issueCount === 0 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    <span className="text-[11px] font-bold" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>{e.score}/100</span>
                    {e.issueCount > 0 && (
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                        style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)', color: isDark ? '#d1d5db' : '#4b5563' }}
                      >
                        {e.issueCount} {e.issueCount === 1 ? 'issue' : 'issues'}
                      </span>
                    )}
                  </div>
                </div>
                <ArrowRight size={14} className="transition-colors" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }} />
              </button>
            ))}
          </div>
        )}

        {appStoreCriteria.length > 0 && (
          <div
            className="rounded-3xl p-5 sm:p-8 border mb-5"
            style={{
              backgroundColor: isDark ? "#090a0c" : "#ffffff",
              borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
              boxShadow: isDark ? "none" : "0 1px 3px 0 rgba(0,0,0,0.05)",
              color: isDark ? "#f5f5f5" : "#111827"
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
              <div>
                <h3 className="font-bold text-sm" style={{ color: isDark ? "#ffffff" : "#111827" }}>App Store / Play Store Readiness</h3>
                <p className="text-xs mt-1" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Action items to improve app approval risk and manifest readiness for mobile store submissions.</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>
                <span>{appStoreActionItems.length} issue{appStoreActionItems.length === 1 ? '' : 's'}</span>
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
              </div>
            </div>
            {appStoreActionItems.length > 0 ? (
              <div className="grid gap-3">
                {appStoreActionItems.map((criterion: any) => (
                  <div
                    key={criterion.id}
                    className="rounded-2xl border p-4"
                    style={{
                      backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                      borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>{criterion.id} â€” {criterion.name}</div>
                        <p className="text-[11px] mt-1" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>{criterion.desc}</p>
                      </div>
                      <span className={`text-[11px] font-bold ${criterion.score === 1 ? (isDark ? "text-amber-300" : "text-amber-700") : (isDark ? "text-rose-400" : "text-rose-700")}`}>
                        {criterion.score === 1 ? 'Partial' : 'Missing'}
                      </span>
                    </div>
                    <div className="mt-3 text-[12px]" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>{criterion.justification || 'No detailed justification available.'}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="rounded-2xl border p-4 text-sm"
                style={{
                  backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                  borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                  color: isDark ? "#cbd5e1" : "#6b7280"
                }}
              >
                All App Store / Play Store readiness criteria are passing. Your repository is looking good for submission.
              </div>
            )}

            {/* Static Analysis Scope Boundaries Disclosure */}
            <div
              className="mt-4 rounded-2xl border p-4 text-xs"
              style={{
                backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "#f9fafb",
                borderColor: isDark ? "rgba(255,255,255,0.08)" : "#e5e7eb",
                color: isDark ? "#9ca3af" : "#6b7280"
              }}
            >
              <div className="font-semibold text-xs mb-1" style={{ color: isDark ? "#d1d5db" : "#374151" }}>Static Analysis Scope Boundaries & Manual Verification</div>
              <p className="mb-2">Static repo scanning cannot verify developer account settings or offline submission artifacts:</p>
              <ul className="list-inside space-y-1.5 text-[11px]">
                <li className="flex items-center gap-1.5"><AndroidIcon aria-label="Google Play" sx={{ fontSize: 16 }} /><strong className={isDark ? "text-gray-300" : "text-gray-700"}>APP-7 (Google Play Org Account):</strong> Requires Play Console verification (Organization Account setting).</li>
                <li className="flex items-center gap-1.5 ml-5"><strong className={isDark ? "text-gray-300" : "text-gray-700"}>APP-8 (Regulatory Clearance):</strong> FDA 510(k), CE mark, or MHRA documentation must be verified directly with legal/compliance.</li>
                <li className="flex items-center gap-1.5"><AppleIcon aria-label="Apple App Store" sx={{ fontSize: 16 }} /><strong className={isDark ? "text-gray-300" : "text-gray-700"}>APP-6 (Apple Regulated Medical Device):</strong> Declaration in App Store Connect required if targeting EEA, UK, or US.</li>
              </ul>
            </div>
          </div>
        )}

        {/* Alerts */}
        <div
          className="rounded-3xl p-5 sm:p-8 border"
          style={{
            backgroundColor: isDark ? "#090a0c" : "#ffffff",
            borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
            boxShadow: isDark ? "none" : "0 1px 3px 0 rgba(0,0,0,0.05)",
            color: isDark ? "#f5f5f5" : "#111827"
          }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-sm" style={{ color: isDark ? "#ffffff" : "#111827" }}>Things to know</h3>
            <span
              className={`w-5 h-5 rounded-full border text-[10px] font-bold flex items-center justify-center ${totalScanIssues > 0 ? '' : ''}`}
              style={{
                backgroundColor: totalScanIssues > 0
                  ? (isDark ? "rgba(245,158,11,0.2)" : "rgba(245,158,11,0.1)")
                  : (isDark ? "rgba(16,185,129,0.2)" : "rgba(16,185,129,0.1)"),
                borderColor: totalScanIssues > 0
                  ? (isDark ? "rgba(245,158,11,0.3)" : "rgba(245,158,11,0.2)")
                  : (isDark ? "rgba(16,185,129,0.3)" : "rgba(16,185,129,0.2)"),
                color: totalScanIssues > 0 ? "#f59e0b" : "#10b981"
              }}
            >{totalScanIssues > 0 ? totalScanIssues : 0}</span>
          </div>
          <div className="space-y-3">
            {thingsToKnow.map((item: any, index: number) => (
              <div key={`${item.title}-${index}`} className="flex items-start gap-3 border-b pb-3 last:border-b-0 last:pb-0" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb' }}>
                <span className={`mt-0.5 shrink-0 ${item.severity === 'error' ? 'text-rose-500' : item.severity === 'success' ? 'text-emerald-500' : item.severity === 'info' ? 'text-sky-500' : 'text-amber-500'}`}>
                  {item.severity === 'success' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold break-words" style={{ color: isDark ? '#f3f4f6' : '#111827' }}>{item.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed break-words" style={{ color: isDark ? '#a1a1aa' : '#52525b' }}>{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <section className="mt-5 overflow-hidden rounded-2xl border" style={{ backgroundColor: isDark ? '#101114' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb', color: isDark ? '#f4f4f5' : '#18181b' }} aria-labelledby="agent-log-heading">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb' }}>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: isDark ? '#71717a' : '#71717a' }}>Compliance run</p>
              <h3 id="agent-log-heading" className="mt-0.5 text-sm font-semibold">Agent log</h3>
            </div>
            <div className="flex items-center gap-3">
              <span className="whitespace-nowrap text-[10px]" style={{ color: isDark ? '#71717a' : '#71717a' }}>{agentLogItems.length} events</span>
              <button type="button" onClick={() => void copyAgentLog()} disabled={agentLogItems.length === 0} title="Copy agent log" aria-label="Copy agent log" className="flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] disabled:cursor-not-allowed disabled:opacity-40" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb', color: isDark ? '#d4d4d8' : '#3f3f46' }}>
                {logsCopied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
                {logsCopied ? 'Copied' : 'Copy logs'}
              </button>
            </div>
          </div>
          {agentLogItems.length === 0 ? (
            <p className="px-4 py-5 text-xs" style={{ color: isDark ? '#a1a1aa' : '#71717a' }}>Run a compliance scan to populate the event log.</p>
          ) : (
            <div className="max-h-[420px] overflow-y-auto px-4 py-4">
              <div className="ml-1 space-y-0 border-l" style={{ borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e4e4e7' }}>
                {agentLogItems.map((item, index) => (
                  <div key={`${item.title}-${index}`} className="relative pb-4 pl-5 last:pb-0">
                    <span className={`absolute -left-[5px] top-1 h-2 w-2 rounded-full ring-4 ${item.active ? 'animate-pulse bg-sky-400 ring-sky-400/10' : 'bg-zinc-600 ring-[#101114]'}`} />
                    <p className="text-[11px] font-semibold leading-snug">{item.title}</p>
                    <p className="mt-1 text-[10px] leading-relaxed" style={{ color: isDark ? '#a1a1aa' : '#71717a' }}>{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Right Panel */}
      <div
        className="w-full xl:w-72 border-t xl:border-t-0 xl:border-l flex flex-col shrink-0 no-scrollbar"
        style={{
          backgroundColor: isDark ? "#070709" : "#ffffff",
          borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
          color: isDark ? "#f5f5f5" : "#111827"
        }}
      >
        <div className="border-b" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}>
          <div className="p-4 flex items-center justify-between">
            <button onClick={() => togglePanel('overview')} className="flex items-center gap-2 focus:outline-none xl:cursor-default">
              <h3 className="text-xs font-semibold" style={{ color: isDark ? "#ffffff" : "#000000" }}>Recent Runs</h3>
              <ChevronDown
                size={14}
                className={`transition-transform xl:hidden ${mobilePanels['overview'] ? 'rotate-180' : ''}`}
                style={{ color: isDark ? "#ffffff" : "#000000" }}
              />
            </button>
            {scanHistory.length > 0 && (
              <AnimatedDeleteButton
                onClick={clearScanHistoryAndStats}
                title="Clear history"
              />
            )}
          </div>
        </div>
        <div className={`flex-col flex-1 ${mobilePanels['overview'] ? 'flex' : 'hidden xl:flex'}`}
          style={{
            backgroundColor: isDark ? "#070709" : "#ffffff",
          }}>
          <div className="xl:flex-1 xl:overflow-y-auto p-3 space-y-2 no-scrollbar">
            {scanHistory.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>No scans yet</p>
              </div>
            ) : (
              scanHistory.map((run: any, i: number) => (
                <div
                  key={i}
                  className="group relative rounded-lg p-2.5 transition-all hover:opacity-80"
                  style={{
                    backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "#f9fafb",
                    border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #e5e7eb",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium truncate" style={{ color: isDark ? "#ffffff" : "#000000" }}>{run.source}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${run.status === 'pass' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'}`}>
                          {run.score}%
                        </span>
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>{run.date}</div>
                    </div>
                    <button
                      onClick={() => setScanHistory((prev: any) => prev.filter((_: any, idx: number) => idx !== i))}
                      className="p-1.5 rounded hover:bg-gray-500/20 transition-colors"
                      style={{ color: isDark ? "#ffffff" : "#000000" }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Stats */}
          <div
            className="p-3 border-t"
            style={{
              borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
            }}
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="text-center p-2 rounded" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "#f9fafb" }}>
                <div className="text-xs" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>Score</div>
                <div className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#000000" }}>
                  {repoMeta?.overallScore ? `${repoMeta.overallScore}%` : 'â€”'}
                </div>
              </div>
              <div className="text-center p-2 rounded" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "#f9fafb" }}>
                <div className="text-xs" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>Files</div>
                <div className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#000000" }}>
                  {repoMeta?.filesScanned ? repoMeta.filesScanned : 'â€”'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
