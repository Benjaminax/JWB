import React, { useEffect, useState, useMemo, useRef } from "react";
import { ChevronLeft, Copy, CheckCircle2, Clock, Loader2, AlertCircle } from "lucide-react";
import { Button, Card, ProgressBar } from "../components/ui";
import { ScanTerminal, TerminalLine } from "../components/shared/ScanTerminal";
import { api } from "../lib/api";

interface EvaluationStatusProps {
  onNavigate: (page: string, params?: any) => void;
  evaluationId?: string;
}

type DomainStatus = "complete" | "in-progress" | "pending";

interface Domain {
  name: string;
  short: string;
  score: number;
  max: number;
  status: DomainStatus;
  detail: string;
}

const DOMAIN_META: Record<string, { name: string; short: string; max: number }> = {
  D1: { name: "FHIR Interoperability", short: "FHIR", max: 10 },
  D2: { name: "WHO SMART Guidelines", short: "WHO SMART", max: 8 },
  D3: { name: "Shared Health Services", short: "Shared Services", max: 6 },
  D4: { name: "Security & Privacy", short: "Security", max: 10 },
  D5: { name: "Africa Readiness", short: "Africa Readiness", max: 10 },
};

const POLL_INTERVAL_MS = 3000;

export function EvaluationStatus({ onNavigate, evaluationId }: EvaluationStatusProps) {
  const [evaluation, setEvaluation] = useState<any>(null);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const fetchStatus = async () => {
    if (!evaluationId) return;
    try {
      const data = await api.get(`/evaluations/${evaluationId}/result`);
      setEvaluation(data);

      // Derive domain cards from real domainScores
      const domainScores: any[] = Array.isArray(data?.domainScores) ? data.domainScores : [];
      const status: string = data?.status || "queued";
      const isComplete = status === "completed" || status === "failed";

      const derivedDomains: Domain[] = Object.entries(DOMAIN_META).map(([key, meta], idx) => {
        const found = domainScores.find((d: any) =>
          (d.domainId || "").toUpperCase() === key
        );
        const score = found ? (found.score ?? 0) : 0;
        const max = found?.maxScore ?? meta.max;

        let domainStatus: DomainStatus = "pending";
        if (isComplete || score > 0) domainStatus = "complete";
        else if (status === "running" && idx === 0) domainStatus = "in-progress";

        return {
          name: meta.name,
          short: meta.short,
          score,
          max,
          status: domainStatus,
          detail: isComplete
            ? score > 0 ? `${meta.short} verified (${score}/${max})` : `${meta.short} — no evidence found`
            : status === "running" ? "Analyzing…" : "Waiting in queue",
        };
      });

      setDomains(derivedDomains);

      // Overall progress
      if (status === "completed") {
        setProgress(100);
        stopPolling();
      } else if (status === "failed") {
        setProgress(0);
        stopPolling();
      } else if (status === "running") {
        const completedDomains = derivedDomains.filter((d) => d.status === "complete").length;
        setProgress(Math.max(10, Math.round((completedDomains / 5) * 90)));
      } else {
        setProgress(5);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load evaluation status");
      stopPolling();
    }
  };

  useEffect(() => {
    if (!evaluationId) return;

    fetchStatus();

    pollRef.current = setInterval(() => {
      fetchStatus();
    }, POLL_INTERVAL_MS);

    return () => stopPolling();
  }, [evaluationId]);

  const handleCopy = () => {
    const url = evaluation?.githubUrl || "";
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const completeDomains = domains.filter((d) => d.status === "complete").length;
  const isComplete = evaluation?.status === "completed";
  const isFailed = evaluation?.status === "failed";

  const terminalLines = useMemo<TerminalLine[]>(() => {
    const lines: TerminalLine[] = [];
    if (!evaluation) return lines;

    lines.push(
      { text: "Initializing JWB CORE Health IT compliance scanner…", type: "info" },
      { text: `Connecting to repository: ${evaluation.githubUrl || ""}…`, type: "info" },
    );

    if (evaluation.status !== "queued") {
      lines.push({ text: "Repository cloned successfully.", type: "success" });
    }

    domains.forEach((domain) => {
      if (domain.status !== "pending") {
        lines.push({ text: `Starting ${domain.name} engine…`, type: "system" });
        if (domain.status === "complete") {
          lines.push({ text: `${domain.short} verified (${domain.score}/${domain.max}).`, type: domain.score > 0 ? "success" : "warning" });
        } else {
          lines.push({ text: `Analyzing ${domain.short}…`, type: "info" });
        }
      }
    });

    if (isComplete) {
      lines.push(
        { text: "Compiling evidence packs…", type: "info" },
        { text: `JWB CORE Scan finished. Score: ${evaluation.percentage ?? 0}% — ${evaluation.certificationLevel ?? "Fail"}`, type: "success" },
      );
    }

    if (isFailed) {
      lines.push({ text: `Scan failed: ${evaluation.errorMsg || "Unknown error"}`, type: "error" as any });
    }

    return lines;
  }, [evaluation, domains, isComplete, isFailed]);

  // No evaluationId — show placeholder
  if (!evaluationId) {
    return (
      <div className="p-6 lg:p-8 flex flex-col gap-6">
        <Button variant="ghost" onClick={() => onNavigate("history")} className="pl-0">
          <ChevronLeft size={16} /> Back to History
        </Button>
        <Card className="flex flex-col items-center gap-3 py-12 text-center">
          <AlertCircle size={32} className="text-[color:var(--muted-foreground)]" />
          <p className="font-medium text-[color:var(--jwb-heading)]">No evaluation selected</p>
          <p className="text-sm text-[color:var(--muted-foreground)]">Open an evaluation from the History tab to track its progress.</p>
          <Button variant="primary" onClick={() => onNavigate("history")}>Go to History</Button>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 lg:p-8 flex flex-col gap-6">
        <Button variant="ghost" onClick={() => onNavigate("history")} className="pl-0">
          <ChevronLeft size={16} /> Back to History
        </Button>
        <Card className="flex items-center gap-4 py-5">
          <AlertCircle size={20} className="text-red-500 shrink-0" />
          <div>
            <p className="text-sm font-medium text-[color:var(--jwb-heading)]">Failed to load evaluation</p>
            <p className="text-xs text-[color:var(--muted-foreground)] mt-0.5">{error}</p>
          </div>
          <Button variant="ghost" className="ml-auto" onClick={fetchStatus}>Retry</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 flex flex-col gap-6">
      {/* Back */}
      <div>
        <Button variant="ghost" onClick={() => onNavigate("history")} className="pl-0">
          <ChevronLeft size={16} /> Back to History
        </Button>
      </div>

      {/* Header */}
      <div>
        <h2 className="text-[color:var(--jwb-heading)]">
          {isComplete ? "Evaluation Complete" : isFailed ? "Evaluation Failed" : "Evaluation in Progress"}
        </h2>
        <div className="flex items-center gap-2 mt-2">
          <span className="text-sm text-[color:var(--muted-foreground)] truncate max-w-[480px]">
            {evaluation?.githubUrl || "Loading…"}
          </span>
          {evaluation?.githubUrl && (
            <button onClick={handleCopy} className="text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors shrink-0">
              {copied ? <CheckCircle2 size={14} className="text-[color:var(--jwb-success)]" /> : <Copy size={14} />}
            </button>
          )}
        </div>
      </div>

      {/* Overall progress */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-[color:var(--jwb-heading)]">Overall Progress</h4>
          {!isComplete && !isFailed && (
            <span className="text-sm text-[color:var(--muted-foreground)] flex items-center gap-1.5">
              <Loader2 size={13} className="animate-spin" /> Scanning…
            </span>
          )}
          {isComplete && (
            <span className="text-sm font-semibold text-[color:var(--jwb-success)]">
              {evaluation?.percentage ?? 0}% — {evaluation?.certificationLevel ?? "Fail"}
            </span>
          )}
        </div>
        <ProgressBar value={progress} label={`${progress}%`} />
        <p className="text-sm text-[color:var(--muted-foreground)] mt-3">{completeDomains} of 5 domains complete</p>
      </Card>

      {/* Domain grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {domains.map((domain) => {
          const pct = domain.max > 0 ? Math.round((domain.score / domain.max) * 100) : 0;
          return (
            <Card key={domain.name}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {domain.status === "complete" && <CheckCircle2 size={18} strokeWidth={1.5} className="text-[color:var(--jwb-success)]" />}
                  {domain.status === "in-progress" && <Loader2 size={18} strokeWidth={1.5} className="animate-spin text-[color:var(--foreground)]" />}
                  {domain.status === "pending" && <Clock size={18} strokeWidth={1.5} className="text-[color:var(--muted-foreground)]" />}
                  <h4 className="text-[color:var(--jwb-heading)] text-base">{domain.name}</h4>
                </div>
                <span className="text-sm text-[color:var(--muted-foreground)]">{domain.score}/{domain.max}</span>
              </div>
              <ProgressBar value={pct} />
              <p className="text-xs text-[color:var(--muted-foreground)] mt-2">{domain.detail}</p>
            </Card>
          );
        })}
      </div>

      {/* Live console */}
      <Card>
        <h4 className="text-[color:var(--jwb-heading)] mb-4">Live Scanner Console</h4>
        <ScanTerminal lines={terminalLines} isDark={true} />
      </Card>

      {/* Complete CTA */}
      {isComplete && (
        <div className="border border-[color:var(--jwb-success)] bg-[color:var(--card)] rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="font-medium text-[color:var(--jwb-success)]">Evaluation Complete</p>
            <p className="text-sm text-[color:var(--jwb-success)] mt-0.5">
              Score: {evaluation?.percentage ?? 0}% — {evaluation?.certificationLevel ?? "Fail"}
            </p>
          </div>
          <Button variant="primary" onClick={() => onNavigate("results")}>View Results</Button>
        </div>
      )}

      {/* Failed state */}
      {isFailed && (
        <div className="border border-red-500/40 bg-red-500/5 rounded-xl p-5">
          <p className="font-medium text-red-500">Evaluation Failed</p>
          <p className="text-sm text-[color:var(--muted-foreground)] mt-0.5">{evaluation?.errorMsg || "An unexpected error occurred during the scan."}</p>
        </div>
      )}
    </div>
  );
}
