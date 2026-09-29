import React, { useEffect, useState, useRef } from "react";
import confetti from "canvas-confetti";
import { CertBadge, BadgeLevel } from "../ui";
import { Award, CheckCircle2, ShieldCheck, Zap, Sparkles, FileCheck, Eye } from "lucide-react";
import { AnimatedCertificateCard } from "./AnimatedCertificateCard";

interface AnimatedScoreRevealProps {
  score: number;
  certificationLevel: string;
  isDark: boolean;
  totalFindings?: number;
  evaluationId?: string;
  evaluatedAt?: string;
  repoName?: string;
}

export function AnimatedScoreReveal({
  score,
  certificationLevel,
  isDark,
  totalFindings,
  evaluationId = "Not saved",
  evaluatedAt = "Not recorded",
  repoName = "Repository",
}: AnimatedScoreRevealProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [badgeVisible, setBadgeVisible] = useState(false);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [cardTilt, setCardTilt] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const levelLower = (certificationLevel || "gold").toLowerCase() as BadgeLevel;

  // Easing engine using requestAnimationFrame
  useEffect(() => {
    let animationFrameId: number;
    let startTime: number | null = null;
    const duration = 1800; // ms

    const easeOutCubic = (t: number): number => {
      return 1 - Math.pow(1 - t, 3);
    };

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);
      
      const currentScore = Math.round(easedProgress * score);
      setDisplayScore(currentScore);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setDisplayScore(score);
        setIsCompleted(true);
        setTimeout(() => setBadgeVisible(true), 200);

        // Confetti burst for gold/silver/bronze
        if (["gold", "silver", "bronze"].includes(levelLower)) {
          const colors =
            levelLower === "gold"
              ? ["#fbbf24", "#f59e0b", "#d97706", "#fef08a", "#ffffff"]
              : levelLower === "silver"
              ? ["#94a3b8", "#cbd5e1", "#e2e8f0", "#64748b", "#ffffff"]
              : ["#d97706", "#f97316", "#b45309", "#ffedd5", "#ffffff"];

          // Initial center burst
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.55 },
            colors,
            scalar: 1.1,
          });

          // Secondary side bursts
          setTimeout(() => {
            confetti({
              particleCount: 40,
              angle: 60,
              spread: 55,
              origin: { x: 0.2, y: 0.6 },
              colors,
            });
            confetti({
              particleCount: 40,
              angle: 120,
              spread: 55,
              origin: { x: 0.8, y: 0.6 },
              colors,
            });
          }, 250);
        }
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [score, levelLower]);

  // Interactive 3D mouse tilt
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    setCardTilt({
      x: (-y / rect.height) * 8, // rotateX
      y: (x / rect.width) * 8,   // rotateY
    });
  };

  const handleMouseLeave = () => {
    setCardTilt({ x: 0, y: 0 });
  };

  // SVG Gauge calculations
  const size = 160;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayScore / 100) * circumference;

  // Polar angle for progress tip glowing dot
  const angleDeg = (displayScore / 100) * 360 - 90;
  const angleRad = (angleDeg * Math.PI) / 180;
  const tipX = size / 2 + radius * Math.cos(angleRad);
  const tipY = size / 2 + radius * Math.sin(angleRad);

  // Gradient themes based on level
  const getGradientColors = () => {
    switch (levelLower) {
      case "gold":
        return { start: "#fbbf24", mid: "#f59e0b", end: "#eab308", glow: "rgba(245, 158, 11, 0.4)" };
      case "silver":
        return { start: "#cbd5e1", mid: "#94a3b8", end: "#64748b", glow: "rgba(148, 163, 184, 0.4)" };
      case "bronze":
        return { start: "#fb923c", mid: "#d97706", end: "#b45309", glow: "rgba(217, 119, 6, 0.4)" };
      default:
        return { start: "#f87171", mid: "#ef4444", end: "#dc2626", glow: "rgba(239, 68, 68, 0.4)" };
    }
  };

  const gradient = getGradientColors();
  const rawPoints = Math.round((score * 44) / 100);

  const accentColor = isDark ? "#ffffff" : "#111827";
  const mutedTextColor = isDark ? "#9ca3af" : "#6b7280";
  const bgCard = isDark ? "rgba(18, 18, 18, 0.7)" : "rgba(255, 255, 255, 0.8)";
  const borderCard = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)";

  return (
    <>
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative overflow-hidden rounded-2xl p-8 transition-transform duration-200 ease-out flex flex-col items-center justify-center select-none"
        style={{
          transform: `perspective(1000px) rotateX(${cardTilt.x}deg) rotateY(${cardTilt.y}deg)`,
          background: bgCard,
          backdropFilter: "blur(12px)",
          border: `1px solid ${borderCard}`,
          boxShadow: isDark
            ? "0 20px 40px -15px rgba(0,0,0,0.7), 0 0 30px -10px " + gradient.glow
            : "0 20px 40px -15px rgba(0,0,0,0.08), 0 0 25px -5px " + gradient.glow,
        }}
      >
        {/* Background Holographic Shimmer Pass */}
        <div
          className={`absolute inset-0 pointer-events-none transition-opacity duration-1000 ${
            isCompleted ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background: `radial-gradient(circle at 50% 30%, ${gradient.glow} 0%, transparent 70%)`,
          }}
        />

        {/* SVG Radial Gauge */}
        <div className="relative flex items-center justify-center mb-6">
          <svg width={size} height={size} className="-rotate-90 filter drop-shadow-md">
            <defs>
              <linearGradient id="scoreGaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={gradient.start} />
                <stop offset="50%" stopColor={gradient.mid} />
                <stop offset="100%" stopColor={gradient.end} />
              </linearGradient>
              <filter id="gaugeGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Background Track Circle */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={isDark ? "#222222" : "#e5e7eb"}
              strokeWidth={strokeWidth}
            />

            {/* Decorative Inner Tick Marks */}
            {[...Array(12)].map((_, i) => {
              const tickAngle = (i * 30 * Math.PI) / 180;
              const innerR = radius - 12;
              const outerR = radius - 7;
              const x1 = size / 2 + innerR * Math.cos(tickAngle);
              const y1 = size / 2 + innerR * Math.sin(tickAngle);
              const x2 = size / 2 + outerR * Math.cos(tickAngle);
              const y2 = size / 2 + outerR * Math.sin(tickAngle);
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)"}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              );
            })}

            {/* Progress Arc */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="url(#scoreGaugeGradient)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              filter="url(#gaugeGlow)"
              style={{ transition: "stroke-dashoffset 0.05s linear" }}
            />

            {/* Glowing Tip Marker Dot */}
            {displayScore > 0 && (
              <circle
                cx={tipX}
                cy={tipY}
                r={strokeWidth / 2 + 1}
                fill="#ffffff"
                filter="url(#gaugeGlow)"
                style={{
                  boxShadow: `0 0 10px ${gradient.start}`,
                }}
              />
            )}
          </svg>

          {/* Center Score Counter Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="flex items-baseline justify-center">
              <span
                className={`text-4xl font-extrabold tracking-tight transition-transform duration-300 ${
                  isCompleted ? "scale-105" : "scale-100"
                }`}
                style={{
                  fontFamily: "var(--font-display)",
                  color: accentColor,
                }}
              >
                {displayScore}
              </span>
              <span className="text-xl font-bold ml-0.5" style={{ color: gradient.mid }}>
                %
              </span>
            </div>
            <span
              className="text-[10px] font-semibold uppercase tracking-widest mt-1 px-2 py-0.5 rounded-full"
              style={{
                color: mutedTextColor,
                background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
                fontFamily: "var(--font-mono, monospace)",
              }}
            >
              AF-HIT Index
            </span>
          </div>
        </div>

        {/* Main Title & Evaluation Info */}
        <div className="text-center z-10">
          <h2
            className="text-2xl lg:text-3xl font-extrabold tracking-tight mb-1 flex items-center justify-center gap-2"
            style={{
              fontFamily: "var(--font-display)",
              color: accentColor,
            }}
          >
            AF-HIT SCORE: {rawPoints}/44 pts
            {isCompleted && (
              <Sparkles className="w-5 h-5 animate-pulse" style={{ color: gradient.mid }} />
            )}
          </h2>

          <p className="text-xs uppercase tracking-wider font-semibold mb-4" style={{ color: mutedTextColor }}>
            AF-HIT Evaluation Certificate • ID: {evaluationId}
          </p>
        </div>

        {/* Certification Badge Entrance */}
        <div
          onClick={() => setShowCertificateModal(true)}
          className={`cursor-pointer transition-all duration-700 transform hover:scale-105 ${
            badgeVisible
              ? "opacity-100 translate-y-0 scale-100"
              : "opacity-0 translate-y-4 scale-90"
          }`}
          title="Click to view full animated Certificate Plaque"
        >
          <CertBadge level={levelLower} large />
        </div>

        {/* Certificate Card View Toggle Button */}
        <button
          onClick={() => setShowCertificateModal(true)}
          className={`mt-4 flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all hover:scale-105 active:scale-95 border cursor-pointer ${
            isDark
              ? "border-amber-400/30 text-amber-400 bg-amber-400/10"
              : levelLower === "gold"
              ? "border-amber-300 text-amber-900 bg-amber-100/90 shadow-xs hover:bg-amber-200/90"
              : levelLower === "silver"
              ? "border-slate-300 text-slate-800 bg-slate-100 shadow-xs hover:bg-slate-200"
              : levelLower === "bronze"
              ? "border-amber-300 text-amber-900 bg-amber-100/80 shadow-xs hover:bg-amber-200/80"
              : "border-red-300 text-red-900 bg-red-100/80 shadow-xs hover:bg-red-200/80"
          }`}
        >
          <Eye className="w-3.5 h-3.5" /> View Animated Certificate Plaque
        </button>

        {/* Sub-Metrics Staggered Breakdown Pills */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-md mt-6 transition-all duration-700 delay-300 transform ${
            badgeVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium"
            style={{
              background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"}`,
              color: accentColor,
            }}
          >
            <Award className="w-4 h-4 shrink-0" style={{ color: gradient.mid }} />
            <div className="flex flex-col">
              <span className="text-[10px]" style={{ color: mutedTextColor }}>Rating Tier</span>
              <span className="font-bold capitalize">{levelLower} Level</span>
            </div>
          </div>

          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium"
            style={{
              background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"}`,
              color: accentColor,
            }}
          >
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-500" />
            <div className="flex flex-col">
              <span className="text-[10px]" style={{ color: mutedTextColor }}>Compliance</span>
              <span className="font-bold">{score >= 70 ? "Passed" : "Needs Review"}</span>
            </div>
          </div>

          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium"
            style={{
              background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"}`,
              color: accentColor,
            }}
          >
            <Zap className="w-4 h-4 shrink-0 text-blue-500" />
            <div className="flex flex-col">
              <span className="text-[10px]" style={{ color: mutedTextColor }}>Findings</span>
              <span className="font-bold">
                {totalFindings !== undefined ? `${totalFindings} Surfaced` : "0 Critical"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Animated Certificate Modal Popup */}
      {showCertificateModal && (
        <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-200 ${
          isDark ? "bg-black/80" : "bg-slate-900/40"
        }`}>
          <div className="relative w-full max-w-2xl">
            <AnimatedCertificateCard
              score={score}
              certificationLevel={certificationLevel}
              repoName={repoName}
              evaluationId={evaluationId}
              evaluatedAt={evaluatedAt}
              isDark={isDark}
              onClose={() => setShowCertificateModal(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
