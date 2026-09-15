import React, { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import { Download, X, CheckCircle2, Shield, Star } from "lucide-react";
import { generateCertificatePdf } from "../../lib/certificatePdf";

interface AnimatedCertificateCardProps {
  score: number;
  certificationLevel: string;
  repoName?: string;
  evaluatedAt?: string;
  evaluationId?: string;
  isDark?: boolean;
  onDownloadPdf?: () => void;
  onClose?: () => void;
}

// ── Badge colour palette (mirrors ui.tsx badgeConfig) ──────────────────────
type LevelKey = "gold" | "silver" | "bronze" | "fail";

const LEVEL_PALETTE: Record<
  LevelKey,
  {
    badgeBg: string;        // gradient / bg for the pill
    badgeText: string;      // text inside pill
    badgeBorder: string;    // border on pill
    accentStart: string;    // card top-edge glow colour
    scoreColor: string;     // big % number
    btnBg: string;          // download button bg
    btnText: string;        // download button text
    btnBorder: string;      // download button border
    icon: React.ReactNode;
    confettiColors: string[];
  }
> = {
  gold: {
    badgeBg: "linear-gradient(90deg, #f59e0b, #fbbf24, #d97706)",
    badgeText: "#451a03",
    badgeBorder: "rgba(245,158,11,0.5)",
    accentStart: "rgba(251,191,36,0.12)",
    scoreColor: "#f59e0b",
    btnBg: "#f59e0b",
    btnText: "#451a03",
    btnBorder: "#d97706",
    icon: <Star size={14} style={{ fill: "#451a03", color: "#451a03" }} />,
    confettiColors: ["#fbbf24", "#f59e0b", "#d97706", "#fef3c7", "#ffffff"],
  },
  silver: {
    badgeBg: "linear-gradient(90deg, #cbd5e1, #f1f5f9, #94a3b8)",
    badgeText: "#1e293b",
    badgeBorder: "rgba(148,163,184,0.5)",
    accentStart: "rgba(203,213,225,0.12)",
    scoreColor: "#94a3b8",
    btnBg: "#cbd5e1",
    btnText: "#1e293b",
    btnBorder: "#94a3b8",
    icon: <Shield size={14} style={{ color: "#334155" }} />,
    confettiColors: ["#cbd5e1", "#f1f5f9", "#94a3b8", "#e2e8f0", "#ffffff"],
  },
  bronze: {
    badgeBg: "linear-gradient(90deg, #92400e, #b45309, #7c2d12)",
    badgeText: "#fef3c7",
    badgeBorder: "rgba(180,83,9,0.5)",
    accentStart: "rgba(180,83,9,0.12)",
    scoreColor: "#b45309",
    btnBg: "#92400e",
    btnText: "#fef3c7",
    btnBorder: "#b45309",
    icon: <Shield size={14} style={{ color: "#fcd34d" }} />,
    confettiColors: ["#b45309", "#d97706", "#92400e", "#fde68a", "#ffffff"],
  },
  fail: {
    badgeBg: "transparent",
    badgeText: "#ef4444",
    badgeBorder: "#ef4444",
    accentStart: "rgba(239,68,68,0.08)",
    scoreColor: "#ef4444",
    btnBg: "#ef4444",
    btnText: "#ffffff",
    btnBorder: "#dc2626",
    icon: <X size={14} style={{ color: "#ef4444" }} />,
    confettiColors: [],
  },
};

function resolveLevel(certificationLevel: string): LevelKey {
  const l = (certificationLevel || "").toLowerCase();
  if (l === "gold") return "gold";
  if (l === "silver") return "silver";
  if (l === "bronze") return "bronze";
  return "fail";
}

export function AnimatedCertificateCard({
  score,
  certificationLevel,
  repoName = "Repository",
  evaluatedAt = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  evaluationId = "EV-2025-05-28-001",
  isDark = false,
  onDownloadPdf,
  onClose,
}: AnimatedCertificateCardProps) {
  const [isVisible, setIsVisible] = useState(false);
  const levelKey = resolveLevel(certificationLevel);
  const palette = LEVEL_PALETTE[levelKey];
  const levelUpper = levelKey.toUpperCase();

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 50);
    triggerConfetti();
    return () => clearTimeout(timer);
  }, [certificationLevel]);

  const triggerConfetti = () => {
    if (levelKey !== "fail") {
      const colors = isDark
        ? ["#ffffff", "#e5e5e5", "#a3a3a3", "#737373"]
        : ["#000000", "#262626", "#525252", "#a3a3a3", "#ffffff"];
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { x: 0.5, y: 0.45 },
        colors,
        ticks: 160,
        gravity: 0.9,
        scalar: 1.0,
        zIndex: 20000,
      });
    }
  };

  const rawPoints = Math.round((score * 44) / 100);

  return (
    <div
      className={`relative w-full max-w-md mx-auto rounded-none p-7 transition-all duration-300 transform select-none ${
        isVisible ? "scale-100 opacity-100 translate-y-0" : "scale-95 opacity-0 translate-y-3"
      } ${
        isDark
          ? "bg-black text-white border border-white/20 shadow-2xl shadow-black"
          : "bg-white text-black border border-black/10 shadow-2xl shadow-black/10"
      }`}
    >
      {/* Subtle Inner Gradient for B&W Depth */}
      <div
        className={`absolute inset-0 rounded-none pointer-events-none ${
          isDark
            ? "bg-gradient-to-b from-white/5 to-transparent"
            : "bg-gradient-to-b from-black/[0.02] to-transparent"
        }`}
      />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <span
            className="flex items-center justify-center w-7 h-7 rounded-none transition-transform hover:scale-105"
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#000000" }
                : { backgroundColor: "#000000", color: "#ffffff" }
            }
          >
            <CheckCircle2 size={16} strokeWidth={2.5} style={{ color: isDark ? "#000000" : "#ffffff" }} />
          </span>
          <span
            className="text-xs font-black tracking-wider uppercase"
            style={{ color: isDark ? "#ffffff" : "#000000" }}
          >
            AF-HIT Official Certificate
          </span>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className={`p-1.5 rounded-none transition-all cursor-pointer ${
              isDark
                ? "text-neutral-300 hover:text-white hover:bg-white/10"
                : "text-neutral-600 hover:text-black hover:bg-black/10"
            }`}
            title="Close modal"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Center: Badge + Score */}
      <div className="relative z-10 text-center py-2 space-y-4">
        {/* Coloured cert badge */}
        <div className="flex justify-center">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-none text-xs font-black tracking-widest uppercase shadow-md"
            style={{
              background: palette.badgeBg,
              color: palette.badgeText,
              border: `1px solid ${palette.badgeBorder}`,
            }}
          >
            {palette.icon}
            <span style={{ color: palette.badgeText }}>{levelUpper} CERTIFICATION</span>
          </div>
        </div>

        {/* Big Clean Score */}
        <div className="pt-1">
          <div
            className="text-6xl font-black tracking-tighter leading-none"
            style={{ color: isDark ? "#ffffff" : "#000000" }}
          >
            {score}%
          </div>
          <div
            className="mt-2.5 text-xs font-mono font-black tracking-tight uppercase"
            style={{ color: isDark ? "#e5e5e5" : "#171717" }}
          >
            {rawPoints} of 44 AF-HIT Points Passed
          </div>
        </div>

        {/* Repo name */}
        <p
          className="text-xs max-w-xs mx-auto leading-relaxed font-semibold"
          style={{ color: isDark ? "#d4d4d4" : "#171717" }}
        >
          Compliance verified for{" "}
          <span
            className="font-black block text-sm mt-1 truncate max-w-[280px] mx-auto"
            style={{ color: isDark ? "#ffffff" : "#000000" }}
            title={repoName}
          >
            {repoName}
          </span>
        </p>
      </div>

      {/* Divider */}
      <div
        className={`relative z-10 my-6 border-t ${
          isDark ? "border-white/20" : "border-black/20"
        }`}
      />

      {/* Footer */}
      <div className="relative z-10 flex items-center justify-between">
        <div
          className="font-mono text-[11px] space-y-0.5"
          style={{ color: isDark ? "#e5e5e5" : "#171717" }}
        >
          <div className="font-extrabold">ID: {evaluationId}</div>
          <div className="text-[11px] font-semibold">{evaluatedAt}</div>
        </div>

        <div className="flex items-center gap-2.5">
          {onClose && (
            <button
              onClick={onClose}
              className={`px-4 py-2 rounded-none font-extrabold text-xs transition-all cursor-pointer ${
                isDark
                  ? "bg-neutral-900 text-white hover:bg-neutral-800 border border-white/20"
                  : "bg-neutral-100 text-black hover:bg-neutral-200 border border-black/20"
              }`}
            >
              Close
            </button>
          )}

          <button
            onClick={() => {
              if (onDownloadPdf) {
                onDownloadPdf();
              } else {
                generateCertificatePdf({
                  score,
                  certificationLevel,
                  repoName,
                  evaluatedAt,
                  evaluationId,
                });
              }
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-none text-xs font-black tracking-wide transition-all cursor-pointer active:scale-95 ${
              isDark
                ? "hover:bg-neutral-200 shadow-lg shadow-white/10 border border-white"
                : "hover:bg-neutral-800 shadow-lg shadow-black/20 border border-black"
            }`}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#000000" }
                : { backgroundColor: "#000000", color: "#ffffff" }
            }
          >
            <Download size={14} strokeWidth={2.5} style={{ color: isDark ? "#000000" : "#ffffff" }} />
            <span style={{ color: isDark ? "#000000" : "#ffffff" }}>PDF Report</span>
          </button>
        </div>
      </div>
    </div>
  );
}
