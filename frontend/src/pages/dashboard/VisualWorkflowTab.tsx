import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, Bot, CheckCircle2,
  ChevronRight, Clock, Download, FileArchive, ImagePlus, MessageSquare,
  Plus, ScanLine, ShieldCheck, Smartphone, Sparkles, Upload, X, Zap,
} from "lucide-react";
import type { BadgeLevel } from "../../components/ui";
import type { FileData } from "./DashboardData";
import { AiChatPanel } from "../../components/ai/AiChatPanel";
import aiAssistantImage from "../../assets/AI PIC.webp";
import { api } from "../../lib/api";

type WorkflowView = "tasks" | "agents" | "builds";
type FindingSeverity = "critical" | "warning" | "info";
type ScreenshotFinding = { id: string; title: string; detail: string; severity: FindingSeverity; source: "image-check" | "manual"; x?: number; y?: number; };
type ScreenshotAsset = { id: string; name: string; url: string; size: number; width: number; height: number; findings: ScreenshotFinding[]; referenceUrl?: string; capturedAt?: string; };
type BuildArtifact = { id: string; name: string; size: number; type: string; attachedAt: string; file: File; };
type MobileRuntimeResult = { artifactId: string; originalName: string; runtimeTest: { platform: "android" | "ios"; status: string; message: string; matrixId?: string; resultStoragePath?: string; }; };
type RunEvent = { id: string; message: string; time: string; kind: "info" | "pass" | "warning" | "running"; };
type VisualWorkflowTabProps = { isDark: boolean; connectedRepo: string; selectedRepo: string; workspacePath: string | null; workspaceFiles: FileData[]; lightMode: boolean; repoMeta: { overallScore: number; languageBreakdown: { name: string; percent: number }[]; } | null; certificationLevel: BadgeLevel | null; engines: Array<{ id: string; name: string; score: number }>; onNavigateToEngine: (engineId: string) => void; onRunCompliance: () => void; };

const agentCatalog = [
  { id: "visual-qa", name: "Screenshot QA", description: "Review screenshot framing, resolution, and marked visual issues.", icon: ScanLine, color: "text-sky-400", bg: "bg-sky-500/10", lightColor: "text-sky-700", lightBg: "bg-sky-100", badge: "Visual" },
  { id: "compliance", name: "Compliance Scan", description: "Run repository checks against configured health-app rules.", icon: ShieldCheck, color: "text-emerald-400", bg: "bg-emerald-500/10", lightColor: "text-emerald-700", lightBg: "bg-emerald-100", badge: "Code" },
  { id: "qa", name: "QA Sweep", description: "Collect device screenshots and organize review findings.", icon: Activity, color: "text-amber-400", bg: "bg-amber-500/10", lightColor: "text-amber-700", lightBg: "bg-amber-100", badge: "Device" },
  { id: "metadata", name: "ASO Metadata", description: "Prepare store listing text and reviewer notes.", icon: Sparkles, color: "text-violet-400", bg: "bg-violet-500/10", lightColor: "text-violet-700", lightBg: "bg-violet-100", badge: "Store" },
  { id: "full", name: "Full Sweep", description: "Combine screenshot checks with a repository compliance scan.", icon: Zap, color: "text-rose-400", bg: "bg-rose-500/10", lightColor: "text-rose-700", lightBg: "bg-rose-100", badge: "All" },
];

const formatBytes = (b: number) => b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`;
const timestamp = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
function getFirebaseUrl(p?: string) { if (!p?.startsWith("gs://")) return undefined; const [b, ...pp] = p.slice(5).split("/"); return b && pp.length ? `https://console.cloud.google.com/storage/browser/${encodeURIComponent(b)}/${pp.map(encodeURIComponent).join("/")}` : undefined; }

export function VisualWorkflowTab({ isDark, connectedRepo, selectedRepo, workspacePath, workspaceFiles, lightMode, repoMeta, certificationLevel, engines, onRunCompliance }: VisualWorkflowTabProps) {
  const [view, setView] = useState<WorkflowView>("tasks");
  const [showTaskHome, setShowTaskHome] = useState(true);
  const [showInlineAssistant, setShowInlineAssistant] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState("visual-qa");
  const [taskPrompt, setTaskPrompt] = useState("");
  const [assistantAutoPrompt, setAssistantAutoPrompt] = useState<string | null>(null);
  const [screenshots, setScreenshots] = useState<ScreenshotAsset[]>([]);
  const [selectedScreenshotId, setSelectedScreenshotId] = useState<string | null>(null);
  const [buildArtifacts, setBuildArtifacts] = useState<BuildArtifact[]>([]);
  const [mobileRuntimeResult, setMobileRuntimeResult] = useState<MobileRuntimeResult | null>(null);
  const [isSubmittingMobileArtifact, setIsSubmittingMobileArtifact] = useState(false);
  const [events, setEvents] = useState<RunEvent[]>([{ id: "ready", message: "Workspace ready. Attach screenshots or start a compliance scan.", time: timestamp(), kind: "info" }]);
  const [isPinMode, setIsPinMode] = useState(false);
  const [pendingPin, setPendingPin] = useState<{ x: number; y: number } | null>(null);
  const [findingTitle, setFindingTitle] = useState("");
  const [findingDetail, setFindingDetail] = useState("");
  const [findingSeverity, setFindingSeverity] = useState<FindingSeverity>("warning");
  const [platform, setPlatform] = useState("iOS");
  const [captureUrl, setCaptureUrl] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);
  const [reviewPaneSplit, setReviewPaneSplit] = useState(40);
  const reviewWorkspaceRef = useRef<HTMLDivElement>(null);
  const isResizingRef = useRef(false);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const artifactInputRef = useRef<HTMLInputElement>(null);
  const taskPromptRef = useRef<HTMLTextAreaElement>(null);
  const screenshotsRef = useRef<ScreenshotAsset[]>([]);

  const selectedScreenshot = screenshots.find((s) => s.id === selectedScreenshotId) ?? screenshots[0] ?? null;
  const activeAgent = agentCatalog.find((a) => a.id === selectedAgent) ?? agentCatalog[0];
  const totalFindings = screenshots.reduce((n, s) => n + s.findings.length, 0);
  const repoLabel = connectedRepo || selectedRepo;

  useEffect(() => { screenshotsRef.current = screenshots; }, [screenshots]);
  useEffect(() => () => { screenshotsRef.current.forEach((s) => URL.revokeObjectURL(s.url)); }, []);

  useEffect(() => {
    const move = (e: PointerEvent) => { if (!isResizingRef.current || !reviewWorkspaceRef.current) return; const b = reviewWorkspaceRef.current.getBoundingClientRect(); if (!b.width) return; setReviewPaneSplit(Math.max(28, Math.min(62, ((e.clientX - b.left) / b.width) * 100))); };
    const stop = () => { if (!isResizingRef.current) return; isResizingRef.current = false; document.body.style.cursor = ""; document.body.style.userSelect = ""; };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", stop); window.addEventListener("pointercancel", stop);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", stop); stop(); };
  }, []);

  useEffect(() => {
    const id = mobileRuntimeResult?.artifactId; const st = mobileRuntimeResult?.runtimeTest.status;
    if (!id || !["submitted", "running"].includes(st || "")) return;
    let cancelled = false;
    const poll = async () => { try { const r = await api.get(`/github/mobile-artifacts/${encodeURIComponent(id)}`) as MobileRuntimeResult; if (!cancelled) setMobileRuntimeResult(r); } catch (e) { if (!cancelled) addEvent(e instanceof Error ? e.message : "Could not refresh Firebase status.", "warning"); } };
    const t = window.setInterval(() => void poll(), 5000); void poll();
    return () => { cancelled = true; window.clearInterval(t); };
  }, [mobileRuntimeResult?.artifactId, mobileRuntimeResult?.runtimeTest.status]);

  const addEvent = (message: string, kind: RunEvent["kind"] = "info") => setEvents((p) => [{ id: `${Date.now()}-${Math.random()}`, message, time: timestamp(), kind }, ...p].slice(0, 40));

  const inspectImage = (file: File): Promise<ScreenshotAsset> => new Promise((resolve) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const findings: ScreenshotFinding[] = [];
      if (img.naturalWidth < 640 || img.naturalHeight < 960) findings.push({ id: `${file.name}-res`, title: "Low screenshot resolution", detail: `${img.naturalWidth}x${img.naturalHeight} - store previews need a larger source.`, severity: "warning", source: "image-check" });
      if (img.naturalWidth / img.naturalHeight > 0.8) findings.push({ id: `${file.name}-aspect`, title: "Wide framing", detail: "Wider than a typical portrait phone screenshot.", severity: "info", source: "image-check" });
      if (file.size > 10 * 1024 * 1024) findings.push({ id: `${file.name}-size`, title: "Large image file", detail: `${formatBytes(file.size)} may be slow to upload.`, severity: "warning", source: "image-check" });
      resolve({ id: `${Date.now()}-${Math.random()}`, name: file.name, url, size: file.size, width: img.naturalWidth, height: img.naturalHeight, findings });
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve({ id: `${Date.now()}-${Math.random()}`, name: file.name, url: "", size: file.size, width: 0, height: 0, findings: [{ id: `${file.name}-decode`, title: "Image could not be decoded", detail: "Try PNG or JPEG.", severity: "critical", source: "image-check" }] }); };
    img.src = url;
  });

  const handleScreenshotUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.currentTarget.files ?? []); e.currentTarget.value = "";
    const imgs = files.filter((f) => f.type.startsWith("image/"));
    if (files.length - imgs.length > 0) addEvent(`${files.length - imgs.length} non-image file(s) skipped.`, "warning");
    if (!imgs.length) return;
    const next = await Promise.all(imgs.map(inspectImage));
    setScreenshots((p) => [...p, ...next]); setSelectedScreenshotId(next[0].id);
    addEvent(`${next.length} screenshot(s) attached and quality-checked.`, "pass");
  };

  const openCaptureUrl = () => { try { const u = new URL(captureUrl); window.open(u.href, "_blank", "noopener,noreferrer"); } catch { addEvent("Enter a valid HTTP or HTTPS URL first.", "warning"); } };

  const captureLiveApp = async () => {
    let route: string; try { route = new URL(captureUrl).href; } catch { addEvent("Enter a valid URL before capturing.", "warning"); return; }
    if (!navigator.mediaDevices?.getDisplayMedia) { addEvent("This browser does not support tab capture.", "warning"); return; }
    setIsCapturing(true); let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const video = document.createElement("video"); video.srcObject = stream; await video.play();
      await new Promise<void>((res) => { if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) res(); else video.addEventListener("loadeddata", () => res(), { once: true }); });
      const canvas = document.createElement("canvas"); canvas.width = video.videoWidth; canvas.height = video.videoHeight; canvas.getContext("2d")?.drawImage(video, 0, 0);
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png")); if (!blob) throw new Error("Encode failed");
      const file = new File([blob], `capture-${Date.now()}.png`, { type: "image/png" });
      const shot = await inspectImage(file); const captured = { ...shot, referenceUrl: route, capturedAt: new Date().toISOString() };
      setScreenshots((p) => [...p, captured]); setSelectedScreenshotId(captured.id); addEvent(`Screen captured from ${route}.`, "pass");
    } catch (e) { addEvent(`Capture failed: ${e instanceof Error ? e.message : "unknown"}`, "warning"); }
    finally { stream?.getTracks().forEach((t) => t.stop()); setIsCapturing(false); }
  };

  const downloadScreenshotEvidence = async (s: ScreenshotAsset) => {
    if (!s.url) return;
    const dl = (blob: Blob, name: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); URL.revokeObjectURL(a.href); };
    const imgBlob = await fetch(s.url).then((r) => r.blob()); const name = `${s.name.replace(/[^a-z0-9._-]+/gi, "-")}.png`;
    dl(imgBlob, name); dl(new Blob([JSON.stringify({ screenshot: name, repository: repoLabel || null, referenceUrl: s.referenceUrl || null, capturedAt: s.capturedAt || null, findings: s.findings }, null, 2)], { type: "application/json" }), `${name}.json`);
  };

  const handleArtifactUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.currentTarget.files ?? []); e.currentTarget.value = "";
    const accepted = files.filter((f) => /\.(ipa|aab|apk|zip)$/i.test(f.name));
    if (files.length - accepted.length > 0) addEvent(`${files.length - accepted.length} unsupported file(s) skipped.`, "warning");
    if (!accepted.length) return;
    setBuildArtifacts((p) => [...accepted.map((f) => ({ id: `${Date.now()}-${Math.random()}`, name: f.name, size: f.size, type: f.name.split(".").pop()?.toUpperCase() ?? "BUILD", attachedAt: timestamp(), file: f })), ...p]);
    addEvent(`${accepted.length} build artifact(s) attached.`, "pass");
  };

  const runScreenshotChecks = () => {
    if (!screenshots.length) { addEvent("Attach a screenshot first.", "warning"); return; }
    const n = screenshots.reduce((c, s) => c + s.findings.length, 0);
    addEvent(`Image checks done: ${screenshots.length} screenshot(s), ${n} finding(s).`, n ? "warning" : "pass");
  };

  const startTask = async () => {
    const prompt = taskPrompt.trim(); if (!prompt) { addEvent("Describe the task before starting.", "warning"); return; }
    if (selectedAgent === "metadata") { setAssistantAutoPrompt(prompt); setTaskPrompt(""); setShowTaskHome(false); setShowInlineAssistant(true); return; }
    addEvent(`Started ${activeAgent.name}: ${prompt}`, "running");
    if (["visual-qa", "qa", "full"].includes(selectedAgent)) runScreenshotChecks();
    const mob = buildArtifacts.find((a) => /\.(apk|ipa)$/i.test(a.name));
    if (mob) {
      if (mob.size > 500 * 1024 * 1024) { addEvent(`${mob.name} exceeds 500 MB.`, "warning"); }
      else {
        setIsSubmittingMobileArtifact(true); addEvent(`Submitting ${mob.name} to Firebase Test Lab...`, "running");
        try { const r = await api.upload("/github/mobile-artifacts", mob.file) as MobileRuntimeResult; setMobileRuntimeResult(r); addEvent(r.runtimeTest.message, ["failed","no_artifact","requires_xctest_bundle","not_configured"].includes(r.runtimeTest.status) ? "warning" : r.runtimeTest.status === "passed" ? "pass" : "running"); }
        catch (e) { addEvent(e instanceof Error ? e.message : "Firebase submit failed.", "warning"); }
        finally { setIsSubmittingMobileArtifact(false); }
      }
    } else if (["visual-qa", "qa", "full"].includes(selectedAgent)) { addEvent("No APK/IPA attached for device testing.", "warning"); }
    if (["compliance", "full"].includes(selectedAgent)) { if (repoLabel) { addEvent(`Compliance scan started for ${repoLabel}.`, "running"); onRunCompliance(); } else addEvent("Connect a repository first.", "warning"); }
    setTaskPrompt("");
  };

  const openAssistantConversation = () => { const p = taskPrompt.trim(); if (p) { setAssistantAutoPrompt(p); setTaskPrompt(""); } setShowTaskHome(false); setShowInlineAssistant(true); };
  const selectTaskSuggestion = (agentId: string, prompt: string, openWorkspace = false) => { setSelectedAgent(agentId); setTaskPrompt(prompt); if (openWorkspace) setShowTaskHome(false); };
  const useAgentInTask = (agentId: string, agentName: string) => {
    const prompts: Record<string, string> = { "visual-qa": "Review the attached screenshots for framing, resolution, and visible UI issues.", compliance: "Run the compliance scan on the connected repository and summarise findings.", qa: "Review the attached screenshots and organise issues by severity.", metadata: "Draft accurate App Store and Google Play listing metadata for the connected health app.", full: "Review screenshots and run a compliance scan on the connected repository." };
    const prompt = prompts[agentId] || `Use the ${agentName} agent.`;
    setSelectedAgent(agentId); setTaskPrompt(prompt); setView("tasks"); setShowInlineAssistant(false); setShowTaskHome(agentId === "metadata");
    if (agentId === "metadata") { setAssistantAutoPrompt(prompt); setTaskPrompt(""); setShowInlineAssistant(true); return; }
    addEvent(`${agentName} task prepared. Review inputs then run the agent.`, "info");
  };

  const markScreenshotPosition = (e: MouseEvent<HTMLDivElement>) => {
    if (!isPinMode || !selectedScreenshot?.url) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setPendingPin({ x: Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)), y: Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)) }); setIsPinMode(false);
  };

  const saveFinding = () => {
    if (!selectedScreenshot || !findingTitle.trim()) return;
    const f: ScreenshotFinding = { id: `${Date.now()}-${Math.random()}`, title: findingTitle.trim(), detail: findingDetail.trim() || "Manually marked.", severity: findingSeverity, source: "manual", ...pendingPin };
    setScreenshots((p) => p.map((s) => s.id === selectedScreenshot.id ? { ...s, findings: [...s.findings, f] } : s));
    addEvent(`Finding added to ${selectedScreenshot.name}: ${f.title}.`, findingSeverity === "critical" ? "warning" : "info");
    setFindingTitle(""); setFindingDetail(""); setPendingPin(null);
  };

  const removeScreenshot = (s: ScreenshotAsset) => { URL.revokeObjectURL(s.url); setScreenshots((p) => p.filter((i) => i.id !== s.id)); setSelectedScreenshotId((p) => p === s.id ? null : p); };

  // Theme tokens
  const surface = { backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.09)" : "#e5e7eb" };
  const bg = isDark ? "#050507" : "#f3f4f6";
  const muted = isDark ? "#9ca3af" : "#6b7280";
  const head = isDark ? "#f9fafb" : "#111827";
  const chatIssues = workspaceFiles.flatMap((f) => (f.issues || []).map((i) => ({ file: f.path, line: i.line || 1, message: i.message, severity: i.severity || "warning" })));
  const screenshotCtx = selectedScreenshot ? `Screenshot: ${selectedScreenshot.name} (${selectedScreenshot.width}x${selectedScreenshot.height}). Findings: ${selectedScreenshot.findings.map((f) => `${f.severity}: ${f.title}`).join("; ") || "none"}.` : `No screenshot selected. ${screenshots.length} attached.`;

  const TabPill = ({ id, label }: { id: WorkflowView; label: string }) => {
    const active = view === id;
    return <button type="button" onClick={() => { setView(id); if (id === "tasks") setShowTaskHome(true); }} className="h-8 rounded-lg px-3 text-xs font-semibold transition-all duration-150" style={{ backgroundColor: active ? (isDark ? "rgba(255,255,255,0.12)" : "#111827") : "transparent", color: active ? "#ffffff" : muted, border: `1px solid ${active ? (isDark ? "rgba(255,255,255,0.2)" : "#111827") : (isDark ? "rgba(255,255,255,0.07)" : "#e5e7eb")}` }}>{label}</button>;
  };

  // HOME VIEW
  if (view === "tasks" && showTaskHome && !showInlineAssistant) {
    const suggestions = [
      { id: "screenshot-qa", label: "Screenshot QA", description: "Review app screens for UI issues", icon: ScanLine, agent: "visual-qa", prompt: "Review the attached screenshots for framing, resolution, and visible UI issues.", openWorkspace: true, accent: "#38bdf8" },
      { id: "compliance", label: "Compliance Scan", description: "Scan the connected repository", icon: ShieldCheck, agent: "compliance", prompt: "Run a compliance scan on the connected repository.", accent: "#34d399" },
      { id: "qa-sweep", label: "QA Sweep", description: "Organise issues by severity", icon: Activity, agent: "qa", prompt: "Run a QA sweep on the attached screenshots.", openWorkspace: true, accent: "#fbbf24" },
      { id: "full-sweep", label: "Full Sweep", description: "Screenshot QA + code compliance", icon: Zap, agent: "full", prompt: "Review screenshots and run a compliance scan on the repository.", openWorkspace: true, accent: "#a78bfa" },
    ];
    return (
      <div className="h-full w-full overflow-y-auto" style={{ backgroundColor: bg }}>
        <div className="mx-auto flex min-h-full w-full max-w-[860px] flex-col px-4 pb-10 pt-6 sm:px-6">
          <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src={aiAssistantImage} alt="JWB CORE AI" className="h-9 w-9 object-contain" />
              <div>
                <p className="text-sm font-bold" style={{ color: head }}>Tasks</p>
                <p className="text-[11px]" style={{ color: muted }}>{repoLabel ? `Connected to ${repoLabel}` : "No repository connected"}</p>
              </div>
            </div>
            <nav className="flex items-center gap-1.5"><TabPill id="tasks" label="Tasks" /><TabPill id="agents" label="Agents" /><TabPill id="builds" label="Builds" /></nav>
          </header>
          <section className="w-full overflow-hidden rounded-2xl border" style={{ ...surface, boxShadow: isDark ? "0 0 0 1px rgba(255,255,255,0.04),0 4px 24px rgba(0,0,0,0.4)" : "0 4px 24px rgba(0,0,0,0.07)" }}>
            <textarea id="input-task-prompt-main" name="taskPrompt" ref={taskPromptRef} value={taskPrompt}
              onChange={(e) => { setTaskPrompt(e.target.value); e.currentTarget.style.height = "auto"; e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 240)}px`; }}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); openAssistantConversation(); } }}
              placeholder="Describe a task — screenshot review, QA sweep, compliance check..."
              rows={3} className="w-full resize-none border-0 bg-transparent px-5 py-4 text-sm leading-relaxed outline-none placeholder:opacity-40"
              style={{ color: head, minHeight: 96, height: 96, maxHeight: 240 }} />
            <div className="flex items-center justify-between border-t px-4 py-2.5" style={{ borderColor: surface.borderColor }}>
              <div className="flex items-center gap-1">
                <input id="input-screenshot-upload-main" name="screenshotUploadMain" ref={screenshotInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleScreenshotUpload} />
                <button type="button" onClick={() => screenshotInputRef.current?.click()} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium" style={{ color: muted }}><ImagePlus size={14} /> Screenshots{screenshots.length > 0 ? ` (${screenshots.length})` : ""}</button>
                <button type="button" onClick={() => setShowTaskHome(false)} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium" style={{ color: muted }}><Smartphone size={14} /> Capture</button>
              </div>
              <button type="button" onClick={openAssistantConversation} disabled={!taskPrompt.trim()} className="flex h-9 w-9 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 disabled:opacity-30" style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}><ArrowRight size={15} /></button>
            </div>
          </section>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {suggestions.map((s) => { const Icon = s.icon; return (
              <button key={s.id} type="button" onClick={() => { if (s.id === "compliance") { setSelectedAgent(s.agent); if (repoLabel) { addEvent(`Compliance scan started.`, "running"); onRunCompliance(); } else addEvent("Connect a repository first.", "warning"); return; } selectTaskSuggestion(s.agent, s.prompt, s.openWorkspace); }}
                className="group flex flex-col items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]" style={surface}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg transition-transform group-hover:scale-110" style={{ backgroundColor: `${s.accent}1a` }}><Icon size={15} style={{ color: s.accent }} /></div>
                <div><p className="text-xs font-semibold" style={{ color: head }}>{s.label}</p><p className="mt-0.5 text-[10px] leading-snug" style={{ color: muted }}>{s.description}</p></div>
              </button>
            ); })}
          </div>
          <section className="mt-5 rounded-xl border" style={surface}>
            <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: surface.borderColor }}>
              <div className="flex items-center gap-2"><Clock size={13} style={{ color: muted }} /><span className="text-xs font-semibold" style={{ color: head }}>Activity</span></div>
              {events.length > 1 && <button type="button" onClick={() => setShowTaskHome(false)} className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: muted }}>Open workspace <ChevronRight size={11} /></button>}
            </div>
            {events.length <= 1 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-9 text-center">
                <Bot size={22} style={{ color: muted, opacity: 0.45 }} />
                <p className="text-sm font-semibold" style={{ color: head }}>No tasks yet</p>
                <p className="max-w-xs text-xs" style={{ color: muted }}>Start a scan or screenshot review — activity will appear here.</p>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: surface.borderColor }}>
                {events.slice(0, 5).map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3 px-4 py-3">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${ev.kind === "pass" ? "bg-emerald-500" : ev.kind === "warning" ? "bg-amber-400" : ev.kind === "running" ? "bg-sky-400" : "bg-neutral-500"}`} />
                    <p className="flex-1 text-[11px] leading-relaxed" style={{ color: isDark ? "#d1d5db" : "#374151" }}>{ev.message}</p>
                    <time className="shrink-0 text-[10px]" style={{ color: muted }}>{ev.time}</time>
                  </div>
                ))}
              </div>
            )}
          </section>
          {repoLabel && (
            <div className="mt-3 flex items-center justify-between rounded-xl border px-4 py-3" style={surface}>
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <div><p className="text-xs font-semibold" style={{ color: head }}>{repoLabel}</p><p className="text-[10px]" style={{ color: muted }}>{engines.length} engine(s) · Score {repoMeta?.overallScore ?? "—"}/100</p></div>
              </div>
              <button type="button" onClick={onRunCompliance} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all hover:-translate-y-0.5" style={{ backgroundColor: isDark ? "rgba(52,211,153,0.12)" : "rgba(16,185,129,0.1)", color: "#10b981" }}>
                <ShieldCheck size={13} /> Rescan
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // AGENTS VIEW
  if (view === "agents") {
    return (
      <div className="h-full w-full overflow-y-auto" style={{ backgroundColor: bg }}>
        <div className="mx-auto max-w-[860px] px-4 pb-10 pt-6 sm:px-6">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: muted }}>Built-in</p><h1 className="mt-0.5 text-xl font-bold" style={{ color: head, fontFamily: "var(--font-display)" }}>Agents</h1></div>
            <nav className="flex items-center gap-1.5"><TabPill id="tasks" label="Tasks" /><TabPill id="agents" label="Agents" /><TabPill id="builds" label="Builds" /></nav>
          </header>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {agentCatalog.map((agent) => { const Icon = agent.icon; return (
              <article key={agent.id} className="flex flex-col rounded-xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md" style={surface}>
                <div className="flex items-center gap-3">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isDark ? agent.bg : agent.lightBg}`}><Icon size={16} className={isDark ? agent.color : agent.lightColor} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><h3 className="truncate text-sm font-semibold" style={{ color: head }}>{agent.name}</h3><span className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.07)" : "#f3f4f6", color: muted }}>{agent.badge}</span></div>
                    <p className="text-[10px]" style={{ color: muted }}>JWB CORE</p>
                  </div>
                </div>
                <p className="mt-3 flex-1 text-xs leading-relaxed" style={{ color: muted }}>{agent.description}</p>
                <div className="mt-4 flex items-center justify-between border-t pt-3" style={{ borderColor: surface.borderColor }}>
                  <button type="button" onClick={() => useAgentInTask(agent.id, agent.name)} className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-70" style={{ color: head }}>Use in task <ArrowRight size={11} /></button>
                  <span className="text-[10px]" style={{ color: muted }}>Device + repo</span>
                </div>
              </article>
            ); })}
          </div>
          <div className="mt-5 flex items-center justify-between rounded-xl border px-5 py-4" style={surface}>
            <div><p className="text-sm font-semibold" style={{ color: head }}>Custom agents</p><p className="mt-0.5 text-xs" style={{ color: muted }}>Compose a task with any combination of agents.</p></div>
            <button type="button" onClick={() => { setView("tasks"); setShowTaskHome(false); setShowInlineAssistant(false); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all hover:-translate-y-0.5" style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}>
              <Plus size={13} /> Compose task
            </button>
          </div>
        </div>
      </div>
    );
  }

  // BUILDS VIEW
  if (view === "builds") {
    return (
      <div className="h-full w-full overflow-y-auto" style={{ backgroundColor: bg }}>
        <div className="mx-auto max-w-[860px] space-y-4 px-4 pb-10 pt-6 sm:px-6">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: muted }}>Artifacts</p><h1 className="mt-0.5 text-xl font-bold" style={{ color: head, fontFamily: "var(--font-display)" }}>Builds</h1></div>
            <nav className="flex items-center gap-1.5"><TabPill id="tasks" label="Tasks" /><TabPill id="agents" label="Agents" /><TabPill id="builds" label="Builds" /></nav>
          </header>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-4" style={surface}>
            <div><p className="text-sm font-semibold" style={{ color: head }}>Build artifacts</p><p className="mt-0.5 text-xs" style={{ color: muted }}>Attach an IPA, APK, AAB, or ZIP to this review session.</p></div>
            <input id="input-artifact-upload" name="artifactUpload" ref={artifactInputRef} type="file" accept=".ipa,.apk,.aab,.zip" multiple className="hidden" onChange={handleArtifactUpload} />
            <button type="button" onClick={() => artifactInputRef.current?.click()} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all hover:-translate-y-0.5" style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}><Upload size={13} /> Attach build</button>
          </div>
          {buildArtifacts.length > 0 ? (
            <div className="overflow-hidden rounded-xl border" style={surface}>
              <div className="grid grid-cols-[minmax(0,1fr)_72px_96px_84px] border-b px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider" style={{ borderColor: surface.borderColor, color: muted }}><span>Artifact</span><span>Type</span><span>Attached</span><span>Status</span></div>
              {buildArtifacts.map((a) => (
                <div key={a.id} className="grid grid-cols-[minmax(0,1fr)_72px_96px_84px] items-center border-b px-5 py-3 last:border-0" style={{ borderColor: surface.borderColor }}>
                  <div><p className="truncate text-xs font-medium" style={{ color: head }}>{a.name}</p><p className="text-[10px]" style={{ color: muted }}>{formatBytes(a.size)}</p></div>
                  <span className="text-xs" style={{ color: muted }}>{a.type}</span><span className="text-xs" style={{ color: muted }}>{a.attachedAt}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500"><CheckCircle2 size={11} /> Attached</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed text-center" style={{ borderColor: surface.borderColor }}>
              <FileArchive size={24} style={{ color: muted, opacity: 0.45 }} />
              <div><p className="text-sm font-semibold" style={{ color: head }}>No build artifacts yet</p><p className="mt-0.5 text-xs" style={{ color: muted }}>Files are kept for this browser session.</p></div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-4" style={surface}>
            <div><p className="text-sm font-semibold" style={{ color: head }}>Compliance review</p><p className="mt-0.5 text-xs" style={{ color: muted }}>{repoLabel ? `Scan available for ${repoLabel}.` : "Connect a repository to run the scanner."}</p></div>
            <button type="button" disabled={!repoLabel} onClick={onRunCompliance} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold disabled:opacity-40 transition-all hover:-translate-y-0.5" style={{ backgroundColor: isDark ? "#ffffff" : "#111827", color: isDark ? "#000000" : "#ffffff" }}>
              <ShieldCheck size={13} /> Run compliance scan
            </button>
          </div>
        </div>
      </div>
    );
  }

  // TASK WORKSPACE (split pane)
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b px-5 py-3" style={{ backgroundColor: isDark ? "#070709" : "#ffffff", borderColor: surface.borderColor }}>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => { setShowTaskHome(true); setShowInlineAssistant(false); setAssistantAutoPrompt(null); }} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold" style={{ color: muted }}>
            <ArrowLeft size={13} /> Tasks
          </button>
          <span className="h-4 w-px" style={{ backgroundColor: surface.borderColor }} />
          <span className="text-xs font-semibold" style={{ color: head }}>{showInlineAssistant ? "AI Assistant" : `Review Workspace · ${activeAgent.name}`}</span>
        </div>
        <div className="flex gap-2">
          {!showInlineAssistant && <button type="button" onClick={openAssistantConversation} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold" style={{ borderColor: surface.borderColor, color: muted }}><MessageSquare size={12} /> Ask AI</button>}
          {showInlineAssistant && <button type="button" onClick={() => { setShowInlineAssistant(false); setAssistantAutoPrompt(null); }} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold" style={{ borderColor: surface.borderColor, color: muted }}><ArrowLeft size={12} /> Review tools</button>}
        </div>
      </div>

      {showInlineAssistant ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          <AiChatPanel className="min-h-0 flex-1" placeholder="Ask about this review, your repository, or next steps..."
            initialContext={`You are helping with a review for ${repoLabel || "the current project"}. ${screenshotCtx} Do not claim to have visually inspected screenshots.`}
            autoPrompt={assistantAutoPrompt} onAutoPromptConsumed={() => setAssistantAutoPrompt(null)}
            workspacePath={workspacePath} repoName={repoLabel} issues={chatIssues}
            repoContext={{ repoName: repoLabel || undefined, overallScore: repoMeta?.overallScore, certificationLevel: certificationLevel || undefined, languageBreakdown: repoMeta?.languageBreakdown || [], topIssues: chatIssues.slice(0, 8), engineScores: engines.map((e) => ({ id: e.id, name: e.name, score: e.score })), screenshotReview: screenshotCtx }}
            workspaceFiles={workspaceFiles.slice(0, 8)} lightMode={lightMode} persistenceKey={`task-review-${repoLabel || "none"}`}
            quickActions={[{ label: "Summarise findings", prompt: "Summarise the current repository and screenshot review findings." }, { label: "Prioritise fixes", prompt: "Prioritise the next fixes based on findings and review notes." }]} />
        </div>
      ) : (
        <div ref={reviewWorkspaceRef} className="min-h-0 flex-1 overflow-hidden" style={{ display: "grid", gridTemplateColumns: `${reviewPaneSplit}% 8px minmax(0,1fr)` }}>
          {/* Left: task control */}
          <section className="flex min-h-0 flex-col overflow-y-auto border-r" style={surface}>
            <div className="border-b p-4" style={{ borderColor: surface.borderColor }}>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-bold" style={{ color: head }}>New task</p>
                <select id="select-agent" name="selectedAgent" value={selectedAgent} onChange={(e) => setSelectedAgent(e.target.value)} className="h-7 rounded-md border px-1.5 text-xs" style={{ color: isDark ? "#e5e7eb" : "#374151", backgroundColor: isDark ? "#141416" : "#f9fafb", borderColor: surface.borderColor }}>
                  {agentCatalog.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <textarea id="input-task-prompt-workspace" name="taskPrompt" value={taskPrompt} onChange={(e) => setTaskPrompt(e.target.value)} placeholder="Describe the task..." className="min-h-[80px] w-full resize-y rounded-lg border p-3 text-xs outline-none" style={{ color: isDark ? "#f3f4f6" : "#111827", backgroundColor: isDark ? "#070709" : "#f9fafb", borderColor: surface.borderColor }} />
              <div className="mt-2.5 flex items-center justify-between">
                <div className="flex gap-1.5">
                  <input id="input-screenshot-upload-workspace" name="screenshotUploadWorkspace" ref={screenshotInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleScreenshotUpload} />
                  <button type="button" onClick={() => screenshotInputRef.current?.click()} className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold" style={{ borderColor: surface.borderColor, color: muted }}>
                    <ImagePlus size={12} /> {screenshots.length > 0 ? `${screenshots.length} attached` : "Add screenshots"}
                  </button>
                </div>
                <button type="button" onClick={() => void startTask()} disabled={!taskPrompt.trim() || isSubmittingMobileArtifact} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold disabled:opacity-40 transition-all hover:-translate-y-0.5" style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}>
                  <Bot size={13} /> {isSubmittingMobileArtifact ? "Submitting..." : "Run agent"}
                </button>
              </div>
            </div>
            <div className="border-b p-4" style={{ borderColor: surface.borderColor }}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest" style={{ color: muted }}>App reference URL</p>
              <div className="flex gap-1.5">
                <input id="input-capture-url" name="captureUrl" value={captureUrl} onChange={(e) => setCaptureUrl(e.target.value)} type="url" placeholder="https://your-app.example.com" className="h-8 min-w-0 flex-1 rounded-lg border px-2.5 text-xs" style={{ color: isDark ? "#f3f4f6" : "#111827", backgroundColor: isDark ? "#070709" : "#f9fafb", borderColor: surface.borderColor }} />
                <button type="button" onClick={openCaptureUrl} className="h-8 rounded-lg border px-2 text-[11px] font-semibold" style={{ borderColor: surface.borderColor, color: muted }}>Open</button>
                <button type="button" disabled={isCapturing} onClick={captureLiveApp} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold disabled:opacity-50" style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}>
                  <Smartphone size={12} /> {isCapturing ? "..." : "Capture"}
                </button>
              </div>
              <p className="mt-1.5 text-[10px]" style={{ color: muted }}>Avoid capturing real patient data.</p>
            </div>
            <div className="flex flex-wrap gap-1.5 border-b px-4 py-3" style={{ borderColor: surface.borderColor }}>
              {[["visual-qa", "Screenshot QA"], ["qa", "QA Sweep"], ["compliance", "Compliance"], ["full", "Full Sweep"]].map(([id, label]) => (
                <button key={id} type="button" onClick={() => setSelectedAgent(id)} className="h-7 rounded-full border px-2.5 text-[11px] font-semibold transition-all" style={{ borderColor: selectedAgent === id ? (isDark ? "rgba(255,255,255,0.2)" : "#111827") : surface.borderColor, color: selectedAgent === id ? head : muted, backgroundColor: selectedAgent === id ? (isDark ? "rgba(255,255,255,0.07)" : "#f3f4f6") : "transparent" }}>{label}</button>
              ))}
            </div>
            {mobileRuntimeResult && (
              <div className="border-b p-4" style={{ borderColor: surface.borderColor }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2"><Smartphone size={13} className={mobileRuntimeResult.runtimeTest.status === "passed" ? "text-emerald-500" : mobileRuntimeResult.runtimeTest.status === "failed" ? "text-rose-500" : "text-amber-400"} /><span className="truncate text-xs font-semibold" style={{ color: head }}>{mobileRuntimeResult.originalName}</span></div>
                  <span className="text-[10px] font-bold uppercase" style={{ color: mobileRuntimeResult.runtimeTest.status === "passed" ? "#10b981" : mobileRuntimeResult.runtimeTest.status === "failed" ? "#ef4444" : muted }}>{mobileRuntimeResult.runtimeTest.status.replace(/_/g, " ")}</span>
                </div>
                <p className="mt-1 text-[11px]" style={{ color: muted }}>{mobileRuntimeResult.runtimeTest.message}</p>
                {getFirebaseUrl(mobileRuntimeResult.runtimeTest.resultStoragePath) && <a className="mt-1.5 inline-flex text-[11px] font-semibold text-emerald-500 underline underline-offset-2" href={getFirebaseUrl(mobileRuntimeResult.runtimeTest.resultStoragePath)} target="_blank" rel="noreferrer">Open Firebase results</a>}
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <div className="mb-3 flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: muted }}>Run log</p><span className="text-[10px]" style={{ color: muted }}>{events.length}</span></div>
              <div className="space-y-3">
                {events.map((ev) => (
                  <div key={ev.id} className="flex gap-2.5">
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${ev.kind === "pass" ? "bg-emerald-500" : ev.kind === "warning" ? "bg-amber-400" : ev.kind === "running" ? "bg-sky-400" : "bg-neutral-500"}`} />
                    <div className="min-w-0"><p className="text-[11px] leading-relaxed" style={{ color: isDark ? "#d1d5db" : "#374151" }}>{ev.message}</p><time className="text-[10px]" style={{ color: muted }}>{ev.time}</time></div>
                  </div>
                ))}
              </div>
              {repoLabel && (
                <div className="mt-5 flex items-center justify-between rounded-xl border px-3 py-2.5" style={surface}>
                  <div><p className="text-xs font-semibold" style={{ color: head }}>Repository readiness</p><p className="text-[10px]" style={{ color: muted }}>{engines.length} checks · {repoMeta?.overallScore ?? "—"}/100</p></div>
                  <button type="button" onClick={onRunCompliance} className="text-xs font-semibold text-emerald-500">Rescan</button>
                </div>
              )}
            </div>
          </section>

          {/* Resize handle */}
          <div role="separator" aria-orientation="vertical" tabIndex={0}
            onPointerDown={(e) => { e.preventDefault(); isResizingRef.current = true; document.body.style.cursor = "col-resize"; document.body.style.userSelect = "none"; }}
            onKeyDown={(e) => { if (e.key === "ArrowLeft") setReviewPaneSplit((v) => Math.max(28, v - 3)); if (e.key === "ArrowRight") setReviewPaneSplit((v) => Math.min(62, v + 3)); }}
            className="group flex cursor-col-resize touch-none items-center justify-center outline-none" style={{ touchAction: "none" }}>
            <span className={`h-10 w-0.5 rounded-full transition-colors ${isDark ? "bg-white/10 group-hover:bg-white/25" : "bg-gray-200 group-hover:bg-gray-400"}`} />
          </div>

          {/* Right: screenshot review */}
          <section className="flex min-h-0 flex-col overflow-hidden" style={surface}>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-3" style={{ borderColor: surface.borderColor }}>
              <div className="flex items-center gap-2">
                <Smartphone size={14} style={{ color: muted }} />
                <span className="text-xs font-semibold" style={{ color: head }}>Screenshot Review</span>
                {totalFindings > 0 && <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">{totalFindings} finding{totalFindings !== 1 ? "s" : ""}</span>}
              </div>
              <div className="flex items-center gap-2">
                <select id="select-platform" name="platform" value={platform} onChange={(e) => setPlatform(e.target.value)} className="h-7 rounded-md border px-1.5 text-xs" style={{ color: isDark ? "#e5e7eb" : "#374151", backgroundColor: isDark ? "#141416" : "#f9fafb", borderColor: surface.borderColor }}><option>iOS</option><option>Android</option></select>
                <button type="button" disabled={!screenshots.length} onClick={runScreenshotChecks} className="h-7 rounded-md border px-2.5 text-[11px] font-semibold disabled:opacity-40" style={{ borderColor: surface.borderColor, color: muted }}>Run checks</button>
                <button type="button" disabled={!selectedScreenshot} onClick={() => setIsPinMode((v) => !v)} className="h-7 rounded-md border px-2.5 text-[11px] font-semibold disabled:opacity-40" style={{ borderColor: isPinMode ? "#f59e0b" : surface.borderColor, color: isPinMode ? "#f59e0b" : muted }}>{isPinMode ? "Click to pin" : "Mark issue"}</button>
              </div>
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden xl:grid-cols-[minmax(0,1fr)_256px]">
              <div className="flex min-h-[280px] items-center justify-center overflow-auto p-5" style={{ backgroundColor: isDark ? "#050506" : "#f3f4f6" }} onClick={markScreenshotPosition}>
                {selectedScreenshot?.url ? (
                  <div className="relative max-h-full max-w-full" style={{ cursor: isPinMode ? "crosshair" : "default" }}>
                    <img src={selectedScreenshot.url} alt={selectedScreenshot.name} className="block max-h-[520px] max-w-full rounded-md object-contain shadow-xl" />
                    {selectedScreenshot.findings.filter((f) => f.x !== undefined && f.y !== undefined).map((f, i) => (
                      <span key={f.id} className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-rose-500 text-[10px] font-black text-white shadow" style={{ left: `${f.x}%`, top: `${f.y}%` }}>{i + 1}</span>
                    ))}
                    {pendingPin && <span className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-amber-500 text-[10px] font-black text-white shadow" style={{ left: `${pendingPin.x}%`, top: `${pendingPin.y}%` }}>+</span>}
                  </div>
                ) : (
                  <div className="flex max-w-xs flex-col items-center gap-3 text-center">
                    <ImagePlus size={28} strokeWidth={1.5} style={{ color: muted, opacity: 0.5 }} />
                    <p className="text-sm font-semibold" style={{ color: head }}>No screenshot attached</p>
                    <p className="text-xs" style={{ color: muted }}>Capture the app or upload a screenshot to see it here.</p>
                    <button type="button" onClick={() => screenshotInputRef.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-bold" style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}><ImagePlus size={13} /> Upload screenshot</button>
                  </div>
                )}
              </div>
              <aside className="flex min-h-0 flex-col overflow-hidden border-t xl:border-l xl:border-t-0" style={{ borderColor: surface.borderColor }}>
                <div className="border-b p-3" style={{ borderColor: surface.borderColor }}>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: muted }}>Screenshots ({screenshots.length})</p>
                    <button type="button" onClick={() => screenshotInputRef.current?.click()} style={{ color: muted }}><Plus size={12} /></button>
                  </div>
                  <div className="max-h-[72px] space-y-0.5 overflow-y-auto">
                    {screenshots.map((s) => (
                      <div key={s.id} className="flex items-center gap-1">
                        <button type="button" onClick={() => setSelectedScreenshotId(s.id)} className="min-w-0 flex-1 truncate rounded px-2 py-1 text-left text-[11px]" style={{ color: selectedScreenshot?.id === s.id ? head : muted, backgroundColor: selectedScreenshot?.id === s.id ? (isDark ? "rgba(255,255,255,0.07)" : "#f3f4f6") : "transparent" }}>{s.name}</button>
                        <button type="button" onClick={() => removeScreenshot(s)} style={{ color: muted }}><X size={11} /></button>
                      </div>
                    ))}
                  </div>
                  {selectedScreenshot && (
                    <div className="mt-2">
                      <p className="text-[10px]" style={{ color: muted }}>{selectedScreenshot.width}x{selectedScreenshot.height} · {formatBytes(selectedScreenshot.size)} · {platform}</p>
                      {selectedScreenshot.referenceUrl && <p className="mt-0.5 break-all text-[10px]" style={{ color: muted }}>Ref: {selectedScreenshot.referenceUrl}</p>}
                      <button type="button" onClick={() => void downloadScreenshotEvidence(selectedScreenshot)} className="mt-1.5 inline-flex h-6 items-center gap-1 rounded-md border px-2 text-[10px] font-semibold" style={{ borderColor: surface.borderColor, color: muted }}><Download size={10} /> Export + evidence</button>
                    </div>
                  )}
                </div>
                {pendingPin && (
                  <div className="space-y-2 border-b p-3" style={{ borderColor: surface.borderColor }}>
                    <input id="input-finding-title" name="findingTitle" value={findingTitle} onChange={(e) => setFindingTitle(e.target.value)} placeholder="Issue title" className="h-8 w-full rounded-lg border px-2.5 text-xs" style={{ backgroundColor: isDark ? "#070709" : "#f9fafb", color: isDark ? "#fff" : "#111827", borderColor: surface.borderColor }} />
                    <textarea id="input-finding-detail" name="findingDetail" value={findingDetail} onChange={(e) => setFindingDetail(e.target.value)} placeholder="What looks wrong?" className="min-h-12 w-full rounded-lg border p-2 text-xs" style={{ backgroundColor: isDark ? "#070709" : "#f9fafb", color: isDark ? "#fff" : "#111827", borderColor: surface.borderColor }} />
                    <div className="flex gap-2">
                      <select id="select-finding-severity" name="findingSeverity" value={findingSeverity} onChange={(e) => setFindingSeverity(e.target.value as FindingSeverity)} className="h-7 flex-1 rounded-md border px-1.5 text-xs" style={{ backgroundColor: isDark ? "#141416" : "#f9fafb", color: isDark ? "#e5e7eb" : "#374151", borderColor: surface.borderColor }}>
                        <option value="critical">Critical</option><option value="warning">Warning</option><option value="info">Info</option>
                      </select>
                      <button type="button" onClick={saveFinding} disabled={!findingTitle.trim()} className="h-7 rounded-md px-3 text-xs font-bold disabled:opacity-40" style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}>Save</button>
                    </div>
                  </div>
                )}
                <div className="min-h-0 flex-1 overflow-y-auto p-3">
                  <div className="mb-2 flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: muted }}>Findings</p><span className="text-[10px]" style={{ color: muted }}>{totalFindings}</span></div>
                  {selectedScreenshot?.findings.length ? (
                    <div className="space-y-2">
                      {selectedScreenshot.findings.map((f, i) => (
                        <article key={f.id} className="rounded-lg border p-2.5" style={{ borderColor: surface.borderColor, backgroundColor: isDark ? "rgba(255,255,255,0.025)" : "#f9fafb" }}>
                          <div className="flex items-start gap-2">
                            {f.severity === "critical" ? <AlertTriangle size={12} className="mt-0.5 shrink-0 text-rose-500" /> : f.severity === "warning" ? <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-400" /> : <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-sky-500" />}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{f.title}</p>
                              <p className="mt-0.5 text-[10px] leading-relaxed" style={{ color: muted }}>{f.detail}</p>
                              <span className="mt-1 block text-[9px] uppercase tracking-wider" style={{ color: muted }}>{f.source === "manual" ? `Manual #${i + 1}` : "Image check"}</span>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-dashed p-3 text-[11px]" style={{ color: muted, borderColor: surface.borderColor }}>{selectedScreenshot ? "No findings for this screenshot." : "Select a screenshot to view findings."}</p>
                  )}
                </div>
              </aside>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
