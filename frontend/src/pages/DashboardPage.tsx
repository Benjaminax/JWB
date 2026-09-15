import React, { useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import StackIcon from "tech-stack-icons";
import { Document, Paragraph, HeadingLevel, Packer } from "docx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import aiPic from "../assets/AI PIC.webp";
import { AnimatedDeleteButton } from "../components/AnimatedDeleteButton";
import AppleIcon from "@mui/icons-material/Apple";
import AndroidIcon from "@mui/icons-material/Android";
import {
  LayoutDashboard, Inbox, Rocket, CheckSquare, Cpu, Library, BookOpen,
  Settings, Plus, Play, AlertCircle, CheckCircle2,
  Shield, Search, ArrowRight, FileCheck, FileCode, Award, Activity,
  AlertTriangle, Scan, Link as LinkIcon, ArrowUpRight,
  Bell, ChevronRight, TrendingUp, Zap, RefreshCw, Users,
  ChevronDown, Github, BarChart2, Lock as LockIcon,
  Sun, Moon, Menu, Key, Download, Save, ArrowLeft, Monitor,
  XCircle, Trash2, ExternalLink, X, Terminal, MessageSquare, History
} from "lucide-react";

import { AiChatPanel } from "../components/shared/AiChatPanel";
import { AnimatedScoreReveal } from "../components/shared/AnimatedScoreReveal";
import { AnimatedCertificateCard } from "../components/shared/AnimatedCertificateCard";
import { ScanTerminal, TerminalLine } from "../components/shared/ScanTerminal";
import { CertBadge, scoreToCertLevel, type BadgeLevel } from "../components/ui";
import { api } from "../lib/api";
import GlassSurface from "../components/layout/GlassSurface";
import { SparkAreaChart, SparkLineChart, SparkBarChart } from "../components/shared/SparkChart";
import { BanterLoader } from "../components/shared/BanterLoader";
import { DownloadButton } from "../components/shared/DownloadButton";
import { ReviewButton } from "../components/shared/ReviewButton";
import { EvaluationsHistory } from "./EvaluationsHistory";
import { EvaluationStatus } from "./EvaluationStatus";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "../components/ui/dropdown-menu";

interface DashboardPageProps { onNavigate: (page: string) => void; }
interface NavItem {
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tab: string;
  badge?: number;
  tag?: string;
}

type LibraryItem = {
  id: string;
  title: string;
  type: string;
  ext: string;
  size: string;
};

type RepoConnectionModalBodyProps = {
  initialValue: string;
  connectedRepo: string;
  repositoriesList: string[];
  onValueChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onSelectRepo: (repo: string) => void;
  onRemoveRepo: (repo: string) => void;
  onDisconnect?: () => void;
  isDark: boolean;
};

function RepoConnectionModalBody({
  initialValue,
  connectedRepo,
  repositoriesList,
  onValueChange,
  onSubmit,
  onSelectRepo,
  onRemoveRepo,
  onDisconnect,
  isDark,
}: RepoConnectionModalBodyProps) {
  const [draftValue, setDraftValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraftValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }, []);

  const handleValueChange = (value: string) => {
    setDraftValue(value);
    onValueChange(value);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>Enter a GitHub repository URL, an <code>owner/repo</code> identifier, or a local directory path on your PC to scan your source code.</p>
      <div className="relative">
        <Github size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }} />
        <input
          ref={inputRef}
          id="repo-url-input-modal"
          type="text"
          placeholder="e.g. owner/repo OR C:\\projects\\health-app"
          value={draftValue}
          onChange={(event) => handleValueChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onSubmit(draftValue.trim());
            }
          }}
          className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:border-blue-500"
          style={{
            backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#ffffff",
            borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb",
            color: isDark ? "#ffffff" : "#000000",
          }}
        />
      </div>
      {repositoriesList.length > 0 && (
        <div className="rounded-2xl border p-3 space-y-3" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Saved repositories</div>
          <div className="space-y-2">
            {repositoriesList.map((repo) => (
              <div key={repo} className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2" style={{ backgroundColor: isDark ? "rgba(0,0,0,0.1)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                <button
                  type="button"
                  onClick={() => {
                    handleValueChange(repo);
                    onSelectRepo(repo);
                  }}
                  className="text-left text-sm font-medium truncate"
                  style={{ color: isDark ? "#ffffff" : "#000000" }}
                >
                  {repo}
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onRemoveRepo(repo);
                  }}
                  className="text-[11px] font-semibold uppercase tracking-[0.24em] hover:opacity-80"
                  style={{ color: isDark ? "#fca5a5" : "#dc2626" }}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {connectedRepo && (
        <div className="rounded-xl border px-3 py-2 text-xs flex items-center justify-between" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#e5e7eb" : "#6b7280" }}>
          <div>
            Current connection: <span className="font-medium" style={{ color: isDark ? "#ffffff" : "#000000" }}>{connectedRepo}</span>
          </div>
          {onDisconnect && (
            <button
              type="button"
              onClick={onDisconnect}
              className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-200 flex items-center gap-1.5"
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
              <X size={12} strokeWidth={2} />
              Disconnect
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const SCORE_DATA = [58, 60, 80, 75, 85, 67, 90, 85];
const REPOSITORIES = ["jwb-core", "auth-service", "patient-portal", "fhir-gateway"];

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

type FileData = {
  path: string;
  language: string;
  content: string;
  issues: Array<{ line: number; message: string; severity: "error" | "warning" }>;
};

const LANGUAGE_PROJECTS: Record<string, { name: string, files: FileData[] }> = {
  typescript: {
    name: "TypeScript Services",
    files: [
      {
        path: "src/app/main.ts",
        language: "typescript",
        content: `import { processPatientData } from "./utils";\nimport { readFileSync } from "fs";\n\nconst data = readFileSync("./patients.json", "utf8");\nconst patient = JSON.parse(data);\nconsole.log(processPatientData(patient));\n`,
        issues: [
          { line: 5, message: "Parsed JSON is implicitly any; validate runtime shape before assignment.", severity: "warning" },
        ],
      },
      {
        path: "src/app/utils.ts",
        language: "typescript",
        content: `export type Patient = {\n  id: number;\n  name: string;\n  active: boolean;\n};\n\nexport function processPatientData(p: Patient) {\n  return p.age; // Error: 'age' does not exist\n}\n`,
        issues: [
          { line: 8, message: "Property 'age' does not exist on type 'Patient'.", severity: "error" },
        ],
      },
      {
        path: "package.json",
        language: "json",
        content: `{\n  "name": "jwb-core-ts",\n  "version": "1.0.0",\n  "dependencies": {\n    "express": "^4.17.1"\n  }\n}\n`,
        issues: [],
      }
    ]
  },
  javascript: {
    name: "Legacy JS API",
    files: [
      {
        path: "src/api/patient.js",
        language: "javascript",
        content: `const { filterActive } = require("./helpers.js");\nconst users = [{ id: 1, name: "Alice" }];\nconsole.log(filterActive(users));\n`,
        issues: [],
      },
      {
        path: "src/api/helpers.js",
        language: "javascript",
        content: `function filterActive(users) {\n  return users.filter(user => user.active);\n}\nmodule.exports = { filterActive };\n`,
        issues: [
          { line: 2, message: "Property 'active' might be missing from object.", severity: "warning" },
        ],
      }
    ]
  },
  python: {
    name: "Python Worker",
    files: [
      {
        path: "src/scripts/patient_check.py",
        language: "python",
        content: `import json\nfrom utils import get_name\n\ndef load_patient(patient_id):\n    with open("patients.json") as f:\n        data = json.load(f)\n    return get_name(data, patient_id)\n\nprint(load_patient("123"))\n`,
        issues: [],
      },
      {
        path: "src/scripts/utils.py",
        language: "python",
        content: `def get_name(data, pid):\n    return data[pid]["name"]\n`,
        issues: [
          { line: 2, message: "KeyError risk when the patient ID is not present.", severity: "warning" },
        ],
      }
    ]
  },
  java: {
    name: "Java Backend",
    files: [
      {
        path: "src/main/java/com/jwb/PatientService.java",
        language: "java",
        content: `package com.jwb;\nimport java.util.Map;\n\npublic class PatientService {\n    public void process() {\n        Map<String, String> data = fetch();\n        System.out.println(data.get("name").toUpperCase());\n    }\n    private Map<String, String> fetch() { return null; }\n}\n`,
        issues: [
          { line: 7, message: "Map.get(\"name\") may return null before calling toUpperCase().", severity: "warning" },
        ],
      }
    ]
  },
  go: {
    name: "Go Microservice",
    files: [
      {
        path: "cmd/server/main.go",
        language: "go",
        content: `package main\n\nimport "fmt"\n\nfunc main() {\n    patient := map[string]string{"name": "Alice"}\n    fmt.Println(patient.Name)\n}\n`,
        issues: [
          { line: 7, message: "map[string]string does not have field 'Name'. Use patient[\"Name\"] instead.", severity: "error" },
        ],
      }
    ]
  },
  rust: {
    name: "Rust Core",
    files: [
      {
        path: "src/main.rs",
        language: "rust",
        content: `fn main() {\n    let patient = Some("Alice");\n    println!("{}", patient.unwrap());\n}\n`,
        issues: [
          { line: 3, message: "'unwrap' may panic if the option is None.", severity: "warning" },
        ],
      }
    ]
  },
  php: {
    name: "PHP Legacy App",
    files: [
      {
        path: "src/api/patient.php",
        language: "php",
        content: `<?php\nfunction getPatient($id) {\n    $patient = ["name" => "Alice"];\n    return $patient["age"];\n}\n`,
        issues: [
          { line: 4, message: "Key 'age' does not exist in the patient array.", severity: "error" },
        ],
      }
    ]
  },
  ruby: {
    name: "Ruby Worker",
    files: [
      {
        path: "src/scripts/patient_check.rb",
        language: "ruby",
        content: `def patient_name(patient)\n  patient[:name].upcase\nend\n\nputs patient_name({ age: 42 })\n`,
        issues: [
          { line: 2, message: "The key :name is missing from the hash.", severity: "error" },
        ],
      }
    ]
  },
  "c++": {
    name: "C++ Engine",
    files: [
      {
        path: "src/app/patient.cpp",
        language: "cpp",
        content: `#include <iostream>\n#include <string>\n\nstd::string name = "Alice";\n\nint main() {\n    std::cout << Name << std::endl;\n    return 0;\n}\n`,
        issues: [
          { line: 7, message: "'Name' was not declared in this scope.", severity: "error" },
        ],
      }
    ]
  },
};

const TECH_STACKS = [
  { name: "typescript", label: "TypeScript" },
  { name: "javascript", label: "JavaScript" },
  { name: "python", label: "Python" },
  { name: "java", label: "Java" },
  { name: "go", label: "Go" },
  { name: "rust", label: "Rust" },
  { name: "php", label: "PHP" },
  { name: "ruby", label: "Ruby" },
  { name: "c++", label: "C++" },
  { name: "c#", label: "C#" },
  { name: "c", label: "C" },
  { name: "swift", label: "Swift" },
  { name: "kotlin", label: "Kotlin" },
  { name: "dart", label: "Dart" },
  { name: "web", label: "Web (HTML/CSS)" },
  { name: "shell", label: "Shell" },
  { name: "sql", label: "SQL" },
  { name: "json", label: "JSON" },
  { name: "yaml", label: "YAML" },
  { name: "markdown", label: "Markdown" },
];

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

const REPO_TECH_STACKS: Record<string, string[]> = {
  "jwb-core": ["typescript", "python", "go", "rust"],
  "auth-service": ["go", "rust", "python"],
  "patient-portal": ["typescript", "javascript", "ruby", "php"],
  "fhir-gateway": ["java", "python", "c++", "go"],
};

const DASHBOARD_SESSION_STORAGE_KEY = "jwb-dashboard-session-v1";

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

const normalizeStackName = (value: string) => {
  if (!value) return "";
  const normalized = value.toLowerCase().trim();
  if (normalized === "cpp" || normalized === "c++") return "c++";
  if (normalized === "ts" || normalized === "tsx" || normalized === "typescript") return "typescript";
  if (normalized === "js" || normalized === "jsx" || normalized === "mjs" || normalized === "cjs" || normalized === "javascript") return "javascript";
  if (normalized === "py" || normalized === "pyw" || normalized === "python") return "python";
  if (normalized === "cs" || normalized === "csharp" || normalized === "c#") return "csharp";
  if (normalized === "kt" || normalized === "kts" || normalized === "kotlin") return "kotlin";
  if (normalized === "swift") return "swift";
  if (normalized === "rs" || normalized === "rust") return "rust";
  if (normalized === "rb" || normalized === "ruby") return "ruby";
  if (normalized === "sh" || normalized === "bash" || normalized === "zsh" || normalized === "shell") return "shell";
  if (normalized === "html" || normalized === "htm") return "html";
  if (normalized === "css" || normalized === "scss" || normalized === "less") return "css";
  if (normalized === "web") return "web";
  if (normalized === "yml" || normalized === "yaml") return "yaml";
  if (normalized === "md" || normalized === "markdown") return "markdown";
  if (normalized === "sql" || normalized === "postgresql" || normalized === "postgres") return "postgresql";
  if (normalized === "json") return "json";
  if (normalized === "docker" || normalized === "dockerfile") return "docker";
  if (normalized === "react" || normalized === "reactjs") return "react";
  if (normalized === "react native" || normalized === "react-native" || normalized === "reactnative") return "reactnative";
  if (normalized === "next" || normalized === "nextjs" || normalized === "next.js") return "nextjs";
  if (normalized === "nuxt" || normalized === "nuxtjs" || normalized === "nuxt.js") return "nuxtjs";
  if (normalized === "vue" || normalized === "vuejs" || normalized === "vue.js") return "vue";
  if (normalized === "svelte" || normalized === "sveltejs") return "svelte";
  if (normalized === "angular" || normalized === "angularjs") return "angular";
  if (normalized === "solid" || normalized === "solidjs") return "solidjs";
  if (normalized === "astro") return "astro";
  if (normalized === "gatsby") return "gatsby";
  if (normalized === "remix") return "remix";
  if (normalized === "tailwind" || normalized === "tailwindcss") return "tailwindcss";
  if (normalized === "node" || normalized === "nodejs" || normalized === "node.js") return "nodejs";
  if (normalized === "express" || normalized === "expressjs") return "express";
  if (normalized === "nest" || normalized === "nestjs") return "nestjs";
  if (normalized === "django") return "django";
  if (normalized === "flask") return "flask";
  if (normalized === "fastapi") return "fastapi";
  if (normalized === "laravel") return "laravel";
  if (normalized === "rails" || normalized === "ruby on rails") return "rails";
  if (normalized === "spring" || normalized === "springboot" || normalized === "spring boot") return "spring";
  if (normalized === "mongo" || normalized === "mongodb") return "mongodb";
  if (normalized === "redis") return "redis";
  if (normalized === "mysql") return "mysql";
  if (normalized === "sqlite") return "sqlite";
  if (normalized === "graphql") return "graphql";
  if (normalized === "kubernetes" || normalized === "k8s") return "kubernetes";
  if (normalized === "git") return "git";
  if (normalized === "github") return "github";
  if (normalized === "bun" || normalized === "bunjs") return "bun";
  if (normalized === "deno") return "deno";
  if (normalized === "vite" || normalized === "vitejs") return "vite";
  if (normalized === "webpack") return "webpack";
  return normalized;
};

const mapDetectedLanguageToStack = (language: string): string => {
  return normalizeStackName(language);
};

const inferTechStacksFromFiles = (files: Array<{ path: string; language?: string }> = []): string[] => {
  const stacks = new Set<string>();
  files.forEach((file) => {
    const fromLanguage = mapDetectedLanguageToStack(file.language || "");
    if (fromLanguage) {
      stacks.add(fromLanguage);
      return;
    }

    const extension = (file.path.split('.').pop() || "").toLowerCase();
    const fallback = mapDetectedLanguageToStack(extension);
    if (fallback) {
      stacks.add(fallback);
    }
  });

  return Array.from(stacks);
};

const deriveTechStacksForRepo = (repoName: string, detectedLangs: string[], files: Array<{ path: string; language?: string }> = []): string[] => {
  const fromFiles = inferTechStacksFromFiles(files);
  const fromMeta = detectedLangs
    .map((lang) => mapDetectedLanguageToStack(lang))
    .filter((lang): lang is string => Boolean(lang));

  const combined = [...new Set([...fromMeta, ...fromFiles])];

  if (combined.length > 0) {
    return combined;
  }

  return REPO_TECH_STACKS[repoName] || ["typescript"];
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
  const Icon = cfg?.fallbackIcon ?? FALLBACK_STACK_ICONS[norm] ?? FileCode;
  return <Icon size={size} style={{ color: darkMode ? "#ffffff" : "#111827" }} />;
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

type ScanFileIssue = {
  path: string;
  line: number;
  message: string;
  severity: "error" | "warning";
  engine: string;
};

function mergeFileIssuesIntoFiles(files: FileData[], fileIssues: ScanFileIssue[] = []): FileData[] {
  const issueMap = new Map<string, FileData["issues"]>();
  for (const issue of fileIssues) {
    if (issue.path.startsWith("_engine_")) continue;
    const list = issueMap.get(issue.path) ?? [];
    list.push({
      line: issue.line,
      message: `[${issue.engine}] ${issue.message}`,
      severity: issue.severity,
    });
    issueMap.set(issue.path, list);
  }
  return files.map((file) => ({
    ...file,
    issues: [...(issueMap.get(file.path) ?? []), ...(file.issues ?? [])],
  }));
}

function getStackIssueSummary(files: FileData[], stackName: string): { errors: number; warnings: number } {
  let errors = 0;
  let warnings = 0;
  const normalized = normalizeStackName(stackName);
  for (const file of files) {
    const ext = file.path.split(".").pop() || "";
    const fileStack = normalizeStackName(file.language || mapDetectedLanguageToStack(ext) || "");
    if (fileStack !== normalized) continue;
    for (const issue of file.issues ?? []) {
      if (issue.severity === "error") errors++;
      else warnings++;
    }
  }
  return { errors, warnings };
}

function certLevelFromApi(level?: string): BadgeLevel | null {
  if (!level) return null;
  const normalized = level.toLowerCase();
  if (normalized === "gold" || normalized === "silver" || normalized === "bronze" || normalized === "fail") {
    return normalized;
  }
  return null;
}

const INITIAL_ENGINES: Array<{
  id: string;
  name: string;
  desc: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  bg: string;
  glow: string;
  score: number;
  status: string;
  history: number[];
  issueCount: number;
}> = [];

const INITIAL_SCAN_HISTORY: Array<{
  date: string;
  source: string;
  score: number;
  issues: number;
  status: string;
}> = [];

const INITIAL_MESSAGES: Array<{
  id: number;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  bg: string;
  type: string;
}> = [
    { id: 1, title: "Welcome to JWB CORE", detail: "Your workspace is ready. Connect a repository and run your first compliance scan to get started.", time: "Just now", read: false, icon: Bell, color: "text-blue-300", bg: "bg-blue-500/10", type: "System" },
    { id: 2, title: "Privacy Engine ready", detail: "The Privacy Scanner engine is configured and ready to detect HIPAA, GDPR, and CCPA violations in your codebase.", time: "2 min ago", read: false, icon: Shield, color: "text-emerald-300", bg: "bg-emerald-500/10", type: "Compliance Alert" },
    { id: 3, title: "FHIR Validator initialized", detail: "FHIR R4 schema validation is active. Your REST endpoints will be checked against HL7 standards on the next scan.", time: "5 min ago", read: false, icon: FileCode, color: "text-violet-300", bg: "bg-violet-500/10", type: "Compliance Alert" },
    { id: 4, title: "Security baseline established", detail: "A baseline security profile has been created for your workspace. Any deviations will trigger alerts.", time: "1 hr ago", read: true, icon: LockIcon, color: "text-amber-300", bg: "bg-amber-500/10", type: "System" },
    { id: 5, title: "Documentation updated", detail: "The HIPAA compliance playbook and evidence pack templates have been updated to reflect 2024 guidance.", time: "3 hrs ago", read: true, icon: BookOpen, color: "text-neutral-300", bg: "bg-white/5", type: "System" },
    { id: 6, title: "Approval required: App Store submission", detail: "Your App Store compliance report is pending team review before submission to Apple and Google Play.", time: "Yesterday", read: false, icon: Award, color: "text-rose-300", bg: "bg-rose-500/10", type: "Approval" },
    { id: 7, title: "Governance checklist available", detail: "A new operational readiness checklist has been added to your Library. Review it before your next audit cycle.", time: "Yesterday", read: true, icon: CheckSquare, color: "text-neutral-300", bg: "bg-white/5", type: "System" },
    { id: 8, title: "Google Play Store Health Declaration", detail: "Google Play Console policy check passed for sensitive health permissions & medical disclaimer requirement.", time: "2 hrs ago", read: false, icon: Shield, color: "text-emerald-300", bg: "bg-emerald-500/10", type: "Compliance Alert" },
    { id: 9, title: "Apple App Store Privacy Manifest", detail: "PrivacyInfo.xcprivacy file & HealthKit usage declaration validated for iOS submission.", time: "4 hrs ago", read: false, icon: Shield, color: "text-sky-300", bg: "bg-sky-500/10", type: "Compliance Alert" },
  ];

const INITIAL_RELEASES: Array<{
  version: string;
  target: string;
  status: string;
  date: string;
  score: number;
  color: string;
  bg: string;
  changes: number;
}> = [
    { version: "v0.9.0-rc1", target: "Staging", status: "Pending Review", date: "Aug 4, 2026", score: 76, color: "#f59e0b", bg: "bg-amber-100", changes: 14 },
    { version: "v0.8.5", target: "Production", status: "Deployed", date: "Jul 28, 2026", score: 88, color: "#10b981", bg: "bg-emerald-100", changes: 9 },
    { version: "v0.8.4", target: "Production", status: "Deployed", date: "Jul 14, 2026", score: 82, color: "#10b981", bg: "bg-emerald-100", changes: 6 },
    { version: "v0.8.3", target: "Development", status: "Blocked", date: "Jul 8, 2026", score: 61, color: "#ef4444", bg: "bg-rose-100", changes: 22 },
  ];

const PERSISTED_ICON_COMPONENTS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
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

const getPersistedIconKey = (icon?: React.ComponentType<{ size?: number; className?: string }>) => {
  if (!icon) {
    return "fileCode";
  }

  const matchingKey = Object.entries(PERSISTED_ICON_COMPONENTS).find(([, component]) => component === icon)?.[0];
  return matchingKey ?? "fileCode";
};

const buildEngineState = (scanData?: any) => {
  const engineMap = scanData?.engines ?? {};

  // ── Use authoritative scores from the API backend directly ──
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

function MiniSparkline({ data, color }: { data: number[], color: string }) {
  if (!data.length) return null;
  const safeData = data.length === 1 ? [data[0], data[0]] : data;
  const max = Math.max(...safeData);
  const min = Math.min(...safeData);
  const range = max - min || 1;
  const w = 80, h = 28;
  const pts = safeData.map((v, i) => {
    const x = (i / (safeData.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HistoricalTrendSparkline({
  data,
  color = "#10b981",
  isDark = true,
  height = 36,
  width = 140
}: {
  data: number[];
  color?: string;
  isDark?: boolean;
  height?: number;
  width?: number;
}) {
  if (!data || data.length === 0) return null;
  const safeData = data.length === 1 ? [data[0], data[0]] : data;
  const minScore = Math.min(...safeData);
  const maxScore = Math.max(...safeData);
  const min = Math.max(0, minScore - 4);
  const max = Math.min(100, maxScore + 4);
  const range = max - min || 1;

  const padX = 6;
  const padY = 4;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const points = safeData.map((v, i) => {
    const x = padX + (i / (safeData.length - 1)) * usableW;
    const y = padY + usableH - ((v - min) / range) * usableH;
    return { x, y, v };
  });

  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const cp1x = curr.x + (next.x - curr.x) / 2;
    const cp1y = curr.y;
    const cp2x = curr.x + (next.x - curr.x) / 2;
    const cp2y = next.y;
    pathD += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${next.x} ${next.y}`;
  }

  const lastPt = points[points.length - 1];
  const firstPt = points[0];
  const areaD = `${pathD} L ${lastPt.x} ${height} L ${firstPt.x} ${height} Z`;

  const delta = safeData.length >= 2 ? safeData[safeData.length - 1] - safeData[0] : 0;
  const gradientId = "historical-sparkline-gradient";

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-2.5">
        <svg width={width} height={height} className="overflow-visible">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0.0} />
            </linearGradient>
          </defs>

          {/* Gradient Area */}
          <path d={areaD} fill={`url(#${gradientId})`} />

          {/* Smooth Curve */}
          <path
            d={pathD}
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* End Dot Pulse */}
          <circle cx={lastPt.x} cy={lastPt.y} r="5" fill={color} opacity="0.4" className="animate-ping" />
          <circle cx={lastPt.x} cy={lastPt.y} r="3.5" fill={color} stroke={isDark ? "#090a0c" : "#ffffff"} strokeWidth="1.5" />
        </svg>

        {delta !== 0 && (
          <span
            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
              delta > 0
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
            }`}
          >
            {delta > 0 ? `+${delta}%` : `${delta}%`}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>
        <span>Scan History</span>
        <span className="w-1 h-1 rounded-full bg-emerald-500 inline-block" />
        <span>Trajectory</span>
      </div>
    </div>
  );
}

function RepoSelectorCheckIcon({ isDark }: { isDark: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border ${isDark ? 'border-emerald-500/40 bg-emerald-500/20' : 'border-emerald-400 bg-emerald-100'}`}
      style={{ width: 17, height: 17, color: isDark ? "#16a34a" : "#059669" }}
      aria-hidden="true"
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
        <path d="M20 6L9 17L4 12" />
      </svg>
    </span>
  );
}
export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [user, setUser] = useState<{ name: string; email: string; avatarUrl?: string; theme?: string } | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("overview");
  const [activeEngine, setActiveEngine] = useState<string | null>(null);
  const [selectedStack, setSelectedStack] = useState<string | null>(null);
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [editorCode, setEditorCode] = useState<string>("");
  // local UI state for the repository selector dropdown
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
  const [selectedDoc] = useState<string>("getting-started");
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

  const generatePDFReport = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 20;

    // Helper function to check page break
    const checkPageBreak = (requiredSpace = 20) => {
      if (yPos + requiredSpace > pageHeight - 20) {
        doc.addPage();
        yPos = 20;
      }
    };

    // Header
    doc.setFillColor(45, 55, 72);
    doc.rect(0, 0, pageWidth, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('JWB CORE Compliance Report', pageWidth / 2, 20, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Repository: ${connectedRepo || 'Unknown'}`, pageWidth / 2, 30, { align: 'center' });

    const scanDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
    doc.text(`Scan Date: ${scanDate}`, pageWidth / 2, 38, { align: 'center' });

    yPos = 55;

    // Executive Summary
    doc.setTextColor(45, 55, 72);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Executive Summary', 20, yPos);
    yPos += 10;

    const overallScore = repoMeta?.overallScore || 0;
    const certLevel = scoreToCertLevel(overallScore);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);

    const summaryText = `This report provides a comprehensive analysis of the repository's compliance status across multiple regulatory frameworks and healthcare standards. The overall compliance score is ${overallScore}%, indicating ${certLevel.toUpperCase()} level certification readiness.`;

    const splitText = doc.splitTextToSize(summaryText, pageWidth - 40);
    doc.text(splitText, 20, yPos);
    yPos += splitText.length * 7 + 10;

    // Overall Score Visualization
    checkPageBreak(40);
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(20, yPos, pageWidth - 40, 35, 3, 3, 'F');

    doc.setTextColor(45, 55, 72);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Overall Compliance Score', 30, yPos + 12);

    // Score circle in the right side of the box
    const scoreText = `${overallScore}%`;
    const scoreColor = overallScore >= 80 ? [34, 197, 94] : overallScore >= 60 ? [245, 158, 11] : [239, 68, 68];

    // Draw circle on the right side - moved up
    const circleX = pageWidth - 50;
    doc.setFillColor(...scoreColor);
    doc.circle(circleX, yPos + 12, 14, 'F');

    // Add percentage text inside the circle
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(scoreText, circleX, yPos + 16, { align: 'center' });

    doc.setTextColor(71, 85, 105);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Certification Level: ${certLevel.toUpperCase()}`, 30, yPos + 28);

    yPos += 50;

    // Engine Analysis Section
    doc.setTextColor(45, 55, 72);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Engine Analysis', 20, yPos);
    yPos += 15;

    // Table data preparation
    const tableData = engines.map((engine: any) => {
      const engineIssues = Array.isArray(scanFileIssues)
        ? scanFileIssues.filter((issue: any) =>
          issue.engine === engine.id || issue.engine?.toLowerCase().includes(engine.id.toLowerCase())
        )
        : [];

      const errorCount = engineIssues.filter((i: any) => i.severity === 'error' || i.severity === 'ERROR').length;
      const warningCount = engineIssues.filter((i: any) => i.severity === 'warning' || i.severity === 'WARNING').length;

      let status = 'PASS';
      let statusColor = [34, 197, 94];

      if (engine.score < 60) {
        status = 'FAIL';
        statusColor = [239, 68, 68];
      } else if (engine.score < 80) {
        status = 'WARNING';
        statusColor = [245, 158, 11];
      }

      return {
        engine: engine.name,
        score: `${engine.score}%`,
        errors: errorCount,
        warnings: warningCount,
        status
      };
    });

    // Engine Summary Table
    checkPageBreak(80);
    autoTable(doc, {
      startY: yPos,
      head: [['Engine', 'Score', 'Errors', 'Warnings', 'Status']],
      body: tableData.map(row => [row.engine, row.score, row.errors, row.warnings, row.status]),
      theme: 'grid',
      headStyles: {
        fillColor: [45, 55, 72],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center'
      },
      columnStyles: {
        0: { cellWidth: 'auto' },
        1: { cellWidth: 25, halign: 'center' },
        2: { cellWidth: 25, halign: 'center' },
        3: { cellWidth: 30, halign: 'center' },
        4: { cellWidth: 30, halign: 'center' }
      },
      styles: {
        fontSize: 9,
        cellPadding: 2,
        overflow: 'linebreak'
      },
      didParseCell: function (data) {
        if (data.section === 'body' && data.column.index === 4) {
          const status = data.cell.raw;
          if (status === 'PASS') {
            data.cell.styles.textColor = [34, 197, 94];
          } else if (status === 'WARNING') {
            data.cell.styles.textColor = [245, 158, 11];
          } else {
            data.cell.styles.textColor = [239, 68, 68];
          }
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });

    yPos = doc.lastAutoTable.finalY + 15;

    // Detailed Engine Analysis
    engines.forEach((engine: any, index: number) => {
      checkPageBreak(60);

      const engineIssues = Array.isArray(scanFileIssues)
        ? scanFileIssues.filter((issue: any) =>
          issue.engine === engine.id || issue.engine?.toLowerCase().includes(engine.id.toLowerCase())
        )
        : [];

      // Engine Header
      doc.setFillColor(45, 55, 72);
      doc.roundedRect(20, yPos, pageWidth - 40, 25, 3, 3, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(engine.name, 30, yPos + 12);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text(`Score: ${engine.score}%`, 30, yPos + 20);

      // Status indicator circle on the right side - moved up
      let statusColor = [34, 197, 94];
      let statusText = 'PASS';
      if (engine.score < 60) {
        statusColor = [239, 68, 68];
        statusText = 'FAIL';
      } else if (engine.score < 80) {
        statusColor = [245, 158, 11];
        statusText = 'WARNING';
      }

      const statusCircleX = pageWidth - 50;
      doc.setFillColor(...statusColor);
      doc.circle(statusCircleX, yPos + 12, 8, 'F');

      // Add percentage inside the circle
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(`${engine.score}%`, statusCircleX, yPos + 15, { align: 'center' });

      yPos += 35;

      // Engine Description
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');

      const engineDescriptions: Record<string, string> = {
        'd1': 'FHIR R4 conformance, REST API compliance, terminology binding, SMART on FHIR authorization, and bulk data export capabilities.',
        'd2': 'WHO SMART Guidelines implementation, clinical decision support, guideline representation, offline synchronization, and adaptive questionnaires.',
        'd3': 'OpenHIE architecture alignment, national health ID integration, facility registry connectivity, and health information exchange standards.',
        'd4': 'Data encryption implementation, role-based access control, audit logging, consent management, and vulnerability disclosure policies.',
        'd5': 'Resource-constrained environment support, USSD/SMS fallback mechanisms, local deployment options, CHW workflows, and regulatory compliance.',
        'hipaa': 'HIPAA security controls, PHI handling safeguards, access controls, audit trails, and encryption best practices.',
        'appstore': 'Apple App Store and Google Play Store compliance, privacy manifests, health usage declarations, and submission readiness.'
      };

      const description = engineDescriptions[engine.id] || 'Compliance analysis for this regulatory framework.';
      const descLines = doc.splitTextToSize(description, pageWidth - 60);
      doc.text(descLines, 25, yPos);
      yPos += descLines.length * 5 + 10;

      // Issues Breakdown
      if (engineIssues.length > 0) {
        checkPageBreak(40);

        doc.setTextColor(45, 55, 72);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Detected Issues', 25, yPos);
        yPos += 8;

        const errorCount = engineIssues.filter((i: any) => i.severity === 'error' || i.severity === 'ERROR').length;
        const warningCount = engineIssues.filter((i: any) => i.severity === 'warning' || i.severity === 'WARNING').length;

        // Summary stats
        doc.setFillColor(239, 68, 68, 0.1);
        doc.roundedRect(25, yPos, 80, 20, 2, 2, 'F');
        doc.setTextColor(239, 68, 68);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text(`Errors: ${errorCount}`, 30, yPos + 12);

        doc.setFillColor(245, 158, 11, 0.1);
        doc.roundedRect(115, yPos, 80, 20, 2, 2, 'F');
        doc.setTextColor(245, 158, 11);
        doc.text(`Warnings: ${warningCount}`, 120, yPos + 12);

        yPos += 30;

        // Issues table
        const issueTableData = engineIssues.slice(0, 10).map((issue: any) => [
          issue.path?.split('/').pop() || 'Unknown',
          `Line ${issue.line || 'N/A'}`,
          issue.severity || 'unknown',
          issue.message?.substring(0, 60) || 'No description'
        ]);

        if (issueTableData.length > 0) {
          autoTable(doc, {
            startY: yPos,
            head: [['File', 'Line', 'Severity', 'Issue']],
            body: issueTableData,
            theme: 'striped',
            headStyles: {
              fillColor: [45, 55, 72],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              fontSize: 8
            },
            columnStyles: {
              0: { cellWidth: 40 },
              1: { cellWidth: 20, halign: 'center' },
              2: { cellWidth: 25, halign: 'center' },
              3: { cellWidth: 'auto' }
            },
            styles: {
              fontSize: 7,
              cellPadding: 2,
              overflow: 'linebreak'
            },
            didParseCell: function (data) {
              if (data.section === 'body' && data.column.index === 2) {
                const severity = data.cell.raw.toLowerCase();
                if (severity === 'error') {
                  data.cell.styles.textColor = [239, 68, 68];
                  data.cell.styles.fontStyle = 'bold';
                } else if (severity === 'warning') {
                  data.cell.styles.textColor = [245, 158, 11];
                }
              }
            }
          });
          yPos = doc.lastAutoTable.finalY + 10;
        }

        if (engineIssues.length > 10) {
          doc.setTextColor(71, 85, 105);
          doc.setFontSize(9);
          doc.setFont('helvetica', 'italic');
          doc.text(`... and ${engineIssues.length - 10} more issues`, 25, yPos);
          yPos += 8;
        }
      } else {
        doc.setTextColor(34, 197, 94);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('✓ No issues detected', 25, yPos);
        yPos += 15;
      }

      // Recommendations
      checkPageBreak(30);
      doc.setTextColor(45, 55, 72);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Recommendations', 25, yPos);
      yPos += 8;

      const improvementDetails = getEngineImprovementDetails(engine.id, engine.score);

      doc.setTextColor(71, 85, 105);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');

      const recommendations = [
        `Current Status: ${improvementDetails.lacks}`,
        `Suggested Actions: ${improvementDetails.improve}`
      ];

      recommendations.forEach(rec => {
        const recLines = doc.splitTextToSize(rec, pageWidth - 60);
        doc.text(recLines, 25, yPos);
        yPos += recLines.length * 5 + 5;
      });

      yPos += 15;

      // Separator between engines
      if (index < engines.length - 1) {
        checkPageBreak(10);
        doc.setDrawColor(200, 200, 200);
        doc.line(20, yPos, pageWidth - 20, yPos);
        yPos += 15;
      }
    });

    // Footer Section
    checkPageBreak(40);
    doc.setFillColor(245, 247, 250);
    doc.rect(0, pageHeight - 30, pageWidth, 30, 'F');

    doc.setTextColor(71, 85, 105);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Generated by JWB CORE Compliance Scanner', pageWidth / 2, pageHeight - 20, { align: 'center' });
    doc.text('Report ID: ' + Date.now().toString(36), pageWidth / 2, pageHeight - 12, { align: 'center' });

    // Add page numbers
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 5, { align: 'center' });
    }

    // Save the PDF
    const fileName = `JWB_Compliance_Report_${connectedRepo || 'scan'}_${Date.now()}.pdf`;
    doc.save(fileName);
    showToast(`PDF report generated: ${fileName}`);
  };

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

  useEffect(() => {
    const handleUnload = () => {
      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/github/disconnect');
        } else {
          fetch('/api/github/disconnect', { method: 'POST', keepalive: true }).catch(() => { });
        }
      } catch {
        // Ignore unload errors
      }
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);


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
  // HIPAA and App Store detailed findings from the last scan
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
    totalFindings: number;
  } | null>(null);

  const [terminalLogs, setTerminalLogs] = useState<TerminalLine[]>([
    { type: 'system', text: 'JWB CORE Telemetry CLI v2.4.0-mit. Type "help" or "fix" for commands.' },
    { type: 'info', text: 'Engines loaded: D1 FHIR R4, D2 WHO SMART, D3 Microservices, D4 Security, D5 Africa Readiness.' },
    { type: 'success', text: 'AST Static Analysis Walker active and ready.' },
  ]);

  const handleAiFixAll = async (filter?: string) => {
    // Open the AI panel with a recommendation prompt — AI never modifies files directly.
    const ts = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setTerminalLogs(prev => [
      ...prev,
      { type: 'system', text: '$ recommend-fixes --all', timestamp: ts },
      { type: 'info', text: 'Opening AI panel with fix recommendations. Review and apply changes manually.', timestamp: ts },
    ]);
    const issuesSummary = scanFileIssues.length
      ? scanFileIssues.slice(0, 20).map(i => `• ${i.path} line ${i.line}: ${i.message}`).join('\n')
      : 'No specific issues detected — perform a general compliance review.';
    const recommendPrompt = `Please review the following compliance findings and provide specific, actionable recommended fixes for each one. Do NOT rewrite or return full file contents — instead explain exactly what change to make, at which line, and why it resolves the compliance issue.\n\nFindings:\n${issuesSummary}`;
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
      setReleases(Array.isArray(snapshot.releases)
        ? snapshot.releases.map((release: any) => ({
          ...release,
          icon: resolvePersistedIcon(release.iconKey),
        }))
        : []);
      setNewEngineName(snapshot.newEngineName || "");
      // Transient scanning state must NEVER be restored from session snapshot — always reset to idle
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
          // No data returned — treat as unauthenticated
          localStorage.removeItem('jwb_access_token');
          window.location.href = '/login';
        }
      } catch (err) {
        // Token invalid or expired — boot to login
        localStorage.removeItem('jwb_access_token');
        window.location.href = '/login';
      }
    };
    void fetchUserProfile();
  }, []);

  // Poll for new backend notifications every 30 seconds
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
    } catch (err) {
      console.error("Failed to fetch workspace files:", err);
      return [] as Array<{ path: string; language: string; content: string; issues: Array<{ line: number; message: string; severity: "error" | "warning" }> }>;
    }
  };

  const saveActiveFile = async (contentOverride?: string, showSuccessToast = false) => {
    if (!workspacePath || !selectedFilePath) {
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
        console.error(`Failed to save: ${data.error || 'Server error'}`);
      }
    } catch (err) {
      console.error("Could not connect to backend to save file.", err);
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
    showToast("✓ Reverted to the original snapshot.");
  };

  const applySuggestedCode = (filePath?: string, newContent?: string) => {
    // AI only recommends — it never patches files. Copy the suggestion to clipboard so the
    // developer can review and apply it manually.
    if (typeof newContent !== 'string' || !newContent.trim()) {
      showToast("No suggested content provided by the assistant.");
      return;
    }
    navigator.clipboard.writeText(newContent).then(() => {
      showToast(`Recommended fix copied to clipboard. Review and apply the changes manually in your editor.`);
    }).catch(() => {
      showToast(`Could not copy to clipboard — review the AI suggestion in the chat panel and apply changes manually.`);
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
        // If a repo is already connected this is a re-scan — bypass the backend cache so we get fresh results.
        const isRescan = Boolean(connectedRepo && connectedRepo === normalizedRepoName);
        data = await api.post('/github/scan', { repo: normalizedRepoName, ...(isRescan ? { forceRescan: true } : {}) }, { signal: abortController.signal });
        setScanProgress({ current: 2, total: 4, stage: 'Analyzing code structure...' });
      } catch (scanErr: any) {
        if (scanErr.name === 'AbortError') {
          showToast('✗ Scan cancelled by user');
          setIsScanning(false);
          setScanProgress({ current: 0, total: 0, stage: '' });
          setScanStartTime(null);
          return;
        }
        const errorMessage = scanErr?.response?.data?.error || scanErr?.message || 'GitHub scan failed';
        showToast(`✗ ${errorMessage}`);
        setIsScanning(false);
        setScanProgress({ current: 0, total: 0, stage: '' });
        // Refresh inbox to show any failure notifications from the backend
        void fetchNotifications();
        return;
      }

      await processScanResults(data, normalizedRepoName);

      const scanDuration = scanStartTime ? Math.round((Date.now() - scanStartTime) / 1000) : 0;
      const scanDisplayName = typeof data.repo === 'string' && data.repo.trim() ? data.repo.trim() : normalizedRepoName;
      showToast(`✓ Scan complete — ${scanDisplayName} scored ${data.overallScore}/100 (${scanDuration}s)`);
    } catch (err) {
      showToast('✗ Could not reach scan service. Check backend is running.');
    } finally {
      setIsScanning(false);
      setScanProgress({ current: 0, total: 0, stage: '' });
      setScanStartTime(null);
      setScanAbortController(null);
    }
  };

  const processScanResults = async (data: any, normalizedRepoName: string) => {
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
      .map((lang) => mapDetectedLanguageToStack(lang))
      .find((lang): lang is string => Boolean(lang));
    setSelectedStack(firstDetectedStack ?? nextStacks[0] ?? 'typescript');
    setActiveTab('overview');

    // Store HIPAA findings and App Store gap analysis for the engine detail panels
    setHipaaFindings(data.hipaaFindings ?? null);
    setStoreGapAnalysis(data.storeGapAnalysis ?? null);

    // Pass the full data (including hipaaFindings, storeGapAnalysis) to buildEngineState
    // so issue counts are computed correctly from high-level findings
    const nextEngines = buildEngineState(data);
    setEngines(nextEngines);

    // Populate the file issues table — this drives "Issues Detected" in engine detail view.
    // We also append synthetic _engine_* items so HIPAA/AppStore high-level findings
    // (e.g. "No encryption detected") appear in the Issues Detected panel.
    if (Array.isArray(data.fileIssues)) {
      const syntheticIssues: ScanFileIssue[] = [];

      // HIPAA high-level failures → surface as error-severity issues in the panel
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

      // App Store blocking gaps → surface as errors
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
      // App Store advisory gaps → surface as warnings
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
    const certLevelStr = String(normalizeBadgeLevel(data.certificationLevel) ?? scoreToCertLevel(data.overallScore ?? 92));
    setCompletedScanData({
      score: data.overallScore ?? 92,
      certificationLevel: certLevelStr,
      repoName: scanDisplayName,
      evaluationId: data.evaluationId || `EV-${new Date().toISOString().slice(0, 10)}`,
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
        // Non-fatal — if language resolution fails, proceed and let backend attempt a resolution/fail with a clearer message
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

  const renderNoConnection = () => {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-full min-h-[500px]" style={{ background: isDark ? '#000000' : '#f3f4f6', color: isDark ? '#ffffff' : '#111827' }}>
        <div className="max-w-md w-full p-8 rounded-3xl border shadow-2xl flex flex-col items-center gap-6 animate-in fade-in duration-500" style={{ backgroundColor: isDark ? '#0a0a0c' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }}>
          <div className="w-16 h-16 rounded-2xl border flex items-center justify-center shadow-inner" style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }}>
            <Github size={32} style={{ color: isDark ? 'rgba(255,255,255,0.6)' : '#4b5563' }} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: isDark ? '#ffffff' : '#111827' }}>No Repository Connected</h2>
            <p className="text-sm leading-relaxed" style={{ color: isDark ? '#a3a3a3' : '#4b5563' }}>
              Connect a GitHub repository or local workspace folder to begin scanning your codebase for compliance.
            </p>
          </div>
          <button
            onClick={() => showConnectRepositoryModal()}
            className="w-full py-3 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg hover:opacity-90"
            style={{
              backgroundColor: isDark ? '#ffffff' : '#000000',
              color: isDark ? '#000000' : '#ffffff'
            }}
          >
            Connect Repository <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  };

  // ===========================================================
  // OVERVIEW
  // ===========================================================
  const renderOverview = () => (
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
            <DropdownMenu open={connectSourceOpen} onOpenChange={setConnectSourceOpen}>
              <DropdownMenuTrigger asChild>
                <button className="px-3 py-2 border text-sm font-medium rounded-lg flex items-center gap-2 transition-all" style={{ backgroundColor: isDark ? "#ffffff" : "#000000", borderColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}>
                  <Github size={14} /> {connectedRepo || selectedRepo ? 'Repo' : 'Connect'}
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent sideOffset={8} align="end" className={`w-48 ${isDark ? 'bg-[#141416] border border-white/10 text-white' : 'bg-white border-gray-200 text-gray-900'}`}>
                <DropdownMenuItem onSelect={(event) => {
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
                  repositoriesList.map(repo => (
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
              {engines.length > 0 && engines.every(e => e.score >= 80 && e.status === "pass") ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                  <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Ready to Submit</span>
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
                {repoMeta ? `${repoMeta.overallScore}%` : '—%'}
              </span>
              <div className="flex flex-col pb-1">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <SparkAreaChart
                    data={[
                      { month: "Jan 23", Performance: 4000, Benchmark: 3000 },
                      { month: "Feb 23", Performance: 3000, Benchmark: 2000 },
                      { month: "Mar 23", Performance: 2000, Benchmark: 1700 },
                      { month: "Apr 23", Performance: 2780, Benchmark: 2500 },
                      { month: "May 23", Performance: 1890, Benchmark: 1890 },
                      { month: "Jun 23", Performance: 2390, Benchmark: 2000 },
                      { month: "Jul 23", Performance: 3490, Benchmark: 3000 },
                    ]}
                    categories={["Performance", "Benchmark"]}
                    index="month"
                    colors={["#3b82f6", "#10b981"]}
                    className="h-12 w-48"
                    fill="gradient"
                  />
                  <div className="flex flex-col gap-0.5 text-[10px] font-semibold">
                    <div className="flex items-center gap-1.5 text-blue-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block" />
                      <span>Performance</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                      <span>Benchmark</span>
                    </div>
                  </div>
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
                    evaluationId: `EV-${new Date().toISOString().slice(0, 10)}`,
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
                  evaluationId: `EV-${new Date().toISOString().slice(0, 10)}`,
                  totalFindings: totalScanIssues,
                });
                setShowScanCompletionOverlay(true);
              }}
              title="Click to view animated Certificate Plaque"
            >
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>
                <span>Certification rationale</span>
                <span className="text-emerald-500 font-bold flex items-center gap-1">Click to view Certificate Plaque ✦</span>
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
              { icon: Shield, label: "Privacy", value: `${repoMeta.overallScore >= 80 ? '✓ Pass' : 'Issues'}`, sub: repoMeta.license || 'No license' },
              { icon: Activity, label: "Language", value: repoMeta.language || 'Unknown', sub: `${repoMeta.languageBreakdown.length} detected` },
              { icon: CheckCircle2, label: "Open Issues", value: `${repoMeta.openIssues}`, sub: `${repoMeta.forks} forks` },
              { icon: Zap, label: "Stars", value: `⭐ ${repoMeta.stars}`, sub: repoMeta.topics.slice(0, 2).join(', ') || '—' },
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
                {computedLanguageBreakdown.map((l, i) => {
                  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f43f5e', '#84cc16', '#a855f7'];
                  return <div key={i} style={{ width: `${l.percent}%`, background: COLORS[i % COLORS.length] }} title={`${l.name} ${l.percent}%`} />;
                })}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {computedLanguageBreakdown.map((l, i) => {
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
            {engines.map((e) => (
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
                        <div className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>{criterion.id} — {criterion.name}</div>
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
          <div className="text-center py-4">
            <div
              className={`w-12 h-12 rounded-xl border flex items-center justify-center mx-auto mb-3`}
              style={{
                backgroundColor: totalScanIssues > 0
                  ? (isDark ? "rgba(245,158,11,0.1)" : "rgba(245,158,11,0.05)")
                  : (isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)"),
                borderColor: totalScanIssues > 0
                  ? (isDark ? "rgba(245,158,11,0.2)" : "rgba(245,158,11,0.15)")
                  : (isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)")
              }}
            >
              {totalScanIssues > 0 ? <AlertTriangle size={20} className="text-amber-500" /> : <CheckCircle2 size={20} className="text-emerald-500" />}
            </div>
            <p className="text-xs font-semibold" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>
              {totalScanIssues > 0 ? `${totalScanIssues} findings detected` : 'No issues found'}
            </p>
            <p className="text-[10px] mt-1" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>
              {totalScanIssues > 0 ? 'Review engine cards for details' : 'Repository is compliant'}
            </p>
          </div>
        </div>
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
              scanHistory.map((run, i) => (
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
                      onClick={() => setScanHistory(prev => prev.filter((_, idx) => idx !== i))}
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
                  {repoMeta?.overallScore ? `${repoMeta.overallScore}%` : '—'}
                </div>
              </div>
              <div className="text-center p-2 rounded" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "#f9fafb" }}>
                <div className="text-xs" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>Files</div>
                <div className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#000000" }}>
                  {repoMeta?.filesScanned ? repoMeta.filesScanned : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ===========================================================
  // ENGINES
  // ===========================================================
  const renderEngines = () => (
    <div className="flex-1 p-8 overflow-y-auto animate-in fade-in duration-300">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-1 tracking-tight" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#111827" }}>Evaluation Engines</h1>
        <p className="text-sm mb-8 max-w-2xl leading-relaxed" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>
          Reusable logic definitions for JWB CORE. Built-in engines ship with the platform — compose custom variants with project-specific guidance.
        </p>

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>Built-in Engines</h2>
          <span className="text-xs" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>Read-only · Customize to create a variant</span>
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
            engines.map((engine) => (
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
          <span className="text-xs" style={{ color: isDark ? "#cbd5e1" : "#6b7280" }}>Your variants · Full control</span>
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

  // ===========================================================
  // ENGINE DETAIL
  // ===========================================================
  const renderEngineDetail = () => {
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
      .map((value, index) => {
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
            ← Back to Engines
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
              {isScanning && modalContent.title.includes("Scanning") ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />} Run Scan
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
                  {trendText} <span className="font-normal" style={{ color: isDark ? "#e5e7eb" : "#4b5563" }}>· {scoreHistory.length} checkpoints</span>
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
                    {scoreHistory.length > 0 ? scoreHistory.map((point, index) => {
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
                    {scoreHistory.map((_, i) => (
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
                    {scoreHistory.slice(-3).map((score, index) => (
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
            const engineFileIssues = scanFileIssues.filter(i =>
              engineData.id === 'appstore' ? (i.engine === 'appstore' || i.engine === 'appStore' || i.engine === 'AppStore') :
                engineData.id === 'hipaa' ? (i.engine === 'hipaa' || i.engine === 'hipaaCompliance') :
                  i.engine === engineData.id
            );

            const errIssues = engineFileIssues.filter(i => i.severity === 'error');
            const warnIssues = engineFileIssues.filter(i => i.severity === 'warning');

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
                        {errIssues.map((issue, idx) => renderIssueRow(issue, idx))}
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
                        {warnIssues.map((issue, idx) => renderIssueRow(issue, errIssues.length + idx))}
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
                  {scanHistory.map((row, i) => (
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
                          View →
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
                  {engineData.status === 'pass' ? 'Ready to Submit' : 'Action Required'}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                <div className="h-full rounded-full" style={{ width: `${engineData.score}%`, background: engineData.status === 'pass' ? '#10b981' : '#fb8c00' }} />
              </div>
            </div>

            {(() => {
              const engineFileIssues = scanFileIssues.filter(i =>
                engineData.id === 'appstore' ? (i.engine === 'appstore' || i.engine === 'appStore' || i.engine === 'AppStore') :
                  engineData.id === 'hipaa' ? (i.engine === 'hipaa' || i.engine === 'hipaaCompliance') :
                    i.engine === engineData.id
              );
              const errCount = engineFileIssues.filter(i => i.severity === 'error').length;
              const warnCount = engineFileIssues.filter(i => i.severity === 'warning').length;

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
  };

  // ===========================================================
  // NEW TASK — Full AI Chat
  // ===========================================================
  const renderNewTask = () => (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-y-auto md:overflow-hidden animate-in fade-in duration-300">
      {/* Left: hero + quick actions - Desktop only */}
      <div className={`hidden md:flex w-full md:w-[340px] shrink-0 flex-col border-b md:border-b-0 md:border-r p-5 md:p-6 gap-6 ${isDark ? 'border-white/10 bg-[#070709]' : 'border-gray-200 bg-white'}`}>
        <div>
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 border rounded-full text-xs font-semibold mb-4 ${isDark ? 'bg-white/5 border-white/10 text-neutral-300' : 'bg-gray-100 border-gray-200 text-gray-600'}`}>
            <img src={aiPic} alt="AI" className="w-4 h-4" /> Ready to evaluate
          </div>
          <h2 className={`text-2xl font-bold leading-tight mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: 'var(--font-display)' }}>JWB CORE AI</h2>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Ask anything about HIPAA, GDPR, FHIR, or paste code and errors for instant analysis.</p>
        </div>
        <div>
          <div className={`text-[10px] uppercase tracking-widest mb-3 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Quick Actions</div>
          <div className="space-y-2">
            {[
              { icon: Scan, label: 'FHIR Validation', sub: 'REST + schemas' },
              { icon: Shield, label: 'Privacy Sweep', sub: 'HIPAA + GDPR' },
              { icon: CheckCircle2, label: 'App Store Check', sub: 'Rejection risks' },
              { icon: FileCheck, label: 'Evidence Pack', sub: 'Full audit trail' },
            ].map((q, i) => {
              const routeTarget = q.label === 'FHIR Validation' ? 'fhir' : q.label === 'Privacy Sweep' ? 'privacy' : q.label === 'App Store Check' ? 'appstore' : 'evidence';
              return (
                <button
                  key={i}
                  onClick={() => navigateToEngine(routeTarget)}
                  className={`w-full flex items-center gap-4 border p-4 rounded-[1.25rem] text-left transition-colors shadow-sm ${isDark ? 'bg-[#141415] hover:bg-[#1a1a1c] border-white/5' : 'bg-gray-50 hover:bg-gray-100 border-gray-200'}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0 ${isDark ? 'bg-black border-white/5' : 'bg-gray-200 border-gray-300'}`}>
                    <q.icon size={16} className={isDark ? 'text-white/80' : 'text-gray-700'} />
                  </div>
                  <div>
                    <div className={`text-sm font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>{q.label}</div>
                    <div className={`text-xs font-medium mt-0.5 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>{q.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className={`mt-auto rounded-2xl border p-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
          <div className={`text-[10px] uppercase tracking-widest mb-2 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Repo context</div>
          <div className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{connectedRepo || "No repository connected"}</div>
          <div className={`text-[10px] mt-1 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>
            {connectedRepo ? "AI has access to this repo's compliance context" : "Connect and scan a repository to unlock repo-aware assistance"}
          </div>
        </div>
      </div>

      {/* Right: chat */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-[500px] md:min-h-0">
        <AiChatPanel
          className="flex-1"
          placeholder={connectedRepo ? `Ask about compliance, paste code or errors... (repo: ${connectedRepo})` : "Connect a repository, then ask about compliance, code, or errors..."}
          initialContext={`The user is working on repo ${connectedRepo}. Help them with HIPAA, GDPR, FHIR, code errors and compliance.`}
          workspacePath={workspacePath}
          repoName={connectedRepo}
          persistenceKey={`dashboard-main-${connectedRepo || "none"}`}
          issues={workspaceFiles.flatMap(f => (f.issues || []).map((iss: any) => ({ file: f.path, line: iss.line || 1, message: iss.message, severity: iss.severity || 'warning' })))}
          lightMode={lightMode}
          repoContext={{
            repoName: connectedRepo || selectedRepo || undefined,
            workspacePath,
            overallScore: repoMeta?.overallScore,
            certificationLevel: certificationLevel || undefined,
            languageBreakdown: repoMeta?.languageBreakdown || [],
            topIssues: workspaceFiles.flatMap(f => (f.issues || []).map((iss: any) => ({ file: f.path, message: iss.message, severity: iss.severity || 'warning' }))).slice(0, 8),
            engineScores: engines.map((engine: any) => ({ id: engine.id, name: engine.name, score: engine.score }))
          }}
          workspaceFiles={workspaceFiles.slice(0, 8)}
          quickActions={[
            { label: 'FHIR Validation', prompt: 'Run a complete FHIR R4 validation on all REST endpoints and check schemas.' },
            { label: 'HIPAA Privacy Sweep', prompt: 'Perform a deep privacy sweep for HIPAA compliance on my codebase. List all specific files that have issues and explain what to fix.' },
            { label: 'App Store Check', prompt: 'Evaluate my health app for potential App Store rejection risks and Play Store compliance.' },
            { label: 'Evidence Pack', prompt: 'Generate a full compliance evidence pack and audit trail report for all engines.' },
            { label: 'Recommend Fixes', prompt: 'Walk me through recommended fixes for every compliance issue in my workspace files one by one.' },
          ]}
        />
      </div>
    </div>
  );

  // ===========================================================
  // INBOX
  // ===========================================================
  const [inboxFilter, setInboxFilter] = React.useState<'all' | 'compliance' | 'system' | 'approvals'>('all');

  const filteredMessages = messages.filter((msg: any) => {
    if (inboxFilter === 'all') return true;
    if (inboxFilter === 'compliance') return String(msg.type).toLowerCase().includes('compliance');
    if (inboxFilter === 'system') return String(msg.type).toLowerCase().includes('system');
    if (inboxFilter === 'approvals') return String(msg.type).toLowerCase().includes('approval');
    return true;
  });

  const complianceCount = messages.filter((m: any) => String(m.type).toLowerCase().includes('compliance')).length;
  const approvalCount = messages.filter((m: any) => !m.read && String(m.type).toLowerCase().includes('approval')).length;
  const systemCount = messages.filter((m: any) => String(m.type).toLowerCase().includes('system')).length;

  const getLightModeIconBg = (type: string) => {
    switch (type) {
      case 'Compliance Alert': return 'bg-violet-50';
      case 'Approval': return 'bg-amber-50';
      case 'Success': return 'bg-emerald-50';
      case 'Warning': return 'bg-amber-50';
      case 'Security Alert': return 'bg-red-50';
      default: return 'bg-gray-100';
    }
  };

  const getLightModeIconColor = (type: string) => {
    switch (type) {
      case 'Compliance Alert': return 'text-violet-700';
      case 'Approval': return 'text-amber-700';
      case 'Success': return 'text-emerald-700';
      case 'Warning': return 'text-amber-700';
      case 'Security Alert': return 'text-red-700';
      default: return 'text-gray-700';
    }
  };

  const renderInbox = () => (
    <div className="flex-1 p-6 md:p-8 overflow-y-auto animate-in fade-in duration-300 custom-scrollbar">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>Inbox</h1>
          <p className="text-sm mt-1" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Notifications, compliance alerts, and system messages</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setModalContent({
                title: "Mark all as read",
                action: "All notifications and alerts will be marked as read.",
                onConfirm: () => {
                  setMessages((prev: any[]) => prev.map((m: any) => ({ ...m, read: true })));
                  void markAllAsReadBackend();
                }
              });
              setModalOpen(true);
            }}
            className="px-4 py-2 text-xs font-bold rounded-xl transition-colors"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}
          >
            Mark all read
          </button>
          <button
            onClick={() => { setActiveTab("settings"); setSettingsTab("notifications"); }}
            className="px-4 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}
          >
            <Settings size={13} /> Preferences
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: "Total", value: messages.length, color: isDark ? "#ffffff" : "#000000" },
          { label: "Unread", value: messages.filter((m: any) => !m.read).length, color: "#f87171" },
          { label: "Compliance", value: complianceCount, color: "#a78bfa" },
          { label: "Pending Approval", value: approvalCount, color: "#fbbf24" },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-2xl border" style={{ backgroundColor: isDark ? "#0a0a0a" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            <div className="text-2xl font-black mb-1" style={{ color: stat.color }}>{stat.value}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-6 max-w-5xl">
        {/* Sidebar filters */}
        <div className="w-full md:w-56 shrink-0 flex flex-col gap-1">
          {([
            { key: 'all', label: 'All Messages', count: messages.length },
            { key: 'compliance', label: 'Compliance Alerts', count: complianceCount },
            { key: 'system', label: 'System Logs', count: systemCount },
            { key: 'approvals', label: 'Approvals', count: approvalCount },
          ] as const).map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setInboxFilter(key)}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors"
              style={{
                backgroundColor: inboxFilter === key ? (isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb") : "transparent",
                color: inboxFilter === key ? (isDark ? "#ffffff" : "#000000") : (isDark ? "#9ca3af" : "#6b7280"),
                border: inboxFilter === key ? (isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb") : "transparent"
              }}
            >
              <span>{label}</span>
              {count > 0 && <span className="text-[10px] font-black min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#9ca3af" : "#6b7280" }}>{count}</span>}
            </button>
          ))}

          <div className="mt-4 pt-4 border-t" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            <p className="text-[10px] font-black uppercase tracking-wider px-3 mb-2" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>Quick Actions</p>
            <button onClick={() => setActiveTab('overview')} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors" style={{ color: isDark ? "#9ca3af" : "#6b7280", backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}>
              <LayoutDashboard size={13} /> Go to Overview
            </button>
            <button onClick={() => setActiveTab('engines')} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors" style={{ color: isDark ? "#9ca3af" : "#6b7280", backgroundColor: isDark ? "transparent" : "transparent" }}>
              <Cpu size={13} /> View Engines
            </button>
          </div>
        </div>

        {/* Message list */}
        <div className="flex-1 space-y-3">
          {filteredMessages.length === 0 ? (
            <div className="text-center py-16 rounded-2xl border" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", backgroundColor: isDark ? "#0a0a0a" : "#ffffff" }}>
              <div className="w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                <Inbox size={26} style={{ color: isDark ? "#9ca3af" : "#6b7280" }} />
              </div>
              <h3 className="text-sm font-semibold mb-1" style={{ color: isDark ? "#ffffff" : "#000000" }}>No messages in this category</h3>
              <p className="text-xs" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Try a different filter or check back after your next scan.</p>
            </div>
          ) : (
            filteredMessages.map((msg: any, i: number) => (
              <div
                key={msg.id ?? i}
                onClick={() => {
                  if (!msg.read) {
                    setMessages((prev: any[]) => prev.map((m: any) => m.id === msg.id ? { ...m, read: true } : m));
                    void markAsReadBackend(msg.id);
                  }
                }}
                className="relative flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer group"
                style={{
                  backgroundColor: msg.read ? (isDark ? "rgba(255,255,255,0.02)" : "#f9fafb") : (isDark ? "rgba(255,255,255,0.08)" : "#ffffff"),
                  borderColor: msg.read ? (isDark ? "rgba(255,255,255,0.05)" : "#e5e7eb") : (isDark ? "rgba(255,255,255,0.15)" : "#d1d5db")
                }}
              >
                {/* Icon */}
                <div className="relative">
                  {/* Unread indicator */}
                  {!msg.read && (
                    <div className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full shadow-lg ${isDark ? 'bg-blue-500 shadow-blue-500/50' : 'bg-blue-600 shadow-blue-600/50'} shrink-0 animate-pulse`} />
                  )}

                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${msg.read
                      ? `${isDark ? 'bg-white/5 text-neutral-400' : 'bg-gray-200 text-gray-600'}`
                      : `${isDark ? msg.bg : getLightModeIconBg(msg.type)} ${isDark ? 'text-white' : getLightModeIconColor(msg.type)}`
                    }`}>
                    <msg.icon size={16} className={msg.read ? (isDark ? 'text-neutral-400' : 'text-gray-600') : (isDark ? msg.color : getLightModeIconColor(msg.type))} />
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider" style={{
                      color: msg.type === 'Compliance Alert' ? (isDark ? '#a78bfa' : '#7c3aed') :
                        msg.type === 'Approval' ? (isDark ? '#fbbf24' : '#d97706') :
                          msg.type === 'Success' ? (isDark ? '#34d399' : '#059669') :
                            msg.type === 'Warning' ? (isDark ? '#fbbf24' : '#d97706') :
                              msg.type === 'Security Alert' ? (isDark ? '#f87171' : '#dc2626') : (isDark ? '#9ca3af' : '#6b7280')
                    }}>{msg.type}</span>
                    <p className="text-[11px] font-medium shrink-0" style={{ color: isDark ? "#6b7280" : "#6b7280" }}>{msg.time}</p>
                  </div>
                  <h4 className="text-sm mb-1 leading-snug" style={{
                    fontWeight: msg.read ? '500' : '600',
                    color: msg.read ? (isDark ? "#9ca3af" : "#4b5563") : (isDark ? "#ffffff" : "#000000")
                  }}>{msg.title}</h4>
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: isDark ? "#6b7280" : "#6b7280" }}>{msg.detail}</p>

                  {/* Action buttons for unread messages */}
                  {!msg.read && (
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); openLanguageEditor('typescript'); }}
                        className="px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-colors"
                        style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}
                      >
                        Review
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMessages((prev: any[]) => prev.map((m: any) => m.id === msg.id ? { ...m, read: true } : m));
                          void markAsReadBackend(msg.id);
                        }}
                        className="px-3 py-1.5 border text-[11px] font-semibold rounded-lg transition-colors"
                        style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#9ca3af" : "#4b5563" }}
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  // ===========================================================
  // RELEASES
  // ===========================================================
  const renderReleases = () => {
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
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('submit-review')}
              className={`px-4 py-2 border text-sm font-medium rounded-xl flex items-center gap-2 transition-colors ${isDark ? 'bg-white/5 border-white/10 text-white hover:bg-white/10' : 'bg-gray-100 border-gray-200 text-gray-900 hover:bg-gray-200'}`}
            >
              <Rocket size={15} /> Submit for Review
            </button>
            <button
              onClick={() => {
                const nextVersion = `v${releases.length + 1}.0.0`;
                setReleases((prev: any[]) => [{ version: nextVersion, target: "Development", status: "Deploying...", date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), score: repoMeta?.overallScore ?? 0, color: "#6366f1", bg: "bg-violet-50", changes: 1 }, ...prev]);
                showToast(`Initiated deployment ${nextVersion} to Development`);
              }}
              className="px-4 py-2 text-sm font-bold rounded-xl flex items-center gap-2 transition-colors shadow-sm"
              style={{
                backgroundColor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff",
              }}
            >
              <Plus size={15} /> New Deployment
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
              <div className={`text-2xl font-black mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{release?.version || '—'}</div>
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
                <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>No deployments yet</h3>
                <p className={`text-xs mb-5 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>Submit your first release after a passing compliance scan.</p>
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
                      <div className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{rel.target} · {rel.date}</div>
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
  };

  // ===========================================================
  // LIBRARY
  // ===========================================================
  const [librarySearch, setLibrarySearch] = React.useState('');
  const [libraryCategory, setLibraryCategory] = React.useState('All');

  const STATIC_LIBRARY_RESOURCES = [
    { id: 'hipaa-baa', title: 'HIPAA Business Associate Agreement', type: 'Legal Template', ext: 'DOCX', size: '42 KB', category: 'Legal Templates', icon: LockIcon, desc: 'Standard BAA template for covered entities and business associates under HIPAA.' },
    { id: 'privacy-policy', title: 'Health App Privacy Policy', type: 'Legal Template', ext: 'PDF', size: '28 KB', category: 'Legal Templates', icon: Shield, desc: 'GDPR & CCPA compliant privacy policy template for health mobile applications.' },
    { id: 'fhir-r4-schema', title: 'FHIR R4 Patient Resource Schema', type: 'Technical Schema', ext: 'JSON', size: '14 KB', category: 'Technical Schemas', icon: FileCode, desc: 'HL7 FHIR R4 JSON schema for Patient resource validation with required field specs.' },
    { id: 'fhir-observation', title: 'FHIR R4 Observation Schema', type: 'Technical Schema', ext: 'JSON', size: '11 KB', category: 'Technical Schemas', icon: FileCode, desc: 'Schema for clinical observations including vital signs, lab results, and imaging.' },
    { id: 'hipaa-checklist', title: 'HIPAA Security Rule Checklist', type: 'Audit Checklist', ext: 'XLSX', size: '35 KB', category: 'Audit Checklists', icon: CheckSquare, desc: 'Comprehensive checklist covering all HIPAA Security Rule safeguard requirements.' },
    { id: 'appstore-checklist', title: 'App Store Health App Checklist', type: 'Audit Checklist', ext: 'PDF', size: '19 KB', category: 'Audit Checklists', icon: Award, desc: 'Pre-submission checklist for Apple App Store and Google Play health app guidelines.' },
    { id: 'gdpr-dpa', title: 'GDPR Data Processing Agreement', type: 'Legal Template', ext: 'DOCX', size: '38 KB', category: 'Legal Templates', icon: LockIcon, desc: 'Data processing agreement template for EU/EEA data processors and controllers.' },
    { id: 'hitrust-csf', title: 'HITRUST CSF Control Matrix', type: 'Audit Checklist', ext: 'XLSX', size: '67 KB', category: 'Audit Checklists', icon: CheckSquare, desc: 'Control matrix mapping HITRUST CSF requirements to implementation specifications.' },
    { id: 'smart-on-fhir', title: 'SMART on FHIR Auth Flow Spec', type: 'Technical Schema', ext: 'JSON', size: '8 KB', category: 'Technical Schemas', icon: FileCode, desc: 'OpenID Connect / OAuth 2.0 authorization specification for SMART on FHIR.' },
    { id: 'incident-response', title: 'Incident Response Plan Template', type: 'Legal Template', ext: 'DOCX', size: '55 KB', category: 'Legal Templates', icon: AlertTriangle, desc: 'PHI breach notification and incident response plan template per HIPAA Breach Rule.' },
    { id: 'soc2-checklist', title: 'SOC 2 Readiness Checklist', type: 'Audit Checklist', ext: 'PDF', size: '44 KB', category: 'Audit Checklists', icon: CheckSquare, desc: 'Pre-audit checklist for SOC 2 Type II readiness across all five trust service criteria.' },
    { id: 'api-security', title: 'Healthcare API Security Standard', type: 'Technical Schema', ext: 'YAML', size: '22 KB', category: 'Technical Schemas', icon: Shield, desc: 'OpenAPI security schema extensions for healthcare REST APIs including auth, rate limits, and audit.' },
  ];

  const libraryCategories = ['All', 'Legal Templates', 'Technical Schemas', 'Audit Checklists'];
  const displayItems = STATIC_LIBRARY_RESOURCES.filter(item => {
    const matchesSearch = !librarySearch || item.title.toLowerCase().includes(librarySearch.toLowerCase()) || item.desc.toLowerCase().includes(librarySearch.toLowerCase());
    const matchesCat = libraryCategory === 'All' || item.category === libraryCategory;
    return matchesSearch && matchesCat;
  });

  const renderLibrary = () => (
    <div className="flex-1 flex flex-col h-full min-h-0 p-6 md:p-8 animate-in fade-in duration-300 overflow-hidden">
      {/* Header (Sticky / Shrink-0) */}
      <div className="shrink-0">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Compliance Library</h1>
            <p className={`text-sm mt-1 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>{STATIC_LIBRARY_RESOURCES.length} curated templates, schemas, and checklists for health tech</p>
          </div>
          <div className="relative w-full md:w-64">
            <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-neutral-500' : 'text-gray-500'}`} />
            <input
              type="text"
              placeholder="Search library..."
              value={librarySearch}
              onChange={e => setLibrarySearch(e.target.value)}
              className={`w-full pl-9 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none transition-all ${isDark ? 'bg-white/5 border-white/10 text-white placeholder:text-neutral-500 focus:border-white/30' : 'bg-white border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-gray-400'}`}
            />
          </div>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          {libraryCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setLibraryCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${libraryCategory === cat
                  ? 'bg-white text-black'
                  : `${isDark ? 'bg-white/5 border border-white/10 text-neutral-400 hover:bg-white/10 hover:text-white' : 'bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200 hover:text-gray-900'}`
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Resource grid (Scrollable Body) */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
        {displayItems.length === 0 ? (
          <div className={`text-center py-16 border rounded-2xl ${isDark ? 'border-white/10 bg-neutral-950' : 'border-gray-200 bg-white'}`}>
            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
              <Library size={24} className={isDark ? 'text-neutral-400' : 'text-gray-500'} />
            </div>
            <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>No resources match your search</h3>
            <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>Try adjusting your search or clearing the category filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl">
            {displayItems.map((res) => (
              <button
                key={res.id}
                onClick={() => showToast(`Downloading ${res.title}...`)}
                className={`w-full text-left p-5 rounded-2xl border transition-all cursor-pointer group flex flex-col gap-3 focus:outline-none ${isDark ? 'bg-neutral-950 border-white/10 hover:border-white/20 hover:shadow-lg' : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-md'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${isDark ? 'bg-white/5 border-white/10 text-neutral-400 group-hover:text-white' : 'bg-gray-100 border-gray-200 text-gray-500 group-hover:text-gray-900'}`}>
                    <res.icon size={17} />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${isDark ? 'bg-white/10 text-neutral-400' : 'bg-gray-100 text-gray-600'}`}>{res.ext}</span>
                    <div className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${isDark ? 'bg-white/5 border-white/10 text-neutral-500 group-hover:text-white' : 'bg-gray-100 border-gray-200 text-gray-500 group-hover:text-gray-900'}`}>
                      <Download size={12} />
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className={`text-sm font-bold mb-1 leading-snug ${isDark ? 'text-white group-hover:text-white' : 'text-gray-900 group-hover:text-gray-900'}`}>{res.title}</h4>
                  <p className={`text-[11px] leading-relaxed line-clamp-2 ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{res.desc}</p>
                </div>
                <div className={`flex items-center justify-between border-t pt-3 mt-auto ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{res.type}</span>
                  <span className={`text-[10px] font-mono ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{res.size}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // ===========================================================
  // SUBMIT FOR REVIEW
  // ===========================================================
  const renderSubmitReview = () => {
    const isReady = engines.length > 0 && engines.every(e => e.score >= 80 && e.status === "pass");
    const failingEngines = engines.filter(e => e.score < 80 || e.status !== "pass");

    return (
      <div className="flex-1 p-8 overflow-y-auto animate-in fade-in duration-300">
        <div className="max-w-4xl mx-auto">
          <button onClick={() => setActiveTab('overview')} className="flex items-center gap-2 transition-colors mb-6 text-sm font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>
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
                onClick={() => setActiveTab('overview')}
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
                  <h1 className="text-3xl font-bold tracking-tight mb-2" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>Ready for Submission</h1>
                  <p className="leading-relaxed max-w-2xl" style={{ color: isDark ? "#d1d5db" : "#4b5563" }}>
                    All compliance engines are currently passing. Your application meets the required criteria for submission.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  const nextVersion = `release-${releases.length + 1}`;
                  setReleases([{ version: nextVersion, target: "Production", status: "Deploying...", date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), score: 100, color: "#10b981", bg: "bg-emerald-100", changes: 1 }, ...releases]);
                  setActiveTab('releases');
                }}
                className="mt-4 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition-colors"
              >
                Submit Release
              </button>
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
                {failingEngines.map(e => (
                  <div key={e.id} className="p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ backgroundColor: isDark ? "#0a0a0a" : "#fef2f2", borderColor: isDark ? "rgba(239,68,68,0.3)" : "#fecaca" }}>
                    <div className="flex items-start gap-3">
                      <e.icon size={18} className="text-rose-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="font-bold text-sm mb-1" style={{ color: isDark ? "#ffffff" : "#000000" }}>{e.name} Failed</h4>
                        <p className="text-xs" style={{ color: isDark ? "#d1d5db" : "#4b5563" }}>{e.desc}</p>
                      </div>
                    </div>
                    <button onClick={() => navigateToEngine(e.id)} className="shrink-0 px-4 py-2 text-xs font-bold rounded-xl transition-colors" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#fee2e2", color: isDark ? "#ffffff" : "#dc2626" }}>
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
  };

  // ===========================================================
  // ENGINE BUILDER
  // ===========================================================
  const renderEngineBuilder = () => (
    <div
      className="flex-1 flex flex-col h-full animate-in fade-in duration-300"
      style={{
        backgroundColor: isDark ? "#070709" : "#ffffff",
        color: isDark ? "#f5f5f5" : "#111827"
      }}
    >
      <div
        className="px-8 py-6 border-b flex items-center justify-between shrink-0"
        style={{
          borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"
        }}
      >
        <div>
          <button onClick={() => setActiveTab('engines')} className="flex items-center gap-2 transition-colors mb-2 text-xs font-semibold" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>
            <ArrowLeft size={14} /> Back to Engines
          </button>
          <h1 className="text-2xl font-bold tracking-tight" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>Custom Engine Builder</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={() => showToast("Running tests on custom engine canvas...")} className="px-4 py-2 text-xs font-bold rounded-xl transition-colors" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}>Test Run</button>
          <button
            onClick={() => {
              setEngines([...engines, { id: "custom-" + Date.now(), name: newEngineName || "Custom Engine", desc: "User defined custom compliance engine.", icon: Cpu, color: "text-blue-500", bg: "bg-neutral-800", glow: "rgba(59,130,246,0.15)", score: 100, status: "pass", history: [100] }]);
              setActiveTab("engines");
            }}
            className="px-4 py-2 text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-2"
            style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
          >
            <Save size={14} /> Save Engine
          </button>
        </div>
      </div>
      <div className="flex-1 flex overflow-hidden">
        <div className="w-1/3 border-r p-6 overflow-y-auto custom-scrollbar" style={{ backgroundColor: isDark ? "#0a0a0a" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.05)" : "#e5e7eb" }}>
          <h3 className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>Configuration</h3>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold mb-1.5 block" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>Engine Name</label>
              <input type="text" value={newEngineName} onChange={(e) => setNewEngineName(e.target.value)} placeholder="e.g. NDPR Privacy Check" className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500" style={{ backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }} />
            </div>
            <div>
              <label className="text-xs font-semibold mb-1.5 block" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>Base Image / Template</label>
              <select className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500 appearance-none" style={{ backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}>
                <option>Privacy Engine (Standard)</option>
                <option>FHIR Validation (R4)</option>
                <option>Blank Canvas</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold mb-1.5 block" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>Target Repository</label>
              <input type="text" value={selectedRepo} readOnly className="w-full rounded-xl px-3 py-2 text-sm cursor-not-allowed" style={{ backgroundColor: isDark ? "#0a0a0c" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.05)" : "#e5e7eb", color: isDark ? "#9ca3af" : "#6b7280" }} />
            </div>
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider mb-4 mt-8" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>Rule Modules</h3>
          <div className="space-y-2">
            {['Data Residency Checks', 'PHI Masking Verification', 'Consent Log Audit'].map((rule, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl border cursor-move" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                <Activity size={14} style={{ color: isDark ? "#60a5fa" : "#3b82f6" }} />
                <span className="text-xs font-semibold" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{rule}</span>
              </div>
            ))}
            <button onClick={() => showToast("Opening Rule Module library...")} className="w-full py-3 border border-dashed rounded-xl text-xs font-semibold transition-colors" style={{ borderColor: isDark ? "rgba(255,255,255,0.2)" : "#d1d5db", color: isDark ? "#e5e7eb" : "#6b7280", backgroundColor: isDark ? "transparent" : "transparent" }}>
              + Add Rule Module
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

  const handleDownload = () => {
    if (!selectedLibraryItem) return;

    if (selectedLibraryItem.ext === "LINK") {
      window.open("https://developer.apple.com/app-store/review/guidelines/", "_blank");
      return;
    }

    let filename = selectedLibraryItem.title.replace(/\s+/g, '_');

    if (selectedLibraryItem.ext === "DOCX") {
      filename += ".docx";
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({ text: "HIPAA Security Risk Assessment Template", heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: "1. Administrative Safeguards (§ 164.308)", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: "1.1 Security Management Process", heading: HeadingLevel.HEADING_3 }),
            new Paragraph({ text: "Risk Analysis (Required): Conduct an accurate and thorough assessment of the potential risks and vulnerabilities to the confidentiality, integrity, and availability of electronic protected health information (ePHI) held by the covered entity or business associate.", bullet: { level: 0 } }),
            new Paragraph({ text: "Risk Management (Required): Implement security measures sufficient to reduce risks and vulnerabilities to a reasonable and appropriate level to comply with § 164.306(a).", bullet: { level: 0 } }),
            new Paragraph({ text: "Sanction Policy (Required): Apply appropriate sanctions against workforce members who fail to comply with the security policies and procedures.", bullet: { level: 0 } }),
            new Paragraph({ text: "" }),
            new Paragraph({ text: "1.2 Assigned Security Responsibility", heading: HeadingLevel.HEADING_3 }),
            new Paragraph({ text: "Identify the security official who is responsible for the development and implementation of the policies and procedures required by this subpart." }),
            new Paragraph({ text: "" }),
            new Paragraph({ text: "2. Physical Safeguards (§ 164.310)", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: "2.1 Facility Access Controls", heading: HeadingLevel.HEADING_3 }),
            new Paragraph({ text: "Contingency Operations (Addressable): Establish procedures that allow facility access in support of restoration of lost data under the disaster recovery plan and emergency mode operations plan in the event of an emergency.", bullet: { level: 0 } }),
            new Paragraph({ text: "Facility Security Plan (Addressable): Implement policies and procedures to safeguard the facility and the equipment therein from unauthorized physical access, tampering, and theft.", bullet: { level: 0 } }),
            new Paragraph({ text: "" }),
            new Paragraph({ text: "3. Technical Safeguards (§ 164.312)", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: "3.1 Access Control", heading: HeadingLevel.HEADING_3 }),
            new Paragraph({ text: "Unique User Identification (Required): Assign a unique name and/or number for identifying and tracking user identity.", bullet: { level: 0 } }),
            new Paragraph({ text: "Emergency Access Procedure (Required): Establish (and implement as needed) procedures for obtaining necessary ePHI during an emergency.", bullet: { level: 0 } }),
            new Paragraph({ text: "Automatic Logoff (Addressable): Implement electronic procedures that terminate an electronic session after a predetermined time of inactivity.", bullet: { level: 0 } }),
            new Paragraph({ text: "Encryption and Decryption (Addressable): Implement a mechanism to encrypt and decrypt ePHI.", bullet: { level: 0 } }),
            new Paragraph({ text: "" }),
            new Paragraph({ text: "Note: This document provides a foundational framework. It must be customized to your specific organizational context and technical infrastructure." }),
          ],
        }],
      });
      Packer.toBlob(doc).then((blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      });
      return;
    }

    let content = "";
    let mimeType = "text/plain";
    if (selectedLibraryItem.ext === "JSON") {
      content = JSON.stringify({
        "resourceType": "StructureDefinition",
        "id": "Patient",
        "meta": { "lastUpdated": "2026-07-16T00:00:00.000Z" },
        "text": {
          "status": "generated",
          "div": "<div xmlns=\"http://www.w3.org/1999/xhtml\">FHIR R4 Patient Schema Definition</div>"
        },
        "url": "http://hl7.org/fhir/StructureDefinition/Patient",
        "version": "4.0.1",
        "name": "Patient",
        "status": "active",
        "date": "2026-07-16T00:00:00+00:00",
        "publisher": "Health Level Seven International (Patient Administration)",
        "description": "Demographics and other administrative information about an individual or animal receiving care or other health-related services.",
        "fhirVersion": "4.0.1",
        "kind": "resource",
        "abstract": false,
        "type": "Patient",
        "snapshot": {
          "element": [
            { "path": "Patient.identifier", "short": "An identifier for this patient", "definition": "An identifier for this patient.", "min": 0, "max": "*" },
            { "path": "Patient.name", "short": "A name associated with the patient", "definition": "A name associated with the individual.", "min": 0, "max": "*" },
            { "path": "Patient.telecom", "short": "A contact detail for the individual", "definition": "A contact detail (e.g. a telephone number or an email address) by which the individual may be contacted.", "min": 0, "max": "*" },
            { "path": "Patient.gender", "short": "male | female | other | unknown", "definition": "Administrative Gender - the gender that the patient is considered to have for administration and record keeping purposes.", "min": 0, "max": "1" },
            { "path": "Patient.birthDate", "short": "The date of birth for the individual", "definition": "The date of birth for the individual.", "min": 0, "max": "1" }
          ]
        }
      }, null, 2);
      mimeType = "application/json";
      filename += ".json";
    } else if (selectedLibraryItem.ext === "PDF") {
      content = `<!DOCTYPE html>
<html>
<head>
  <title>Standard Business Associate Agreement</title>
  <style>
    body { font-family: -apple-system, sans-serif; max-width: 800px; margin: 40px auto; line-height: 1.6; color: #333; }
    h1, h2 { color: #111; }
    .header { text-align: center; margin-bottom: 40px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>BUSINESS ASSOCIATE AGREEMENT</h1>
    <p>This Business Associate Agreement ("BAA") is entered into to comply with the Health Insurance Portability and Accountability Act of 1996 ("HIPAA").</p>
  </div>
  
  <h2>1. Definitions</h2>
  <p>Terms used, but not otherwise defined, in this BAA shall have the same meaning as those terms in the HIPAA Rules.</p>
  
  <h2>2. Obligations and Activities of Business Associate</h2>
  <ul>
    <li><strong>Not use or disclose</strong> protected health information (PHI) other than as permitted or required by the Agreement or as required by law.</li>
    <li><strong>Use appropriate safeguards</strong>, and comply with Subpart C of 45 CFR Part 164 with respect to electronic PHI, to prevent use or disclosure of PHI other than as provided for by the Agreement.</li>
    <li><strong>Report to Covered Entity</strong> any use or disclosure of PHI not provided for by the Agreement of which it becomes aware, including breaches of unsecured PHI.</li>
    <li><strong>Ensure that any subcontractors</strong> that create, receive, maintain, or transmit PHI on behalf of the Business Associate agree to the same restrictions, conditions, and requirements.</li>
  </ul>

  <h2>3. Permitted Uses and Disclosures</h2>
  <p>Business Associate may use or disclose PHI as necessary to perform the services set forth in the underlying Service Agreement.</p>

  <h2>4. Term and Termination</h2>
  <p>The Term of this BAA shall be effective as of the Effective Date and shall terminate when all of the PHI provided by Covered Entity to Business Associate is destroyed or returned to Covered Entity.</p>
</body>
</html>`;
      mimeType = "text/html";
      filename += ".html";
    } else if (selectedLibraryItem.ext === "XLSX") {
      content = `Control ID,Control Family,Control Description,Implementation Status,Evidence Artifact
CC1.1,Common Criteria,The entity demonstrates a commitment to integrity and ethical values.,Implemented,Code of Conduct PDF
CC1.2,Common Criteria,The board of directors demonstrates independence from management.,Implemented,Board Meeting Minutes
CC2.1,Communication,The entity generates and uses relevant, quality information.,Implemented,Data Quality Logs
CC6.1,Logical Access,The entity implements logical access security software, infrastructure, and architectures.,Implemented,AWS IAM Configurations
CC6.2,Logical Access,User system credentials are provisioned securely.,Implemented,SSO and Okta Rules
CC6.6,Physical Access,The entity implements physical access security to protect facilities.,Implemented,Office Badging Logs
CC7.1,System Operations,The entity uses detection and monitoring procedures to identify anomalies.,Implemented,Datadog Alerts Configuration
CC8.1,Change Management,The entity authorizes, designs, develops, and tests changes to software.,Implemented,GitHub Pull Request Policies
`;
      mimeType = "text/csv";
      filename += ".csv";
    } else if (selectedLibraryItem.ext === "PNG") {
      content = `# GDPR Data Deletion Workflow

\`\`\`mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Database
    participant ThirdParties

    User->>Frontend: Clicks "Delete Account & Data"
    Frontend->>API: POST /api/v1/user/delete
    API->>Database: Soft Delete Record (Retention Period start)
    API->>ThirdParties: Dispatch Erasure Webhooks
    ThirdParties-->>API: Confirm Erasure Scheduled
    API-->>Frontend: 202 Accepted
    Frontend-->>User: Show 30-Day Recovery Notice

    Note over Database: 30 Days Later...
    Database->>Database: CRON: Hard Delete Purge
    Database->>API: Purge Complete
\`\`\`

*Note: This text file contains the mermaid.js diagram representation of the workflow. You can paste this into mermaid.live to view the visual graph.*`;
      mimeType = "text/markdown";
      filename += ".md";
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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

  // ===========================================================
  // SETTINGS
  // ===========================================================

  const renderSettings = () => (
    <div
      className="flex-1 flex flex-col h-full animate-in fade-in duration-300"
      style={{
        backgroundColor: isDark ? "#070709" : "#ffffff",
        color: isDark ? "#f5f5f5" : "#111827"
      }}
    >
      <div
        className="px-8 py-8 border-b"
        style={{
          borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"
        }}
      >
        <h1 className="text-3xl font-bold text-white tracking-tight" style={{ fontFamily: "var(--font-display)" }}>Settings</h1>
        <p className="text-sm text-neutral-200 mt-1">Manage your account, workspaces, and security preferences</p>
      </div>

      <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
        {/* Settings Sidebar */}
        <div className="w-full md:w-56 border-b md:border-b-0 md:border-r border-white/5 flex flex-col shrink-0">
          <button onClick={() => togglePanel('settings')} className="w-full px-5 py-4 flex items-center justify-between bg-white/5 hover:bg-white/10 border-b border-white/10 transition-colors focus:outline-none">
            <span className="text-xs font-bold uppercase tracking-wider text-white">Settings Menu</span>
            <ChevronDown size={16} className={`transition-transform ${mobilePanels['settings'] !== false ? 'rotate-180' : ''}`} style={{ color: isDark ? "#ffffff" : "#000000" }} />
          </button>
          <div className={`flex-col md:flex-col space-y-1 p-4 pt-4 ${mobilePanels['settings'] !== false ? 'flex' : 'hidden'}`}>
            {[
              { id: "account", label: "Account Details", icon: Users },
              { id: "security", label: "Security & Keys", icon: Shield },
              { id: "notifications", label: "Notifications", icon: Bell },
              { id: "appearance", label: "Appearance", icon: LayoutDashboard },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSettingsTab(tab.id)}
                className={`flex-shrink-0 md:w-full flex items-center gap-2 md:gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${settingsTab === tab.id
                  ? "bg-white/10 text-white"
                  : "text-neutral-300 hover:bg-white/5 hover:text-neutral-300"
                  }`}
              >
                <tab.icon size={16} className={settingsTab === tab.id ? "text-white" : "text-neutral-300"} />
                {tab.label}
              </button>
            ))}

            {/* Logout button */}
            <div className="mt-auto pt-4 border-t border-white/10 md:border-t md:border-white/10 mt-4">
              <button
                onClick={async () => {
                  try {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const apiBaseUrl = (import.meta as any).env?.VITE_API_URL || "http://localhost:3001";
                    await fetch(`${apiBaseUrl}/api/auth/logout`, { method: 'POST', credentials: 'include' });
                  } catch { /* ignore network errors — still log out */ }
                  localStorage.removeItem('jwb_access_token');
                  localStorage.removeItem(DASHBOARD_SESSION_STORAGE_KEY);
                  onNavigate("landing");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <XCircle size={16} />
                Log Out
              </button>
            </div>
          </div>
        </div>

        {/* Settings Content */}
        <div className="flex-1 p-4 md:p-8 overflow-y-auto">
          <div className="max-w-2xl">
            {settingsTab === "account" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-lg font-bold text-white mb-4">Profile Information</h3>
                  <div className="flex items-center gap-6 mb-6">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} className="w-20 h-20 rounded-2xl object-cover shadow-lg border border-white/10" />
                    ) : (
                      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-2xl font-black text-white shadow-lg">
                        {user?.name ? user.name.charAt(0).toUpperCase() : 'B'}
                      </div>
                    )}
                    <div>
                      <button
                        onClick={() => { setModalContent({ title: "Change Avatar", action: "File upload dialog would open here." }); setModalOpen(true); }}
                        className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold rounded-xl transition-colors mb-2"
                      >
                        Change Avatar
                      </button>
                      <p className="text-xs text-neutral-300">JPG, GIF or PNG. Max size of 800K</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-neutral-200 mb-1.5 uppercase tracking-wider">First Name</label>
                      <input type="text" key={`fn-${user?.firstName || user?.name}`} defaultValue={user?.firstName || (user?.name ? user.name.split(/\s+/)[0] : "Benjamin")} className="w-full bg-[#111113] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-white/30 transition-colors" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-200 mb-1.5 uppercase tracking-wider">Last Name</label>
                      <input type="text" key={`ln-${user?.lastName || user?.name}`} defaultValue={user?.lastName || (user?.name ? user.name.split(/\s+/).slice(1).join(" ") : "App")} className="w-full bg-[#111113] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-white/30 transition-colors" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-bold text-neutral-200 mb-1.5 uppercase tracking-wider">Email Address</label>
                      <input type="email" key={`email-${user?.email}`} defaultValue={user?.email || "benjamin@jwb-core.io"} className="w-full bg-[#111113] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-white/30 transition-colors" />
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-white/5">
                  <h3 className="text-lg font-bold text-rose-500 mb-2">Danger Zone</h3>
                  <p className="text-sm text-neutral-300 mb-4">Once you delete your account, there is no going back. Please be certain.</p>
                  <div className="flex items-center gap-4">
                    <AnimatedDeleteButton
                      title="Delete account permanently"
                      onClick={() => {
                        setModalContent({
                          title: "Delete Account",
                          action: "Are you sure you want to permanently delete your account and all associated data? This action cannot be undone.",
                          onConfirm: async () => {
                            try {
                              // eslint-disable-next-line @typescript-eslint/no-explicit-any
                              const apiBaseUrl = (import.meta as any).env?.VITE_API_URL || "http://localhost:3001";
                              const token = localStorage.getItem('jwb_access_token');
                              const res = await fetch(`${apiBaseUrl}/api/auth/account`, {
                                method: 'DELETE',
                                credentials: 'include',
                                headers: token ? { Authorization: `Bearer ${token}` } : {},
                              });
                              if (!res.ok) {
                                const err = await res.json().catch(() => ({}));
                                showToast(`Failed to delete account: ${err.message || res.statusText}`);
                                return;
                              }
                            } catch {
                              showToast('Network error — could not reach server.');
                              return;
                            }
                            // Clear all local state and tokens
                            localStorage.removeItem('jwb_access_token');
                            localStorage.removeItem(DASHBOARD_SESSION_STORAGE_KEY);
                            localStorage.removeItem('jwb_theme_preference');
                            setUser(null);
                            setModalOpen(false);
                            showToast('Account deleted. Redirecting…');
                            setTimeout(() => onNavigate('landing'), 1200);
                          },
                        });
                        setModalOpen(true);
                      }}
                    />
                    <span className="text-sm text-neutral-400">Permanently delete account and all data</span>
                  </div>
                </div>
              </div>
            )}

            {settingsTab === "security" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div>
                  <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>API Keys</h3>
                  <p className={`text-sm mb-6 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Manage API keys to access JWB CORE endpoints programmatically.</p>

                  <div className={`border rounded-2xl overflow-hidden mb-4 ${isDark ? 'bg-[#111113] border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                    <div className={`px-5 py-4 border-b flex items-center justify-between ${isDark ? 'border-white/5' : 'border-gray-200'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}><Key size={14} className={isDark ? 'text-white' : 'text-gray-600'} /></div>
                        <div>
                          <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Production Key</div>
                          <div className={`text-[10px] ${isDark ? 'text-neutral-300' : 'text-gray-500'}`}>Created Oct 24, 2025</div>
                        </div>
                      </div>
                      <button
                        onClick={() => { setModalContent({ title: "Revoke API Key", action: "Are you sure you want to revoke this API key? Applications using it will immediately lose access." }); setModalOpen(true); }}
                        className={`text-xs transition-colors ${isDark ? 'text-neutral-200 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}
                      >
                        Revoke
                      </button>
                    </div>
                    <div className={`px-5 py-3 flex items-center justify-between font-mono text-xs ${isDark ? 'bg-[#090a0c] text-neutral-300' : 'bg-gray-200 text-gray-700'}`}>
                      <span>sk_live_••••••••••••••••••••••••</span>
                      <button
                        onClick={() => { setModalContent({ title: "Key Copied", action: "API Key copied to clipboard." }); setModalOpen(true); }}
                        className={`transition-colors ${isDark ? 'text-white/50 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
                      >
                        <LinkIcon size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className={`font-bold mb-1 text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>Active API Keys</h4>
                      <p className={`text-xs ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Manage keys used to integrate JWB with external CI/CD pipelines.</p>
                    </div>
                    <button onClick={() => showToast("Generated new API Key")} className={`px-4 py-2 border text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-2 ${isDark ? 'bg-neutral-950 border-white/10 text-white hover:bg-white/10' : 'bg-white border-gray-300 text-gray-900 hover:bg-gray-100'}`}>
                      <Plus size={14} /> Generate Key
                    </button>
                  </div>
                </div>
              </div>
            )}

            {settingsTab === "notifications" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div>
                  <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Notification Preferences</h3>
                  <p className={`text-sm mb-6 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Configure how and when you receive notifications about your compliance scans and repository activity.</p>

                  <div className="space-y-4">
                    {[
                      { key: 'emailScanCompletions', label: "Email notifications for scan completions", desc: "Receive an email when a compliance scan finishes" },
                      { key: 'pushCriticalIssues', label: "Push notifications for critical issues", desc: "Get notified immediately when critical compliance issues are detected" },
                      { key: 'weeklySummary', label: "Weekly summary reports", desc: "Receive a weekly digest of your compliance status" },
                      { key: 'repoActivityAlerts', label: "Repository activity alerts", desc: "Get notified when new commits are pushed to connected repositories" }
                    ].map((item, i) => (
                      <div key={i} className={`flex items-center justify-between p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                        <div>
                          <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.label}</div>
                          <div className={`text-xs mt-0.5 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>{item.desc}</div>
                        </div>
                        <button
                          onClick={() => setNotificationSettings(prev => ({ ...prev, [item.key]: !prev[item.key as keyof typeof prev] }))}
                          className={`w-12 h-6 rounded-full transition-colors ${notificationSettings[item.key as keyof typeof notificationSettings] ? 'bg-emerald-500' : (isDark ? 'bg-neutral-700' : 'bg-gray-300')}`}
                        >
                          <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${notificationSettings[item.key as keyof typeof notificationSettings] ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {settingsTab === "appearance" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div>
                  <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Appearance</h3>
                  <p className={`text-sm mb-6 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Customize the look and feel of your JWB CORE dashboard.</p>

                  <div className="space-y-6">
                    <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="text-sm font-semibold mb-3">Theme</div>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          onClick={() => updateTheme('dark')}
                          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${themeMode === 'dark' ? (isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-gray-200 border-gray-300 text-gray-900') : (isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100')}`}
                        >
                          <Moon size={16} />
                          <span className="text-sm">Dark</span>
                        </button>
                        <button
                          onClick={() => updateTheme('light')}
                          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${themeMode === 'light' ? (isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-gray-200 border-gray-300 text-gray-900') : (isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100')}`}
                        >
                          <Sun size={16} />
                          <span className="text-sm">Light</span>
                        </button>
                        <button
                          onClick={() => updateTheme('system')}
                          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${themeMode === 'system' ? (isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-gray-200 border-gray-300 text-gray-900') : (isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100')}`}
                        >
                          <Monitor size={16} />
                          <span className="text-sm">System</span>
                        </button>
                      </div>
                    </div>

                    <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="text-sm font-semibold mb-3">Display Density</div>
                      <div className="flex gap-3">
                        <button className={`flex-1 px-4 py-2 rounded-lg border text-sm transition-colors ${isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100'}`}>Compact</button>
                        <button className={`flex-1 px-4 py-2 rounded-lg border text-sm transition-colors ${isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-gray-200 border-gray-300 text-gray-900'}`}>Comfortable</button>
                        <button className={`flex-1 px-4 py-2 rounded-lg border text-sm transition-colors ${isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100'}`}>Spacious</button>
                      </div>
                    </div>

                    <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="text-sm font-semibold mb-3">Accent Color</div>
                      <div className="flex gap-3">
                        {['blue', 'emerald', 'violet', 'rose'].map((color) => (
                          <button
                            key={color}
                            onClick={() => setAccentColor(color)}
                            className={`w-8 h-8 rounded-full border-2 transition-colors ${accentColor === color ? 'border-white' : 'border-transparent hover:border-white/50'}`}
                            style={{ backgroundColor: color === 'blue' ? '#3b82f6' : color === 'emerald' ? '#10b981' : color === 'violet' ? '#8b5cf6' : '#f43f5e' }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // ===========================================================
  // KNOWLEDGE
  // ===========================================================

  const docContent: Record<string, { title: string; category: string; content: React.ReactNode }> = {
    "getting-started": {
      title: "Getting Started",
      category: "Core Platform",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Getting Started</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 2 days ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Welcome to the JWB CORE Knowledge Base. This documentation covers how the platform evaluates repositories for compliance readiness across various healthcare frameworks (HIPAA, GDPR, FHIR R4).
          </p>

          <div className={`border rounded-2xl p-5 mb-8 shadow-sm ${isDark ? 'bg-neutral-950 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <h4 className={`text-sm font-bold mb-2 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}><Award size={16} className={isDark ? 'text-white' : 'text-gray-700'} /> Beta Notice</h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
              The automated compliance scanning features are currently in beta. Please ensure you manually verify all generated evidence packs before formal submission to regulatory bodies.
            </p>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Core Architecture</h3>
          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The platform relies on isolated <strong>Engines</strong> to run specific validation checks. Each engine executes a series of tests against a connected repository and produces a normalized score (0-100).
          </p>

          <ul className="space-y-4 mb-8">
            {[
              { title: "Privacy Engine", desc: "Scans codebase for hardcoded secrets, PII leakage vectors, and GDPR-compliant data deletion flows." },
              { title: "FHIR Scanner", desc: "Validates all exposed REST endpoints against FHIR R4 JSON schemas and checks operation outcomes." },
              { title: "Evidence Generator", desc: "Compiles passing test results into a cryptographic audit trail suitable for HIPAA/HITRUST certification." }
            ].map((item, i) => (
              <li key={i} className="flex gap-3 items-start">
                <div className="mt-1 w-1.5 h-1.5 rounded-full bg-[#1a56db] shrink-0" />
                <div>
                  <span className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.title}:</span>
                  <span className={`text-sm ml-1 ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>{item.desc}</span>
                </div>
              </li>
            ))}
          </ul>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Connecting a Repository</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            To start analyzing a new application, you must link its GitHub repository via the <span className="font-mono text-xs bg-[#f5f5f5] px-1.5 py-0.5 rounded text-rose-400">Dashboard &gt; Settings</span> menu. JWB CORE requires read-only access to source code and CI/CD artifacts.
          </p>
        </div>
      )
    },
    "architecture": {
      title: "Architecture Overview",
      category: "Core Platform",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Architecture Overview</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 1 week ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            JWB CORE is built on a modular microservices architecture designed for scalability, security, and compliance. The platform consists of several key components that work together to provide comprehensive health tech compliance evaluation.
          </p>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>System Components</h3>

          <div className="space-y-4 mb-8">
            {[
              { name: "API Gateway", desc: "Handles authentication, rate limiting, and request routing to microservices. Implements JWT-based authentication and CSRF protection." },
              { name: "Evaluation Engine", desc: "Core service that orchestrates compliance checks across multiple engines. Manages task queues and execution scheduling." },
              { name: "Privacy Scanner", desc: "Specialized service for detecting PII, secrets, and data privacy violations in source code." },
              { name: "FHIR Validator", desc: "Validates REST endpoints against FHIR R4 specifications and schemas." },
              { name: "Evidence Generator", desc: "Compiles scan results into cryptographically signed audit trails for regulatory submission." },
              { name: "Database Layer", desc: "MongoDB for document storage, Redis for caching, and PostgreSQL for relational data." }
            ].map((comp, i) => (
              <div key={i} className={`border rounded-xl p-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                <h4 className={`font-bold text-sm mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{comp.name}</h4>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>{comp.desc}</p>
              </div>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Data Flow</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            When a repository is submitted for evaluation, the following process occurs:
          </p>
          <ol className={`space-y-3 mb-8 list-decimal list-inside text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li>Repository is cloned to a secure sandbox environment</li>
            <li>Evaluation Engine triggers all configured compliance engines</li>
            <li>Each engine runs its specific checks and reports results</li>
            <li>Results are aggregated and normalized into a compliance score</li>
            <li>Evidence pack is generated with full audit trail</li>
            <li>Results are stored and made available in the dashboard</li>
          </ol>
        </div>
      )
    },
    "security": {
      title: "Security Model",
      category: "Core Platform",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Security Model</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Security Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 3 days ago</span>
          </div>

          <div className={`border rounded-2xl p-5 mb-8 ${isDark ? 'bg-rose-500/10 border-rose-500/20' : 'bg-rose-100 border-rose-300'}`}>
            <h4 className={`text-sm font-bold mb-2 flex items-center gap-2 ${isDark ? 'text-rose-400' : 'text-rose-700'}`}><Shield size={16} /> Security First</h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-rose-300' : 'text-rose-800'}`}>
              All source code is processed in isolated sandbox environments. No code is persisted beyond the evaluation lifecycle. All credentials are encrypted at rest and in transit.
            </p>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Authentication & Authorization</h3>
          <ul className={`space-y-3 mb-8 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> JWT-based authentication with refresh tokens</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> OAuth 2.0 integration for GitHub and Google</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Role-based access control (RBAC)</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Email verification required for all accounts</li>
          </ul>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Data Protection</h3>
          <ul className={`space-y-3 mb-8 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> AES-256 encryption for sensitive data at rest</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> TLS 1.3 for all data in transit</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Automatic credential rotation</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> HIPAA-compliant data handling procedures</li>
          </ul>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Rate Limiting & Abuse Prevention</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The platform implements multiple layers of rate limiting to prevent abuse and ensure fair usage:
          </p>
          <ul className={`space-y-3 mb-8 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> IP-based rate limiting (100 requests/minute)</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> User-based rate limiting (50 requests/minute)</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Account lockout after 5 failed login attempts</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> CSRF protection on all state-changing endpoints</li>
          </ul>
        </div>
      )
    },
    "privacy-scanner": {
      title: "Privacy Scanner",
      category: "Engine Modules",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Privacy Scanner</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 5 days ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The Privacy Scanner engine detects potential privacy violations and data protection risks in your codebase. It helps ensure compliance with HIPAA, GDPR, and other data protection regulations.
          </p>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Detection Capabilities</h3>

          <div className="space-y-4 mb-8">
            {[
              { severity: "Critical", checks: ["Hardcoded API keys and secrets", "Database credentials in code", "Private keys in repositories"] },
              { severity: "High", checks: ["PII in log statements", "Unencrypted sensitive data storage", "Missing data anonymization"] },
              { severity: "Medium", checks: ["Insufficient data retention policies", "Missing consent management", "Inadequate data deletion flows"] },
              { severity: "Low", checks: ["Verbose error messages exposing data", "Non-compliant cookie policies", "Missing privacy policy links"] }
            ].map((level, i) => (
              <div key={i} className={`border rounded-xl p-4 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${level.severity === "Critical" ? "bg-rose-200 text-rose-700" :
                    level.severity === "High" ? "bg-orange-200 text-orange-700" :
                      level.severity === "Medium" ? "bg-yellow-200 text-yellow-700" :
                        "bg-blue-200 text-blue-700"
                    }`}>{level.severity}</span>
                </div>
                <ul className={`space-y-1 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
                  {level.checks.map((check, j) => (
                    <li key={j} className="flex gap-2"><div className={`w-1 h-1 rounded-full mt-1.5 shrink-0 ${isDark ? 'bg-[#757575]' : 'bg-gray-500'}`} />{check}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Supported Frameworks</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The Privacy Scanner supports detection across multiple frameworks and languages:
          </p>
          <div className="flex flex-wrap gap-2 mb-8">
            {["HIPAA", "GDPR", "CCPA", "PDPA", "LGPD", "NDPR"].map((fw, i) => (
              <span key={i} className={`px-3 py-1 border rounded-full text-xs font-semibold ${isDark ? 'bg-[#f5f5f5] border-white/10 text-neutral-300' : 'bg-gray-100 border-gray-200 text-gray-700'}`}>{fw}</span>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Configuration</h3>
          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            You can configure the Privacy Scanner to ignore certain patterns or files through the dashboard settings. Custom rules can be added for project-specific requirements.
          </p>
        </div>
      )
    },
    "fhir-validation": {
      title: "FHIR Validation",
      category: "Engine Modules",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>FHIR Validation</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 1 week ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The FHIR Validation engine ensures your healthcare API endpoints comply with HL7 FHIR R4 specifications. It validates resource structures, operation outcomes, and conformance to standard profiles.
          </p>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Validation Checks</h3>

          <div className="space-y-4 mb-8">
            {[
              { title: "Resource Structure", desc: "Validates JSON structure against FHIR R4 schemas" },
              { title: "Required Fields", desc: "Ensures all mandatory fields are present and correctly typed" },
              { title: "Value Sets", desc: "Checks coded values against standard FHIR value sets" },
              { title: "References", desc: "Validates inter-resource references and resolveability" },
              { title: "Operation Outcomes", desc: "Verifies proper error handling and response codes" },
              { title: "Profile Conformance", desc: "Checks compliance with implementation guides and profiles" }
            ].map((check, i) => (
              <div key={i} className={`border rounded-xl p-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                <h4 className={`font-bold text-sm mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{check.title}</h4>
                <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>{check.desc}</p>
              </div>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Supported Resources</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The validator supports all FHIR R4 resources including:
          </p>
          <div className="grid grid-cols-2 gap-2 mb-8">
            {["Patient", "Observation", "Condition", "MedicationRequest", "Encounter", "Practitioner", "Organization", "Location", "Device", "Procedure"].map((res, i) => (
              <span key={i} className={`px-3 py-1 border rounded-lg text-xs font-semibold ${isDark ? 'bg-blue-500/10 border-blue-500/20 text-blue-300' : 'bg-blue-100 border-blue-300 text-blue-700'}`}>{res}</span>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Implementation Guides</h3>
          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Custom implementation guides can be uploaded to validate against specific regional or organizational FHIR profiles. Contact support for assistance with custom IG integration.
          </p>
        </div>
      )
    },
    "evidence-generation": {
      title: "Evidence Generation",
      category: "Engine Modules",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Evidence Generation</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 4 days ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            The Evidence Generation engine compiles all compliance check results into a comprehensive, cryptographically signed audit trail suitable for regulatory submission to bodies like HIPAA, HITRUST, and app stores.
          </p>

          <div className={`border rounded-2xl p-5 mb-8 ${isDark ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-100 border-emerald-300'}`}>
            <h4 className={`text-sm font-bold mb-2 flex items-center gap-2 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}><Award size={16} /> Audit Trail Integrity</h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
              All evidence packs are digitally signed and include cryptographic hashes to ensure tamper-evidence. Any modification to the evidence pack will invalidate the signature.
            </p>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Evidence Pack Contents</h3>

          <div className="space-y-4 mb-8">
            {[
              { item: "Executive Summary", desc: "High-level overview of compliance status and key findings" },
              { item: "Detailed Findings", desc: "Complete list of all issues with severity and remediation guidance" },
              { item: "Test Results", desc: "Raw output from all engine runs with timestamps" },
              { item: "Code References", desc: "Specific file paths and line numbers for each finding" },
              { item: "Remediation Steps", desc: "Step-by-step guidance for resolving identified issues" },
              { item: "Compliance Matrix", desc: "Mapping of findings to specific regulatory requirements" },
              { item: "Digital Signature", desc: "Cryptographic signature for authenticity verification" }
            ].map((content, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isDark ? 'bg-emerald-50' : 'bg-emerald-100'}`}>
                  <FileCheck size={16} className={isDark ? 'text-emerald-500' : 'text-emerald-600'} />
                </div>
                <div>
                  <h4 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{content.item}</h4>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>{content.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Export Formats</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Evidence packs can be exported in multiple formats for different submission requirements:
          </p>
          <div className="flex flex-wrap gap-2 mb-8">
            {["PDF", "JSON", "XML", "CSV"].map((fmt, i) => (
              <span key={i} className={`px-3 py-1 border rounded-full text-xs font-semibold ${isDark ? 'bg-[#f5f5f5] border-white/10 text-neutral-300' : 'bg-gray-100 border-gray-200 text-gray-700'}`}>{fmt}</span>
            ))}
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Regulatory Submission</h3>
          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Evidence packs are formatted to meet submission requirements for HIPAA Security Rule assessments, HITRUST CSF certifications, and App Store compliance reviews. Custom templates can be created for additional regulatory bodies.
          </p>
        </div>
      )
    },
    "custom-engines": {
      title: "Creating Custom Engines",
      category: "Engine Modules",
      content: (
        <div className="max-w-3xl">
          <h2 className={`text-3xl font-bold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>Creating Custom Engines</h2>
          <div className={`flex items-center gap-4 text-xs mb-8 pb-6 border-b ${isDark ? 'text-neutral-400 border-white/10' : 'text-gray-500 border-gray-200'}`}>
            <span className="flex items-center gap-1.5"><Users size={14} /> Written by Engineering Team</span>
            <span className="flex items-center gap-1.5"><RefreshCw size={14} /> Last updated 6 days ago</span>
          </div>

          <p className={`text-[15px] leading-relaxed mb-6 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            JWB CORE supports creating custom compliance engines for project-specific or region-specific requirements. Custom engines can be composed from existing engines or built from scratch using our engine SDK.
          </p>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Engine Composition</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            You can create custom engines by combining and configuring existing built-in engines:
          </p>

          <div className={`border rounded-xl p-4 mb-8 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
            <h4 className={`font-bold text-sm mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Example: NDPR Privacy Check</h4>
            <p className={`text-xs mb-3 ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>Combines Privacy Scanner with additional Nigerian Data Protection Regulation rules</p>
            <div className="space-y-2">
              <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}><CheckCircle2 size={14} className="text-emerald-400" /> Base: Privacy Scanner</div>
              <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}><CheckCircle2 size={14} className="text-emerald-400" /> Add: Data residency checks</div>
              <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}><CheckCircle2 size={14} className="text-emerald-400" /> Add: Local consent requirements</div>
              <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}><CheckCircle2 size={14} className="text-emerald-400" /> Add: NDPR-specific data breach reporting</div>
            </div>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Custom Engine SDK</h3>
          <p className={`text-[15px] leading-relaxed mb-4 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            For advanced use cases, you can build engines from scratch using our TypeScript SDK:
          </p>

          <div className="bg-[#1e1e1e] rounded-xl p-4 mb-8 overflow-x-auto">
            <pre className="text-xs text-[#d4d4d4] font-mono">
              <code>{`import { Engine, CheckResult } from '@jwb/core-sdk';

class CustomEngine extends Engine {
  async run(context: Context): Promise<CheckResult[]> {
    // Your custom logic here
    const results: CheckResult[] = [];
    
    // Perform checks
    // ...
    
    return results;
  }
}

export default CustomEngine;`}</code>
            </pre>
          </div>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Best Practices</h3>
          <ul className={`space-y-3 mb-8 text-sm ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Keep engines focused on a single compliance area</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Provide clear, actionable remediation guidance</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Include severity levels for all findings</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Test engines against known compliant and non-compliant codebases</li>
            <li className="flex gap-2"><CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> Document all checks and their regulatory mappings</li>
          </ul>

          <h3 className={`text-xl font-bold mb-4 mt-8 ${isDark ? 'text-white' : 'text-gray-900'}`}>Sharing Custom Engines</h3>
          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
            Custom engines can be shared within your organization or published to the JWB CORE marketplace for community use. Contact our team for information on engine distribution and monetization.
          </p>
        </div>
      )
    }
  };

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

  const renderKnowledge = () => {
    return (
      <div className="flex flex-col md:flex-row h-full animate-in fade-in duration-300 overflow-hidden relative">
        {/* Sidebar - Desktop only */}
        <div className={`hidden md:flex w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r flex-col overflow-hidden ${isDark ? 'border-white/10 bg-[#070709]' : 'border-gray-200 bg-white'}`}>
          <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div className="relative">
              <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-neutral-500' : 'text-gray-500'}`} />
              <input
                type="text"
                placeholder="Search docs..."
                value={knowledgeSearch}
                onChange={e => setKnowledgeSearch(e.target.value)}
                className={`w-full pl-8 pr-3 py-2 border rounded-lg text-xs focus:outline-none transition-all ${isDark ? 'bg-white/5 border-white/10 text-white placeholder:text-neutral-500 focus:border-white/20' : 'bg-gray-100 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-gray-400'}`}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-4 px-3 no-scrollbar">
            {filteredKnowledgeSections.map(section => (
              <div key={section.group} className="mb-5">
                <p className={`text-[9px] font-black uppercase tracking-[0.2em] px-3 mb-2 ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{section.group}</p>
                <div className="space-y-0.5">
                  {section.items.map(item => (
                    <button
                      key={item.id}
                      onClick={() => setKnowledgeActiveTopic(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${knowledgeActiveTopic === item.id
                          ? `${isDark ? 'bg-white/10 text-white font-semibold' : 'bg-gray-200 text-gray-900 font-semibold'}`
                          : `${isDark ? 'text-neutral-400 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`
                        }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {activeDoc ? (
            <div className="max-w-3xl mx-auto p-8">
              {activeDoc.content}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                  <BookOpen size={24} className={isDark ? 'text-neutral-400' : 'text-gray-500'} />
                </div>
                <p className={`text-sm ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>Select a topic from the sidebar</p>
              </div>
            </div>
          )}
        </div>

        {/* Mobile floating button */}
        <div className="md:hidden fixed bottom-6 right-6 z-50">
          <button
            onClick={() => togglePanel('knowledge-menu')}
            className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all ${isDark ? 'bg-blue-600 hover:bg-blue-500' : 'bg-blue-600 hover:bg-blue-500'} text-white`}
          >
            <BookOpen size={24} />
          </button>
        </div>

        {/* Mobile menu overlay */}
        {mobilePanels['knowledge-menu'] && (
          <div className="md:hidden fixed inset-0 z-40">
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => togglePanel('knowledge-menu')}
            />
            <div className={`absolute bottom-20 right-6 w-72 rounded-2xl shadow-2xl overflow-hidden ${isDark ? 'bg-[#070709] border border-white/10' : 'bg-white border border-gray-200'}`}>
              <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                <div className="relative">
                  <Search size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-neutral-500' : 'text-gray-500'}`} />
                  <input
                    type="text"
                    placeholder="Search docs..."
                    value={knowledgeSearch}
                    onChange={e => setKnowledgeSearch(e.target.value)}
                    className={`w-full pl-8 pr-3 py-2 border rounded-lg text-xs focus:outline-none transition-all ${isDark ? 'bg-white/5 border-white/10 text-white placeholder:text-neutral-500 focus:border-white/20' : 'bg-gray-100 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-gray-400'}`}
                  />
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto custom-scrollbar">
                {filteredKnowledgeSections.map(section => (
                  <div key={section.group} className="mb-4">
                    <p className={`text-[9px] font-black uppercase tracking-[0.2em] px-4 mb-2 ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>{section.group}</p>
                    <div className="space-y-0.5">
                      {section.items.map(item => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setKnowledgeActiveTopic(item.id);
                            togglePanel('knowledge-menu');
                          }}
                          className={`w-full text-left px-4 py-3 text-xs font-medium transition-colors ${knowledgeActiveTopic === item.id
                              ? `${isDark ? 'bg-white/10 text-white font-semibold' : 'bg-gray-200 text-gray-900 font-semibold'}`
                              : `${isDark ? 'text-neutral-400 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`
                            }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCodeEditor = () => {
    const file = selectedLanguageFile;
    const project = currentProject;
    const hasWorkspaceFiles = workspacePath && activeFiles.length > 0 && file;
    const stackOptions = (activeRepoTechStacks.length > 0 ? activeRepoTechStacks : TECH_STACKS.map(s => s.name)).map(getTechStackConfig);
    const effectiveSelectedStack = selectedStack && stackOptions.some((stack) => stack.name === selectedStack)
      ? selectedStack
      : (stackOptions[0]?.name ?? 'typescript');

    // Visible files: when a language stack is selected, show only files matching that stack;
    // always include non-programming files (files with no recognized stack).
    const visibleFiles = ((): FileData[] => {
      if (!effectiveSelectedStack) return activeFiles;
      const matchingFiles = activeFiles.filter((f) => {
        const ext = (f.path.split('.').pop() || '').toLowerCase();
        const detected = mapDetectedLanguageToStack((f.language || '').toLowerCase()) || mapDetectedLanguageToStack(ext);
        if (!detected) return true; // non-programming file - always show
        return normalizeStackName(detected) === normalizeStackName(effectiveSelectedStack || '');
      });
      return matchingFiles.length > 0 ? matchingFiles : activeFiles;
    })();

    return (
      <div className="flex h-full animate-in fade-in duration-300 overflow-hidden">
        <div className={`flex-1 flex flex-col min-h-0 ${isDark ? 'bg-[#070709]' : 'bg-white'}`}>
          <div className={`flex flex-col md:flex-row items-start md:items-center justify-between px-4 md:px-8 py-4 md:py-6 border-b gap-4 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-500 mb-2">Integrated Development Environment</div>
              <h1 className={`text-3xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>{project.name}</h1>
              <p className={`text-sm mt-1 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>
                {hasWorkspaceFiles
                  ? "Review code, run tests, and fix compliance issues directly in the browser."
                  : "Connect and scan a repository to load real files into the IDE."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("overview")}
                className="w-10 h-10 border rounded-xl flex items-center justify-center transition-colors"
                style={{
                  backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6",
                  borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb",
                  color: isDark ? "#ffffff" : "#000000",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6";
                }}
                title="Exit IDE"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {!hasWorkspaceFiles ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className={`max-w-xl w-full rounded-3xl border p-8 text-center ${isDark ? 'border-white/10 bg-neutral-950' : 'border-gray-200 bg-white'}`}>
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                  <Github size={20} className={isDark ? 'text-neutral-200' : 'text-gray-600'} />
                </div>
                <h2 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>No repository files loaded</h2>
                <p className={`text-sm mb-5 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
                  Connect a repository or local project path, then run a scan to load editable files and keep your IDE changes persistent.
                </p>
                <button
                  onClick={() => setActiveTab("overview")}
                  className="px-4 py-2 text-sm font-semibold rounded-xl transition-colors"
                  style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
                >
                  Connect Source
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
              {/* File Explorer Sidebar - Desktop only */}
              <div className={`hidden md:flex w-full md:w-64 border-b md:border-b-0 md:border-r flex flex-col shrink-0 overflow-hidden h-auto md:max-h-none ${isDark ? 'border-white/10 bg-[#090a0c]' : 'border-gray-200 bg-gray-50'}`}>
                <div className={`p-5 border-b ${isDark ? 'border-white/5' : 'border-gray-200'}`}>
                  <div className={`text-[10px] font-bold uppercase tracking-[0.28em] mb-3 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Language Runtime</div>
                  <div className="relative">
                    <select
                      value={effectiveSelectedStack}
                      onChange={(e) => openLanguageEditor(e.target.value)}
                      className={`w-full text-sm font-semibold border rounded-xl px-4 py-2.5 appearance-none focus:outline-none cursor-pointer ${isDark ? 'bg-[#111111] text-white border-white/10 focus:border-white/30' : 'bg-white text-gray-900 border-gray-200 focus:border-gray-400'}`}
                    >
                      {stackOptions.map(stack => (
                        <option key={stack.name} value={stack.name}>{stack.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: isDark ? "#ffffff" : "#000000" }} />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  <div className={`text-[10px] uppercase tracking-[0.28em] mb-3 flex items-center justify-between ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
                    <span>Files</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] ${isDark ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}>{visibleFiles.length}</span>
                  </div>
                  <div className="space-y-1">
                    {visibleFiles.map((f) => {
                      const isSelected = f.path === selectedFilePath;
                      const issueCount = f.issues?.length || 0;
                      return (
                        <button
                          key={f.path}
                          onClick={() => selectFile(f.path)}
                          className={`w-full text-left rounded-xl px-3 py-2.5 flex items-start gap-3 transition-all ${isSelected ? (isDark ? 'bg-white/10 text-white shadow-sm' : 'bg-gray-200 text-gray-900 shadow-sm') : (isDark ? 'text-neutral-200 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900')}`}
                          style={{
                            borderColor: issueCount > 0 ? (isDark ? 'rgba(239,68,68,0.2)' : 'rgba(239,68,68,0.15)') : undefined,
                            borderWidth: issueCount > 0 ? '1px' : undefined
                          }}
                        >
                          <div className="w-4 h-4 flex items-center justify-center shrink-0 mt-0.5 relative">
                            {renderSidebarStackIcon(f.language || f.path.split('.').pop() || 'file', 14, isDark)}
                            {issueCount > 0 && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_4px_#ef4444]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-xs font-semibold truncate ${issueCount > 0 ? 'text-red-500 font-bold' : (isDark ? 'text-white' : 'text-gray-900')}`}>{f.path.split('/').pop()}</div>
                            <div className={`text-[10px] truncate ${isDark ? 'text-neutral-300' : 'text-gray-500'}`}>{f.path.split('/').slice(0, -1).join('/')}</div>
                            {issueCount > 0 && (
                              <div className="mt-1.5 space-y-0.5 border-l-2 border-red-500/40 pl-2">
                                {f.issues.map((iss: any, idx: number) => (
                                  <div key={idx} className="text-[9px] text-red-400 font-semibold leading-tight whitespace-normal break-all">
                                    Line {iss.line}: {iss.message}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          {issueCount > 0 && (
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 mt-0.5 leading-none ${f.issues.some((i: any) => i.severity === 'error') ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                              {issueCount}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Main Editor Area */}
              <div className={`flex-1 flex flex-col overflow-hidden ${isDark ? 'bg-[#070709]' : 'bg-white'}`}>
                {/* File Tabs & Actions */}
                <div className={`flex items-center justify-between border-b shrink-0 px-4 ${isDark ? 'border-white/5 bg-[#070709]' : 'border-gray-200 bg-gray-50'}`}>
                  <div className="flex items-center gap-3">
                    {selectedFilePath ? (
                      <div className={`text-sm truncate ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>{selectedFilePath.split('/').pop()}</div>
                    ) : (
                      <div className={`text-sm ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>No file selected</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {workspacePath && (
                      <>
                        <button
                          onClick={() => saveActiveFile(undefined, true)}
                          className="px-3 py-1.5 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-[0_0_10px_rgba(59,130,246,0.15)]"
                          style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
                        >
                          <Save size={12} /> Save
                        </button>
                        <button
                          onClick={revertActiveFile}
                          className="px-3 py-1.5 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1.5 border"
                          style={{ backgroundColor: isDark ? "#ffffff" : "#000000", borderColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
                        >
                          <ArrowLeft size={12} /> Revert
                        </button>
                      </>
                    )}
                    <button
                      onClick={executeCode}
                      disabled={isExecutingCode}
                      className="px-3 py-1.5 disabled:opacity-70 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-[0_0_10px_rgba(16,185,129,0.15)]"
                      style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
                    >
                      <Play size={12} /> {isExecutingCode ? "Running..." : "Run"}
                    </button>
                  </div>
                </div>


                <div className="flex-1 flex flex-col overflow-hidden">
                  <div className="flex-1 min-h-0 relative">
                    <Editor
                      height="100%"
                      language={file?.language}
                      value={editorCode}
                      onChange={(value) => {
                        const nextContent = value ?? "";
                        setEditorCode(nextContent);
                        if (selectedFilePath) {
                          setWorkspaceFiles(prev => prev.map(file => file.path === selectedFilePath ? { ...file, content: nextContent } : file));
                        }
                      }}
                      theme={isDark ? "vs-dark" : "vs"}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 12,
                        wordWrap: "on",
                        roundedSelection: false,
                        scrollBeyondLastLine: false,
                        smoothScrolling: true,
                        lineNumbers: "on",
                        automaticLayout: true,
                        scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
                      }}
                    />
                  </div>

                  {/* Drag Handle Bar for IDE Console Resizing */}
                  <div
                    onMouseDown={handleMouseDownResizeTerminal}
                    className="h-1.5 w-full hover:bg-emerald-500/60 active:bg-emerald-500 cursor-row-resize transition-colors z-30 shrink-0 border-t border-b"
                    style={{
                      borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                      backgroundColor: isDark ? "#0b0b0e" : "#f3f4f6"
                    }}
                    title="Drag to resize IDE console height"
                  />

                  {/* Terminal / Output Bottom Panel - Resizable & Collapsible */}
                  <div
                    style={{ height: `${terminalHeight}px` }}
                    className={`${mobilePanels['ide-terminal'] ? 'flex' : 'hidden'} md:flex shrink-0 flex-col border-t ${isDark ? 'border-white/10 bg-[#0b0b0e]' : 'border-gray-200 bg-gray-50'}`}
                  >
                    <div className={`flex items-center justify-between border-b px-3 md:px-5 pt-2 shrink-0 ${isDark ? 'border-white/5 bg-[#070709]' : 'border-gray-200 bg-white'}`}>
                      <div className="flex items-center gap-3 md:gap-6 overflow-x-auto">
                        <button
                          onClick={() => setActiveTerminalTab("problems")}
                          className={`text-[10px] md:text-[11px] font-medium uppercase tracking-wider transition-colors pb-2 whitespace-nowrap ${activeTerminalTab === "problems" ? (isDark ? "text-white border-b-2 border-emerald-500" : "text-gray-900 border-b-2 border-emerald-500") : (isDark ? "text-neutral-300 hover:text-white" : "text-gray-600 hover:text-gray-900")}`}
                        >
                          Problems {([...(file?.issues ?? []), ...executionIssues].length) > 0 && <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] ${isDark ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}>{([...(file?.issues ?? []), ...executionIssues].length)}</span>}
                        </button>
                        <button
                          onClick={() => setActiveTerminalTab("output")}
                          className={`text-[10px] md:text-[11px] font-medium uppercase tracking-wider transition-colors pb-2 whitespace-nowrap ${activeTerminalTab === "output" ? (isDark ? "text-white border-b-2 border-emerald-500" : "text-gray-900 border-b-2 border-emerald-500") : (isDark ? "text-neutral-300 hover:text-white" : "text-gray-600 hover:text-gray-900")}`}
                        >
                          Output
                        </button>
                        <button
                          onClick={() => setActiveTerminalTab("debug")}
                          className={`text-[10px] md:text-[11px] font-medium uppercase tracking-wider transition-colors pb-2 whitespace-nowrap ${activeTerminalTab === "debug" ? (isDark ? "text-white border-b-2 border-emerald-500" : "text-gray-900 border-b-2 border-emerald-500") : (isDark ? "text-neutral-300 hover:text-white" : "text-gray-600 hover:text-gray-900")}`}
                        >
                          Debug Console
                        </button>
                        <button
                          onClick={() => setActiveTerminalTab("terminal")}
                          className={`text-[10px] md:text-[11px] font-medium uppercase tracking-wider transition-colors pb-2 whitespace-nowrap ${activeTerminalTab === "terminal" ? (isDark ? "text-white border-b-2 border-emerald-500" : "text-gray-900 border-b-2 border-emerald-500") : (isDark ? "text-neutral-300 hover:text-white" : "text-gray-600 hover:text-gray-900")}`}
                        >
                          Terminal
                        </button>
                      </div>
                      <div className="flex items-center gap-2 md:gap-3 pb-2 shrink-0">
                        <span className={`text-[9px] md:text-[10px] font-mono ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Status: <span className={isDark ? 'text-white' : 'text-gray-900'}>{executionStatus}</span></span>
                        <button
                          onClick={() => togglePanel('ide-terminal')}
                          className="md:hidden p-1 rounded hover:bg-white/10"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 flex overflow-hidden">
                      {activeTerminalTab === "output" && (
                        <>
                          <div className={`hidden md:flex w-1/4 border-r p-4 flex-col ${isDark ? 'border-white/5 bg-[#070709]/50' : 'border-gray-200 bg-gray-100'}`}>
                            <label className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>Standard Input (stdin)</label>
                            <textarea
                              value={executionInput}
                              onChange={(event) => setExecutionInput(event.target.value)}
                              placeholder="Optional arguments..."
                              className={`flex-1 w-full resize-none bg-transparent text-xs font-mono outline-none custom-scrollbar ${isDark ? 'text-neutral-200 placeholder:text-neutral-700' : 'text-gray-800 placeholder:text-gray-400'}`}
                            />
                          </div>
                          <div className={`flex-1 p-3 md:p-4 flex flex-col overflow-y-auto custom-scrollbar ${isDark ? 'bg-[#0b0b0e]' : 'bg-white'}`}>
                            <div className="text-[11px] md:text-[12px] font-mono leading-relaxed whitespace-pre-wrap">
                              {isExecutingCode ? (
                                <span className="text-emerald-500/70 animate-pulse">~ Running code on JWB CORE Judge0 instances...</span>
                              ) : (
                                <span className={executionIssues.length > 0 ? "text-rose-400" : (isDark ? "text-neutral-300" : "text-gray-700")}>{executionOutput}</span>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                      {activeTerminalTab === "problems" && (
                        <div className="flex-1 p-3 md:p-4 overflow-y-auto custom-scrollbar">
                          {([...(file?.issues ?? []), ...executionIssues].length) === 0 ? (
                            <div className={`text-xs mt-2 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>No problems have been detected in the workspace.</div>
                          ) : (
                            <div className="space-y-2">
                              {[...(file?.issues ?? []), ...executionIssues].map((issue, idx) => (
                                <div key={idx} className="flex items-start gap-3 py-1 text-xs">
                                  <span className={issue.severity === 'error' ? 'text-rose-400' : 'text-amber-400'}>
                                    <AlertCircle size={14} />
                                  </span>
                                  <div className={`flex-1 font-mono ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>{issue.message}</div>
                                  <div className={`font-mono shrink-0 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>Line {issue.line}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      {activeTerminalTab === "debug" && (
                        <div className={`flex-1 p-3 md:p-4 flex items-center justify-center text-xs ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
                          Debug console is not available in the current context. Start a debugging session to see output.
                        </div>
                      )}
                      {activeTerminalTab === "terminal" && (
                        <div className="flex-1 w-full h-full overflow-hidden p-1">
                          <ScanTerminal
                            lines={terminalLogs}
                            isDark={isDark}
                            isScanning={isScanning}
                            onRunScan={() => runFullScan(selectedRepo || repoInputValue)}
                            onFixIssues={handleAiFixAll}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className={`hidden md:flex w-full md:w-[320px] border-t md:border-t-0 md:border-l flex flex-col shrink-0 overflow-hidden ${isDark ? 'border-white/10 bg-[#090a0c]' : 'border-gray-200 bg-gray-50'}`}>
                {/* Tab header */}
                <div className={`flex border-b shrink-0 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <button
                    onClick={() => setIdeChatOpen(false)}
                    className={`flex-1 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${!ideChatOpen ? (isDark ? 'text-white bg-white/5 border-b-2 border-white' : 'text-gray-900 bg-gray-200 border-b-2 border-gray-400') : (isDark ? 'text-neutral-300 hover:text-white' : 'text-gray-600 hover:text-gray-900')
                      }`}
                  >
                    Issues {([...(file?.issues ?? []), ...executionIssues].length) > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[9px]">
                        {[...(file?.issues ?? []), ...executionIssues].length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setIdeChatOpen(true)}
                    className={`flex-1 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${ideChatOpen ? (isDark ? 'text-white bg-white/5 border-b-2 border-emerald-500' : 'text-gray-900 bg-gray-200 border-b-2 border-emerald-500') : (isDark ? 'text-neutral-300 hover:text-white' : 'text-gray-600 hover:text-gray-900')
                      }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    AI Chat
                  </button>
                </div>

                {/* Issues tab */}
                {!ideChatOpen && (
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                    {/* Issues list */}
                    <div className={`text-[10px] uppercase tracking-[0.28em] mb-3 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Detected Issues</div>
                    {[...(file?.issues ?? []), ...executionIssues].map((issue, idx) => (
                      <div key={`${issue.message}-${idx}`} className={`rounded-2xl border p-3 ${isDark ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-gray-100'}`}>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`text-[11px] font-bold uppercase tracking-wider ${issue.severity === 'error' ? 'text-rose-400' : 'text-amber-400'}`}>
                            {issue.severity}
                          </span>
                          <span className={`text-[10px] ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Line {issue.line}</span>
                        </div>
                        <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-200' : 'text-gray-800'}`}>{issue.message}</p>
                        <button
                          onClick={() => {
                            const target = selectedFilePath || (selectedLanguageFile && selectedLanguageFile.path) || 'unknown-file';
                            // Ask for a specific recommendation — never a full file replacement.
                            const prompt = `For the file ${target}, I have this compliance issue at line ${issue.line}: "${issue.message}". Please explain what specific change I should make at that line to resolve this issue and why it fixes the compliance problem. Do not rewrite the whole file.`;
                            setAiAutoPrompt(prompt);
                            setIdeChatOpen(true);
                            window.setTimeout(() => setAiAutoPrompt(null), 400);
                          }}
                          className="mt-2 text-[10px] text-emerald-400 hover:underline flex items-center gap-1"
                        >
                          View recommended fix →
                        </button>
                      </div>
                    ))}
                    {([...(file?.issues ?? []), ...executionIssues].length) === 0 && (
                      <div className={`rounded-2xl border p-4 text-xs ${isDark ? 'border-white/10 bg-white/5 text-neutral-200' : 'border-gray-200 bg-gray-100 text-gray-700'}`}>
                        No issues detected in this file.
                      </div>
                    )}

                    {/* Assessment impact */}
                    <div className={`rounded-2xl border p-4 mt-4 ${isDark ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-gray-100'}`}>
                      <div className={`text-[10px] uppercase tracking-wider mb-3 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Assessment Impact</div>
                      <div className="space-y-2">
                        <div className={`rounded-xl border p-3 ${isDark ? 'border-white/10 bg-black/30' : 'border-gray-200 bg-gray-200'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>FHIR Scanner</span>
                            <span className={`text-[11px] font-semibold ${executionIssues.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                              {executionIssues.length > 0 ? 'Fails' : 'Pass'}
                            </span>
                          </div>
                        </div>
                        <div className={`rounded-xl border p-3 ${isDark ? 'border-white/10 bg-black/30' : 'border-gray-200 bg-gray-200'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Compliance Review</span>
                            <span className={`text-[11px] font-semibold ${executionIssues.length > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {executionIssues.length > 0 ? 'Needs review' : 'Pass'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* AI Chat tab */}
                {ideChatOpen && (
                  <AiChatPanel
                    compact={true}
                    className="flex-1 overflow-hidden"
                    placeholder="Ask about this error or file..."
                    initialContext={`The user is looking at a ${file?.language} file at ${file?.path}. Issues in this file: ${[...(file?.issues ?? [])].map((i: any) => `Line ${i.line}: ${i.message}`).join('; ') || 'none'}. Help explain errors and suggest fixes.`}
                    workspacePath={workspacePath}
                    repoName={connectedRepo}
                    persistenceKey={`dashboard-ide-${connectedRepo || "none"}-${file?.path || "nofile"}`}
                    issues={workspaceFiles.flatMap(f => (f.issues || []).map((iss: any) => ({ file: f.path, line: iss.line || 1, message: iss.message, severity: iss.severity || 'warning' })))}
                    quickActions={[
                      { label: 'Explain errors', prompt: `Explain all the issues in my ${file?.language} file and how to fix them: ${[...(file?.issues ?? []), ...executionIssues].map((i: any) => `Line ${i.line}: ${i.message}`).join('; ')}` },
                      { label: 'HIPAA check', prompt: `Does this ${file?.language} code have any HIPAA compliance issues? Be specific about lines and field names.` },
                      { label: 'Recommend fixes', prompt: `Show me recommended fixes for all compliance errors and warnings in this code.` },
                      { label: 'FHIR compliance', prompt: `Check this file for FHIR R4 compliance issues.` },
                    ]}
                    targetFilePath={selectedFilePath}
                    onApplyCodeSuggestion={(filePath: string | undefined, content: string) => applySuggestedCode(filePath, content)}
                    autoPrompt={aiAutoPrompt}
                    lightMode={lightMode}
                  />
                )}
              </div>
            </div>
          )}

          {/* Mobile floating action buttons */}
          <div className="md:hidden fixed bottom-4 right-4 z-50 flex flex-col gap-2">
            {/* File selector button */}
            <button
              onClick={() => togglePanel('ide-files')}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${isDark ? 'bg-blue-600 hover:bg-blue-500' : 'bg-blue-600 hover:bg-blue-500'} text-white`}
            >
              <FileCode size={20} />
            </button>
            {/* Terminal button */}
            <button
              onClick={() => togglePanel('ide-terminal')}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${isDark ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-emerald-600 hover:bg-emerald-500'} text-white`}
            >
              <Terminal size={20} />
            </button>
            {/* AI Chat button */}
            <button
              onClick={() => togglePanel('ide-chat')}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${isDark ? 'bg-purple-600 hover:bg-purple-500' : 'bg-purple-600 hover:bg-purple-500'} text-white`}
            >
              <MessageSquare size={20} />
            </button>
          </div>

          {/* Mobile file selector modal */}
          {mobilePanels['ide-files'] && (
            <div className="md:hidden fixed inset-0 z-40">
              <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={() => togglePanel('ide-files')}
              />
              <div className={`absolute bottom-20 left-4 right-4 rounded-2xl shadow-2xl overflow-hidden max-h-96 ${isDark ? 'bg-[#070709] border border-white/10' : 'bg-white border border-gray-200'}`}>
                <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <div className={`text-[10px] font-bold uppercase tracking-[0.28em] mb-3 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Language Runtime</div>
                  <div className="relative">
                    <select
                      value={effectiveSelectedStack}
                      onChange={(e) => {
                        openLanguageEditor(e.target.value);
                        togglePanel('ide-files');
                      }}
                      className={`w-full text-sm font-semibold border rounded-xl px-4 py-2.5 appearance-none focus:outline-none cursor-pointer ${isDark ? 'bg-[#111111] text-white border-white/10 focus:border-white/30' : 'bg-white text-gray-900 border-gray-200 focus:border-gray-400'}`}
                    >
                      {stackOptions.map(stack => (
                        <option key={stack.name} value={stack.name}>{stack.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: isDark ? "#ffffff" : "#000000" }} />
                  </div>
                </div>
                <div className="p-4 max-h-64 overflow-y-auto custom-scrollbar">
                  <div className={`text-[10px] uppercase tracking-[0.28em] mb-3 flex items-center justify-between ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
                    <span>Files</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] ${isDark ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}>{visibleFiles.length}</span>
                  </div>
                  <div className="space-y-1">
                    {visibleFiles.map((f) => {
                      const isSelected = f.path === selectedFilePath;
                      const issueCount = f.issues?.length || 0;
                      return (
                        <button
                          key={f.path}
                          onClick={() => {
                            selectFile(f.path);
                            togglePanel('ide-files');
                          }}
                          className={`w-full text-left rounded-xl px-3 py-2.5 flex items-start gap-3 transition-all ${isSelected ? (isDark ? 'bg-white/10 text-white shadow-sm' : 'bg-gray-200 text-gray-900 shadow-sm') : (isDark ? 'text-neutral-200 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900')}`}
                          style={{
                            borderColor: issueCount > 0 ? (isDark ? 'rgba(239,68,68,0.2)' : 'rgba(239,68,68,0.15)') : undefined,
                            borderWidth: issueCount > 0 ? '1px' : undefined
                          }}
                        >
                          <div className="w-4 h-4 flex items-center justify-center shrink-0 mt-0.5 relative">
                            {renderSidebarStackIcon(f.language || f.path.split('.').pop() || 'file', 14, isDark)}
                            {issueCount > 0 && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_4px_#ef4444]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-xs font-bold truncate ${issueCount > 0 ? 'text-red-500 font-bold' : (isDark ? 'text-white' : 'text-gray-900')}`}>{f.path.split('/').pop()}</div>
                            <div className={`text-[10px] truncate ${isDark ? 'text-neutral-300' : 'text-gray-500'}`}>{f.path.split('/').slice(0, -1).join('/')}</div>
                            {issueCount > 0 && (
                              <div className="mt-1.5 space-y-0.5 border-l-2 border-red-500/40 pl-2">
                                {f.issues.map((iss: any, idx: number) => (
                                  <div key={idx} className="text-[9px] text-red-400 font-semibold leading-tight whitespace-normal break-all">
                                    Line {iss.line}: {iss.message}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          {issueCount > 0 && (
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 mt-0.5 leading-none ${f.issues.some((i: any) => i.severity === 'error') ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                              {issueCount}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mobile AI Chat modal */}
          {mobilePanels['ide-chat'] && (
            <div className="md:hidden fixed inset-0 z-40">
              <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={() => togglePanel('ide-chat')}
              />
              <div className={`absolute bottom-20 left-4 right-4 rounded-2xl shadow-2xl overflow-hidden h-96 ${isDark ? 'bg-[#070709] border border-white/10' : 'bg-white border border-gray-200'}`}>
                <div className={`flex items-center justify-between p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>AI Chat</span>
                  <button
                    onClick={() => togglePanel('ide-chat')}
                    className={`p-1 rounded ${isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'}`}
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="h-full">
                  <AiChatPanel
                    compact={true}
                    className="h-full"
                    placeholder="Ask about this error or file..."
                    initialContext={`The user is looking at a ${file?.language} file at ${file?.path}. Issues in this file: ${[...(file?.issues ?? [])].map((i: any) => `Line ${i.line}: ${i.message}`).join('; ') || 'none'}. Help explain errors and suggest fixes.`}
                    workspacePath={workspacePath}
                    repoName={connectedRepo}
                    persistenceKey={`dashboard-ide-${connectedRepo || "none"}-${file?.path || "nofile"}`}
                    issues={workspaceFiles.flatMap(f => (f.issues || []).map((iss: any) => ({ file: f.path, line: iss.line || 1, message: iss.message, severity: iss.severity || 'warning' })))}
                    quickActions={[
                      { label: 'Explain errors', prompt: `Explain all the issues in my ${file?.language} file and how to fix them: ${[...(file?.issues ?? []), ...executionIssues].map((i: any) => `Line ${i.line}: ${i.message}`).join('; ')}` },
                      { label: 'HIPAA check', prompt: `Does this ${file?.language} code have any HIPAA compliance issues? Be specific about lines and field names.` },
                      { label: 'Recommend fixes', prompt: `Show me recommended fixes for all compliance errors and warnings in this code.` },
                      { label: 'FHIR compliance', prompt: `Check this file for FHIR R4 compliance issues.` },
                    ]}
                    targetFilePath={selectedFilePath}
                    onApplyCodeSuggestion={(filePath: string | undefined, content: string) => applySuggestedCode(filePath, content)}
                    autoPrompt={aiAutoPrompt}
                    lightMode={lightMode}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ===========================================================
  // SHELL
  // ===========================================================
  return (
    <div
      className={`${isDark ? 'dashboard-monochrome' : 'dashboard-light-mode'} h-screen w-full flex overflow-hidden font-sans relative`}
      style={{
        background: isDark ? "#050505" : "#f3f4f6",
        color: isDark ? "#f5f5f5" : "#111827",
        fontFamily: '"Outfit", "Plus Jakarta Sans", "Inter", sans-serif',
        ['--font-display' as any]: '"Outfit", "Plus Jakarta Sans", "Inter", sans-serif',
        ['--font-primary' as any]: '"Outfit", "Plus Jakarta Sans", "Inter", sans-serif',
      }}
    >
      <style>{`
        .dashboard-monochrome {
          background: #050505 !important;
          color: #f5f5f5;
          font-family: "Inter Tight", "Plus Jakarta Sans", sans-serif;
        }
        .dashboard-monochrome * {
          box-sizing: border-box;
          border-color: rgba(255, 255, 255, 0.08);
        }
        /* Style light-colored text variants to dark mode compatibility */
        .dashboard-monochrome h1, 
        .dashboard-monochrome h2, 
        .dashboard-monochrome h3, 
        .dashboard-monochrome h4 {
          color: #ffffff !important;
        }
        .dashboard-monochrome .text-\[\#111111\] {
          color: #ffffff !important;
        }
        .dashboard-monochrome .text-\[\#212121\] {
          color: #ffffff !important;
        }
        .dashboard-monochrome .text-\[\#424242\] {
          color: #d4d4d4 !important;
        }
        .dashboard-monochrome .text-\[\#757575\] {
          color: #a3a3a3 !important;
        }
        .dashboard-monochrome .text-\[\#9e9e9e\] {
          color: #a3a3a3 !important;
        }
        
        /* Style light-colored backgrounds to dark theme gray */
        .dashboard-monochrome .bg-\[\#fafafa\],
        .dashboard-monochrome .bg-\[\#f5f5f5\],
        .dashboard-monochrome .bg-\[\#eeeeee\] {
          background-color: #121316 !important;
          color: #ffffff !important;
        }
        .dashboard-monochrome border-\[\#eeeeee\],
        .dashboard-monochrome border-\[\#f5f5f5\] {
          border-color: rgba(255, 255, 255, 0.08) !important;
        }

        /* Inputs, selects, and textareas */
        .dashboard-monochrome input,
        .dashboard-monochrome select,
        .dashboard-monochrome textarea {
          background-color: #121316 !important;
          color: #ffffff !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
        }
        
        /* Keep colored indicators and text classes working */
        .dashboard-monochrome .text-emerald-500, 
        .dashboard-monochrome .text-emerald-400 { color: #10b981 !important; }
        .dashboard-monochrome .bg-emerald-500\/20 { background-color: rgba(16, 185, 129, 0.2) !important; }
        .dashboard-monochrome .bg-emerald-500 { background-color: #10b981 !important; }
        
        .dashboard-monochrome .text-rose-500, 
        .dashboard-monochrome .text-rose-400 { color: #ef4444 !important; }
        .dashboard-monochrome .bg-rose-500\/20 { background-color: rgba(239, 68, 68, 0.2) !important; }
        .dashboard-monochrome .bg-rose-500 { background-color: #ef4444 !important; }

        .dashboard-monochrome .text-amber-500, 
        .dashboard-monochrome .text-amber-400 { color: #f59e0b !important; }
        .dashboard-monochrome .bg-amber-500\/20 { background-color: rgba(245, 158, 11, 0.2) !important; }
        .dashboard-monochrome .bg-amber-500 { background-color: #f59e0b !important; }

        .dashboard-monochrome .text-blue-500, 
        .dashboard-monochrome .text-blue-400 { color: #3b82f6 !important; }
        .dashboard-monochrome .bg-blue-500\/20 { background-color: rgba(59, 130, 246, 0.2) !important; }
        .dashboard-monochrome .bg-blue-500 { background-color: #3b82f6 !important; }

        .dashboard-monochrome .custom-scrollbar {
          /* Allow vertical scrolling by default; avoid forcing horizontal overflow hidden which prevents legitimate horizontal scroll areas.
             Use the dedicated .allow-horizontal-scroll class to enable horizontal scrolling where required. */
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,0.18) transparent;
        }
        .dashboard-monochrome .allow-horizontal-scroll {
          /* Scoped override to enable horizontal scrolling for tabs and other horizontal containers */
          overflow-x: auto !important;
        }
        .dashboard-monochrome .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .dashboard-monochrome .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.04);
        }
        .dashboard-monochrome .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.14);
          border-radius: 999px;
        }
        .dashboard-monochrome .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.24);
        }
        .dashboard-monochrome .bg-white {
          background-color: #1f2937 !important;
          color: #ffffff !important;
        }
        .dashboard-monochrome .text-black {
          color: #ffffff !important;
        }
        .dashboard-monochrome button.bg-white,
        .dashboard-monochrome [class*="bg-white"]:not(.bg-white\/5):not(.bg-white\/10):not(.bg-white\/20) {
          background-color: #212121 !important;
          color: #ffffff !important;
          border-color: rgba(255,255,255,0.1) !important;
        }

        /* ── LIGHT MODE OVERRIDES (COMPREHENSIVE DASHBOARD & IDE) ── */
        .dashboard-light-mode {
          background: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dashboard-light-mode * {
          box-sizing: border-box;
          border-color: rgba(0,0,0,0.08) !important;
        }
        /* All Dashboard Cards, Outer Sidebars & Inner Container Backgrounds */
        /* Primary: robust hex-substring attribute selectors (most reliable for Tailwind arbitrary bg classes) */
        .dashboard-light-mode [class*="050505"],
        .dashboard-light-mode [class*="070709"],
        .dashboard-light-mode [class*="090a0c"],
        .dashboard-light-mode [class*="0a0a0c"],
        .dashboard-light-mode [class*="0b0b0e"],
        .dashboard-light-mode .bg-neutral-950,
        .dashboard-light-mode .bg-neutral-950\/60,
        .dashboard-light-mode .bg-\[\#050505\],
        .dashboard-light-mode .bg-\[\#070709\],
        .dashboard-light-mode .bg-\[\#090a0c\],
        .dashboard-light-mode .bg-\[\#0a0a0c\],
        .dashboard-light-mode .bg-\[\#0b0b0e\],
        .dashboard-light-mode .bg-[#050505] {
          background-color: #ffffff !important;
          color: #111827 !important;
          box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05) !important;
        }
        /* All nested text inside white cards inherits dark fg (no invisibility) */
        .dashboard-light-mode [class*="050505"] > *,
        .dashboard-light-mode [class*="070709"] > *,
        .dashboard-light-mode [class*="090a0c"] > *,
        .dashboard-light-mode [class*="0a0a0c"] > *,
        .dashboard-light-mode [class*="0b0b0e"] > *,
        .dashboard-light-mode [class*="050505"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]),
        .dashboard-light-mode [class*="070709"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]),
        .dashboard-light-mode [class*="090a0c"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]),
        .dashboard-light-mode [class*="0a0a0c"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]),
        .dashboard-light-mode [class*="0b0b0e"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]) {
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode [class*="141415"],
        .dashboard-light-mode [class*="141416"],
        .dashboard-light-mode [class*="111111"],
        .dashboard-light-mode [class*="121316"],
        .dashboard-light-mode [class*="1a1a1c"],
        .dashboard-light-mode [class*="212121"],
        .dashboard-light-mode .bg-\[\#141415\],
        .dashboard-light-mode .bg-\[\#141416\],
        .dashboard-light-mode .bg-\[\#111111\],
        .dashboard-light-mode .bg-\[\#121316\],
        .dashboard-light-mode .bg-\[\#1a1a1c\],
        .dashboard-light-mode .bg-\[\#212121\] {
          background-color: #f9fafb !important;
          color: #111827 !important;
        }
        /* All nested text inside light-gray cards inherits dark fg */
        .dashboard-light-mode [class*="141415"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="141416"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="111111"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="121316"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="1a1a1c"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="212121"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black) {
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode .bg-neutral-900,
        .dashboard-light-mode .bg-neutral-900\/50 {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-neutral-800,
        .dashboard-light-mode .bg-neutral-800\/30,
        .dashboard-light-mode .bg-neutral-800\/50 {
          background-color: #e5e7eb !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-neutral-700,
        .dashboard-light-mode .bg-neutral-700\/20,
        .dashboard-light-mode .bg-neutral-700\/50 {
          background-color: #d1d5db !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-black {
          background-color: #111827 !important;
          color: #ffffff !important;
        }
        .dashboard-light-mode .bg-black\/10 {
          background-color: rgba(0,0,0,0.06) !important;
        }
        .dashboard-light-mode .bg-black\/30 {
          background-color: rgba(0,0,0,0.08) !important;
        }
        .dashboard-light-mode .bg-white\/5,
        .dashboard-light-mode .bg-white\/\[0\.04\] {
          background-color: rgba(0,0,0,0.03) !important;
        }
        .dashboard-light-mode .bg-white\/10 {
          background-color: rgba(0,0,0,0.06) !important;
        }
        .dashboard-light-mode .bg-white\/20,
        .dashboard-light-mode .hover\:bg-white\/20:hover {
          background-color: rgba(0,0,0,0.1) !important;
        }
        /* Buttons in Light Mode */
        .dashboard-light-mode button.bg-white\/5,
        .dashboard-light-mode button.bg-white\/10,
        .dashboard-light-mode .border-white\/10 {
          border-color: rgba(0, 0, 0, 0.12) !important;
          color: #111827 !important;
        }
        /* Primary action buttons - proper light mode styling (solid fill, white text) */
        .dashboard-light-mode .bg-\[\#1a56db\] {
          background-color: #111827 !important;
          color: #ffffff !important;
          box-shadow: 0 1px 2px 0 rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode .bg-\[\#1a56db\]:hover {
          background-color: #030712 !important;
          color: #ffffff !important;
        }
        /* Ensure solid dark filled buttons keep white text in light mode (contrast) */
        .dashboard-light-mode .bg-\[\#1a56db\] *,
        .dashboard-light-mode .bg-neutral-800 *,
        .dashboard-light-mode button.bg-neutral-800,
        .dashboard-light-mode button.bg-neutral-900,
        .dashboard-light-mode button.bg-black {
          color: #ffffff !important;
        }
        .dashboard-light-mode .bg-neutral-800:hover,
        .dashboard-light-mode button.bg-neutral-800:hover {
          background-color: #111827 !important;
        }
        /* Hover states for icon/button cards bg-[#141415] */
        .dashboard-light-mode .hover\:bg-\[\#1a1a1c\]:hover {
          background-color: #e5e7eb !important;
          color: #111827 !important;
        }
        /* Accent colored badges/text (rose, amber, violet, blue) keep contrast */
        .dashboard-light-mode .text-rose-300 { color: #e11d48 !important; }
        .dashboard-light-mode .text-violet-300 { color: #7c3aed !important; }
        .dashboard-light-mode .text-amber-300 { color: #d97706 !important; }
        .dashboard-light-mode .text-emerald-300 { color: #059669 !important; }
        .dashboard-light-mode .text-blue-300 { color: #2563eb !important; }
        /* Full colored-text spectrum - prevent .text-white override / wildcard cascade from stripping color identity */
        .dashboard-light-mode .text-emerald-400 { color: #059669 !important; }
        .dashboard-light-mode .text-emerald-500 { color: #047857 !important; }
        .dashboard-light-mode .text-emerald-700 { color: #065f46 !important; }
        .dashboard-light-mode .text-emerald-500\/70 { color: rgba(5,150,105,0.7) !important; }
        .dashboard-light-mode .text-rose-400 { color: #e11d48 !important; }
        .dashboard-light-mode .text-rose-500 { color: #dc2626 !important; }
        .dashboard-light-mode .text-rose-700 { color: #9f1239 !important; }
        .dashboard-light-mode .text-amber-400 { color: #d97706 !important; }
        .dashboard-light-mode .text-amber-500 { color: #d97706 !important; }
        .dashboard-light-mode .text-amber-700 { color: #92400e !important; }
        .dashboard-light-mode .text-blue-400 { color: #2563eb !important; }
        .dashboard-light-mode .text-blue-500 { color: #2563eb !important; }
        .dashboard-light-mode .text-blue-600 { color: #1d4ed8 !important; }
        .dashboard-light-mode .text-blue-700 { color: #1e40af !important; }
        .dashboard-light-mode .text-violet-400 { color: #7c3aed !important; }
        .dashboard-light-mode .text-violet-500 { color: #6d28d9 !important; }
        .dashboard-light-mode .text-violet-700 { color: #5b21b6 !important; }
        /* Colored action buttons (blue/emerald/rose/violet/amber/indigo) MUST keep white text in light mode (contrast + identity) */
        .dashboard-light-mode [class*="bg-blue-600"][class*="text-white"],
        .dashboard-light-mode [class*="bg-blue-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-emerald-600"][class*="text-white"],
        .dashboard-light-mode [class*="bg-emerald-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-rose-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-violet-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-amber-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-indigo-600"][class*="text-white"] {
          color: #ffffff !important;
        }
        .dashboard-light-mode [class*="bg-blue-600"] > *,
        .dashboard-light-mode [class*="bg-emerald-600"] > *,
        .dashboard-light-mode [class*="bg-emerald-500"] > *,
        .dashboard-light-mode [class*="bg-rose-500"] > * {
          color: #ffffff !important;
        }
        /* Button hover states consistent with their solid counterparts */
        .dashboard-light-mode .hover\:bg-blue-500:hover { background-color: #1d4ed8 !important; }
        .dashboard-light-mode .hover\:bg-emerald-500:hover { background-color: #059669 !important; }
        .dashboard-light-mode .hover\:bg-rose-500\/20:hover { background-color: rgba(225,29,72,0.2) !important; }
        /* IDE tab indicator: solid border-white (e.g. Issues tab active underline) → dark border on light bg */
        .dashboard-light-mode .border-white { border-color: #111827 !important; }
        /* Accent borders - must override wildcard * border-color override to preserve color identity */
        .dashboard-light-mode .border-emerald-500 { border-color: rgb(16,185,129) !important; }
        .dashboard-light-mode .border-emerald-500\/20 { border-color: rgba(16,185,129,0.2) !important; }
        .dashboard-light-mode .border-emerald-500\/30 { border-color: rgba(16,185,129,0.3) !important; }
        .dashboard-light-mode .border-emerald-500\/40 { border-color: rgba(16,185,129,0.4) !important; }
        .dashboard-light-mode .border-rose-500 { border-color: rgb(239,68,68) !important; }
        .dashboard-light-mode .border-rose-500\/20 { border-color: rgba(239,68,68,0.2) !important; }
        .dashboard-light-mode .border-rose-500\/30 { border-color: rgba(239,68,68,0.3) !important; }
        .dashboard-light-mode .border-amber-500 { border-color: rgb(245,158,11) !important; }
        .dashboard-light-mode .border-amber-500\/20 { border-color: rgba(245,158,11,0.2) !important; }
        .dashboard-light-mode .border-amber-500\/30 { border-color: rgba(245,158,11,0.3) !important; }
        .dashboard-light-mode .border-blue-500 { border-color: rgb(59,130,246) !important; }
        .dashboard-light-mode .border-blue-500\/20 { border-color: rgba(59,130,246,0.2) !important; }
        .dashboard-light-mode .focus\:border-blue-500:focus { border-color: rgb(59,130,246) !important; }
        .dashboard-light-mode .border-violet-500 { border-color: rgb(139,92,246) !important; }
        .dashboard-light-mode .border-violet-500\/20 { border-color: rgba(139,92,246,0.2) !important; }
        /* Placeholder text light mode */
        .dashboard-light-mode .placeholder\:text-neutral-200::placeholder,
        .dashboard-light-mode .placeholder\:text-neutral-500::placeholder {
          color: #9ca3af !important;
        }
        .dashboard-light-mode .focus\:border-white\/30:focus {
          border-color: #111827 !important;
        }
        /* Text Hierarchy */
        .dashboard-light-mode .text-white {
          color: #111827 !important;
        }
        .dashboard-light-mode .text-white\/70,
        .dashboard-light-mode .text-white\/75,
        .dashboard-light-mode .text-white\/80 {
          color: #374151 !important;
        }
        .dashboard-light-mode .text-neutral-200,
        .dashboard-light-mode .text-neutral-300 {
          color: #374151 !important;
        }
        .dashboard-light-mode .text-neutral-400 {
          color: #6b7280 !important;
        }
        .dashboard-light-mode .text-neutral-500 {
          color: #9ca3af !important;
        }
        .dashboard-light-mode h1,
        .dashboard-light-mode h2,
        .dashboard-light-mode h3,
        .dashboard-light-mode h4,
        .dashboard-light-mode h5,
        .dashboard-light-mode h6 {
          color: #111827 !important;
        }
        /* Border Overrides */
        .dashboard-light-mode .border-white\/5,
        .dashboard-light-mode .border-white\/10,
        .dashboard-light-mode .border-white\/20,
        .dashboard-light-mode .border-white\/\[0\.07\],
        .dashboard-light-mode .border-white\/\[0\.08\] {
          border-color: rgba(0,0,0,0.08) !important;
        }
        /* Form Inputs & Controls */
        .dashboard-light-mode input,
        .dashboard-light-mode select,
        .dashboard-light-mode textarea {
          background-color: #ffffff !important;
          color: #111827 !important;
          border: 1px solid rgba(0,0,0,0.12) !important;
        }
        /* Custom scrollbars */
        .dashboard-light-mode .custom-scrollbar {
          scrollbar-color: rgba(0,0,0,0.18) transparent;
        }
        .dashboard-light-mode .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0,0,0,0.14);
        }
        /* Action Buttons with White Text */
        .btn-action-dark {
          background-color: #374151 !important;
          color: #ffffff !important;
        }
        .btn-action-dark:hover {
          background-color: #1f2937 !important;
          color: #ffffff !important;
        }
        /* AI chat panel light mode overrides */
        .dashboard-light-mode .ai-chat-theme-container {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container .text-white,
        .dashboard-light-mode .ai-chat-theme-container .text-white\/70,
        .dashboard-light-mode .ai-chat-theme-container .text-white\/80 {
          color: #374151 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container select {
          background-color: #f9fafb !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container .bg-neutral-900,
        .dashboard-light-mode .ai-chat-theme-container .bg-neutral-900\/50,
        .dashboard-light-mode .ai-chat-theme-container .bg-neutral-950 {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container .bg-neutral-800\/30 {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container textarea {
          color: #111827 !important;
          background-color: transparent !important;
        }
        /* Green/emerald action and send buttons pure white text */
        .dashboard-light-mode .ai-chat-theme-container .bg-emerald-600,
        .dashboard-light-mode .ai-chat-theme-container .bg-emerald-600 *,
        .dashboard-light-mode .ai-chat-theme-container button.bg-neutral-700,
        .dashboard-light-mode .ai-chat-theme-container button.bg-neutral-700 * {
          color: #ffffff !important;
        }
        /* Header glass navbar & repo selector */
        .dashboard-light-mode .glass-header {
          background: rgba(255,255,255,0.85) !important;
          border-bottom: 1px solid rgba(0,0,0,0.07) !important;
        }
        .dashboard-light-mode .repo-selector {
          background: #ffffff !important;
          border-color: rgba(0,0,0,0.12) !important;
          color: #111827 !important;
        }
        /* Inbox, Releases & Knowledge pages light mode overrides */
        .dashboard-light-mode .theme-card,
        .dashboard-light-mode .theme-bg {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .theme-sidebar {
          background-color: #f9fafb !important;
          border-color: rgba(0,0,0,0.08) !important;
        }
        .dashboard-light-mode .theme-logo {
          filter: invert(1) brightness(0.2);
        }
        /* Additional missing light mode overrides */
        .dashboard-light-mode .text-\[\#bdbdbd\] {
          color: #6b7280 !important;
        }
        .dashboard-light-mode .text-\[\#f5f5f5\] {
          color: #111827 !important;
        }
        .dashboard-light-mode .border-\[\#262a2e\] {
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode .bg-\[\#1a1a1a\] {
          background-color: #e5e7eb !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .hover\:bg-\[\#1a1a1a\]:hover {
          background-color: #e5e7eb !important;
        }
        .dashboard-light-mode .hover\:text-\[\#f5f5f5\]:hover {
          color: #111827 !important;
        }
        .dashboard-light-mode .hover\:text-white:hover {
          color: #111827 !important;
        }
        .dashboard-light-mode .hover\:bg-white\/5:hover {
          background-color: rgba(0,0,0,0.06) !important;
        }
        .dashboard-light-mode .hover\:bg-white\/10:hover {
          background-color: rgba(0,0,0,0.08) !important;
        }
        /* Tooltip light mode */
        .dashboard-light-mode .bg-\[\#111111\] {
          background-color: #1f2937 !important;
        }
        .dashboard-light-mode .tooltip-arrow-border {
          border-right-color: #1f2937 !important;
        }
        /* Active indicator dot light mode */
        .dashboard-light-mode .active-dot {
          background-color: #111827 !important;
          border-color: rgba(255,255,255,0.6) !important;
        }
        /* Issue badge border override */
        .dashboard-light-mode .border-neutral-900 {
          border-color: rgba(0,0,0,0.15) !important;
        }
        /* DropdownMenu hover overrides for dark base classes that use light hover */
        .dashboard-light-mode .hover\:bg-\[\#f5f5f5\]:hover {
          background-color: #f3f4f6 !important;
        }
        .dashboard-light-mode .hover\:text-\[\#0f0f10\]:hover {
          color: #111827 !important;
        }
        .dashboard-light-mode .data-\[highlighted\]\:bg-\[\#f5f5f5\][data-highlighted] {
          background-color: #f3f4f6 !important;
        }
        .dashboard-light-mode .data-\[highlighted\]\:text-\[\#0f0f10\][data-highlighted] {
          color: #111827 !important;
        }
        /* Tech Stack Icons - keep original brand colors in light mode */
        .dashboard-light-mode .text-slate-900 {
          color: #111827 !important;
        }
        /* Dropdown menus & selects */
        .dashboard-light-mode .bg-\[\#141416\] {
          background-color: #ffffff !important;
          border-color: rgba(0,0,0,0.12) !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-\[\#141416\] * {
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-\[\#111111\] {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-\[\#111111\] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]) {
          color: #111827 !important;
        }
        .dashboard-light-mode .tooltip-arrow-border {
          border-right-color: #ffffff !important;
        }
        .dashboard-light-mode .bg-\[\#111111\].text-\[\#f5f5f5\] {
          color: #111827 !important;
        }
        .dashboard-light-mode select.bg-\[\#111111\],
        .dashboard-light-mode select.bg-\[\#141416\] {
          background-color: #ffffff !important;
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode select.bg-\[\#111111\] option,
        .dashboard-light-mode select.bg-\[\#141416\] option {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        /* Action Modal */
        .dashboard-light-mode .bg-\[\#141415\] {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-\[\#141415\] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]) {
          color: #111827 !important;
        }
        /* Chevron icons in repo selector */
        .dashboard-light-mode .text-white\/80,
        .dashboard-light-mode .text-white\/70,
        .dashboard-light-mode .text-white\/60 {
          color: rgba(17,24,39,0.8) !important;
        }
        /* Action modal inputs and selects */
        .dashboard-light-mode .bg-white\/5,
        .dashboard-light-mode .bg-white\/10,
        .dashboard-light-mode .bg-white\/20 {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .border-white\/10,
        .dashboard-light-mode .border-white\/20 {
          border-color: rgba(0,0,0,0.1) !important;
        }
        .dashboard-light-mode .placeholder\:text-neutral-200::placeholder {
          color: rgba(17,24,39,0.5) !important;
        }
        /* Cancel / hover buttons on white bg */
        .dashboard-light-mode button.bg-white\/5,
        .dashboard-light-mode button.bg-white\/10,
        .dashboard-light-mode button:is(.hover\:bg-white\/10, .hover\:bg-white\/20) {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
          border-color: rgba(0,0,0,0.1) !important;
        }
        .dashboard-light-mode button.bg-white\/5:hover,
        .dashboard-light-mode button.bg-white\/10:hover {
          background-color: #e5e7eb !important;
        }
        .dashboard-light-mode .active-dot {
          background-color: #111827 !important;
          border-color: rgba(255,255,255,0.9) !important;
        }
        /* Settings page inputs & panels with unique hex */
        .dashboard-light-mode [class*="111113"],
        .dashboard-light-mode .bg-\[\#111113\] {
          background-color: #ffffff !important;
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode [class*="111113"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]) {
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        /* Primary button hover consistent with light-mode dark swap */
        .dashboard-light-mode .hover\:bg-\[\#1546b5\]:hover {
          background-color: #030712 !important;
          color: #ffffff !important;
        }
        /* Dark-mode toast notification (bg-white text-black in source) */
        .dashboard-monochrome .bg-white.text-black,
        .dashboard-monochrome [class*="bg-white"][class*="text-black"] {
          background-color: #1f2937 !important;
          color: #ffffff !important;
        }
        /* Header glass navbar text and icon fixes */
        .dashboard-light-mode .text-\[\#f5f5f5\] {
          color: #111827 !important;
        }
        .dashboard-light-mode button:not(.bg-\[\#1a56db\]):not(.bg-neutral-800):not(.bg-neutral-900):not(.bg-black):not(.bg-rose-500):not(.bg-\[\#1a1a1a\]):not(.bg-\[\#212121\]):not(.bg-\[\#111111\]).text-white:not(.bg-\[\#141416\]) {
          color: #111827 !important;
        }
      `}</style>
      <div className="absolute inset-0 z-0 pointer-events-none opacity-40 dark:opacity-10 mix-blend-overlay" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #ffffff 0%, transparent 60%)' }}></div>

      {/* ── MOBILE SIDEBAR BACKDROP ── */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90] md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* ── REDESIGNED UNIFIED COLLAPSIBLE SIDEBAR ── */}
      <div
        className={`flex flex-col flex-shrink-0 z-[100] transition-all duration-300 md:relative absolute inset-y-0 left-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} ${sidebarCollapsed ? 'w-20' : 'w-64'} theme-sidebar`}
        style={{
          background: isDark ? "rgba(7, 7, 9, 0.75)" : "rgba(255, 255, 255, 0.85)",
          backdropFilter: "blur(20px)",
          borderRight: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.08)",
          boxShadow: isDark ? "4px 0 24px rgba(0, 0, 0, 0.25)" : "4px 0 24px rgba(0, 0, 0, 0.03)"
        }}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between shrink-0 px-4 border-b transition-all duration-300" style={{ borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)" }}>
          <div className={`flex items-center transition-all duration-300 overflow-hidden ${sidebarCollapsed ? 'w-0 opacity-0 pointer-events-none' : 'w-auto opacity-100'}`}>
            <button
              onClick={() => setActiveTab("overview")}
              className="flex items-center gap-2 hover:opacity-90 transition-opacity bg-transparent whitespace-nowrap"
            >
              <img src="/logo.svg" alt="JWB Core" className="w-7 h-7 object-contain drop-shadow-md bg-transparent" />
              <span className="text-sm font-black tracking-tight ml-1" style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.02em", color: isDark ? "#ffffff" : "#111827" }}>
                JWB CORE
              </span>
              <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)", color: isDark ? "#d1d5db" : "#6b7280" }}>v1.0</span>
            </button>
          </div>

          <div className={`animated-hamburger-wrapper transition-all duration-300 ${sidebarCollapsed ? 'w-full flex justify-center' : ''} ${isDark ? 'text-white hover:text-white' : 'text-gray-700 hover:text-black'}`}>
            <input
              type="checkbox"
              id="sidebar-checkbox"
              checked={!sidebarCollapsed}
              onChange={() => setSidebarCollapsed(!sidebarCollapsed)}
            />
            <label htmlFor="sidebar-checkbox" className="toggle" title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}>
              <div className="bar bar--top" />
              <div className="bar bar--middle" />
              <div className="bar bar--bottom" />
            </label>
          </div>
        </div>

        {/* Scrollable Navigation Sections */}
        <div className="flex-1 overflow-y-auto py-5 px-3 flex flex-col gap-6 no-scrollbar">
          {/* Main Navigation Groups (GENERAL, BUILD, RESOURCES) */}
          {([
            {
              group: "GENERAL",
              items: [
                { label: "Overview", icon: LayoutDashboard, tab: "overview" },
                { label: "Inbox", icon: Inbox, tab: "inbox", badge: unreadInboxCount },
                { label: "Releases", icon: Rocket, tab: "releases" },
                { label: "History", icon: History, tab: "history" },
              ]
            },
            {
              group: "BUILD",
              items: [
                { label: "Tasks", icon: CheckSquare, tab: "new-task", tag: "BETA" },
                { label: "Engines", icon: Cpu, tab: "engines", tag: "NEW" },
              ]
            },
            {
              group: "RESOURCES",
              items: [
                { label: "Library", icon: Library, tab: "library" },
                { label: "Knowledge", icon: BookOpen, tab: "knowledge" },
              ]
            },
          ] as { group: string; items: NavItem[] }[]).map((section) => (
            <div key={section.group} className="flex flex-col gap-1">
              {!sidebarCollapsed ? (
                <h6 className="text-[9px] font-black tracking-[0.18em] uppercase mb-2 px-3" style={{ color: isDark ? "#bdbdbd" : "#9ca3af" }}>{section.group}</h6>
              ) : (
                <div className="w-6 h-[1px] mx-auto my-1" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" }} />
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = item.tab && (activeTab === item.tab || (item.tab === "engines" && activeTab === "engine-detail"));
                  return (
                    <div
                      key={item.label}
                      className="relative group"
                      onMouseEnter={() => setHoveredNavItem(item.tab)}
                      onMouseLeave={() => setHoveredNavItem(null)}
                    >
                      <button
                        onClick={() => {
                          if (item.tab) {
                            setActiveTab(item.tab);
                            setIsMobileMenuOpen(false);
                          }
                        }}
                        className={`w-full flex items-center rounded-xl text-xs font-semibold transition-all relative ${sidebarCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2"
                          }`}
                        style={{
                          backgroundColor: isActive
                            ? (isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)")
                            : "transparent",
                          color: isActive
                            ? (isDark ? "#ffffff" : "#111827")
                            : (isDark ? "#d1d5db" : "#6b7280"),
                        }}
                        onMouseEnter={(e) => {
                          if (!isActive) {
                            (e.currentTarget as HTMLButtonElement).style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
                            (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#ffffff" : "#111827";
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isActive) {
                            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                            (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#d1d5db" : "#6b7280";
                          }
                        }}
                      >
                        {isActive && (
                          <span
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full"
                            style={{ background: isDark ? '#ffffff' : '#111827', opacity: 0.8 }}
                          />
                        )}
                        <item.icon size={16} style={{ color: isActive ? (isDark ? "#ffffff" : "#111827") : (isDark ? "#d1d5db" : "#6b7280") }} />

                        {!sidebarCollapsed && (
                          <>
                            <span className="flex-1 text-left">{item.label}</span>
                            {item.badge && item.badge > 0 && (
                              <span className="text-[9px] font-black min-w-4 h-4 px-1 rounded-full flex items-center justify-center border" style={{ backgroundColor: isDark ? "rgba(244,63,94,0.2)" : "rgba(244,63,94,0.1)", color: isDark ? "#fda4af" : "#e11d48", borderColor: isDark ? "rgba(244,63,94,0.3)" : "rgba(244,63,94,0.2)" }}>
                                {item.badge}
                              </span>
                            )}
                            {item.tag && (
                              <span className="text-[8px] font-black px-1 py-0.5 rounded uppercase tracking-wider" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)", color: isDark ? "#d1d5db" : "#6b7280" }}>
                                {item.tag}
                              </span>
                            )}
                          </>
                        )}
                      </button>

                      {/* Tooltip in Collapsed State */}
                      {sidebarCollapsed && hoveredNavItem === item.tab && (
                        <div
                          className="absolute left-16 top-1/2 -translate-y-1/2 z-50 pointer-events-none"
                          style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}
                        >
                          <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5" style={{ color: "#ffffff", backgroundColor: isDark ? "#111111" : "#111827", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)", borderWidth: 1 }}>
                            {item.label}
                            {item.badge && item.badge > 0 && (
                              <span className="px-1 py-0.5 rounded text-[9px]" style={{ backgroundColor: isDark ? "rgba(244,63,94,0.3)" : "rgba(244,63,94,0.2)", color: isDark ? "#fecdd3" : "#fecaca" }}>
                                {item.badge}
                              </span>
                            )}
                            <div className="tooltip-arrow-border absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: isDark ? "#111111" : "#111827" }} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Languages Section */}
          <div className="flex flex-col gap-1">
            {!sidebarCollapsed ? (
              <h6 className="text-[9px] font-black tracking-[0.18em] uppercase mb-2 px-3" style={{ color: isDark ? "#bdbdbd" : "#9ca3af" }}>LANGUAGES</h6>
            ) : (
              <div className="w-6 h-[1px] mx-auto my-1" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" }} />
            )}
            <div className="space-y-1">
              {((activeRepoTechStacks.length > 0 ? activeRepoTechStacks : TECH_STACKS.map(s => s.name)).map(getTechStackConfig)).map((stack, i) => {
                const issuesCount = getStackIssuesCount(stack.name);
                const isActive = selectedStack === stack.name && activeTab === "ide";
                return (
                  <div
                    key={stack.name}
                    className="relative group"
                    onMouseEnter={() => setHoveredStack(i)}
                    onMouseLeave={() => setHoveredStack(null)}
                  >
                    <button
                      onClick={() => openLanguageEditor(stack.name)}
                      className={`w-full flex items-center rounded-xl text-xs font-semibold transition-all relative ${sidebarCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2"
                        }`}
                      style={{
                        backgroundColor: isActive
                          ? (isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)")
                          : "transparent",
                        color: isActive
                          ? (isDark ? "#ffffff" : "#111827")
                          : (isDark ? "#d1d5db" : "#6b7280"),
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
                          (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#ffffff" : "#111827";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                          (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#d1d5db" : "#6b7280";
                        }
                      }}
                    >
                      {isActive && (
                        <span
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full"
                          style={{ background: isDark ? '#ffffff' : '#111827', opacity: 0.8 }}
                        />
                      )}

                      <div className="flex items-center justify-center w-4 h-4 dashboard-icon-wrapper relative">
                        {renderSidebarStackIcon(stack.name, 16, isDark)}
                        {issuesCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 border border-black shadow-[0_0_4px_#ef4444] animate-pulse animate-duration-1000" />
                        )}
                      </div>

                      {!sidebarCollapsed && (
                        <>
                          <span className={`flex-1 text-left ${issuesCount > 0 ? 'text-rose-400 font-bold' : ''}`}>{stack.label}</span>
                          {issuesCount > 0 && (
                            <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center border shadow-sm leading-none animate-pulse" style={{ borderColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.8)" }}>
                              {issuesCount}
                            </span>
                          )}
                        </>
                      )}

                      {/* Collapsed Absolute Badge */}
                      {sidebarCollapsed && issuesCount > 0 && (
                        <span className="absolute top-1 right-1 z-30 min-w-[12px] h-3 px-0.5 rounded-full bg-rose-500 text-white text-[8px] font-black flex items-center justify-center border border-white/30 shadow-sm leading-none animate-pulse">
                          {issuesCount}
                        </span>
                      )}
                    </button>

                    {/* Tooltip in Collapsed State */}
                    {sidebarCollapsed && hoveredStack === i && (
                      <div
                        className="absolute left-16 top-1/2 -translate-y-1/2 z-50 pointer-events-none"
                        style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}
                      >
                        <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5" style={{ color: "#ffffff", backgroundColor: isDark ? "#111111" : "#111827", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)", borderWidth: 1 }}>
                          {stack.label}
                          {issuesCount > 0 && (
                            <span className="px-1 py-0.5 rounded text-white text-[9px]" style={{ backgroundColor: "#f43f5e" }}>
                              {issuesCount} issues
                            </span>
                          )}
                          <div className="tooltip-arrow-border absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: isDark ? "#111111" : "#111827" }} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer actions: Settings and User avatar */}
        <div className="p-3 border-t flex flex-col gap-2" style={{ borderColor: isDark ? "rgba(238,238,238,0.1)" : "rgba(0,0,0,0.08)" }}>
          {/* Settings */}
          <div
            className="relative group"
            onMouseEnter={() => setHoveredNavItem("settings")}
            onMouseLeave={() => setHoveredNavItem(null)}
          >
            <button
              onClick={() => { setActiveTab("settings"); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center rounded-xl text-xs font-semibold transition-all relative ${sidebarCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2"
                }`}
              style={{
                backgroundColor: activeTab === "settings"
                  ? (isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)")
                  : "transparent",
                color: activeTab === "settings"
                  ? (isDark ? "#ffffff" : "#111827")
                  : (isDark ? "#d1d5db" : "#6b7280"),
              }}
              onMouseEnter={(e) => {
                if (activeTab !== "settings") {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
                  (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#ffffff" : "#111827";
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== "settings") {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#d1d5db" : "#6b7280";
                }
              }}
            >
              {activeTab === "settings" && (
                <span
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full"
                  style={{ background: isDark ? '#ffffff' : '#111827', opacity: 0.8 }}
                />
              )}
              <Settings size={16} style={{ color: activeTab === "settings" ? (isDark ? "#ffffff" : "#000000") : (isDark ? "#9ca3af" : "#6b7280") }} />
              {!sidebarCollapsed && <span>Settings</span>}
            </button>

            {/* Settings Tooltip */}
            {sidebarCollapsed && hoveredNavItem === "settings" && (
              <div
                className="absolute left-16 top-1/2 -translate-y-1/2 z-50 pointer-events-none"
                style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}
              >
                <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap" style={{ color: "#ffffff", backgroundColor: isDark ? "#111111" : "#111827", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)", borderWidth: 1 }}>
                  Settings
                  <div className="tooltip-arrow-border absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: isDark ? "#111111" : "#111827" }} />
                </div>
              </div>
            )}
          </div>

          {/* User Account / Avatar */}
          <div className="pt-2 border-t" style={{ borderColor: isDark ? "rgba(238,238,238,0.1)" : "rgba(0,0,0,0.08)" }}>
            {!sidebarCollapsed ? (
              <div className="flex items-center gap-3 px-2 py-1.5 rounded-xl border" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" }}>
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover border shrink-0" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
                ) : (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                    style={{ background: "linear-gradient(135deg, #1a56db, #3b82f6)", boxShadow: "0 2px 10px rgba(26,86,219,0.3)", color: "#ffffff" }}
                  >
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'B'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate" style={{ color: isDark ? "#ffffff" : "#111827" }}>{user?.name || "Benjamin"}</p>
                  <p className="text-[10px] truncate" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>{user?.email || "ben@jwbcore.com"}</p>
                </div>
              </div>
            ) : (
              <div
                className="relative group flex justify-center py-1"
                onMouseEnter={() => setHoveredNavItem("profile")}
                onMouseLeave={() => setHoveredNavItem(null)}
              >
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover border shrink-0" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
                ) : (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                    style={{ background: "linear-gradient(135deg, #1a56db, #3b82f6)", boxShadow: "0 2px 10px rgba(26,86,219,0.3)", color: "#ffffff" }}
                  >
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'B'}
                  </div>
                )}

                {/* Profile Tooltip */}
                {hoveredNavItem === "profile" && (
                  <div
                    className="absolute left-16 top-1/2 -translate-y-1/2 z-50 pointer-events-none"
                    style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}
                  >
                    <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex flex-col items-start" style={{ color: "#ffffff", backgroundColor: isDark ? "#111111" : "#111827", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)", borderWidth: 1 }}>
                      <span className="font-semibold">{user?.name || "Benjamin"}</span>
                      <span className="text-[10px] font-normal" style={{ color: isDark ? "#9ca3af" : "#d1d5db" }}>{user?.email || "ben@jwbcore.com"}</span>
                      <div className="tooltip-arrow-border absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: isDark ? "#111111" : "#111827" }} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className={`flex-1 flex flex-col min-w-0 relative overflow-hidden ${!connectedRepo ? (isDark ? 'bg-black' : 'bg-[#f3f4f6]') : (isDark ? 'bg-[#070709]' : 'bg-[#f3f4f6]')}`}>
        {/* Top Bar */}
        <div className="h-14 flex items-center justify-between px-4 md:px-6 shrink-0 z-[60] sticky top-0 relative bg-transparent glass-header">
          <div className="absolute inset-0 z-[-1]">
            <GlassSurface
              width="100%"
              height={56}
              borderRadius={0}
              blur={1}
              distortionScale={0}
              backgroundOpacity={isDark ? 0.05 : 0.1}
              className={`border-b ${isDark ? 'border-white/10' : 'border-gray-200/50'}`}
            />
          </div>
          <div className="relative z-10 w-full flex items-center justify-between">
            <div className="flex-1 flex items-center gap-3">
              <button
                className="md:hidden w-8 h-8 rounded-xl flex items-center justify-center transition-colors"
                style={{
                  color: isDark ? "#d1d5db" : "#6b7280",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                }}
                onClick={() => setIsMobileMenuOpen(true)}
              >
                <Menu size={18} />
              </button>
            </div>

            {/* Centered Repo Selector */}
            <div className={`flex items-center gap-1.5 text-xs font-semibold relative ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
              <DropdownMenu open={repoDropdownOpen} onOpenChange={setRepoDropdownOpen}>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`repo-selector flex items-center gap-2 px-3 py-1.5 rounded-xl transition-colors border ${isDark ? 'text-[#f5f5f5] border-[#262a2e] bg-[#111111] hover:bg-[#1a1a1a]' : 'text-gray-900 border-gray-300 bg-gray-100 hover:bg-gray-200'}`}
                  >
                    {connectedRepo || selectedRepo ? (
                      <>
                        <span className="truncate max-w-[150px] text-sm font-semibold">{connectedRepo || selectedRepo}</span>
                        <span className="ml-1"><RepoSelectorCheckIcon isDark={isDark} /></span>
                      </>
                    ) : (
                      <>
                        <Github size={14} className={isDark ? 'text-neutral-200' : 'text-gray-600'} />
                        <span className={isDark ? 'text-neutral-200' : 'text-gray-600'}>Select repository</span>
                      </>
                    )}
                    <ChevronDown size={14} className="ml-1" style={{ color: isDark ? "#ffffff" : "#000000" }} />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent sideOffset={8} align="start" className={`w-72 shadow-xl rounded-2xl p-1 ${isDark ? 'bg-[#141416] border border-white/10 text-white' : 'bg-white border-gray-200 text-gray-900'}`}>
                  <DropdownMenuLabel className={`px-3 py-2 text-[10px] uppercase tracking-[0.3em] ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>Repositories</DropdownMenuLabel>
                  <DropdownMenuItem
                    className={`group px-3 py-3 rounded-xl mb-1 ${isDark ? 'hover:bg-[#f5f5f5] hover:text-[#0f0f10] data-[highlighted]:bg-[#f5f5f5] data-[highlighted]:text-[#0f0f10] text-white' : 'hover:bg-gray-100 hover:text-gray-900 data-[highlighted]:bg-gray-100 data-[highlighted]:text-gray-900 text-gray-900'}`}
                    onSelect={() => {
                      setRepoDropdownOpen(false);
                      showConnectRepositoryModal(connectedRepo || selectedRepo || "");
                    }}
                  >
                    <div className={`flex items-center justify-between gap-2 w-full transition-colors ${isDark ? 'text-white group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-900 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`}>
                      <span className={`text-sm font-medium transition-colors ${isDark ? 'text-white group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-900 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`}>{connectedRepo || selectedRepo ? 'Change repository' : 'Connect repository'}</span>
                      <Github size={14} className={`transition-colors ${isDark ? 'text-neutral-300 group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-600 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`} />
                    </div>
                  </DropdownMenuItem>

                  {(connectedRepo || selectedRepo) && (
                    <DropdownMenuItem
                      className="group px-3 py-3 rounded-xl mb-1"
                      onSelect={() => {
                        setRepoDropdownOpen(false);
                        disconnectRepository();
                      }}
                      style={{
                        color: "#6b7280",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 w-full transition-colors">
                        <span className="text-sm font-medium">Disconnect repository</span>
                        <X size={14} strokeWidth={2} />
                      </div>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuSeparator className={`my-1 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />

                  {repositoriesList.length === 0 ? (
                    <DropdownMenuItem disabled className={`px-3 py-3 rounded-xl text-center text-[11px] ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>
                      No repositories connected
                    </DropdownMenuItem>
                  ) : (
                    repositoriesList.map(repo => (
                      <DropdownMenuItem
                        key={repo}
                        className={`group px-3 py-3 rounded-xl mb-1 ${isDark ? 'hover:bg-[#f5f5f5] hover:text-[#0f0f10] data-[highlighted]:bg-[#f5f5f5] data-[highlighted]:text-[#0f0f10] text-white' : 'hover:bg-gray-100 hover:text-gray-900 data-[highlighted]:bg-gray-100 data-[highlighted]:text-gray-900 text-gray-900'}`}
                        onSelect={() => runFullScan(repo)}
                      >
                        <div className={`flex items-center justify-between gap-2 w-full transition-colors ${isDark ? 'text-white group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-900 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`}>
                          <span className={`truncate text-sm transition-colors ${isDark ? 'text-white group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-900 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`}>{repo}</span>
                          <div className="flex items-center gap-2">
                            {selectedRepo === repo && <RepoSelectorCheckIcon isDark={isDark} />}
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                removeRepository(repo);
                              }}
                              className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${isDark ? 'text-rose-300 hover:text-rose-100' : 'text-rose-600 hover:text-rose-700'}`}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex-1 flex justify-end items-center gap-2 relative z-10">
              <button
                onClick={() => updateTheme(isDark ? 'light' : 'dark')}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${isDark ? 'text-neutral-400 hover:text-white hover:bg-white/5' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? <Sun size={15} /> : <Moon size={15} />}
              </button>
              <button
                onClick={() => setActiveTab("inbox")}
                className={`animated-bell-btn w-8 h-8 rounded-xl flex items-center justify-center transition-all relative ${activeTab === "inbox" ? (isDark ? "bg-white/10 text-white" : "bg-gray-200 text-gray-900") : (isDark ? "text-neutral-400 hover:text-[#f5f5f5] hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100")
                  }`}
                title="Notifications"
              >
                <svg viewBox="0 0 448 512" className="bell-icon w-3.5 h-3.5">
                  <path
                    fill="currentColor"
                    d="M224 0c-17.7 0-32 14.3-32 32V49.9C119.5 61.4 64 124.2 64 200v33.4c0 45.4-15.5 89.5-43.8 124.9L5.3 377c-5.8 7.2-6.9 17.1-2.9 25.4S14.8 416 24 416H424c9.2 0 17.6-5.3 21.6-13.6s2.9-18.2-2.9-25.4l-14.9-18.6C399.5 322.9 384 278.8 384 233.4V200c0-75.8-55.5-138.6-128-150.1V32c0-17.7-14.3-32-32-32zm0 96h8c57.4 0 104 46.6 104 104v33.4c0 47.9 13.9 94.6 39.7 134.6H72.3C98.1 328 112 281.3 112 233.4V200c0-57.4 46.6-104 104-104h8zm64 352H224 160c0 17 6.7 33.3 18.7 45.3s28.3 18.7 45.3 18.7s33.3-6.7 45.3-18.7s18.7-28.3 18.7-45.3z"
                  />
                </svg>
                {unreadInboxCount > 0 && <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#e53935]" />}
              </button>
              <button
                onClick={() => setActiveTab("new-task")}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${activeTab === "new-task"
                  ? (isDark ? "bg-white/10 text-white" : "bg-gray-200 text-gray-900")
                  : (isDark ? "text-neutral-400 hover:text-[#f5f5f5] hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100")
                  }`}
              >
                <Search size={15} />
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors"
                style={{
                  backgroundColor: activeTab === "settings" ? (isDark ? "#212121" : "#e5e7eb") : "transparent",
                  color: activeTab === "settings" ? (isDark ? "#ffffff" : "#000000") : (isDark ? "#9ca3af" : "#6b7280")
                }}
              >
                <Settings size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* View Router */}
        <div className={`flex-1 overflow-auto ${!connectedRepo ? (isDark ? 'bg-black' : 'bg-[#f3f4f6]') : ''}`}>
          {!connectedRepo ? (
            <div key={activeTab} className="h-full w-full tab-view-transition">
              {activeTab === "settings" ? renderSettings() : renderNoConnection()}
            </div>
          ) : (
            <div key={activeTab} className="h-full w-full tab-view-transition">
              {activeTab === "overview" && renderOverview()}
              {activeTab === "engines" && renderEngines()}
              {activeTab === "engine-detail" && renderEngineDetail()}
              {activeTab === "ide" && renderCodeEditor()}
              {activeTab === "new-task" && renderNewTask()}
              {activeTab === "inbox" && renderInbox()}
              {activeTab === "releases" && renderReleases()}
              {activeTab === "library" && renderLibrary()}
              {activeTab === "knowledge" && renderKnowledge()}
              {activeTab === "library-viewer" && renderLibraryViewer()}
              {activeTab === "engine-builder" && renderEngineBuilder()}
              {activeTab === "submit-review" && renderSubmitReview()}
              {activeTab === "settings" && renderSettings()}
              {activeTab === "history" && (
                <EvaluationsHistory
                  isDark={isDark}
                  onNavigate={(page, params) => {
                    if (page === "eval-status" && params?.evaluationId) {
                      setSelectedEvalId(params.evaluationId);
                      setActiveTab("eval-status");
                    } else {
                      setActiveTab(page);
                    }
                  }}
                />
              )}
              {activeTab === "eval-status" && (
                <EvaluationStatus
                  evaluationId={selectedEvalId}
                  onNavigate={(page) => {
                    setActiveTab(page === "history" ? "history" : page);
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <div className="fixed inset-0 pointer-events-none z-[100] flex items-end justify-center pb-12 transition-opacity duration-300" style={{ opacity: toastMessage ? 1 : 0 }}>
        <div className="bg-white text-black px-6 py-3 rounded-full shadow-2xl font-bold text-sm tracking-tight flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-500" />
          {toastMessage}
        </div>
      </div>

      {/* Action Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200" style={{ backgroundColor: isDark ? "#0a0a0a" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            <div className="px-6 py-5 border-b flex items-center justify-between" style={{ backgroundColor: isDark ? "#171717" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#f3f4f6" }}>
                  <Github size={16} style={{ color: isDark ? "#ffffff" : "#000000" }} />
                </div>
                <h3 className="font-bold" style={{ color: isDark ? "#ffffff" : "#000000" }}>{modalContent.title}</h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors" style={{ color: isDark ? "#ffffff" : "#000000" }}>
                <X size={16} />
              </button>
            </div>
            <div className="p-6">
              {modalContent.customContent ? (
                typeof modalContent.customContent === 'function'
                  ? modalContent.customContent({ repoInputValue, setRepoInputValue })
                  : modalContent.customContent
              ) : (
                <>
                  {modalContent.action && (
                    <p className="text-sm mb-6 leading-relaxed" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{modalContent.action}</p>
                  )}
                  <div className="rounded-xl p-4 mb-6" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                    <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>Target Repository</div>
                    <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#000000" }}>
                      <div className="w-2 h-2 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.15)]" style={{ backgroundColor: isDark ? "#ffffff" : "#000000" }} />
                      {connectedRepo}
                    </div>
                  </div>
                </>
              )}
              <div className="flex gap-3 justify-end mt-6">
                <button onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors" style={{ color: isDark ? "#e5e7eb" : "#6b7280", backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6" }}>
                  Cancel
                </button>
                <button onClick={() => { if (modalContent.onConfirm) modalContent.onConfirm(); else setModalOpen(false); }} className="px-5 py-2 text-sm font-bold rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-2" style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}>
                  Confirm <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scan Completion Screen-Dimmed Center Certificate Overlay */}
      {showScanCompletionOverlay && completedScanData && (
        <div
          className={`fixed inset-0 z-[120] flex items-center justify-center p-4 backdrop-blur-xl animate-in fade-in duration-300 select-none ${isDark ? "bg-black/80" : "bg-slate-900/40"
            }`}
          onClick={() => setShowScanCompletionOverlay(false)}
        >
          <div
            className="relative w-full max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <AnimatedCertificateCard
              score={completedScanData.score}
              certificationLevel={completedScanData.certificationLevel}
              repoName={completedScanData.repoName}
              evaluationId={completedScanData.evaluationId}
              isDark={isDark}
              onClose={() => setShowScanCompletionOverlay(false)}
            />
          </div>
        </div>
      )}

      {/* Banter Loader Page Overlay */}
      {isScanning && (
        <BanterLoader
          isDark={isDark}
          stage={scanProgress.stage || "Analyzing repository compliance & architecture..."}
          current={scanProgress.current}
          total={scanProgress.total}
          onCancel={() => {
            if (scanAbortController) {
              try { scanAbortController.abort(); } catch {}
            }
            setIsScanning(false);
            setScanProgress({ current: 0, total: 0, stage: '' });
            setScanStartTime(null);
            setScanAbortController(null);
            showToast("Scan cancelled.");
          }}
        />
      )}
    </div>
  );
}

export default DashboardPage;