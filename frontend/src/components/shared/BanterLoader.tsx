import React from "react";
import { X } from "lucide-react";

interface BanterLoaderProps {
  isDark: boolean;
  stage?: string;
  current?: number;
  total?: number;
  onCancel?: () => void;
}

export function BanterLoader({ isDark, stage, current, total, onCancel }: BanterLoaderProps) {
  return (
    <div
      className={`fixed inset-0 z-[250] flex flex-col items-center justify-center backdrop-blur-md animate-in fade-in duration-300 pointer-events-auto ${isDark ? 'dark' : 'light'}`}
      style={{
        backgroundColor: isDark ? "rgba(7, 7, 9, 0.92)" : "rgba(255, 255, 255, 0.92)",
        color: isDark ? "#ffffff" : "#111827",
        ['--loader-box-bg' as any]: isDark ? "#ffffff" : "#111827",
        ['--loader-box-shadow' as any]: "none"
      }}
    >
      {onCancel && (
        <button
          onClick={onCancel}
          className={`absolute top-6 right-6 p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${
            isDark ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white' : 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-900'
          }`}
          title="Dismiss scanning screen"
        >
          <X size={14} /> Cancel
        </button>
      )}

      <div className="banter-loader mb-8">
        <div className="banter-loader__box" />
        <div className="banter-loader__box" />
        <div className="banter-loader__box" />
        <div className="banter-loader__box" />
        <div className="banter-loader__box" />
        <div className="banter-loader__box" />
        <div className="banter-loader__box" />
        <div className="banter-loader__box" />
        <div className="banter-loader__box" />
      </div>

      <div className="flex flex-col items-center gap-2 mt-10 text-center px-4 max-w-sm">
        <h4 className="text-sm font-extrabold tracking-widest uppercase" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#111827" }}>
          Scanning Repository Architecture
        </h4>
        {stage && (
          <p className="text-xs font-semibold tracking-wide" style={{ color: isDark ? "#9ca3af" : "#4b5563" }}>
            {stage}
          </p>
        )}
        {total && total > 0 ? (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] font-bold px-3 py-1 rounded-full border shadow-sm" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)", borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)", color: isDark ? "#ffffff" : "#111827" }}>
              {current} / {total} files evaluated
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
