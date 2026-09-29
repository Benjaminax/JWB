import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  CircleHelp,
  Download,
  FileArchive,
  ImagePlus,
  MessageSquare,
  Plus,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { BadgeLevel } from "../../components/ui";
import type { FileData } from "./DashboardData";
import { AiChatPanel } from "../../components/ai/AiChatPanel";
import aiAssistantImage from "../../assets/AI PIC.webp";
import { api } from "../../lib/api";

type WorkflowView = "tasks" | "agents" | "builds";
type FindingSeverity = "critical" | "warning" | "info";

type ScreenshotFinding = {
  id: string;
  title: string;
  detail: string;
  severity: FindingSeverity;
  source: "image-check" | "manual";
  x?: number;
  y?: number;
};

type ScreenshotAsset = {
  id: string;
  name: string;
  url: string;
  size: number;
  width: number;
  height: number;
  findings: ScreenshotFinding[];
  referenceUrl?: string;
  capturedAt?: string;
};

type BuildArtifact = {
  id: string;
  name: string;
  size: number;
  type: string;
  attachedAt: string;
  file: File;
};

type MobileRuntimeResult = {
  artifactId: string;
  originalName: string;
  runtimeTest: {
    platform: "android" | "ios";
    status: string;
    message: string;
    matrixId?: string;
    resultStoragePath?: string;
  };
};

type RunEvent = {
  id: string;
  message: string;
  time: string;
  kind: "info" | "pass" | "warning" | "running";
};

type VisualWorkflowTabProps = {
  isDark: boolean;
  connectedRepo: string;
  selectedRepo: string;
  workspacePath: string | null;
  workspaceFiles: FileData[];
  lightMode: boolean;
  repoMeta: {
    overallScore: number;
    languageBreakdown: { name: string; percent: number }[];
  } | null;
  certificationLevel: BadgeLevel | null;
  engines: Array<{ id: string; name: string; score: number }>;
  onNavigateToEngine: (engineId: string) => void;
  onRunCompliance: () => void;
};

const agentCatalog = [
  { id: "visual-qa", name: "Screenshot QA", description: "Review screenshot framing, resolution, and marked visual issues.", icon: ScanLine, color: "text-sky-400", bg: "bg-sky-500/10", lightColor: "text-sky-700", lightBg: "bg-sky-100" },
  { id: "compliance", name: "Compliance", description: "Run repository checks against the configured health-app rules.", icon: ShieldCheck, color: "text-emerald-400", bg: "bg-emerald-500/10", lightColor: "text-emerald-700", lightBg: "bg-emerald-100" },
  { id: "qa", name: "QA sweep", description: "Collect device screenshots and organize review findings.", icon: CircleHelp, color: "text-amber-400", bg: "bg-amber-500/10", lightColor: "text-amber-700", lightBg: "bg-amber-100" },
  { id: "metadata", name: "ASO metadata", description: "Prepare store listing text and review notes.", icon: Sparkles, color: "text-violet-400", bg: "bg-violet-500/10", lightColor: "text-violet-700", lightBg: "bg-violet-100" },
  { id: "full", name: "Full sweep", description: "Combine screenshot checks with a repository compliance scan.", icon: Activity, color: "text-rose-400", bg: "bg-rose-500/10", lightColor: "text-rose-700", lightBg: "bg-rose-100" },
];

const formatBytes = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const timestamp = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function getFirebaseResultsUrl(storagePath?: string): string | undefined {
  if (!storagePath?.startsWith("gs://")) return undefined;
  const [bucket, ...pathParts] = storagePath.slice("gs://".length).split("/");
  if (!bucket || pathParts.length === 0) return undefined;
  const encodedPath = pathParts.map((part) => encodeURIComponent(part)).join("/");
  return `https://console.cloud.google.com/storage/browser/${encodeURIComponent(bucket)}/${encodedPath}`;
}

export function VisualWorkflowTab({
  isDark,
  connectedRepo,
  selectedRepo,
  workspacePath,
  workspaceFiles,
  lightMode,
  repoMeta,
  certificationLevel,
  engines,
  onRunCompliance,
}: VisualWorkflowTabProps) {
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
  const [events, setEvents] = useState<RunEvent[]>([
    { id: "ready", message: "Workspace ready. Attach screenshots or start a compliance scan.", time: timestamp(), kind: "info" },
  ]);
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
  const isResizingReviewPaneRef = useRef(false);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const artifactInputRef = useRef<HTMLInputElement>(null);
  const taskPromptRef = useRef<HTMLTextAreaElement>(null);
  const screenshotsRef = useRef<ScreenshotAsset[]>([]);

  const selectedScreenshot = screenshots.find((screenshot) => screenshot.id === selectedScreenshotId) ?? screenshots[0] ?? null;
  const activeAgent = agentCatalog.find((agent) => agent.id === selectedAgent) ?? agentCatalog[0];
  const totalFindings = screenshots.reduce((count, screenshot) => count + screenshot.findings.length, 0);

  useEffect(() => {
    screenshotsRef.current = screenshots;
  }, [screenshots]);

  useEffect(() => () => {
    screenshotsRef.current.forEach((screenshot) => URL.revokeObjectURL(screenshot.url));
  }, []);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (!isResizingReviewPaneRef.current || !reviewWorkspaceRef.current) return;
      const bounds = reviewWorkspaceRef.current.getBoundingClientRect();
      if (!bounds.width) return;
      const nextSplit = ((event.clientX - bounds.left) / bounds.width) * 100;
      setReviewPaneSplit(Math.max(28, Math.min(62, nextSplit)));
    };

    const stopResizing = () => {
      if (!isResizingReviewPaneRef.current) return;
      isResizingReviewPaneRef.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopResizing);
    window.addEventListener("pointercancel", stopResizing);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopResizing);
      window.removeEventListener("pointercancel", stopResizing);
      stopResizing();
    };
  }, []);

  const startReviewPaneResize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    isResizingReviewPaneRef.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const handleReviewPaneResizeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setReviewPaneSplit((value) => Math.max(28, value - 3));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setReviewPaneSplit((value) => Math.min(62, value + 3));
    }
  };

  useEffect(() => {
    const artifactId = mobileRuntimeResult?.artifactId;
    const status = mobileRuntimeResult?.runtimeTest.status;
    if (!artifactId || !["submitted", "running"].includes(status || "")) return;

    let cancelled = false;
    const pollStatus = async () => {
      try {
        const result = await api.get(`/github/mobile-artifacts/${encodeURIComponent(artifactId)}`) as MobileRuntimeResult;
        if (!cancelled) setMobileRuntimeResult(result);
      } catch (error) {
        if (!cancelled) addEvent(error instanceof Error ? error.message : "Could not refresh Firebase test status.", "warning");
      }
    };

    const timer = window.setInterval(() => void pollStatus(), 5000);
    void pollStatus();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [mobileRuntimeResult?.artifactId, mobileRuntimeResult?.runtimeTest.status]);

  const addEvent = (message: string, kind: RunEvent["kind"] = "info") => {
    setEvents((previous) => [{ id: `${Date.now()}-${Math.random()}`, message, time: timestamp(), kind }, ...previous].slice(0, 40));
  };

  const inspectImage = (file: File): Promise<ScreenshotAsset> => new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const findings: ScreenshotFinding[] = [];
      if (image.naturalWidth < 640 || image.naturalHeight < 960) {
        findings.push({
          id: `${file.name}-resolution`,
          title: "Low screenshot resolution",
          detail: `Image is ${image.naturalWidth} x ${image.naturalHeight}; store previews usually need a larger source image.`,
          severity: "warning",
          source: "image-check",
        });
      }
      const aspectRatio = image.naturalWidth / image.naturalHeight;
      if (aspectRatio > 0.8) {
        findings.push({
          id: `${file.name}-aspect`,
          title: "Wide framing",
          detail: "This image is wider than a typical portrait phone screenshot. Check the selected store placement.",
          severity: "info",
          source: "image-check",
        });
      }
      if (file.size > 10 * 1024 * 1024) {
        findings.push({
          id: `${file.name}-size`,
          title: "Large image file",
          detail: `${formatBytes(file.size)} may be slow to upload or review.`,
          severity: "warning",
          source: "image-check",
        });
      }
      resolve({
        id: `${Date.now()}-${Math.random()}`,
        name: file.name,
        url,
        size: file.size,
        width: image.naturalWidth,
        height: image.naturalHeight,
        findings,
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ id: `${Date.now()}-${Math.random()}`, name: file.name, url: "", size: file.size, width: 0, height: 0, findings: [{ id: `${file.name}-decode`, title: "Image could not be decoded", detail: "Try exporting this screenshot as PNG or JPEG.", severity: "critical", source: "image-check" }] });
    };
    image.src = url;
  });

  const handleScreenshotUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    const rejected = files.length - imageFiles.length;
    if (rejected > 0) addEvent(`${rejected} non-image file${rejected === 1 ? "" : "s"} skipped.`, "warning");
    if (!imageFiles.length) return;
    const newScreenshots = await Promise.all(imageFiles.map(inspectImage));
    setScreenshots((previous) => [...previous, ...newScreenshots]);
    setSelectedScreenshotId(newScreenshots[0].id);
    addEvent(`${newScreenshots.length} screenshot${newScreenshots.length === 1 ? "" : "s"} attached and checked for image quality.`, "pass");
  };

  const openCaptureUrl = () => {
    try {
      const url = new URL(captureUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Unsupported URL protocol");
      window.open(url.href, "_blank", "noopener,noreferrer");
    } catch {
      addEvent("Enter a valid HTTP or HTTPS app URL before opening it.", "warning");
    }
  };

  const captureLiveApp = async () => {
    let route: string;
    try {
      const url = new URL(captureUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Unsupported URL protocol");
      route = url.href;
    } catch {
      addEvent("Enter a valid HTTP or HTTPS app URL before capturing.", "warning");
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      addEvent("This browser does not support tab capture. Upload a screenshot instead.", "warning");
      return;
    }

    setIsCapturing(true);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();
      await new Promise<void>((resolve) => {
        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) resolve();
        else video.addEventListener("loadeddata", () => resolve(), { once: true });
      });
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      const imageBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!imageBlob) throw new Error("Could not encode the captured screen");

      const capturedAt = new Date().toISOString();
      const file = new File([imageBlob], `app-capture-${Date.now()}.png`, { type: "image/png" });
      const screenshot = await inspectImage(file);
      const capturedScreenshot = { ...screenshot, referenceUrl: route, capturedAt };
      setScreenshots((previous) => [...previous, capturedScreenshot]);
      setSelectedScreenshotId(capturedScreenshot.id);
      addEvent(`Captured a screen with reference URL ${route} at ${new Date(capturedAt).toLocaleString()}.`, "pass");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Screen capture failed";
      addEvent(`App capture cancelled or failed: ${message}`, "warning");
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
      setIsCapturing(false);
    }
  };

  const downloadScreenshotEvidence = async (screenshot: ScreenshotAsset) => {
    if (!screenshot.url) return;
    const imageBlob = await fetch(screenshot.url).then((response) => response.blob());
    const imageName = `${screenshot.name.replace(/[^a-z0-9._-]+/gi, "-")}.png`;
    const downloadBlob = (blob: Blob, name: string) => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = name;
      link.click();
      URL.revokeObjectURL(link.href);
    };
    downloadBlob(imageBlob, imageName);
    downloadBlob(new Blob([JSON.stringify({
      screenshot: imageName,
      repository: connectedRepo || selectedRepo || null,
      referenceUrl: screenshot.referenceUrl || null,
      capturedAt: screenshot.capturedAt || null,
      findings: screenshot.findings,
    }, null, 2)], { type: "application/json" }), `${imageName}.json`);
  };

  const handleArtifactUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    const accepted = files.filter((file) => /\.(ipa|aab|apk|zip)$/i.test(file.name));
    const rejected = files.length - accepted.length;
    if (rejected > 0) addEvent(`${rejected} unsupported build file${rejected === 1 ? "" : "s"} skipped.`, "warning");
    if (!accepted.length) return;
    setBuildArtifacts((previous) => [
      ...accepted.map((file) => ({ id: `${Date.now()}-${Math.random()}`, name: file.name, size: file.size, type: file.name.split(".").pop()?.toUpperCase() ?? "BUILD", attachedAt: timestamp(), file })),
      ...previous,
    ]);
    addEvent(`${accepted.length} build artifact${accepted.length === 1 ? "" : "s"} attached for review.`, "pass");
  };

  const runScreenshotChecks = () => {
    if (!screenshots.length) {
      addEvent("Attach a screenshot before running image checks.", "warning");
      return;
    }
    const findings = screenshots.reduce((count, screenshot) => count + screenshot.findings.length, 0);
    addEvent(`Image checks complete: ${screenshots.length} screenshot${screenshots.length === 1 ? "" : "s"} inspected, ${findings} file-quality finding${findings === 1 ? "" : "s"}.`, findings ? "warning" : "pass");
  };

  const startTask = async () => {
    const prompt = taskPrompt.trim();
    if (!prompt) {
      addEvent("Describe the review task before starting.", "warning");
      return;
    }

    if (selectedAgent === "metadata") {
      setAssistantAutoPrompt(prompt);
      setTaskPrompt("");
      setShowTaskHome(false);
      setView("tasks");
      setShowInlineAssistant(true);
      return;
    }

    addEvent(`Started ${activeAgent.name}: ${prompt}`, "running");
    if (selectedAgent === "visual-qa" || selectedAgent === "qa" || selectedAgent === "full") runScreenshotChecks();

    const mobileArtifact = buildArtifacts.find((artifact) => /\.(apk|ipa)$/i.test(artifact.name));
    if (mobileArtifact) {
      if (mobileArtifact.size > 500 * 1024 * 1024) {
        addEvent(`${mobileArtifact.name} exceeds the 500 MB mobile upload limit.`, "warning");
      } else {
        setIsSubmittingMobileArtifact(true);
        addEvent(`Submitting ${mobileArtifact.name} to Firebase Test Lab.`, "running");
        try {
          const result = await api.upload("/github/mobile-artifacts", mobileArtifact.file) as MobileRuntimeResult;
          setMobileRuntimeResult(result);
          const resultKind = ["failed", "no_artifact", "requires_xctest_bundle", "not_configured"].includes(result.runtimeTest.status)
            ? "warning"
            : result.runtimeTest.status === "passed" ? "pass" : "running";
          addEvent(result.runtimeTest.message, resultKind);
        } catch (error) {
          addEvent(error instanceof Error ? error.message : "Could not submit the mobile package to Firebase Test Lab.", "warning");
        } finally {
          setIsSubmittingMobileArtifact(false);
        }
      }
    } else if (["visual-qa", "qa", "full"].includes(selectedAgent)) {
      addEvent("No APK or IPA is attached for cloud device testing. Attach an Android APK to run Firebase Robo testing.", "warning");
    }

    if (selectedAgent === "compliance" || selectedAgent === "full") {
      if (connectedRepo || selectedRepo) {
        addEvent(`Repository compliance scan started for ${connectedRepo || selectedRepo}.`, "running");
        onRunCompliance();
      } else {
        addEvent("Connect a repository before starting a compliance scan.", "warning");
      }
    }
    setTaskPrompt("");
  };

  const startAssistantConversation = () => {
    const prompt = taskPrompt.trim();
    if (!prompt) return;
    setAssistantAutoPrompt(prompt);
    setTaskPrompt("");
    setShowTaskHome(false);
    setView("tasks");
    setShowInlineAssistant(true);
  };

  const openAssistantConversation = () => {
    const prompt = taskPrompt.trim();
    if (prompt) {
      setAssistantAutoPrompt(prompt);
      setTaskPrompt("");
    }
    setShowTaskHome(false);
    setView("tasks");
    setShowInlineAssistant(true);
  };

  const selectTaskSuggestion = (agentId: string, prompt: string, openReviewWorkspace = false) => {
    setSelectedAgent(agentId);
    setTaskPrompt(prompt);
    if (openReviewWorkspace) setShowTaskHome(false);
  };

  const useAgentInTask = (agentId: string, agentName: string) => {
    const prompts: Record<string, string> = {
      "visual-qa": "Review the attached app screenshots for framing, resolution, and visible UI issues.",
      compliance: "Run the health-app compliance scan on the connected repository and summarize the highest-priority findings.",
      qa: "Review the attached device screenshots and organize any visible issues by severity.",
      metadata: "Draft accurate App Store and Google Play listing metadata and reviewer notes for the connected health app. Do not invent product or compliance claims.",
      full: "Review the attached app screenshots and run a compliance scan on the connected repository.",
    };
    const prompt = prompts[agentId] || `Use the ${agentName} agent to review this connected project.`;

    setSelectedAgent(agentId);
    setTaskPrompt(prompt);
    setView("tasks");
    setShowInlineAssistant(false);
    setShowTaskHome(agentId === "metadata");

    if (agentId === "metadata") {
      setAssistantAutoPrompt(prompt);
      setTaskPrompt("");
      setShowInlineAssistant(true);
      return;
    }

    addEvent(`${agentName} task prepared. Review the inputs, then start the task.`, "info");
  };

  const markScreenshotPosition = (event: MouseEvent<HTMLDivElement>) => {
    if (!isPinMode || !selectedScreenshot?.url) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPendingPin({
      x: Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100)),
    });
    setIsPinMode(false);
  };

  const saveFinding = () => {
    if (!selectedScreenshot || !findingTitle.trim()) return;
    const finding: ScreenshotFinding = {
      id: `${Date.now()}-${Math.random()}`,
      title: findingTitle.trim(),
      detail: findingDetail.trim() || "Manually marked during screenshot review.",
      severity: findingSeverity,
      source: "manual",
      ...pendingPin,
    };
    setScreenshots((previous) => previous.map((screenshot) => screenshot.id === selectedScreenshot.id
      ? { ...screenshot, findings: [...screenshot.findings, finding] }
      : screenshot));
    addEvent(`Finding added to ${selectedScreenshot.name}: ${finding.title}.`, findingSeverity === "critical" ? "warning" : "info");
    setFindingTitle("");
    setFindingDetail("");
    setPendingPin(null);
  };

  const removeScreenshot = (screenshot: ScreenshotAsset) => {
    URL.revokeObjectURL(screenshot.url);
    setScreenshots((previous) => previous.filter((item) => item.id !== screenshot.id));
    setSelectedScreenshotId((previous) => previous === screenshot.id ? null : previous);
  };

  const surfaceStyle = { backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" };
  const subtleText = isDark ? "#9ca3af" : "#6b7280";
  const chatIssues = workspaceFiles.flatMap((file) => (file.issues || []).map((issue) => ({
    file: file.path,
    line: issue.line || 1,
    message: issue.message,
    severity: issue.severity || "warning",
  })));
  const screenshotReviewContext = selectedScreenshot
    ? `Selected screenshot: ${selectedScreenshot.name} (${selectedScreenshot.width} x ${selectedScreenshot.height}). Local findings: ${selectedScreenshot.findings.map((finding) => `${finding.severity}: ${finding.title}`).join("; ") || "none"}. The image itself is not sent to the text-only model.`
    : `No screenshot is currently selected. ${screenshots.length} screenshot(s) are attached to this browser review. Image pixels are not sent to the text-only model.`;

  if (view === "tasks" && showTaskHome && !showInlineAssistant) {
    const taskSuggestions = [
      { id: "capture", label: "Capture", description: "Review a screen from your app", icon: Smartphone, agent: "visual-qa", prompt: "Capture and review a screen from the deployed app.", openWorkspace: true, color: "text-sky-400" },
      { id: "qa", label: "QA sweep", description: "Review screenshots and visible issues", icon: ScanLine, agent: "qa", prompt: "Run a QA sweep on the attached app screenshots and note visible issues.", openWorkspace: true, color: "text-amber-400" },
      { id: "compliance", label: "Compliance", description: "Scan the connected repository", icon: ShieldCheck, agent: "compliance", prompt: "Run a compliance scan on the connected repository.", color: "text-emerald-400" },
      { id: "full", label: "Full sweep", description: "Combine screenshot QA and code checks", icon: Activity, agent: "full", prompt: "Review the attached screenshots and scan the connected repository.", openWorkspace: true, color: "text-violet-400" },
    ];

    return (
      <div className="h-full min-h-full w-full overflow-y-auto animate-in fade-in duration-300" style={{ backgroundColor: isDark ? "#050505" : "#f3f4f6" }}>
        <div className="mx-auto flex min-h-full w-full max-w-[1120px] flex-col px-4 pb-7 pt-4 sm:px-6 lg:px-8">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold" style={{ color: isDark ? "#d1d5db" : "#374151" }}>{connectedRepo || selectedRepo || "JWB CORE"}</p>
              <p className="mt-0.5 text-[10px]" style={{ color: subtleText }}>{connectedRepo ? "Repository connected" : "No repository connected"}</p>
            </div>
            <nav className="flex items-center gap-1.5" aria-label="Task workspace">
              {(["tasks", "agents", "builds"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => { setView(tab); setShowTaskHome(true); }}
                  aria-pressed={view === tab}
                  className="h-8 rounded-lg border px-3 text-xs font-medium transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
                  style={{
                    backgroundColor: view === tab ? (isDark ? "#f3f4f6" : "#111827") : (isDark ? "rgba(255,255,255,0.06)" : "#ffffff"),
                    borderColor: view === tab ? (isDark ? "#f3f4f6" : "#111827") : (isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb"),
                    color: view === tab ? (isDark ? "#111827" : "#ffffff") : (isDark ? "#e5e7eb" : "#374151"),
                  }}
                >{tab === "tasks" ? "Tasks" : tab === "agents" ? "Agents" : "Builds"}</button>
              ))}
            </nav>
          </header>

          <main className="mx-auto flex w-full max-w-[820px] flex-1 flex-col items-center pt-8 sm:pt-12 lg:pt-16">
            <div className="mb-4 flex items-center gap-3">
              <img src={aiAssistantImage} alt="JWB CORE AI assistant" className="h-11 w-11 object-contain" />
              <div>
                <p className="text-sm font-semibold" style={{ color: isDark ? "#f9fafb" : "#111827" }}>JWB CORE AI</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[10px]" style={{ color: subtleText }}><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Ready to help</p>
              </div>
            </div>

            <h1 className="text-center text-2xl font-bold leading-tight sm:text-[28px]" style={{ color: isDark ? "#f9fafb" : "#111827", fontFamily: "var(--font-display)" }}>
              What should JWB CORE work on next?
            </h1>
            <p className="mt-2 max-w-lg text-center text-xs leading-relaxed sm:text-sm" style={{ color: subtleText }}>
              Describe a review task, or choose a workflow to get started.
            </p>

            <section className={`mt-5 w-full overflow-hidden rounded-2xl border shadow-sm transition-all duration-200 ${isDark ? "focus-within:border-white/20 focus-within:ring-2 focus-within:ring-white/5" : "focus-within:border-gray-400 focus-within:ring-2 focus-within:ring-black/5"}`} style={surfaceStyle} aria-label="Describe a task">
              <textarea
                ref={taskPromptRef}
                value={taskPrompt}
                onChange={(event) => {
                  setTaskPrompt(event.target.value);
                  event.currentTarget.style.height = "auto";
                  event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 240)}px`;
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    startAssistantConversation();
                  }
                }}
                placeholder="Describe a task for screenshot review, QA, or repository compliance..."
                rows={3}
                className="min-h-[96px] max-h-[240px] w-full resize-none border-0 bg-transparent px-4 py-3.5 text-sm leading-relaxed outline-none placeholder:text-neutral-500"
                style={{ color: isDark ? "#f3f4f6" : "#111827", height: "96px" }}
                aria-label="Task description"
              />
              <div className="flex items-center justify-between border-t px-3 py-2" style={{ borderColor: surfaceStyle.borderColor }}>
                <div className="flex items-center gap-2">
                  <input ref={screenshotInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleScreenshotUpload} />
                  <button type="button" onClick={() => screenshotInputRef.current?.click()} title="Attach screenshots" aria-label="Attach screenshots" className={`inline-flex h-8 items-center gap-2 rounded-lg px-2 text-xs font-medium transition-colors ${isDark ? "hover:bg-white/5" : "hover:bg-black/5"}`} style={{ color: subtleText }}>
                    <ImagePlus size={15} /> Attach{screenshots.length ? ` · ${screenshots.length}` : ""}
                  </button>
                  <button type="button" onClick={() => setShowTaskHome(false)} title="Open capture and review workspace" aria-label="Open capture and review workspace" className={`inline-flex h-8 items-center gap-2 rounded-lg px-2 text-xs font-medium transition-colors ${isDark ? "hover:bg-white/5" : "hover:bg-black/5"}`} style={{ color: subtleText }}>
                    <Smartphone size={14} /> Capture
                  </button>
                </div>
                <button
                  type="button"
                  onClick={startAssistantConversation}
                  disabled={!taskPrompt.trim()}
                  title="Start task"
                  aria-label="Start task"
                  className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:scale-100 disabled:opacity-40"
                  style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}
                ><ArrowRight size={16} /></button>
              </div>
            </section>

            <div className="mt-3 grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
              {taskSuggestions.map((suggestion) => {
                const Icon = suggestion.icon;
                return (
                  <button
                    key={suggestion.id}
                    type="button"
                    onClick={() => {
                      if (suggestion.id === "compliance") {
                        setSelectedAgent(suggestion.agent);
                        if (connectedRepo || selectedRepo) {
                          addEvent(`Repository compliance scan started for ${connectedRepo || selectedRepo}.`, "running");
                          onRunCompliance();
                        } else {
                          addEvent("Connect a repository before starting a compliance scan.", "warning");
                        }
                        return;
                      }
                      selectTaskSuggestion(suggestion.agent, suggestion.prompt, suggestion.openWorkspace);
                    }}
                    className="flex min-h-[76px] items-start gap-2.5 rounded-xl border p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98]"
                    style={{ backgroundColor: isDark ? "#101114" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.08)" : "#e5e7eb" }}
                  >
                    <Icon size={15} className={`mt-0.5 shrink-0 ${suggestion.color}`} />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold" style={{ color: isDark ? "#f3f4f6" : "#111827" }}>{suggestion.label}</span>
                      <span className="mt-1 block text-[10px] leading-snug" style={{ color: subtleText }}>{suggestion.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <section className="mt-7 w-full rounded-xl border px-5 py-7 text-center sm:py-8" style={surfaceStyle} aria-live="polite">
              {events.length <= 1 ? (
                <>
                  <p className="text-sm font-semibold" style={{ color: isDark ? "#f3f4f6" : "#111827" }}>No active tasks</p>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed" style={{ color: subtleText }}>Your task activity will appear here when you start a screenshot review or repository scan.</p>
                </>
              ) : (
                <div className="mx-auto max-w-xl text-left">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold" style={{ color: isDark ? "#f3f4f6" : "#111827" }}>Recent task activity</p>
                    <button type="button" onClick={() => setShowTaskHome(false)} className="text-[10px] font-semibold" style={{ color: subtleText }}>Open workspace <ArrowRight size={11} className="ml-1 inline" /></button>
                  </div>
                  <div className="space-y-2">
                    {events.slice(0, 3).map((entry) => (
                      <div key={entry.id} className="flex items-start gap-2 border-t pt-2 first:border-0 first:pt-0" style={{ borderColor: surfaceStyle.borderColor }}>
                        <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${entry.kind === "pass" ? "bg-emerald-500" : entry.kind === "warning" ? "bg-amber-500" : entry.kind === "running" ? "bg-sky-400" : "bg-neutral-500"}`} />
                        <p className="min-w-0 flex-1 text-[11px] leading-relaxed" style={{ color: isDark ? "#d1d5db" : "#374151" }}>{entry.message}</p>
                        <time className="shrink-0 text-[10px]" style={{ color: subtleText }}>{entry.time}</time>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-7 animate-in fade-in duration-300">
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-500">{connectedRepo || selectedRepo || "No project selected"}</p>
            <h1 className="mt-1 text-2xl font-bold" style={{ color: isDark ? "#ffffff" : "#111827", fontFamily: "var(--font-display)" }}>
              {view === "tasks" ? "Tasks" : view === "agents" ? "Agents" : "Builds"}
            </h1>
            <p className="mt-1 text-sm" style={{ color: subtleText }}>{workspacePath ? "Project workspace connected" : "Screenshot review and repository compliance"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Build workspace">
              {([
                ["tasks", "Tasks", MessageSquare],
                ["agents", "Agents", Bot],
                ["builds", "Builds", FileArchive],
              ] as const).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  onClick={() => {
                    setView(id);
                    if (id === "tasks") setShowTaskHome(true);
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
                  style={{
                    color: view === id ? (isDark ? "#111827" : "#ffffff") : subtleText,
                    borderColor: view === id ? (isDark ? "#f3f4f6" : "#111827") : (isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb"),
                    backgroundColor: view === id ? (isDark ? "#f3f4f6" : "#111827") : (isDark ? "rgba(255,255,255,0.03)" : "#fff"),
                  }}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
          </div>
        </header>

        {view === "agents" ? (
          <div className="space-y-7">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>Built-in agents</h2>
                <span className="text-xs" style={{ color: subtleText }}>{agentCatalog.length}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {agentCatalog.map((agent) => {
                  const Icon = agent.icon;
                  return (
                    <article key={agent.id} className="flex min-h-48 flex-col rounded-xl border p-4" style={surfaceStyle}>
                      <div className="flex items-center gap-3">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${isDark ? agent.bg : agent.lightBg}`}><Icon size={17} className={isDark ? agent.color : agent.lightColor} /></div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>{agent.name}</h3>
                          <p className="text-[10px] font-medium uppercase tracking-wider" style={{ color: subtleText }}>Built in · JWB CORE</p>
                        </div>
                      </div>
                      <p className="mt-4 flex-1 text-xs leading-relaxed" style={{ color: subtleText }}>{agent.description}</p>
                      <div className="mt-4 flex items-center justify-between border-t pt-3" style={{ borderColor: surfaceStyle.borderColor }}>
                        <button
                          type="button"
                          onClick={() => useAgentInTask(agent.id, agent.name)}
                          className="rounded px-1 py-1 text-xs font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:underline active:scale-[0.98]"
                          style={{ color: isDark ? "#e5e7eb" : "#374151" }}
                        >Use in task →</button>
                        <span className="text-[10px]" style={{ color: subtleText }}>Device + repo</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center justify-between border-t pt-5" style={{ borderColor: surfaceStyle.borderColor }}>
              <div>
                <h2 className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>Custom agents</h2>
                <p className="mt-1 text-xs" style={{ color: subtleText }}>Agents configured for this workspace.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedAgent("visual-qa");
                  setTaskPrompt("");
                  setShowInlineAssistant(false);
                  setShowTaskHome(false);
                  setView("tasks");
                }}
                className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
                style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}
              ><Plus size={14} /> Compose task</button>
            </div>
          </div>
        ) : view === "builds" ? (
          <div className="space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4" style={surfaceStyle}>
              <div>
                <h2 className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>Build artifacts</h2>
                <p className="mt-1 text-xs" style={{ color: subtleText }}>Attach an IPA, APK, AAB, or ZIP to keep it with this review.</p>
              </div>
              <input ref={artifactInputRef} type="file" accept=".ipa,.apk,.aab,.zip" multiple className="hidden" onChange={handleArtifactUpload} />
              <button type="button" onClick={() => artifactInputRef.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3 text-xs font-bold text-black"><Upload size={14} /> Attach build</button>
            </section>
            {buildArtifacts.length ? (
              <div className="overflow-hidden rounded-xl border" style={surfaceStyle}>
                <div className="grid grid-cols-[minmax(0,1fr)_100px_120px_100px] gap-3 border-b px-4 py-3 text-[10px] font-bold uppercase tracking-wider" style={{ borderColor: surfaceStyle.borderColor, color: subtleText }}>
                  <span>Artifact</span><span>Format</span><span>Attached</span><span>Status</span>
                </div>
                {buildArtifacts.map((artifact) => (
                  <div key={artifact.id} className="grid grid-cols-[minmax(0,1fr)_100px_120px_100px] items-center gap-3 border-b px-4 py-3 last:border-0" style={{ borderColor: surfaceStyle.borderColor }}>
                    <span className="truncate text-xs font-medium" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{artifact.name} · {formatBytes(artifact.size)}</span>
                    <span className="text-xs" style={{ color: subtleText }}>{artifact.type}</span>
                    <span className="text-xs" style={{ color: subtleText }}>{artifact.attachedAt}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-500"><CheckCircle2 size={12} /> Attached</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center" style={{ borderColor: surfaceStyle.borderColor }}>
                <FileArchive size={24} style={{ color: subtleText }} />
                <p className="mt-3 text-sm font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>No build artifacts attached</p>
                <p className="mt-1 text-xs" style={{ color: subtleText }}>Attached files are kept in this session for review.</p>
              </div>
            )}
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4" style={surfaceStyle}>
              <div>
                <h3 className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>Compliance review</h3>
                <p className="mt-1 text-xs" style={{ color: subtleText }}>{connectedRepo ? `Repository scan is available for ${connectedRepo}.` : "Connect a repository to run the scanner."}</p>
              </div>
              <button type="button" disabled={!connectedRepo && !selectedRepo} onClick={onRunCompliance} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-bold disabled:opacity-40" style={{ backgroundColor: isDark ? "#ffffff" : "#111827", color: isDark ? "#000000" : "#ffffff" }}><ShieldCheck size={14} /> Run compliance scan</button>
            </section>
          </div>
        ) : (
          <div
            ref={reviewWorkspaceRef}
            className="grid min-h-0 grid-cols-1 gap-4 xl:grid-cols-[var(--review-left-pane)_12px_minmax(0,1fr)] xl:gap-0"
            style={{ ["--review-left-pane" as any]: `${reviewPaneSplit}%` }}
          >
            {showInlineAssistant ? (
              <section className="flex min-h-[620px] min-w-0 flex-col overflow-hidden rounded-xl border" style={surfaceStyle}>
                <header className="flex h-12 shrink-0 items-center justify-between border-b px-4" style={{ borderColor: surfaceStyle.borderColor }}>
                  <button
                    type="button"
                    onClick={() => { setShowInlineAssistant(false); setAssistantAutoPrompt(null); }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                    style={{ color: isDark ? "#d1d5db" : "#374151" }}
                  ><ArrowLeft size={13} /> Review tools</button>
                  <div className="flex items-center gap-2">
                    <img src={aiAssistantImage} alt="" className="h-6 w-6 object-contain" />
                    <span className="text-xs font-semibold" style={{ color: isDark ? "#f3f4f6" : "#111827" }}>Ask AI</span>
                  </div>
                </header>
                <AiChatPanel
                  className="min-h-0 flex-1"
                  placeholder="Ask about this review, your repository, or next steps..."
                  initialContext={`You are helping with a screenshot and repository review for ${connectedRepo || selectedRepo || "the current project"}. ${screenshotReviewContext} Do not claim to have visually inspected local screenshots.`}
                  autoPrompt={assistantAutoPrompt}
                  onAutoPromptConsumed={() => setAssistantAutoPrompt(null)}
                  workspacePath={workspacePath}
                  repoName={connectedRepo || selectedRepo}
                  issues={chatIssues}
                  repoContext={{
                    repoName: connectedRepo || selectedRepo || undefined,
                    overallScore: repoMeta?.overallScore,
                    certificationLevel: certificationLevel || undefined,
                    languageBreakdown: repoMeta?.languageBreakdown || [],
                    topIssues: chatIssues.slice(0, 8),
                    engineScores: engines.map((engine) => ({ id: engine.id, name: engine.name, score: engine.score })),
                    screenshotReview: screenshotReviewContext,
                  }}
                  workspaceFiles={workspaceFiles.slice(0, 8)}
                  lightMode={lightMode}
                  persistenceKey={`task-review-${connectedRepo || selectedRepo || "none"}`}
                  quickActions={[
                    { label: "Summarize findings", prompt: "Summarize the current repository and screenshot review findings. Be clear about what was and was not verified." },
                    { label: "Prioritize fixes", prompt: "Prioritize the next fixes based on the available repository findings and review notes." },
                  ]}
                />
              </section>
            ) : (
            <section className="flex min-h-[620px] flex-col overflow-hidden rounded-xl border" style={surfaceStyle}>
              <div className="border-b p-4" style={{ borderColor: surfaceStyle.borderColor }}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>New task</h2>
                  <select value={selectedAgent} onChange={(event) => setSelectedAgent(event.target.value)} className="h-8 rounded-md border px-2 text-xs" style={{ color: isDark ? "#e5e7eb" : "#374151", backgroundColor: isDark ? "#141416" : "#ffffff", borderColor: surfaceStyle.borderColor }}>
                    {agentCatalog.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
                  </select>
                </div>
                <textarea
                  value={taskPrompt}
                  onChange={(event) => setTaskPrompt(event.target.value)}
                  placeholder="Describe a task for screenshot review, QA, or compliance..."
                  className="min-h-24 w-full resize-y rounded-lg border p-3 text-sm outline-none"
                  style={{ color: isDark ? "#f3f4f6" : "#111827", backgroundColor: isDark ? "#070709" : "#ffffff", borderColor: surfaceStyle.borderColor }}
                />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <input ref={screenshotInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleScreenshotUpload} />
                    <button type="button" onClick={() => screenshotInputRef.current?.click()} className="inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-xs font-semibold" style={{ borderColor: surfaceStyle.borderColor, color: subtleText }}><ImagePlus size={13} /> Screenshots {screenshots.length > 0 && `(${screenshots.length})`}</button>
                    <button type="button" onClick={openAssistantConversation} className="inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-xs font-semibold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]" style={{ borderColor: surfaceStyle.borderColor, color: subtleText }}><MessageSquare size={13} /> Ask AI</button>
                  </div>
                  <button
                    type="button"
                    onClick={() => void startTask()}
                    disabled={!taskPrompt.trim() || isSubmittingMobileArtifact}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                    style={{ backgroundColor: isDark ? "#f3f4f6" : "#111827", color: isDark ? "#111827" : "#ffffff" }}
                  ><Bot size={14} /> {isSubmittingMobileArtifact ? "Submitting…" : "Run agent"}</button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input value={captureUrl} onChange={(event) => setCaptureUrl(event.target.value)} type="url" placeholder="Deployed app reference URL" className="h-8 min-w-0 flex-1 rounded-md border px-2 text-xs" style={{ color: isDark ? "#f3f4f6" : "#111827", backgroundColor: isDark ? "#070709" : "#ffffff", borderColor: surfaceStyle.borderColor }} />
                  <button type="button" onClick={openCaptureUrl} className="h-8 rounded-md border px-2.5 text-xs font-semibold" style={{ borderColor: surfaceStyle.borderColor, color: subtleText }}>Open app</button>
                  <button type="button" disabled={isCapturing} onClick={captureLiveApp} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white px-2.5 text-xs font-bold text-black disabled:opacity-50"><Smartphone size={13} /> {isCapturing ? "Capturing…" : "Capture tab"}</button>
                </div>
                <p className="mt-2 text-[10px]" style={{ color: subtleText }}>Choose the app tab in the browser prompt. Its URL cannot be verified by the browser API; this reference is reviewer-supplied. Avoid real patient data.</p>
              </div>
              <div className="flex flex-wrap gap-2 border-b p-3" style={{ borderColor: surfaceStyle.borderColor }}>
                {[
                  ["visual-qa", "Screenshot QA", ScanLine],
                  ["qa", "QA sweep", CircleHelp],
                  ["compliance", "Compliance", ShieldCheck],
                  ["full", "Full sweep", Sparkles],
                ].map(([id, label, Icon]) => (
                  <button key={id as string} type="button" onClick={() => { setSelectedAgent(id as string); if (id === "visual-qa") setTaskPrompt("Review the uploaded app screenshots and mark visible issues."); if (id === "compliance") setTaskPrompt("Run a compliance scan on the connected repository."); if (id === "full") setTaskPrompt("Review screenshots and scan the connected repository."); }} className="inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-[11px] font-semibold" style={{ borderColor: surfaceStyle.borderColor, color: selectedAgent === id ? (isDark ? "#ffffff" : "#111827") : subtleText, backgroundColor: selectedAgent === id ? (isDark ? "rgba(255,255,255,0.08)" : "#f3f4f6") : "transparent" }}><Icon size={13} /> {label as string}</button>
                ))}
              </div>
              {mobileRuntimeResult && (
                <section className="border-b p-3" style={{ borderColor: surfaceStyle.borderColor }} aria-live="polite">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Smartphone size={14} className={mobileRuntimeResult.runtimeTest.status === "passed" ? "text-emerald-500" : mobileRuntimeResult.runtimeTest.status === "failed" ? "text-rose-500" : "text-amber-500"} />
                      <span className="truncate text-xs font-semibold" style={{ color: isDark ? "#f3f4f6" : "#111827" }}>{mobileRuntimeResult.originalName}</span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase" style={{ color: mobileRuntimeResult.runtimeTest.status === "passed" ? "#059669" : mobileRuntimeResult.runtimeTest.status === "failed" ? "#dc2626" : subtleText }}>
                      {mobileRuntimeResult.runtimeTest.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed" style={{ color: subtleText }}>{mobileRuntimeResult.runtimeTest.message}</p>
                  {mobileRuntimeResult.runtimeTest.matrixId && <p className="mt-1 font-mono text-[10px]" style={{ color: subtleText }}>Firebase matrix: {mobileRuntimeResult.runtimeTest.matrixId}</p>}
                  {getFirebaseResultsUrl(mobileRuntimeResult.runtimeTest.resultStoragePath) && (
                    <a className="mt-2 inline-flex text-[11px] font-semibold text-emerald-600 underline underline-offset-2" href={getFirebaseResultsUrl(mobileRuntimeResult.runtimeTest.resultStoragePath)} target="_blank" rel="noreferrer">
                      Open Firebase screenshots and videos
                    </a>
                  )}
                </section>
              )}
              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: subtleText }}>Run log</h3>
                  <span className="text-[10px]" style={{ color: subtleText }}>{events.length} events</span>
                </div>
                <div className="space-y-3">
                  {events.map((entry) => (
                    <div key={entry.id} className="flex gap-3 text-xs">
                      <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${entry.kind === "pass" ? "bg-emerald-500" : entry.kind === "warning" ? "bg-amber-500" : entry.kind === "running" ? "bg-sky-400" : "bg-neutral-500"}`} />
                      <div className="min-w-0 flex-1">
                        <p className="leading-relaxed" style={{ color: isDark ? "#d1d5db" : "#374151" }}>{entry.message}</p>
                        <time className="mt-1 block text-[10px]" style={{ color: subtleText }}>{entry.time}</time>
                      </div>
                    </div>
                  ))}
                </div>
                {connectedRepo && (
                  <div className="mt-5 flex items-center justify-between rounded-lg border p-3" style={surfaceStyle}>
                    <div><p className="text-xs font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>Repository readiness</p><p className="mt-1 text-[11px]" style={{ color: subtleText }}>{engines.length} checks · {repoMeta?.overallScore ?? "—"}/100</p></div>
                    <button type="button" onClick={onRunCompliance} className="text-xs font-semibold text-emerald-500">Run scan</button>
                  </div>
                )}
              </div>
            </section>
            )}

            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize task and screenshot panes"
              aria-valuemin={28}
              aria-valuemax={62}
              aria-valuenow={Math.round(reviewPaneSplit)}
              tabIndex={0}
              onPointerDown={startReviewPaneResize}
              onKeyDown={handleReviewPaneResizeKeyDown}
              className="group hidden w-3 cursor-col-resize touch-none items-center justify-center outline-none xl:flex focus-visible:ring-2 focus-visible:ring-emerald-500/50"
              style={{ touchAction: "none" }}
              title="Drag to resize panes; use left and right arrow keys when focused"
            >
              <span className={`h-12 w-1 rounded-full transition-colors ${isDark ? "bg-white/10 group-hover:bg-emerald-400/70" : "bg-gray-300 group-hover:bg-emerald-600"}`} />
            </div>

            <section className="flex min-h-[620px] flex-col overflow-hidden rounded-xl border" style={surfaceStyle}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3" style={{ borderColor: surfaceStyle.borderColor }}>
                <div className="flex items-center gap-2"><Smartphone size={15} style={{ color: subtleText }} /><span className="text-xs font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>Screenshot review</span></div>
                <div className="flex items-center gap-2">
                  <select value={platform} onChange={(event) => setPlatform(event.target.value)} className="h-8 rounded-md border px-2 text-xs" style={{ color: isDark ? "#e5e7eb" : "#374151", backgroundColor: isDark ? "#141416" : "#ffffff", borderColor: surfaceStyle.borderColor }}><option>iOS</option><option>Android</option></select>
                  <button type="button" disabled={!screenshots.length} onClick={runScreenshotChecks} className="h-8 rounded-md border px-2.5 text-xs font-semibold disabled:opacity-40" style={{ borderColor: surfaceStyle.borderColor, color: isDark ? "#e5e7eb" : "#374151" }}>Run image checks</button>
                  <button type="button" disabled={!selectedScreenshot} onClick={() => setIsPinMode((previous) => !previous)} className="h-8 rounded-md border px-2.5 text-xs font-semibold disabled:opacity-40" style={{ borderColor: isPinMode ? "#f59e0b" : surfaceStyle.borderColor, color: isPinMode ? "#f59e0b" : subtleText }}>{isPinMode ? "Click preview to pin" : "Mark issue"}</button>
                </div>
              </div>
              <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_270px]">
                <div className="flex min-h-[440px] items-center justify-center overflow-auto p-5" style={{ backgroundColor: isDark ? "#050506" : "#f3f4f6" }}>
                  {selectedScreenshot?.url ? (
                    <div className="relative max-h-full max-w-full" onClick={markScreenshotPosition} style={{ cursor: isPinMode ? "crosshair" : "default" }}>
                      <img src={selectedScreenshot.url} alt={selectedScreenshot.name} className="block max-h-[520px] max-w-full rounded-md object-contain shadow-xl" />
                      {selectedScreenshot.findings.filter((finding) => finding.x !== undefined && finding.y !== undefined).map((finding, index) => (
                        <span key={finding.id} className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-rose-500 text-[10px] font-black text-white shadow" style={{ left: `${finding.x}%`, top: `${finding.y}%` }}>{index + 1}</span>
                      ))}
                      {pendingPin && (
                        <span className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-amber-500 text-[10px] font-black text-white shadow" style={{ left: `${pendingPin.x}%`, top: `${pendingPin.y}%` }}>+</span>
                      )}
                    </div>
                  ) : (
                    <div className="flex max-w-sm flex-col items-center gap-3 text-center">
                      <ImagePlus size={28} strokeWidth={1.5} style={{ color: subtleText }} />
                      <p className="text-sm font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>No app image captured</p>
                      <p className="text-xs" style={{ color: subtleText }}>Capture the deployed app tab or attach a screenshot. The preview will show that exact image.</p>
                      <button type="button" onClick={() => screenshotInputRef.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-md bg-white px-3 text-xs font-bold text-black"><ImagePlus size={14} /> Attach screenshot</button>
                    </div>
                  )}
                </div>

                <aside className="flex min-h-0 flex-col border-t xl:border-l xl:border-t-0" style={{ borderColor: surfaceStyle.borderColor }}>
                  <div className="border-b p-3" style={{ borderColor: surfaceStyle.borderColor }}>
                    <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: subtleText }}>Screenshots · {screenshots.length}</h3>
                    <div className="mt-2 max-h-24 space-y-1 overflow-y-auto">
                      {screenshots.map((screenshot) => (
                        <div key={screenshot.id} className="flex items-center gap-2">
                          <button type="button" onClick={() => setSelectedScreenshotId(screenshot.id)} className="min-w-0 flex-1 truncate rounded px-2 py-1.5 text-left text-[11px]" style={{ color: selectedScreenshot?.id === screenshot.id ? (isDark ? "#ffffff" : "#111827") : subtleText, backgroundColor: selectedScreenshot?.id === screenshot.id ? (isDark ? "rgba(255,255,255,0.08)" : "#f3f4f6") : "transparent" }}>{screenshot.name}</button>
                          <button type="button" onClick={() => removeScreenshot(screenshot)} title="Remove screenshot" className="p-1" style={{ color: subtleText }}><X size={12} /></button>
                        </div>
                      ))}
                    </div>
                    {selectedScreenshot && <>
                      <p className="mt-2 text-[10px]" style={{ color: subtleText }}>{selectedScreenshot.width} × {selectedScreenshot.height} · {formatBytes(selectedScreenshot.size)} · {platform}</p>
                      {selectedScreenshot.referenceUrl && <p className="mt-1 break-all text-[10px]" style={{ color: subtleText }}>Reference: {selectedScreenshot.referenceUrl} · {selectedScreenshot.capturedAt ? new Date(selectedScreenshot.capturedAt).toLocaleString() : ""}</p>}
                      <button type="button" onClick={() => void downloadScreenshotEvidence(selectedScreenshot)} className="mt-2 inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[10px] font-semibold" style={{ borderColor: surfaceStyle.borderColor, color: subtleText }}><Download size={12} /> Export image + evidence</button>
                    </>}
                  </div>

                  {pendingPin && (
                    <div className="space-y-2 border-b p-3" style={{ borderColor: surfaceStyle.borderColor }}>
                      <input value={findingTitle} onChange={(event) => setFindingTitle(event.target.value)} placeholder="Issue title" className="h-8 w-full rounded-md border px-2 text-xs" style={{ backgroundColor: isDark ? "#070709" : "#ffffff", color: isDark ? "#ffffff" : "#111827", borderColor: surfaceStyle.borderColor }} />
                      <textarea value={findingDetail} onChange={(event) => setFindingDetail(event.target.value)} placeholder="What looks wrong?" className="min-h-14 w-full rounded-md border p-2 text-xs" style={{ backgroundColor: isDark ? "#070709" : "#ffffff", color: isDark ? "#ffffff" : "#111827", borderColor: surfaceStyle.borderColor }} />
                      <div className="flex gap-2">
                        <select value={findingSeverity} onChange={(event) => setFindingSeverity(event.target.value as FindingSeverity)} className="h-8 flex-1 rounded-md border px-2 text-xs" style={{ backgroundColor: isDark ? "#141416" : "#ffffff", color: isDark ? "#e5e7eb" : "#374151", borderColor: surfaceStyle.borderColor }}><option value="critical">Critical</option><option value="warning">Warning</option><option value="info">Info</option></select>
                        <button type="button" onClick={saveFinding} disabled={!findingTitle.trim()} className="h-8 rounded-md bg-white px-3 text-xs font-bold text-black disabled:opacity-40">Save finding</button>
                      </div>
                    </div>
                  )}

                  <div className="min-h-0 flex-1 overflow-y-auto p-3">
                    <div className="mb-2 flex items-center justify-between"><h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: subtleText }}>Findings</h3><span className="text-[10px]" style={{ color: subtleText }}>{totalFindings}</span></div>
                    {selectedScreenshot?.findings.length ? (
                      <div className="space-y-2">
                        {selectedScreenshot.findings.map((finding, index) => (
                          <article key={finding.id} className="rounded-lg border p-2.5" style={{ borderColor: surfaceStyle.borderColor, backgroundColor: isDark ? "rgba(255,255,255,0.025)" : "#f9fafb" }}>
                            <div className="flex items-start gap-2">
                              {finding.severity === "critical" ? <AlertTriangle size={13} className="mt-0.5 shrink-0 text-rose-500" /> : finding.severity === "warning" ? <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-500" /> : <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-sky-500" />}
                              <div className="min-w-0"><p className="text-xs font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{finding.title}</p><p className="mt-1 text-[10px] leading-relaxed" style={{ color: subtleText }}>{finding.detail}</p><span className="mt-1 block text-[9px] uppercase tracking-wider" style={{ color: subtleText }}>{finding.source === "manual" ? `Manual · #${index + 1}` : "Image check"}</span></div>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : <p className="rounded-lg border border-dashed p-3 text-[11px]" style={{ color: subtleText, borderColor: surfaceStyle.borderColor }}>No image-quality findings for this screenshot.</p>}
                  </div>
                </aside>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}