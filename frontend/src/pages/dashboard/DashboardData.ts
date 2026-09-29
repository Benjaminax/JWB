import type { BadgeLevel } from "../../components/ui";

export type FileData = {
  path: string;
  language: string;
  content: string;
  issues: Array<{ line: number; message: string; severity: "error" | "warning" }>;
};

export type ScanFileIssue = {
  path: string;
  line: number;
  message: string;
  severity: "error" | "warning";
  engine: string;
};

export const LANGUAGE_PROJECTS: Record<string, { name: string; files: FileData[] }> = {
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

export const TECH_STACKS = [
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

const REPO_TECH_STACKS: Record<string, string[]> = {
  "jwb-core": ["typescript", "python", "go", "rust"],
  "auth-service": ["go", "rust", "python"],
  "patient-portal": ["typescript", "javascript", "ruby", "php"],
  "fhir-gateway": ["java", "python", "c++", "go"],
};

export const DASHBOARD_SESSION_STORAGE_KEY = "jwb-dashboard-session-v1";

export const normalizeStackName = (value: string) => {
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

export const mapDetectedLanguageToStack = (language: string): string => {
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

export const deriveTechStacksForRepo = (repoName: string, detectedLangs: string[], files: Array<{ path: string; language?: string }> = []): string[] => {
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

export function mergeFileIssuesIntoFiles(files: FileData[], fileIssues: ScanFileIssue[] = []): FileData[] {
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

export function getStackIssueSummary(files: FileData[], stackName: string): { errors: number; warnings: number } {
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

export function certLevelFromApi(level?: string): BadgeLevel | null {
  if (!level) return null;
  const normalized = level.toLowerCase();
  if (normalized === "gold" || normalized === "silver" || normalized === "bronze" || normalized === "fail") {
    return normalized;
  }
  return null;
}