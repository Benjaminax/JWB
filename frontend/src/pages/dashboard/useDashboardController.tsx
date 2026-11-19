import React, { useEffect, useRef, useState } from "react";
import StackIcon from "tech-stack-icons";
import { AnimatedDeleteButton } from "../../components/AnimatedDeleteButton";
import AppleIcon from "@mui/icons-material/Apple";
import AndroidIcon from "@mui/icons-material/Android";
import { LayoutDashboard, Inbox, Rocket, CheckSquare, Cpu, Library, BookOpen, Settings, Plus, Play, AlertCircle, CheckCircle2, Shield, Search, ArrowRight, FileCheck, FileCode, Award, Activity, AlertTriangle, Scan, Link as LinkIcon, ArrowUpRight, Bell, Zap, RefreshCw, Users, ChevronDown, Github, BarChart2, Lock as LockIcon, Sun, Moon, Menu, Key, Download, Save, ArrowLeft, ExternalLink, X, History } from "lucide-react";
import { AnimatedCertificateCard } from "../../components/shared/AnimatedCertificateCard";
import type { TerminalLine } from "../../components/shared/ScanTerminal";
import { CertBadge, scoreToCertLevel, type BadgeLevel } from "../../components/ui";
import { api } from "../../lib/api";
import GlassSurface from "../../components/layout/GlassSurface";
import { SparkAreaChart } from "../../components/shared/SparkChart";
import { BanterLoader } from "../../components/shared/BanterLoader";
import { DownloadButton } from "../../components/shared/DownloadButton";
import { ReviewButton } from "../../components/shared/ReviewButton";
import { EvaluationsHistory } from "../EvaluationsHistory";
import { EvaluationStatus } from "../EvaluationStatus";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "../../components/ui/dropdown-menu";
import { RepoConnectionModalBody, RepoSelectorCheckIcon } from "./DashboardWidgets";
import { NewTaskTab } from "./NewTaskTab";
import { InboxTab } from "./InboxTab";
import { LibraryTab } from "./LibraryTab";
import { SubmitReviewTab } from "./SubmitReviewTab";
import { EngineBuilderTab } from "./EngineBuilderTab";
import { SettingsTab } from "./SettingsTab";
import { OverviewTab } from "./OverviewTab";
import { EngineDetailTab } from "./EngineDetailTab";
import { CodeEditorTab } from "./CodeEditorTab";
import { generatePdfReport } from "./PdfReportGenerator";
import { EnginesTab } from "./EnginesTab";
import { KnowledgeTab } from "./KnowledgeTab";
import { ReleasesTab } from "./ReleasesTab";
import { downloadLibraryItem } from "./LibraryDownload";
import { NoConnectionState } from "./NoConnectionState";
import { createKnowledgeDocs } from "./KnowledgeDocs";
import { certLevelFromApi, DASHBOARD_SESSION_STORAGE_KEY, deriveTechStacksForRepo, LANGUAGE_PROJECTS, mapDetectedLanguageToStack, mergeFileIssuesIntoFiles, normalizeStackName, TECH_STACKS, type FileData, type ScanFileIssue } from "./DashboardData";

type LibraryItem = {
  id: string;
  title: string;
  type: string;
  ext: string;
  size: string;
};

function normalizeBadgeLevel(level?: string | null): BadgeLevel | null {
  if (!level) return null;
  const normalized = String(level).trim().toLowerCase();
  if (normalized === 'gold') return 'gold';
  if (normalized === 'silver') return 'silver';
  if (normalized === 'bronze') return 'bronze';
  if (normalized === 'fail' || normalized === 'failed') return 'fail';
  return null;
}

function getCertificationReason(level: BadgeLevel | null, score?: number): string {
  if (!level) {
    return score !== undefined
      ? `Based on your overall score of ${score}%, this repository currently maps to ${scoreToCertLevel(score).toUpperCase()} level.`
      : 'Certification level is currently unavailable for this scan.';
  }

  switch (level) {
    case 'gold':
      return 'Gold indicates an excellent readiness profile with strong compliance coverage and no major blockers detected. Continue monitoring issues and keep your security and privacy controls current.';
    case 'silver':
      return 'Silver means the repo is generally sound but still has some meaningful gaps or action items to resolve before full submission readiness. Focus on the highest priority findings to earn Gold.';
    case 'bronze':
      return 'Bronze means there are foundational compliance or readiness gaps. Resolve key policy, privacy, and app store issues first to move the repo toward Silver and Gold status.';
    case 'fail':
      return 'Fail indicates significant gaps remain and the repository is not yet ready for trusted compliance or app store submission. Start with the critical issues identified in the scan.';
    default:
      return 'Certification status is currently being evaluated.';
  }
}

const KNOWN_STACK_CONFIGS: Record<string, { label: string; devicon?: string; fallbackIcon?: React.ComponentType<{ size?: number; className?: string }> }> = {
  typescript: { label: "TypeScript", devicon: "typescript", fallbackIcon: FileCode },
  javascript: { label: "JavaScript", devicon: "javascript", fallbackIcon: FileCode },
  python: { label: "Python", devicon: "python", fallbackIcon: Cpu },
  java: { label: "Java", devicon: "java", fallbackIcon: Cpu },
  go: { label: "Go", devicon: "go", fallbackIcon: Cpu },
  rust: { label: "Rust", devicon: "rust", fallbackIcon: Cpu },
  php: { label: "PHP", devicon: "php", fallbackIcon: FileCode },
  ruby: { label: "Ruby", devicon: "ruby", fallbackIcon: FileCode },
  "c++": { label: "C++", devicon: "cplusplus", fallbackIcon: Cpu },
  cpp: { label: "C++", devicon: "cplusplus", fallbackIcon: Cpu },
  c: { label: "C", devicon: "c", fallbackIcon: Cpu },
  csharp: { label: "C#", devicon: "csharp", fallbackIcon: Cpu },
  "c#": { label: "C#", devicon: "csharp", fallbackIcon: Cpu },
  cs: { label: "C#", devicon: "csharp", fallbackIcon: Cpu },
  swift: { label: "Swift", devicon: "swift", fallbackIcon: Cpu },
  kotlin: { label: "Kotlin", devicon: "kotlin", fallbackIcon: Cpu },
  kt: { label: "Kotlin", devicon: "kotlin", fallbackIcon: Cpu },
  dart: { label: "Dart", devicon: "dart", fallbackIcon: Cpu },
  web: { label: "Web (HTML/CSS)", devicon: "html5", fallbackIcon: FileCode },
  html: { label: "HTML", devicon: "html5", fallbackIcon: FileCode },
  css: { label: "CSS", devicon: "css3", fallbackIcon: FileCode },
  shell: { label: "Shell", devicon: "bash", fallbackIcon: Cpu },
  bash: { label: "Shell", devicon: "bash", fallbackIcon: Cpu },
  sh: { label: "Shell", devicon: "bash", fallbackIcon: Cpu },
  sql: { label: "SQL", devicon: "sqldeveloper", fallbackIcon: FileCode },
  json: { label: "JSON", devicon: "json", fallbackIcon: FileCode },
  yaml: { label: "YAML", devicon: "yaml", fallbackIcon: FileCode },
  yml: { label: "YAML", devicon: "yaml", fallbackIcon: FileCode },
  markdown: { label: "Markdown", devicon: "markdown", fallbackIcon: FileCode },
  md: { label: "Markdown", devicon: "markdown", fallbackIcon: FileCode },
  docker: { label: "Docker", devicon: "docker", fallbackIcon: Cpu },
  vue: { label: "Vue", devicon: "vuejs", fallbackIcon: FileCode },
  svelte: { label: "Svelte", devicon: "svelte", fallbackIcon: FileCode },
  xml: { label: "XML", fallbackIcon: FileCode },
};

function getTechStackConfig(stackName: string) {
  const norm = normalizeStackName(stackName);
  const cfg = KNOWN_STACK_CONFIGS[norm];
  if (cfg) {
    return { name: norm, label: cfg.label };
  }
  const formattedLabel = norm ? (norm.charAt(0).toUpperCase() + norm.slice(1)) : "File";
  return { name: norm || "file", label: formattedLabel };
}

const TECH_STACK_ICON_ALIASES: Record<string, string> = {
  // Languages
  typescript: "typescript",
  javascript: "js",
  python: "python",
  java: "java",
  go: "go",
  rust: "rust",
  php: "php",
  ruby: "ruby",
  csharp: "csharp",
  swift: "swift",
  kotlin: "kotlin",
  dart: "dart",
  scala: "scala",
  lua: "lua",
  perl: "perl",
  elixir: "elixir",
  haskell: "haskell",
  solidity: "solidity",
  // Web / Markup
  html: "html5",
  web: "html5",
  css: "css3",
  sass: "sass",
  yaml: "yaml",
  json: "json",
  markdown: "markdown",
  xml: "xml",
  // Frameworks & Libraries
  react: "react",
  reactnative: "reactnative",
  nextjs: "nextjs",
  remix: "remix",
  vue: "vuejs",
  nuxtjs: "nuxtjs",
  svelte: "sveltejs",
  angular: "angular",
  solidjs: "solidjs",
  astro: "astro",
  gatsby: "gatsby",
  qwik: "qwik",
  express: "expressjs",
  fastapi: "python",
  django: "django",
  flask: "flask",
  laravel: "laravel",
  rails: "rails",
  spring: "spring",
  nestjs: "nestjs",
  tailwind: "tailwindcss",
  tailwindcss: "tailwindcss",
  // Databases
  sql: "postgresql",
  postgresql: "postgresql",
  mongodb: "mongodb",
  redis: "redis",
  mysql: "mysql",
  sqlite: "sqlite",
  // Infra / Tools
  docker: "docker",
  kubernetes: "kubernetes",
  shell: "bash",
  bash: "bash",
  git: "git",
  github: "github",
  graphql: "graphql",
  nodejs: "nodejs",
  // Runtime / Build
  bun: "bunjs",
  deno: "deno",
  vite: "vitejs",
  webpack: "webpack",
};

const DEVICON_STACK_CLASS_MAP: Record<string, string> = {
  typescript: "typescript",
  javascript: "javascript",
  python: "python",
  java: "java",
  go: "go",
  rust: "rust",
  php: "php",
  ruby: "ruby",
  "c++": "cplusplus",
  cpp: "cplusplus",
  c: "c",
  csharp: "csharp",
  "c#": "csharp",
  cs: "csharp",
  swift: "swift",
  kotlin: "kotlin",
  dart: "dart",
  shell: "bash",
  bash: "bash",
  sh: "bash",
  sql: "sqldeveloper",
  html: "html5",
  css: "css3",
  web: "html5",
  json: "json",
  yaml: "yaml",
  markdown: "markdown",
  docker: "docker",
  vue: "vuejs",
  svelte: "svelte",
};

const FALLBACK_STACK_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  typescript: FileCode,
  javascript: FileCode,
  python: Cpu,
  java: Cpu,
  go: Cpu,
  rust: Cpu,
  php: FileCode,
  ruby: FileCode,
};

function renderStackIcon(name: string, size = 18, darkMode = true) {
  const norm = normalizeStackName(name);
  const alias = TECH_STACK_ICON_ALIASES[norm];
  if (alias) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return <StackIcon name={alias as any} variant={darkMode ? "dark" : "light"} style={{ width: size, height: size }} />;
  }

  if (norm === "go") {
    return (
      <span className="text-base font-semibold" style={{ color: darkMode ? "#ffffff" : "#111827", lineHeight: 1 }}>
        GO
      </span>
    );
  }

  const cfg = KNOWN_STACK_CONFIGS[norm];
  const Icon = (cfg?.fallbackIcon ?? FALLBACK_STACK_ICONS[norm] ?? FileCode) as any;
  return <span style={{ color: darkMode ? "#ffffff" : "#111827", display: "inline-flex" }}><Icon size={size} /></span>;
}

function renderSidebarStackIcon(name: string, size = 20, darkMode = true) {
  const norm = normalizeStackName(name);

  // 1. Try vector component from tech-stack-icons
  const alias = TECH_STACK_ICON_ALIASES[norm];
  if (alias) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return <StackIcon name={alias as any} variant={darkMode ? "dark" : "light"} style={{ width: size, height: size }} />;
  }

  // 2. Fallback to Devicon font class if present
  const deviconClass = DEVICON_STACK_CLASS_MAP[norm];
  if (deviconClass) {
    return <i className={`devicon-${deviconClass}-plain colored`} style={{ fontSize: size, lineHeight: 1 }} />;
  }

  // 3. Fallback to Lucide icon component
  return renderStackIcon(norm, size, darkMode);
}

const PERSISTED_ICON_COMPONENTS: Record<string, React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>> = {
  shield: Shield,
  fileCode: FileCode,
  award: Award,
  lock: LockIcon,
  checkSquare: CheckSquare,
  activity: Activity,
  alertTriangle: AlertTriangle,
  checkCircle: CheckCircle2,
  rocket: Rocket,
  bell: Bell,
  scan: Scan,
  sparkles: Zap,
  bookOpen: BookOpen,
  layoutDashboard: LayoutDashboard,
  inbox: Inbox,
  library: Library,
  settings: Settings,
  refreshCw: RefreshCw,
  users: Users,
  github: Github,
  plus: Plus,
  play: Play,
  alertCircle: AlertCircle,
  search: Search,
  arrowRight: ArrowRight,
  fileCheck: FileCheck,
  link: LinkIcon,
  arrowUpRight: ArrowUpRight,
  barChart2: BarChart2,
  key: Key,
  download: Download,
  save: Save,
  arrowLeft: ArrowLeft,
  menu: Menu,
  moon: Moon,
  sun: Sun,
};

const resolvePersistedIcon = (iconKey?: string) => {
  return PERSISTED_ICON_COMPONENTS[iconKey || "fileCode"] ?? FileCode;
};

const buildEngineState = (scanData?: any) => {
  const engineMap = scanData?.engines ?? {};

  // â”€â”€ Use authoritative scores from the API backend directly â”€â”€
  // hipaaScore and appStoreScore are computed server-side from the engine rawScore,
  // which accounts for the full findings array (not just file-evidence items).
  const hipaaScore: number = typeof scanData?.hipaaScore === 'number' && scanData.hipaaScore > 0
    ? scanData.hipaaScore
    : 0;

  const appStoreScore: number = typeof scanData?.appStoreScore === 'number' && scanData.appStoreScore > 0
    ? scanData.appStoreScore
    : 0;

  const engineScores = {
    d1: Number(engineMap.d1?.score ?? engineMap.d1?.rawScore ?? 0),
    d2: Number(engineMap.d2?.score ?? engineMap.d2?.rawScore ?? 0),
    d3: Number(engineMap.d3?.score ?? engineMap.d3?.rawScore ?? 0),
    d4: Number(engineMap.d4?.score ?? engineMap.d4?.rawScore ?? 0),
    d5: Number(engineMap.d5?.score ?? engineMap.d5?.rawScore ?? 0),
    hipaa: hipaaScore,
    appstore: appStoreScore,
  };

  const buildEntry = (id: string, name: string, desc: string, icon: React.ComponentType<{ size?: number; className?: string }>, score: number, issueCount: number) => {
    const safeScore = Number.isFinite(score) ? score : 0;
    // Strict: only 'pass' if 100%, otherwise 'fail' so every issue is flagged
    const status = safeScore >= 80 ? 'pass' : 'fail';
    return {
      id,
      name,
      desc,
      icon,
      color: 'text-white',
      bg: 'bg-white/5',
      glow: 'rgba(255,255,255,0.08)',
      score: safeScore,
      status,
      history: [safeScore],
      issueCount,
    };
  };

  // Count all file issues (including _engine_* synthetic findings) per engine
  const allIssues = Array.isArray(scanData?.fileIssues) ? scanData.fileIssues : [];
  const countIssues = (matchers: ((e: string) => boolean)[]) =>
    allIssues.filter((i: any) => matchers.some(m => m(i.engine ?? ''))).length;

  // For HIPAA and AppStore, also count high-level findings failures from hipaaFindings / storeGapAnalysis
  const hipaaFailCount = Array.isArray(scanData?.hipaaFindings?.failed) ? scanData.hipaaFindings.failed.length : 0;
  const hipaaWarnCount = Array.isArray(scanData?.hipaaFindings?.warnings) ? scanData.hipaaFindings.warnings.length : 0;
  const hipaaFileCount = countIssues([e => e === 'hipaa' || e === 'hipaaCompliance' || e === 'HIPAA' || e.toLowerCase().includes('hipaa')]);
  const hipaaIssueCount = hipaaFileCount + hipaaFailCount + hipaaWarnCount;

  const appStoreBlockingCount = Array.isArray(scanData?.storeGapAnalysis?.blocking) ? scanData.storeGapAnalysis.blocking.length : 0;
  const appStoreAdvisoryCount = Array.isArray(scanData?.storeGapAnalysis?.advisory) ? scanData.storeGapAnalysis.advisory.length : 0;
  const appStoreFileCount = countIssues([e => e === 'appstore' || e === 'appStore' || e === 'AppStore' || e === 'App Store' || e.toLowerCase().includes('appstore')]);
  const appStoreIssueCount = appStoreFileCount + appStoreBlockingCount + appStoreAdvisoryCount;

  return [
    buildEntry('d1', 'D1: Interoperability & FHIR', 'FHIR R4 conformance, REST API, terminology binding, SMART auth, and bulk export.', FileCode, engineScores.d1, countIssues([e => e === 'd1'])),
    buildEntry('d2', 'D2: WHO SMART Guidelines', 'Clinical decision support, guideline representation, offline sync, and adaptive questionnaires.', BookOpen, engineScores.d2, countIssues([e => e === 'd2'])),
    buildEntry('d3', 'D3: Shared Services', 'OpenHIE alignment, national health ID integration, and facility registry.', Library, engineScores.d3, countIssues([e => e === 'd3'])),
    buildEntry('d4', 'D4: Security & Privacy', 'Data encryption, RBAC, audit logging, consent management, and vulnerability disclosure.', Shield, engineScores.d4, countIssues([e => e === 'd4'])),
    buildEntry('d5', 'D5: Africa Readiness', 'Resource-constrained support, USSD/SMS fallback, local deployment, CHW workflows, and regulatory compliance.', Activity, engineScores.d5, countIssues([e => e === 'd5'])),
    buildEntry('hipaa', 'HIPAA Compliance', 'Security controls and PHI handling safeguards.', LockIcon, engineScores.hipaa, hipaaIssueCount),
    buildEntry('appstore', 'App Store Readiness', 'Store compliance, privacy manifests, and submission blockers.', Award, engineScores.appstore, appStoreIssueCount),
  ];
};

const getEngineImprovementDetails = (engineId: string, score: number) => {
  const engineDetails: Record<string, { lacks: string; improve: string }> = {
    d1: {
      lacks: 'Strict FHIR schema validation, consistent resource conformance, and SMART on FHIR authorization checks.',
      improve: 'Add payload validation against the target FHIR version, ensure resources use the correct profiles, and verify SMART scopes and auth flows.',
    },
    d2: {
      lacks: 'Clinical decision support rules, WHO SMART Guidelines representation, offline capability, and adaptive questionnaires.',
      improve: 'Implement CQL-based decision support, add guideline documentation with executable artifacts, support offline operation with sync, and implement FHIR Questionnaire/SDC.',
    },
    d3: {
      lacks: 'OpenHIE architecture alignment, national health ID integration, and facility registry integration.',
      improve: 'Integrate OpenHIE or IHE client libraries, support national health ID formats with country-specific schemes, and integrate with facility registries via FHIR Location/Organization.',
    },
    d4: {
      lacks: 'Data encryption, RBAC, audit logging, consent management, and vulnerability disclosure policies.',
      improve: 'Implement AES-256 encryption at-rest and TLS for transport, add role-based access control, log all clinical data access events, support granular consent tracking, and publish a vulnerability disclosure policy.',
    },
    d5: {
      lacks: 'Resource-constrained environment support, USSD/SMS fallback, local deployment, CHW workflows, and country-specific regulatory compliance.',
      improve: 'Add image compression and bandwidth detection, implement USSD/SMS fallback for low-connectivity areas, support Docker Compose deployment, design CHW-specific workflows with task lists, and support country-specific regulatory requirements.',
    },
    hipaa: {
      lacks: 'PHI protection safeguards, strong access controls, audit logging, and encryption best practices.',
      improve: 'Implement strict authentication/authorization, encrypt protected data in transit and at rest, and maintain audit trails for sensitive access.',
    },
    appstore: {
      lacks: 'Apple Privacy Manifest (PrivacyInfo.xcprivacy), NSHealthShareUsageDescription in Info.plist, Sign In with Apple (Guideline 4.8), in-app account deletion, Google Play Health Apps Declaration form, Google Play Medical Disclaimer (April 2026 rule), and granular Android 16 health permissions (replacing deprecated broad BODY_SENSORS). Note: APP-7 (Organization Account status) and APP-8 (Regulatory Clearance) require manual verification in developer consoles.',
      improve: 'Add PrivacyInfo.xcprivacy to iOS bundle; declare health usage keys in Info.plist; integrate ASAuthorizationAppleIDProvider alongside OAuth; expose in-app deleteAccount() endpoint; complete Play Console Health Apps Declaration; add medical disclaimer banner; migrate Android sensors to androidx.health.connect with specific READ_* permissions.',
    },
  };

  const details = engineDetails[engineId] ?? engineDetails.d4;
  return {
    lacks: details.lacks,
    improve: score >= 80
      ? `${details.improve} Continue monitoring and maintain these controls to stay ahead of new policy or privacy changes.`
      : details.improve,
  };
};

export function useDashboardController(onNavigate: (page: string) => void) {
  const [user, setUser] = useState<{ name: string; email: string; avatarUrl?: string; theme?: string } | null>(null);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<string>("overview");

  const [activeEngine, setActiveEngine] = useState<string | null>(null);

  const [selectedStack, setSelectedStack] = useState<string | null>(null);

  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);

  const [editorCode, setEditorCode] = useState<string>("");

  const [repoDropdownOpen, setRepoDropdownOpen] = useState<boolean>(false);

  const [hoveredStack, setHoveredStack] = useState<number | null>(null);

  const [hoveredNavItem, setHoveredNavItem] = useState<string | null>(null);

  const [repositoriesList, setRepositoriesList] = useState<string[]>([]);

  const [selectedRepo, setSelectedRepo] = useState<string>("");

  const [repoTechStacks, setRepoTechStacks] = useState<Record<string, string[]>>({});

  const [modalOpen, setModalOpen] = useState(false);

  const [modalContent, setModalContent] = useState<{
      title: string;
      action: string;
      onConfirm?: () => void;
      customContent?: React.ReactNode | ((controls: { repoInputValue: string; setRepoInputValue: (value: string) => void }) => React.ReactNode);
    }>({ title: "", action: "" });

  const [executionInput, setExecutionInput] = useState("");

  const [executionOutput, setExecutionOutput] = useState("Run your code to see stdout, stderr, and compile output here.");

  const [executionStatus, setExecutionStatus] = useState("Idle");

  const [isExecutingCode, setIsExecutingCode] = useState(false);

  const [executionIssues, setExecutionIssues] = useState<Array<{ line: number; message: string; severity: "error" | "warning" }>>([]);

  const [mobilePanels, setMobilePanels] = useState<Record<string, boolean>>({});

  const [ideChatOpen, setIdeChatOpen] = useState(false);

  const [aiAutoPrompt, setAiAutoPrompt] = useState<string | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [notificationSettings, setNotificationSettings] = useState({
      emailScanCompletions: true,
      pushCriticalIssues: true,
      weeklySummary: false,
      repoActivityAlerts: false
    });

  const [accentColor, setAccentColor] = useState('blue');

  const [engines, setEngines] = useState<any[]>([]);

  const [scanHistory, setScanHistory] = useState<any[]>([]);

  const [selectedEvalId, setSelectedEvalId] = useState<string | undefined>(undefined);

  const [messages, setMessages] = useState<any[]>([]);

  const [releases, setReleases] = useState<any[]>([]);

  const [newEngineName, setNewEngineName] = useState("");

  const [isScanning, setIsScanning] = useState(false);

  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0, stage: '' });

  const [scanStartTime, setScanStartTime] = useState<number | null>(null);

  const [scanAbortController, setScanAbortController] = useState<AbortController | null>(null);

  const [toastMessage, setToastMessage] = useState("");

  const [connectedRepo, setConnectedRepo] = useState<string>("");

  const [repoInputValue, setRepoInputValue] = useState("");

  const [connectSourceOpen, setConnectSourceOpen] = useState(false);

  const repoInputValueRef = useRef(repoInputValue);

  useEffect(() => {
      repoInputValueRef.current = repoInputValue;
    }, [repoInputValue]);

  const syncRepoInputValue = (value: string) => {
      repoInputValueRef.current = value;
      setRepoInputValue(value);
    };

  const removeRepository = (repo: string) => {
      setRepositoriesList(prev => prev.filter(item => item !== repo));
      setSelectedRepo(prev => (prev === repo ? "" : prev));
      setConnectedRepo(prev => (prev === repo ? "" : prev));
      setRepoInputValue(prev => {
        const next = prev === repo ? "" : prev;
        repoInputValueRef.current = next;
        return next;
      });
      showToast(`Removed ${repo} from saved repository history.`);
    };

  const generatePDFReport = () => generatePdfReport({ connectedRepo, repoMeta, engines, scanFileIssues, getEngineImprovementDetails, scoreToCertLevel, showToast });

  const disconnectRepository = async () => {
      try {
        await api.post('/github/disconnect');
      } catch (err) {
        console.warn("Failed to notify backend about disconnect:", err);
      }
      setConnectedRepo("");
      setSelectedRepo("");
      setRepoMeta(null);
      setWorkspaceFiles([]);
      setScanFileIssues([]);
      setCriteriaSummary([]);
      setHipaaFindings(null);
      setStoreGapAnalysis(null);
      setTotalScanIssues(0);
      setWorkspacePath(null);
      setSelectedFilePath(null);
      setEditorCode("");
      setCertificationLevel(null);
      setFhirCertLevel(null);
      setEngines([]);
      setIsScanning(false);
      showToast("Disconnected repository and cleared analysis data.");
    };

  const showConnectRepositoryModal = (initialRepo?: string) => {
      const defaultRepo = initialRepo?.trim() || "";
      syncRepoInputValue(defaultRepo);
      setModalContent({
        title: 'Connect Repository or Local Path',
        action: '',
        customContent: (
          <RepoConnectionModalBody
            initialValue={defaultRepo}
            connectedRepo={connectedRepo}
            repositoriesList={repositoriesList}
            onValueChange={syncRepoInputValue}
            onSelectRepo={(repo) => syncRepoInputValue(repo)}
            onRemoveRepo={(repo) => removeRepository(repo)}
            onDisconnect={() => {
              setModalOpen(false);
              disconnectRepository();
            }}
            isDark={isDark}
            onSubmit={(value) => {
              const val = value.trim() || connectedRepo;
              if (!val) {
                showToast('Enter a repository URL, owner/repo, or local path before scanning.');
                return;
              }
              syncRepoInputValue(val);
              setConnectedRepo(val);
              setModalOpen(false);
              showToast(`Analyzing source at ${val}...`);
              setTimeout(() => runFullScan(val), 800);
            }}
          />
        ),
        onConfirm: () => {
          const val = repoInputValueRef.current.trim() || connectedRepo;
          if (!val) {
            showToast('Enter a repository URL, owner/repo, or local path before scanning.');
            return;
          }
          syncRepoInputValue(val);
          setConnectedRepo(val);
          setModalOpen(false);
          showToast(`Analyzing source at ${val}...`);
          setTimeout(() => runFullScan(val), 800);
        },
      });
      setModalOpen(true);
    };

  const [repoMeta, setRepoMeta] = useState<{
      stars: number; forks: number; openIssues: number; language: string | null;
      topics: string[]; license: string | null; description: string | null;
      languageBreakdown: { name: string; percent: number }[];
      overallScore: number;
      filesScanned: number;
      skippedFiles: number;
      totalFilesConsidered: number;
      certificationLevel?: BadgeLevel | string;
      evaluationId?: string | null;
      completedAt?: string | null;
      mobileRuntimeTests?: Array<{
        platform: 'android' | 'ios';
        artifact: string;
        status: string;
        provider: string;
        matrixId?: string;
        message: string;
      }>;
    } | null>(null);

  const [criteriaSummary, setCriteriaSummary] = useState<any[]>([]);

  const appStoreCriteria = criteriaSummary.find((entry: any) => String(entry.engine).toLowerCase() === 'appstore')?.criteria ?? [];

  const appStoreActionItems = appStoreCriteria.filter((criterion: any) => criterion.score < 2);

  const [workspacePath, setWorkspacePath] = useState<string | null>(null);

  const [workspaceFiles, setWorkspaceFiles] = useState<FileData[]>([]);

  const [certificationLevel, setCertificationLevel] = useState<BadgeLevel | null>(null);

  const [fhirCertLevel, setFhirCertLevel] = useState<BadgeLevel | null>(null);

  const [scanFileIssues, setScanFileIssues] = useState<ScanFileIssue[]>([]);

  const [totalScanIssues, setTotalScanIssues] = useState<number>(0);

  const [hipaaFindings, setHipaaFindings] = useState<{ passed: string[]; failed: string[]; warnings: string[] } | null>(null);

  const [storeGapAnalysis, setStoreGapAnalysis] = useState<{ blocking: any[]; advisory: any[]; unverifiable: any[] } | null>(null);

  const [isHydrated, setIsHydrated] = useState(false);

  const [originalFileSnapshots, setOriginalFileSnapshots] = useState<Record<string, string>>({});

  const [showScanCompletionOverlay, setShowScanCompletionOverlay] = useState<boolean>(false);

  const [completedScanData, setCompletedScanData] = useState<{
      score: number;
      certificationLevel: string;
      repoName: string;
      evaluationId: string;
      evaluatedAt: string;
      totalFindings: number;
    } | null>(null);

  const [terminalLogs, setTerminalLogs] = useState<TerminalLine[]>([
      { type: 'system', text: 'JWB CORE Telemetry CLI v2.4.0-mit. Type "help" or "fix" for commands.' },
      { type: 'info', text: 'Engines loaded: D1 FHIR R4, D2 WHO SMART, D3 Microservices, D4 Security, D5 Africa Readiness.' },
      { type: 'success', text: 'AST Static Analysis Walker active and ready.' },
    ]);

  const handleAiFixAll = async (filter?: string) => {
      // Open the AI panel with a recommendation prompt â€” AI never modifies files directly.
      const ts = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setTerminalLogs(prev => [
        ...prev,
        { type: 'system', text: '$ recommend-fixes --all', timestamp: ts },
        { type: 'info', text: 'Opening AI panel with fix recommendations. Review and apply changes manually.', timestamp: ts },
      ]);
      const issuesSummary = scanFileIssues.length
        ? scanFileIssues.slice(0, 20).map(i => `â€¢ ${i.path} line ${i.line}: ${i.message}`).join('\n')
        : 'No specific issues detected â€” perform a general compliance review.';
      const recommendPrompt = `Please review the following compliance findings and provide specific, actionable recommended fixes for each one. Do NOT rewrite or return full file contents â€” instead explain exactly what change to make, at which line, and why it resolves the compliance issue.\n\nFindings:\n${issuesSummary}`;
      setAiAutoPrompt(recommendPrompt);
      setIdeChatOpen(true);
      window.setTimeout(() => setAiAutoPrompt(null), 400);
      showToast('AI panel opened with fix recommendations. Review suggestions and apply manually.');
    };

  const [terminalHeight, setTerminalHeight] = useState<number>(280);

  const handleMouseDownResizeTerminal = (e: React.MouseEvent) => {
      e.preventDefault();
      const startY = e.clientY;
      const startHeight = terminalHeight;
  
      const onMouseMove = (moveEvent: MouseEvent) => {
        const deltaY = startY - moveEvent.clientY;
        const nextHeight = Math.max(120, Math.min(650, startHeight + deltaY));
        setTerminalHeight(nextHeight);
      };
  
      const onMouseUp = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };
  
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    };

  const autoSaveTimerRef = useRef<number | null>(null);

  const activeRepoKey = selectedRepo || connectedRepo || repoInputValue || "";

  const activeRepoTechStacks = activeRepoKey
      ? (repoTechStacks[activeRepoKey] ?? deriveTechStacksForRepo(activeRepoKey, repoMeta?.languageBreakdown?.map((item: any) => item.name) ?? [], workspaceFiles))
      : [];

  const showToast = (msg: string) => {
      setToastMessage(msg);
      setTimeout(() => setToastMessage(""), 3000);
    };

  const fetchNotifications = async () => {
      try {
        const data = await api.get('/notifications');
        if (data && Array.isArray(data.notifications)) {
          const mapped = data.notifications.map((n: any) => {
            let icon = Bell;
            let color = "text-neutral-300";
            let bg = "bg-white/5";
            let typeLabel = "System";
  
            if (n.type === 'success') {
              icon = CheckCircle2;
              color = "text-emerald-300";
              bg = "bg-emerald-500/10";
              typeLabel = "Success";
            } else if (n.type === 'warning') {
              icon = AlertTriangle;
              color = "text-amber-300";
              bg = "bg-amber-500/10";
              typeLabel = "Warning";
            } else if (n.type === 'error') {
              icon = Shield;
              color = "text-rose-300";
              bg = "bg-rose-500/10";
              typeLabel = "Security Alert";
            } else if (n.type === 'info') {
              icon = Bell;
              color = "text-blue-300";
              bg = "bg-blue-500/10";
              typeLabel = "System";
            }
  
            const timeStr = new Date(n.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            const dateStr = new Date(n.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  
            return {
              id: n.id,
              title: n.title,
              detail: n.message,
              time: `${dateStr}, ${timeStr}`,
              read: n.read,
              icon,
              color,
              bg,
              type: typeLabel,
              rawType: n.type
            };
          });
  
          setMessages(prev => {
            const merged = [...prev];
            mapped.forEach((newMsg: any) => {
              const index = merged.findIndex(m => m.id === newMsg.id);
              if (index > -1) {
                merged[index] = newMsg;
              } else {
                merged.unshift(newMsg);
              }
            });
            return merged;
          });
        }
      } catch (err) {
        console.warn("Failed to fetch notifications from backend:", err);
      }
    };

  const markAsReadBackend = async (id: string | number) => {
      try {
        await api.put(`/notifications/${id}/read`);
      } catch (err) {
        console.warn("Failed to mark notification as read on backend:", err);
      }
    };

  const markAllAsReadBackend = async () => {
      try {
        await api.put(`/notifications/read-all`);
      } catch (err) {
        console.warn("Failed to mark all notifications as read on backend:", err);
      }
    };

  useEffect(() => {
      if (typeof window === "undefined") {
        return;
      }
  
      try {
        const stored = window.localStorage.getItem(DASHBOARD_SESSION_STORAGE_KEY);
        if (!stored) {
          setIsHydrated(true);
          return;
        }
  
        const snapshot = JSON.parse(stored);
        setActiveTab(snapshot.activeTab || "overview");
        setActiveEngine(snapshot.activeEngine || null);
        setSelectedStack(snapshot.selectedStack || null);
        setSelectedFilePath(snapshot.selectedFilePath || null);
        setRepoDropdownOpen(Boolean(snapshot.repoDropdownOpen));
        setHoveredStack(snapshot.hoveredStack ?? null);
        setRepositoriesList(Array.isArray(snapshot.repositoriesList) ? snapshot.repositoriesList : []);
        setSelectedRepo(snapshot.selectedRepo || "");
        setRepoTechStacks(snapshot.repoTechStacks || {});
        setModalOpen(Boolean(snapshot.modalOpen));
        setIdeChatOpen(Boolean(snapshot.ideChatOpen));
        setEngines(Array.isArray(snapshot.engines)
          ? snapshot.engines.map((entry: any) => ({
            ...entry,
            icon: resolvePersistedIcon(entry.iconKey ?? entry.id),
          }))
          : []);
        setScanHistory(Array.isArray(snapshot.scanHistory) ? snapshot.scanHistory : []);
        setMessages(Array.isArray(snapshot.messages)
          ? snapshot.messages.map((message: any) => ({
            ...message,
            icon: resolvePersistedIcon(message.iconKey),
          }))
          : []);
        setReleases([]);
        setNewEngineName(snapshot.newEngineName || "");
        // Transient scanning state must NEVER be restored from session snapshot â€” always reset to idle
        setIsScanning(false);
        setScanProgress({ current: 0, total: 0, stage: '' });
        setScanStartTime(null);
        setConnectedRepo(snapshot.connectedRepo || "");
        setRepoInputValue(snapshot.repoInputValue || "");
        setRepoMeta(snapshot.repoMeta || null);
        setCriteriaSummary(Array.isArray(snapshot.criteriaSummary) ? snapshot.criteriaSummary : []);
        setWorkspacePath(snapshot.workspacePath || null);
        setWorkspaceFiles([]);
        setCertificationLevel(snapshot.certificationLevel || null);
        setFhirCertLevel(snapshot.fhirCertLevel || null);
        setScanFileIssues(Array.isArray(snapshot.scanFileIssues) ? snapshot.scanFileIssues : []);
        setTotalScanIssues(Number(snapshot.totalScanIssues) || 0);
        setOriginalFileSnapshots({});
        setMobilePanels(snapshot.mobilePanels || {});
      } catch (err) {
        console.warn("Failed to restore dashboard state:", err);
      } finally {
        setIsHydrated(true);
        fetchNotifications();
      }
    }, []);

  useEffect(() => {
      const fetchUserProfile = async () => {
        try {
          const data = await api.get('/auth/me');
          if (data) {
            setUser({
              name: data.name,
              email: data.email,
              avatarUrl: data.avatarUrl,
              theme: data.theme || 'light'
            });
            const serverTheme = data.theme || 'light';
            setThemeMode(serverTheme);
            if (typeof window !== "undefined") {
              window.localStorage.setItem('jwb_theme_preference', serverTheme);
            }
          } else {
            // No data returned â€” treat as unauthenticated
            localStorage.removeItem('jwb_access_token');
            window.location.href = '/login';
          }
        } catch (err) {
          // Token invalid or expired â€” boot to login
          localStorage.removeItem('jwb_access_token');
          window.location.href = '/login';
        }
      };
      void fetchUserProfile();
    }, []);

  useEffect(() => {
      const interval = setInterval(() => {
        void fetchNotifications();
      }, 30_000);
      return () => clearInterval(interval);
    }, []);

  useEffect(() => {
      if (!isHydrated || typeof window === "undefined") {
        return;
      }
  
      const trimmedRepoMeta = repoMeta
        ? {
          ...repoMeta,
          languageBreakdown: Array.isArray(repoMeta.languageBreakdown) ? repoMeta.languageBreakdown.slice(0, 8) : [],
          topics: Array.isArray(repoMeta.topics) ? repoMeta.topics.slice(0, 6) : [],
        }
        : null;
  
      const trimmedScanHistory = scanHistory.slice(0, 8);
      const trimmedScanFileIssues = scanFileIssues.slice(0, 120).map(issue => ({
        ...issue,
        message: String(issue.message || '').slice(0, 260),
      }));
  
      const sessionSnapshot = {
        activeTab,
        activeEngine,
        selectedStack,
        selectedFilePath,
        repoDropdownOpen,
        hoveredStack,
        repositoriesList,
        selectedRepo,
        repoTechStacks,
        isScanning: false, // Never persist transient scanning loading state
        connectedRepo,
        repoInputValue,
        repoMeta: trimmedRepoMeta,
        criteriaSummary: criteriaSummary.slice(0, 12),
        workspacePath,
        certificationLevel,
        fhirCertLevel,
        scanHistory: trimmedScanHistory,
        scanFileIssues: trimmedScanFileIssues,
        totalScanIssues,
        mobilePanels,
        scanProgress: { current: 0, total: 0, stage: '' },
        scanStartTime: null,
        scanAbortController: null, // Don't persist abort controller
      };
  
      try {
        window.localStorage.setItem(DASHBOARD_SESSION_STORAGE_KEY, JSON.stringify(sessionSnapshot));
      } catch (err) {
        console.warn('Could not persist dashboard session state:', err);
        try {
          const fallbackSnapshot = {
            ...sessionSnapshot,
            repoMeta: trimmedRepoMeta
              ? {
                ...trimmedRepoMeta,
                languageBreakdown: [],
                topics: [],
              }
              : null,
            criteriaSummary: [],
            scanFileIssues: [],
          };
          window.localStorage.setItem(DASHBOARD_SESSION_STORAGE_KEY, JSON.stringify(fallbackSnapshot));
        } catch {
          console.warn('Dashboard session persistence fell back to a smaller snapshot because the browser storage quota was reached.');
        }
      }
    }, [
      isHydrated,
      activeTab,
      activeEngine,
      selectedStack,
      selectedFilePath,
      repoDropdownOpen,
      hoveredStack,
      repositoriesList,
      selectedRepo,
      repoTechStacks,
      isScanning,
      connectedRepo,
      repoInputValue,
      repoMeta,
      criteriaSummary,
      workspacePath,
      certificationLevel,
      fhirCertLevel,
      scanFileIssues,
      totalScanIssues,
      mobilePanels,
    ]);

  useEffect(() => {
      if (!activeRepoKey || !workspaceFiles.length) {
        return;
      }
  
      const nextStacks = deriveTechStacksForRepo(activeRepoKey, repoMeta?.languageBreakdown?.map((item: any) => item.name) ?? [], workspaceFiles);
      if (nextStacks.length > 0) {
        setRepoTechStacks(prev => {
          const existing = prev[activeRepoKey] ?? [];
          const merged = Array.from(new Set([...existing, ...nextStacks]));
          if (merged.length === existing.length) {
            return prev;
          }
          return { ...prev, [activeRepoKey]: merged };
        });
      }
    }, [activeRepoKey, repoMeta, workspaceFiles]);

  useEffect(() => {
      if (!workspaceFiles.length) {
        return;
      }
  
      setOriginalFileSnapshots(prev => {
        const next = { ...prev };
        for (const file of workspaceFiles) {
          if (typeof file?.path === "string" && !Object.prototype.hasOwnProperty.call(next, file.path)) {
            next[file.path] = file.content;
          }
        }
        return next;
      });
    }, [workspaceFiles]);

  useEffect(() => {
      if (!isHydrated || !workspacePath || !selectedFilePath) {
        return;
      }
  
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
  
      autoSaveTimerRef.current = window.setTimeout(() => {
        saveActiveFile(editorCode);
      }, 550);
  
      return () => {
        if (autoSaveTimerRef.current) {
          window.clearTimeout(autoSaveTimerRef.current);
        }
      };
    }, [editorCode, isHydrated, selectedFilePath, workspacePath]);

  useEffect(() => {
      if (!isHydrated || !workspacePath || workspaceFiles.length > 0) return;
      void (async () => {
        await fetchWorkspaceFiles(workspacePath, selectedFilePath || undefined);
      })();
    }, [isHydrated, workspacePath, selectedFilePath, workspaceFiles.length]);

  const fetchWorkspaceFiles = async (pathStr: string, preferredPath?: string) => {
      try {
        const data = await api.get(`/github/workspace-files?path=${encodeURIComponent(pathStr)}`);
        const files = data.files || [];
        setWorkspaceFiles(files);
        if (files.length > 0) {
          const selectedFile = preferredPath ? files.find((f: any) => f.path === preferredPath) : null;
          const fileToShow = selectedFile || files[0];
          setSelectedFilePath(fileToShow.path);
          setEditorCode(fileToShow.content);
        } else {
          setSelectedFilePath(null);
          setEditorCode("");
        }
        return files;
      } catch (err: any) {
        console.warn("Workspace files unavailable or expired:", err?.message || err);
        const errMsg = String(err?.message || err || '').toLowerCase();
        if (errMsg.includes('not found') || errMsg.includes('workspace')) {
          setWorkspacePath(null);
        }
        setWorkspaceFiles([]);
        setSelectedFilePath(null);
        setEditorCode("");
        return [] as Array<{ path: string; language: string; content: string; issues: Array<{ line: number; message: string; severity: "error" | "warning" }> }>;
      }
    };

  const saveActiveFile = async (contentOverride?: string, showSuccessToast = false) => {
      if (!workspacePath || !selectedFilePath || workspaceFiles.length === 0) {
        return;
      }
  
      const contentToSave = contentOverride ?? editorCode ?? '';
      const relativePathToSave = selectedFilePath.startsWith(workspacePath)
        ? selectedFilePath.slice(workspacePath.length).replace(/^[\\/]+/, '')
        : selectedFilePath;
  
      try {
        const data = await api.post('/github/save-file', {
          workspacePath,
          relativePath: relativePathToSave,
          content: contentToSave
        });
        if (data.success) {
          setWorkspaceFiles(prev => prev.map(f => f.path === selectedFilePath ? { ...f, content: contentToSave } : f));
          if (showSuccessToast) {
            showToast("✓ File saved successfully!");
          }
        } else {
          console.warn(`Failed to save: ${data.error || 'Server error'}`);
        }
      } catch (err: any) {
        console.warn("Could not save file to backend workspace:", err?.message || err);
      }
    };

  const revertActiveFile = () => {
      if (!selectedFilePath || !originalFileSnapshots[selectedFilePath]) {
        showToast("No original snapshot is available for this file.");
        return;
      }
  
      const originalContent = originalFileSnapshots[selectedFilePath];
      setEditorCode(originalContent);
      setWorkspaceFiles(prev => prev.map(file => file.path === selectedFilePath ? { ...file, content: originalContent } : file));
      saveActiveFile(originalContent);
      showToast("âœ“ Reverted to the original snapshot.");
    };

  const applySuggestedCode = (filePath?: string, newContent?: string) => {
      // AI only recommends â€” it never patches files. Copy the suggestion to clipboard so the
      // developer can review and apply it manually.
      if (typeof newContent !== 'string' || !newContent.trim()) {
        showToast("No suggested content provided by the assistant.");
        return;
      }
      navigator.clipboard.writeText(newContent).then(() => {
        showToast(`Recommended fix copied to clipboard. Review and apply the changes manually in your editor.`);
      }).catch(() => {
        showToast(`Could not copy to clipboard â€” review the AI suggestion in the chat panel and apply changes manually.`);
      });
    };

  const runFullScan = async (repoName: string) => {
      const normalizedRepoName = String(repoName || '').trim();
      if (!normalizedRepoName) {
        showToast('Enter a repository URL, owner/repo, or local path before scanning.');
        return;
      }
  
      // Create abort controller for this scan
      const abortController = new AbortController();
      setScanAbortController(abortController);
  
      setIsScanning(true);
      setScanStartTime(Date.now());
      setScanProgress({ current: 0, total: 0, stage: 'Initializing scan...' });
      setWorkspaceFiles([]);
      setSelectedFilePath(null);
      setEditorCode("");
      setWorkspacePath(null);
      setRepoInputValue(normalizedRepoName);
      showToast(`Connecting to ${normalizedRepoName}...`);
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      try {
        let data: any;
        try {
          setScanProgress({ current: 1, total: 4, stage: 'Connecting to repository...' });
          // If a repo is already connected this is a re-scan â€” bypass the backend cache so we get fresh results.
          const isRescan = Boolean(connectedRepo && connectedRepo === normalizedRepoName);
          data = await api.post('/github/scan', { repo: normalizedRepoName, ...(isRescan ? { forceRescan: true } : {}) }, { signal: abortController.signal });
          setScanProgress({ current: 2, total: 4, stage: 'Analyzing code structure...' });
        } catch (scanErr: any) {
          if (scanErr.name === 'AbortError') {
            showToast('âœ— Scan cancelled by user');
            setIsScanning(false);
            setScanProgress({ current: 0, total: 0, stage: '' });
            setScanStartTime(null);
            return;
          }
          const errorMessage = scanErr?.response?.data?.error || scanErr?.message || 'GitHub scan failed';
          showToast(`âœ— ${errorMessage}`);
          setIsScanning(false);
          setScanProgress({ current: 0, total: 0, stage: '' });
          // Refresh inbox to show any failure notifications from the backend
          void fetchNotifications();
          return;
        }
  
        await processScanResults(data, normalizedRepoName);
  
        const scanDuration = scanStartTime ? Math.round((Date.now() - scanStartTime) / 1000) : 0;
        const scanDisplayName = typeof data.repo === 'string' && data.repo.trim() ? data.repo.trim() : normalizedRepoName;
        showToast(`âœ“ Scan complete â€” ${scanDisplayName} scored ${data.overallScore}/100 (${scanDuration}s)`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not reach scan service. Check that the backend is running.');
      } finally {
        setIsScanning(false);
        setScanProgress({ current: 0, total: 0, stage: '' });
        setScanStartTime(null);
        setScanAbortController(null);
      }
    };

  const processScanResults = async (data: any, normalizedRepoName: string) => {
      if (typeof data?.overallScore !== 'number' || !Number.isFinite(data.overallScore)) {
        throw new Error('The scan response did not include a valid overall score. No result was saved.');
      }
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  
      const activeName = normalizedRepoName;
      const scanDisplayName = typeof data.repo === 'string' && data.repo.trim() ? data.repo.trim() : activeName;
      const repoStoreKey = activeName;
  
      setSelectedRepo(repoStoreKey);
      setConnectedRepo(activeName);
      setRepoInputValue(repoStoreKey);
  
      setRepositoriesList(prev => {
        if (!prev.includes(repoStoreKey)) {
          return [...prev, repoStoreKey];
        }
        return prev;
      });
  
      setScanProgress({ current: 3, total: 4, stage: 'Processing compliance results...' });
  
      const detectedLangs = Array.isArray(data.languageBreakdown)
        ? data.languageBreakdown.map((l: any) => l.name.toLowerCase())
        : [];
  
      setRepoMeta({
        stars: data.stars ?? 0,
        forks: data.forks ?? 0,
        openIssues: data.totalIssues ?? data.openIssues ?? 0,
        language: data.language,
        topics: data.topics || [],
        license: data.license,
        description: data.description || 'Code repository',
        languageBreakdown: data.languageBreakdown || [],
        overallScore: data.overallScore,
        filesScanned: data.filesScanned ?? 0,
        skippedFiles: data.skippedFiles ?? 0,
        totalFilesConsidered: data.totalFilesConsidered ?? (data.filesScanned ?? 0) + (data.skippedFiles ?? 0),
        certificationLevel: normalizeBadgeLevel(data.certificationLevel) ?? scoreToCertLevel(data.overallScore),
        evaluationId: typeof data.evaluationId === 'string' ? data.evaluationId : null,
        completedAt: typeof data.completedAt === 'string' ? data.completedAt : null,
        mobileRuntimeTests: Array.isArray(data.mobileRuntimeTests) ? data.mobileRuntimeTests : [],
      });
      setCriteriaSummary(Array.isArray(data.criteriaSummary) ? data.criteriaSummary : []);
  
      setWorkspacePath(data.workspacePath || null);
      const workspaceFilesForRepo = data.workspacePath ? await fetchWorkspaceFiles(data.workspacePath) : [];
      if (!workspaceFilesForRepo.length) {
        setWorkspaceFiles([]);
        setSelectedFilePath(null);
        setEditorCode("");
      } else {
        // Merge scan findings into each workspace file so issue badges
        // and problem statements are populated from the full scan result.
        // This is done here (after fetchWorkspaceFiles) so the file list
        // reflects the latest scan rather than whatever the workspace endpoint returned.
        if (Array.isArray(data.fileIssues) && data.fileIssues.length > 0) {
          setWorkspaceFiles(prev => mergeFileIssuesIntoFiles(prev, data.fileIssues));
        }
      }
  
      const inferredStacks = deriveTechStacksForRepo(repoStoreKey, detectedLangs, workspaceFilesForRepo);
      const nextStacks = inferredStacks.length > 0 ? inferredStacks : ['typescript'];
      setRepoTechStacks(prev => ({
        ...prev,
        [repoStoreKey]: nextStacks
      }));
  
      const firstDetectedStack = detectedLangs
        .map((lang: any) => mapDetectedLanguageToStack(lang))
        .find((lang: string | null): lang is string => Boolean(lang));
      setSelectedStack(firstDetectedStack ?? nextStacks[0] ?? 'typescript');
      setActiveTab('overview');
  
      // Store HIPAA findings and App Store gap analysis for the engine detail panels
      setHipaaFindings(data.hipaaFindings ?? null);
      setStoreGapAnalysis(data.storeGapAnalysis ?? null);
  
      // Pass the full data (including hipaaFindings, storeGapAnalysis) to buildEngineState
      // so issue counts are computed correctly from high-level findings
      const nextEngines = buildEngineState(data);
      setEngines(nextEngines);
  
      // Populate the file issues table â€” this drives "Issues Detected" in engine detail view.
      // We also append synthetic _engine_* items so HIPAA/AppStore high-level findings
      // (e.g. "No encryption detected") appear in the Issues Detected panel.
      if (Array.isArray(data.fileIssues)) {
        const syntheticIssues: ScanFileIssue[] = [];
  
        // HIPAA high-level failures â†’ surface as error-severity issues in the panel
        if (Array.isArray(data.hipaaFindings?.failed)) {
          data.hipaaFindings.failed.forEach((msg: string) => {
            syntheticIssues.push({ path: 'hipaa-compliance', line: 0, message: msg, severity: 'error', engine: 'hipaaCompliance' });
          });
        }
        if (Array.isArray(data.hipaaFindings?.warnings)) {
          data.hipaaFindings.warnings.forEach((msg: string) => {
            syntheticIssues.push({ path: 'hipaa-compliance', line: 0, message: msg, severity: 'warning', engine: 'hipaaCompliance' });
          });
        }
  
        // App Store blocking gaps â†’ surface as errors
        if (Array.isArray(data.storeGapAnalysis?.blocking)) {
          data.storeGapAnalysis.blocking.forEach((gap: any) => {
            syntheticIssues.push({
              path: `appstore/${gap.platform ?? 'store'}`,
              line: 0,
              message: `[${gap.checkId}] ${gap.checkName}: ${gap.remediation}`,
              severity: 'error',
              engine: 'appstore'
            });
          });
        }
        // App Store advisory gaps â†’ surface as warnings
        if (Array.isArray(data.storeGapAnalysis?.advisory)) {
          data.storeGapAnalysis.advisory.forEach((gap: any) => {
            syntheticIssues.push({
              path: `appstore/${gap.platform ?? 'store'}`,
              line: 0,
              message: `[${gap.checkId}] ${gap.checkName}: ${gap.remediation}`,
              severity: 'warning',
              engine: 'appstore'
            });
          });
        }
  
        setScanFileIssues([...data.fileIssues, ...syntheticIssues]);
      }
  
      // Trigger Screen-Dimmed Center Certificate Overlay
      const certLevelStr = String(normalizeBadgeLevel(data.certificationLevel) ?? scoreToCertLevel(data.overallScore));
      setCompletedScanData({
        score: data.overallScore,
        certificationLevel: certLevelStr,
        repoName: scanDisplayName,
        evaluationId: data.evaluationId || 'Not saved',
        evaluatedAt: data.completedAt || 'Not recorded',
        totalFindings: data.totalIssues ?? 0,
      });
      setShowScanCompletionOverlay(true);
  
      setScanProgress({ current: 4, total: 4, stage: 'Finalizing results...' });
  
      setScanHistory(prev => [
        {
          source: scanDisplayName,
          status: data.overallScore >= 80 ? 'pass' as const : 'fail' as const,
          score: data.overallScore,
          issues: data.totalIssues ?? 0,
          date: `Today, ${timeStr}`,
        },
        ...prev,
      ]);
  
      setTotalScanIssues(data.totalIssues ?? 0);
      setCertificationLevel(certLevelFromApi(data.certificationLevel));
    };

  const cancelScan = () => {
      if (scanAbortController) {
        scanAbortController.abort();
        setScanAbortController(null);
      }
    };

  const runScan = (engineId: string) => {
      const targetRepo = selectedRepo || connectedRepo;
      if (!targetRepo) {
        showToast("Connect a repository before running a scan.");
        return;
      }
  
      setIsScanning(true);
      setModalContent({ title: "Scanning...", action: `Running a fresh scan for ${targetRepo}...` });
      setModalOpen(true);
  
      window.setTimeout(() => {
        void runFullScan(targetRepo);
        setModalOpen(false);
        setActiveTab("overview");
      }, 800);
    };

  const [hoverError, setHoverError] = useState<{ line: number; message: string; severity: string; x: number; y: number } | null>(null);

  const [activeTerminalTab, setActiveTerminalTab] = useState("terminal");

  const [settingsTab, setSettingsTab] = useState("account");

  const [libraryItems] = useState<LibraryItem[]>([]);

  const [selectedLibraryItemId, setSelectedLibraryItemId] = useState<string | null>(null);

  const togglePanel = (id: string) => setMobilePanels(p => ({ ...p, [id]: !p[id] }));

  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'system'>(() => {
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem('jwb_theme_preference');
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          return saved;
        }
      }
      return 'light';
    });

  const [systemIsDark, setSystemIsDark] = useState(() => {
      if (typeof window !== "undefined") {
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      return false;
    });

  useEffect(() => {
      if (typeof window === "undefined") return;
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = (e: MediaQueryListEvent) => {
        setSystemIsDark(e.matches);
      };
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }, []);

  const lightMode = themeMode === 'light' || (themeMode === 'system' && !systemIsDark);

  const isDark = !lightMode;

  const updateTheme = async (newTheme: 'light' | 'dark' | 'system') => {
      setThemeMode(newTheme);
      if (typeof window !== "undefined") {
        window.localStorage.setItem('jwb_theme_preference', newTheme);
      }
      try {
        await api.put('/auth/theme', { theme: newTheme });
        setUser(prev => prev ? { ...prev, theme: newTheme } : null);
      } catch (err) {
        console.warn("Failed to save theme preference to profile:", err);
      }
    };

  const currentLanguage = (selectedStack || "typescript") as keyof typeof LANGUAGE_PROJECTS;

  const currentProject = LANGUAGE_PROJECTS[currentLanguage] ?? LANGUAGE_PROJECTS.typescript;

  const activeFiles = workspacePath && workspaceFiles.length > 0 ? workspaceFiles : [];

  const getStackIssuesCount = (stackName: string) => {
      // First try workspace files (populated after mergeFileIssuesIntoFiles)
      const fromFiles = activeFiles.reduce((acc, file) => {
        const fileLang = (file.language || "").toLowerCase();
        const fileExt = (file.path.split('.').pop() || "").toLowerCase();
        const isMatch = fileLang === stackName ||
          fileExt === stackName ||
          (stackName === 'typescript' && (fileExt === 'ts' || fileExt === 'tsx')) ||
          (stackName === 'javascript' && (fileExt === 'js' || fileExt === 'jsx')) ||
          (stackName === 'rust' && fileExt === 'rs') ||
          (stackName === 'ruby' && fileExt === 'rb') ||
          (stackName === 'c++' && (fileExt === 'cpp' || fileExt === 'h' || fileExt === 'hpp'));
        if (isMatch) {
          return acc + (file.issues?.length || 0);
        }
        return acc;
      }, 0);
  
      // Also count from scanFileIssues directly (covers repos without workspace files)
      // Map file extension to the stack name for matching
      const extToStack: Record<string, string> = {
        ts: 'typescript', tsx: 'typescript',
        js: 'javascript', jsx: 'javascript',
        py: 'python', rb: 'ruby', rs: 'rust',
        go: 'go', java: 'java', kt: 'kotlin',
        dart: 'dart', swift: 'swift',
        cs: 'csharp', cpp: 'c++', h: 'c++', hpp: 'c++',
      };
      const fromScan = scanFileIssues.filter(i => {
        if (i.path.startsWith('hipaa-compliance') || i.path.startsWith('appstore/')) return false;
        const ext = (i.path.split('.').pop() || '').toLowerCase();
        const mappedStack = extToStack[ext] || ext;
        return mappedStack === stackName;
      }).length;
  
      return Math.max(fromFiles, fromScan);
    };

  const selectedLanguageFile = selectedFilePath
      ? activeFiles.find(f => f.path === selectedFilePath)
      : activeFiles[0];

  const selectedLibraryItem = selectedLibraryItemId
      ? libraryItems.find((item) => item.id === selectedLibraryItemId) ?? null
      : null;

  const unreadInboxCount = messages.filter((message: any) => !message.read).length;

  const navigateToEngine = (id: string) => {
      setActiveEngine(id);
      setActiveTab("engine-detail");
    };

  const openLanguageEditor = (name: string) => {
      const normalizedName = normalizeStackName(name);
      setSelectedStack(normalizedName);
      setExecutionIssues([]);
      setExecutionStatus("Idle");
      setExecutionOutput("Run your code to see stdout, stderr, and compile output here.");
      setActiveTab("ide");
  
      if (workspacePath && workspaceFiles.length > 0) {
        const matchingFile = workspaceFiles.find((file) => normalizeStackName(file.language || "") === normalizedName) ??
          workspaceFiles.find((file) => normalizeStackName((file.path.split('.').pop() || "")) === normalizedName) ??
          workspaceFiles[0];
  
        if (matchingFile) {
          setSelectedFilePath(matchingFile.path);
          setEditorCode(matchingFile.content);
          return;
        }
      }
      setSelectedFilePath(null);
      setEditorCode("");
      showToast("Connect and scan a repository to load editable files.");
    };

  const selectFile = (path: string) => {
      const file = activeFiles.find(f => f.path === path);
      if (file) {
        setSelectedFilePath(path);
        setEditorCode(file.content);
        setExecutionIssues([]);
      }
    };

  const navigateToIssueFile = (filePath: string, line?: number) => {
      if (!filePath || filePath.startsWith('_engine_')) {
        setActiveTab('ide');
        showToast("Opened IDE workspace.");
        return;
      }
      setActiveTab('ide');
      const normalizedTarget = filePath.replace(/\\/g, '/');
      const matchingFile = activeFiles.find((file) => {
        const normPath = file.path.replace(/\\/g, '/');
        return normPath === normalizedTarget || normPath.endsWith(normalizedTarget) || normalizedTarget.endsWith(normPath);
      });
  
      if (matchingFile) {
        setSelectedFilePath(matchingFile.path);
        setEditorCode(matchingFile.content);
        setExecutionIssues([]);
        showToast(`Opened ${matchingFile.path}${line ? ` (Line ${line})` : ''} in IDE.`);
      } else if (activeFiles.length > 0) {
        setSelectedFilePath(activeFiles[0].path);
        setEditorCode(activeFiles[0].content);
        showToast(`File "${filePath}" not found in current view. Opened ${activeFiles[0].path}.`);
      } else {
        showToast(`Switched to IDE. Connect and scan repository to edit ${filePath}.`);
      }
    };

  const clearScanHistoryAndStats = () => {
      setScanHistory([]);
      setTotalScanIssues(0);
      setScanFileIssues([]);
      setCriteriaSummary([]);
      showToast("Cleared scan history and reset statistics.");
    };

  const computeLanguageBreakdownFromFiles = (files: FileData[]) => {
      if (!files || !files.length) return [];
      const counts = new Map<string, number>();
      files.forEach((file) => {
        const ext = (file.path.split('.').pop() || '').toLowerCase();
        const stack = getTechStackConfig(file.language || ext);
        const label = stack.label;
        counts.set(label, (counts.get(label) || 0) + 1);
      });
      const total = Array.from(counts.values()).reduce((sum, v) => sum + v, 0);
      return Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({
          name,
          percent: Math.max(1, Math.round((count / total) * 100)),
        }));
    };

  const computedLanguageBreakdown = (repoMeta && Array.isArray(repoMeta.languageBreakdown) && repoMeta.languageBreakdown.length > 0)
      ? repoMeta.languageBreakdown
      : computeLanguageBreakdownFromFiles(workspaceFiles);

  const executeCode = async () => {
      const file = selectedLanguageFile;
      if (!file || !workspacePath) {
        showToast("Connect and scan a repository before running code.");
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const apiBaseUrl = (import.meta as any).env?.VITE_API_URL || "http://localhost:3001";
  
      setIsExecutingCode(true);
      setExecutionStatus("Running...");
      setExecutionIssues([]);
      setExecutionOutput("Resolving language and submitting your code to Judge0...");
  
      try {
        // Attempt to resolve a numeric Judge0 language id to avoid Judge0 400s when using alias names
        let languageToSend: string | number | undefined = file.language;
  
        try {
          const langResp = await fetch(`${apiBaseUrl}/api/ide/languages`);
          if (langResp.ok) {
            const langData = await langResp.json();
            const local = Array.isArray(langData.local) ? langData.local : [];
            const judgePreview = Array.isArray(langData.judge0Preview) ? langData.judge0Preview : [];
  
            const normalized = String(file.language || '').trim().toLowerCase();
            // Try local cache first
            const foundLocal = local.find((l: any) => String(l.key).toLowerCase() === normalized || String(l.key).toLowerCase() === normalized.replace('#', 'sharp'));
            if (foundLocal && typeof foundLocal.id === 'number' && foundLocal.id > 0) {
              languageToSend = foundLocal.id;
            } else {
              // Try judge0 preview fuzzy match on name
              const foundJudge = judgePreview.find((j: any) => {
                if (!j || !j.name) return false;
                const name = String(j.name).toLowerCase();
                return name === normalized || name.includes(normalized) || normalized.includes(name) || name.replace(/\W/g, '') === normalized.replace(/\W/g, '');
              });
              if (foundJudge && foundJudge.id) {
                languageToSend = foundJudge.id;
              }
            }
          }
        } catch (err) {
          // Non-fatal â€” if language resolution fails, proceed and let backend attempt a resolution/fail with a clearer message
          console.warn('[IDE] Language resolution failed', err);
        }
  
        setExecutionOutput('Submitting your code to Judge0...');
  
        const response = await fetch(`${apiBaseUrl}/api/ide/execute`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceCode: editorCode,
            language: languageToSend,
            stdin: executionInput,
          }),
        });
  
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok) {
          // Surface helpful errors to the user
          const msg = data?.message || data?.error || (response.statusText || 'Execution request failed');
          throw new Error(msg || 'Execution request failed.');
        }
  
        const combinedOutput = [data.stdout, data.stderr, data.compileOutput].filter(Boolean).join("\n").trim();
        const diagnosticText = [data.stderr, data.compileOutput].filter(Boolean).join("\n").trim();
        const nextIssues = diagnosticText
          ? [{ line: 1, message: diagnosticText.length > 280 ? `${diagnosticText.slice(0, 280)}...` : diagnosticText, severity: "error" as const }]
          : [];
  
        setExecutionStatus(data.status || "Finished");
        setExecutionOutput(combinedOutput || "No output.");
        setExecutionIssues(nextIssues);
      } catch (error) {
        const message = error instanceof Error ? error.message : (String(error) || 'Unknown execution error.');
        setExecutionStatus("Error");
        setExecutionOutput(message);
        setExecutionIssues([{ line: 1, message, severity: "error" }]);
        showToast(`Execution failed: ${message}`);
      } finally {
        setIsExecutingCode(false);
      }
    };

  const engineData = engines.find(e => e.id === activeEngine) || engines[0];

  const renderNoConnection = () => (
      <NoConnectionState {...{ ArrowRight, Github, isDark, showConnectRepositoryModal }} />
    );

  const renderOverview = () => (
      <OverviewTab
        {...{ Activity, AlertTriangle, AndroidIcon, AnimatedDeleteButton, AppleIcon, ArrowRight, CertBadge, CheckCircle2, ChevronDown, Cpu, DownloadButton, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Github, RefreshCw, ReviewButton, Shield, SparkAreaChart, X, Zap, activeRepoKey, appStoreActionItems, appStoreCriteria, certificationLevel, clearScanHistoryAndStats, computedLanguageBreakdown, connectSourceOpen, connectedRepo, disconnectRepository, engines, generatePDFReport, getCertificationReason, isDark, isScanning, mobilePanels, navigateToEngine, normalizeBadgeLevel, repoMeta, repositoriesList, runFullScan, scanFileIssues, scanHistory, scanProgress, scoreToCertLevel, selectedRepo, setActiveTab, setCompletedScanData, setConnectSourceOpen, setScanHistory, setSelectedRepo, setShowScanCompletionOverlay, showConnectRepositoryModal, togglePanel, totalScanIssues }}
      />
    );

  const renderEngines = () => (
      <EnginesTab {...{ AndroidIcon, AppleIcon, ArrowLeft, ArrowRight, Cpu, Plus, engines, isDark, navigateToEngine, setActiveTab, setModalContent, setModalOpen }} />
    );

  const renderEngineDetail = () => (
      <EngineDetailTab {...{ AlertTriangle, AndroidIcon, AppleIcon, ArrowLeft, CheckCircle2, ChevronDown, ExternalLink, Play, RefreshCw, Scan, engineData, getEngineImprovementDetails, isDark, isScanning, mobilePanels, modalContent, navigateToIssueFile, runScan, scanFileIssues, scanHistory, selectedRepo, setActiveTab, setModalContent, setModalOpen, togglePanel }} />
    );

  const [inboxFilter, setInboxFilter] = React.useState<'all' | 'compliance' | 'system' | 'approvals'>('all');

  const renderInbox = () => (
      <InboxTab
        messages={messages}
        filter={inboxFilter}
        isDark={isDark}
        onFilterChange={setInboxFilter}
        onMarkAllRead={() => {
          setModalContent({
            title: "Mark all as read",
            action: "All notifications and alerts will be marked as read.",
            onConfirm: () => {
              setMessages((prev: any[]) => prev.map((message: any) => ({ ...message, read: true })));
              void markAllAsReadBackend();
            }
          });
          setModalOpen(true);
        }}
        onOpenPreferences={() => { setActiveTab("settings"); setSettingsTab("notifications"); }}
        onNavigate={setActiveTab}
        onMarkRead={(id: string | number) => {
          setMessages((prev: any[]) => prev.map((message: any) => message.id === id ? { ...message, read: true } : message));
          void markAsReadBackend(id);
        }}
        onReview={() => openLanguageEditor("typescript")}
      />
    );

  const renderReleases = () => (
      <ReleasesTab {...{ isDark, releases, repoMeta, setActiveTab, setReleases, showToast }} />
    );

  const [librarySearch, setLibrarySearch] = React.useState('');

  const [libraryCategory, setLibraryCategory] = React.useState('All');

  const renderLibrary = () => (
      <LibraryTab
        isDark={isDark}
        search={librarySearch}
        category={libraryCategory}
        onSearchChange={setLibrarySearch}
        onCategoryChange={setLibraryCategory}
        onShowToast={showToast}
      />
    );

  const renderSubmitReview = () => (
      <SubmitReviewTab
        engines={engines}
        isDark={isDark}
        onNavigate={setActiveTab}
        onNavigateToEngine={navigateToEngine}
      />
    );

  const renderEngineBuilder = () => (
      <EngineBuilderTab
        isDark={isDark}
        selectedRepo={selectedRepo}
        engineName={newEngineName}
        onEngineNameChange={setNewEngineName}
        onNavigate={setActiveTab}
        onShowToast={showToast}
        onSaveEngine={() => {
          showToast("Custom engine persistence and rule execution are not implemented. No engine was saved.");
        }}
      />
    );

  const handleDownload = () => downloadLibraryItem(selectedLibraryItem);

  const renderLibraryViewer = () => {
      if (!selectedLibraryItem) {
        return (
          <div className="flex-1 p-8 overflow-y-auto animate-in fade-in duration-300">
            <div className="max-w-4xl mx-auto text-center">
              <div className="w-16 h-16 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-4">
                <Library size={32} className="text-neutral-200" />
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight mb-2" style={{ fontFamily: "var(--font-display)" }}>No Document Selected</h1>
              <p className="text-neutral-300 leading-relaxed max-w-2xl mx-auto mb-6">
                Select a document from the library to view its contents.
              </p>
              <button
                onClick={() => setActiveTab('library')}
                className="px-6 py-3 bg-[#1a56db] hover:bg-[#1546b5] text-white font-bold rounded-xl shadow-lg transition-colors"
              >
                Go to Library
              </button>
            </div>
          </div>
        );
      }
  
      return (
        <div className="flex-1 flex flex-col h-full bg-[#070709] animate-in fade-in duration-300">
          <div className="px-8 py-5 border-b border-white/5 flex items-center justify-between shrink-0 bg-neutral-950">
            <div className="flex items-center gap-4">
              <button onClick={() => { setSelectedLibraryItemId(null); setActiveTab('library'); }} className="p-2 -ml-2 rounded-lg hover:bg-white/10 text-neutral-200 hover:text-white transition-colors">
                <ArrowLeft size={16} />
              </button>
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">{selectedLibraryItem.title}</h1>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-black uppercase tracking-wider text-neutral-300">{selectedLibraryItem.ext}</span>
                  <span className="text-[10px] text-neutral-300">{selectedLibraryItem.size}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <DownloadButton
                onClick={handleDownload}
                label="Download"
              />
            </div>
          </div>
          <div className="flex-1 p-8 overflow-y-auto bg-[#0a0a0c] flex justify-center">
            <div className="w-full max-w-3xl bg-neutral-950 border border-white/10 rounded-xl shadow-2xl overflow-hidden min-h-[380px] p-10">
              <h2 className="text-xl font-bold text-white mb-4">{selectedLibraryItem.title}</h2>
              <div className="flex gap-2 mb-6">
                <span className="px-2 py-1 rounded bg-white/10 text-xs text-neutral-200">{selectedLibraryItem.type}</span>
                <span className="px-2 py-1 rounded bg-white/10 text-xs text-neutral-200">{selectedLibraryItem.ext}</span>
                <span className="px-2 py-1 rounded bg-white/10 text-xs text-neutral-200">{selectedLibraryItem.size}</span>
              </div>
              <p className="text-sm text-neutral-300 leading-relaxed">
                Preview is not available for this artifact yet. Use the download action to access the source document.
              </p>
            </div>
          </div>
        </div>
      );
    };

  const renderSettings = () => (
      <SettingsTab
        isDark={isDark}
        settingsTab={settingsTab}
        setSettingsTab={setSettingsTab}
        mobilePanels={mobilePanels}
        togglePanel={togglePanel}
        user={user}
        setUser={setUser}
        setModalContent={setModalContent}
        setModalOpen={setModalOpen}
        notificationSettings={notificationSettings}
        setNotificationSettings={setNotificationSettings}
        themeMode={themeMode}
        updateTheme={updateTheme}
        accentColor={accentColor}
        setAccentColor={setAccentColor}
        onNavigate={onNavigate}
        showToast={showToast}
      />
    );

  const docContent = createKnowledgeDocs(isDark);

  const [knowledgeActiveTopic, setKnowledgeActiveTopic] = React.useState('getting-started');

  const [knowledgeSearch, setKnowledgeSearch] = React.useState('');

  const knowledgeSections = [
      {
        group: 'Core Platform',
        items: [
          { id: 'getting-started', label: 'Getting Started' },
          { id: 'architecture', label: 'Architecture Overview' },
          { id: 'security', label: 'Security Model' },
        ]
      },
      {
        group: 'Engine Modules',
        items: [
          { id: 'privacy-scanner', label: 'Privacy Scanner' },
          { id: 'fhir-validation', label: 'FHIR Validation' },
          { id: 'evidence-generation', label: 'Evidence Generation' },
          { id: 'custom-engines', label: 'Custom Engines' },
        ]
      },
    ];

  const filteredKnowledgeSections = knowledgeSearch
      ? knowledgeSections.map(section => ({
        ...section,
        items: section.items.filter(item =>
          item.label.toLowerCase().includes(knowledgeSearch.toLowerCase())
        )
      })).filter(section => section.items.length > 0)
      : knowledgeSections;

  const activeDoc = docContent[knowledgeActiveTopic];

  const renderKnowledge = () => (
      <KnowledgeTab {...{ activeDoc, filteredKnowledgeSections, isDark, knowledgeActiveTopic, knowledgeSearch, mobilePanels, setKnowledgeActiveTopic, setKnowledgeSearch, togglePanel }} />
    );

  const renderCodeEditor = () => (
      <CodeEditorTab {...{ activeFiles, activeRepoTechStacks, activeTerminalTab, aiAutoPrompt, applySuggestedCode, completedScanData, connectedRepo, currentProject, editorCode, executeCode, executionInput, executionIssues, executionOutput, executionStatus, getTechStackConfig, handleAiFixAll, handleMouseDownResizeTerminal, ideChatOpen, isDark, isExecutingCode, isScanning, lightMode, mapDetectedLanguageToStack, mobilePanels, normalizeStackName, openLanguageEditor, renderSidebarStackIcon, repoInputValue, revertActiveFile, runFullScan, saveActiveFile, selectFile, selectedFilePath, selectedLanguageFile, selectedRepo, selectedStack, setActiveTab, setActiveTerminalTab, setAiAutoPrompt, setEditorCode, setExecutionInput, setIdeChatOpen, setWorkspaceFiles, terminalHeight, terminalLogs, togglePanel, workspaceFiles, workspacePath, TECH_STACKS }} />
    );

  return {
    AnimatedCertificateCard,
    ArrowRight,
    BanterLoader,
    BookOpen,
    CheckCircle2,
    CheckSquare,
    ChevronDown,
    Cpu,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    EvaluationStatus,
    EvaluationsHistory,
    Github,
    GlassSurface,
    History,
    Inbox,
    LayoutDashboard,
    Library,
    Menu,
    Moon,
    NewTaskTab,
    RepoSelectorCheckIcon,
    Rocket,
    Search,
    Settings,
    Sun,
    TECH_STACKS,
    X,
    activeRepoTechStacks,
    activeTab,
    certificationLevel,
    completedScanData,
    connectedRepo,
    disconnectRepository,
    engines,
    getStackIssuesCount,
    getTechStackConfig,
    hoveredNavItem,
    hoveredStack,
    isDark,
    isMobileMenuOpen,
    isScanning,
    lightMode,
    modalContent,
    modalOpen,
    navigateToEngine,
    openLanguageEditor,
    removeRepository,
    renderCodeEditor,
    renderEngineBuilder,
    renderEngineDetail,
    renderEngines,
    renderInbox,
    renderKnowledge,
    renderLibrary,
    renderLibraryViewer,
    renderNoConnection,
    renderOverview,
    renderReleases,
    renderSettings,
    renderSidebarStackIcon,
    renderSubmitReview,
    repoDropdownOpen,
    repoInputValue,
    repoMeta,
    repositoriesList,
    runFullScan,
    scanAbortController,
    scanProgress,
    selectedEvalId,
    selectedRepo,
    selectedStack,
    setActiveTab,
    setHoveredNavItem,
    setHoveredStack,
    setIsMobileMenuOpen,
    setIsScanning,
    setModalOpen,
    setRepoDropdownOpen,
    setRepoInputValue,
    setScanAbortController,
    setScanProgress,
    setScanStartTime,
    setSelectedEvalId,
    setShowScanCompletionOverlay,
    setSidebarCollapsed,
    showConnectRepositoryModal,
    showScanCompletionOverlay,
    showToast,
    sidebarCollapsed,
    toastMessage,
    unreadInboxCount,
    updateTheme,
    user,
    workspaceFiles,
    workspacePath,
  };
}
