import React, { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import { Download, X, CheckCircle2, Shield } from "lucide-react";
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
  const levelUpper = (certificationLevel || "GOLD").toUpperCase();
  const levelLower = levelUpper.toLowerCase();

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 50);
    triggerConfetti();
    return () => clearTimeout(timer);
  }, [certificationLevel]);

  const triggerConfetti = () => {
    if (["gold", "silver", "bronze"].includes(levelLower)) {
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
      className={`relative w-full max-w-md mx-auto rounded-3xl p-7 transition-all duration-300 transform select-none ${
        isVisible ? "scale-100 opacity-100 translate-y-0" : "scale-95 opacity-0 translate-y-3"
      } ${
        isDark
          ? "bg-black text-white border border-white/20 shadow-2xl shadow-black"
          : "bg-white text-black border border-black/10 shadow-2xl shadow-black/10"
      }`}
    >
      {/* Subtle Inner Gradient for B&W Depth */}
      <div
        className={`absolute inset-0 rounded-3xl pointer-events-none ${
          isDark
            ? "bg-gradient-to-b from-white/5 to-transparent"
            : "bg-gradient-to-b from-black/[0.02] to-transparent"
        }`}
      />

      {/* Top Bar: Icon Title & Close */}
      <div className="relative z-10 flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <span
            className="flex items-center justify-center w-7 h-7 rounded-full transition-transform hover:scale-105"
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
            className={`p-1.5 rounded-full transition-all cursor-pointer ${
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

      {/* Center Content: Black & White Badge, Score, & Repo */}
      <div className="relative z-10 text-center py-2 space-y-4">
        {/* Black & White High Contrast Badge */}
        <div className="flex justify-center">
          <div
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black tracking-widest uppercase shadow-sm ${
              isDark
                ? "border border-white"
                : "border border-black"
            }`}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#000000" }
                : { backgroundColor: "#000000", color: "#ffffff" }
            }
          >
            <Shield size={14} className="fill-current" style={{ color: isDark ? "#000000" : "#ffffff" }} />
            <span style={{ color: isDark ? "#000000" : "#ffffff" }}>{levelUpper} CERTIFICATION</span>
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

        {/* Minimal Description */}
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

      {/* Footer Details & Actions */}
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
              className={`px-4 py-2 rounded-xl font-extrabold text-xs transition-all cursor-pointer ${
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
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer active:scale-95 ${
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
