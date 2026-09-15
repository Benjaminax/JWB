import React from "react";
import { Check, AlertTriangle, X, Loader2, Clock, Info, Star, Shield } from "lucide-react";

// ─── BUTTONS ──────────────────────────────────────────────────────────────────

type ButtonVariant = "primary" | "secondary" | "ghost" | "icon";
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  children: React.ReactNode;
}

export function Button({ variant = "primary", fullWidth, children, className = "", ...props }: ButtonProps) {
  const base = "inline-flex items-center justify-center gap-2 cursor-pointer transition-colors duration-200 disabled:cursor-not-allowed";
  const variants: Record<ButtonVariant, string> = {
    primary: "bg-[color:var(--primary)] text-[color:var(--primary-foreground)] rounded-lg px-5 py-[10px] hover:bg-[color:var(--accent)] active:bg-[color:var(--jwb-dark-accent)] disabled:bg-[color:var(--border)] disabled:text-[color:var(--muted-foreground)]",
    secondary: "bg-transparent text-[color:var(--foreground)] border border-[color:var(--foreground)] rounded-lg px-5 py-[10px] hover:bg-[color:var(--background)]",
    ghost: "bg-transparent text-[color:var(--muted-foreground)] rounded-lg px-4 py-[10px] hover:bg-[color:var(--muted)]",
    icon: "bg-transparent w-9 h-9 rounded-lg hover:bg-[color:var(--muted)] flex-shrink-0",
  };
  return (
    <button
      className={`${base} ${variants[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// ─── INPUT ────────────────────────────────────────────────────────────────────

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  required?: boolean;
}

export function Input({ label, error, required, className = "", id, ...props }: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-[color:var(--foreground)]">
          {label}{required && <span className="text-[color:var(--destructive)] ml-0.5">*</span>}
        </label>
      )}
      <input
        id={inputId}
        className={`h-11 w-full bg-[color:var(--card)] border rounded-lg px-4 text-[color:var(--card-foreground)] placeholder-[color:var(--muted-foreground)] transition-shadow focus:outline-none focus:border-[color:var(--primary)] focus:shadow-[0_1px_2px_rgba(0,0,0,0.05)] ${error ? "border-[color:var(--destructive)]" : "border-[color:var(--border)]"} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[color:var(--destructive)]">{error}</p>}
    </div>
  );
}

// ─── CARD ─────────────────────────────────────────────────────────────────────

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  noPad?: boolean;
}

export function Card({ children, className = "", hover, noPad }: CardProps) {
  return (
    <div
      className={`bg-[color:var(--card)] border border-[color:var(--border)] rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.06)] transition-shadow duration-200 ${hover ? "hover:shadow-[0_4px_6px_rgba(0,0,0,0.1),0_2px_4px_rgba(0,0,0,0.06)] cursor-pointer" : ""} ${noPad ? "" : "p-6"} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-[color:var(--border)] pb-4 mb-4">
      <h4 className="text-[color:var(--jwb-heading)]">{title}</h4>
      {action}
    </div>
  );
}

// ─── CERTIFICATION BADGES ─────────────────────────────────────────────────────

export type BadgeLevel = "gold" | "silver" | "bronze" | "fail";

const badgeConfig: Record<BadgeLevel, { bg: string; text: string; icon: React.ReactNode; label: string; ring: string }> = {
  gold: {
    bg: "bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600",
    text: "text-amber-950",
    icon: <Star size={12} className="fill-amber-900 text-amber-900" />,
    label: "GOLD",
    ring: "ring-amber-400/40",
  },
  silver: {
    bg: "bg-gradient-to-r from-slate-300 via-slate-100 to-slate-400",
    text: "text-slate-800",
    icon: <Shield size={12} className="text-slate-700" />,
    label: "SILVER",
    ring: "ring-slate-300/40",
  },
  bronze: {
    bg: "bg-gradient-to-r from-amber-800 via-amber-700 to-orange-900",
    text: "text-amber-100",
    icon: <Shield size={12} className="text-amber-200" />,
    label: "BRONZE",
    ring: "ring-amber-700/40",
  },
  fail: {
    bg: "bg-[color:var(--card)] border border-[color:var(--destructive)]",
    text: "text-[color:var(--destructive)]",
    icon: <X size={12} />,
    label: "FAIL",
    ring: "ring-red-500/20",
  },
};

export function scoreToCertLevel(score: number): BadgeLevel {
  if (score >= 90) return "gold";
  if (score >= 70) return "silver";
  if (score >= 50) return "bronze";
  return "fail";
}

export function CertBadge({
  level,
  large,
  prefix,
}: {
  level: BadgeLevel;
  large?: boolean;
  /** Optional prefix, e.g. "FHIR" → "FHIR GOLD CERTIFICATION" */
  prefix?: string;
}) {
  const c = badgeConfig[level];
  const title = prefix ? `${prefix} ${c.label}` : c.label;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-none px-3 py-1 ring-1 shadow-sm ${c.bg} ${c.text} ${c.ring} ${large ? "text-sm px-4 py-1.5" : "text-xs"}`}
      style={{ fontFamily: "var(--font-display)", fontWeight: 700, letterSpacing: "0.04em" }}
    >
      {c.icon}
      {title} CERTIFICATION
    </span>
  );
}

// ─── STATUS BADGE ─────────────────────────────────────────────────────────────

type StatusType = "complete" | "in-progress" | "pending" | "fail" | "partial";
const statusConfig: Record<StatusType, { icon: React.ReactNode; label: string; color: string }> = {
  complete: { icon: <Check size={12} />, label: "Complete", color: "text-[color:var(--jwb-success)] bg-[color:var(--card)] border-[color:var(--chart-1)]" },
  "in-progress": { icon: <Loader2 size={12} className="animate-spin" />, label: "In Progress", color: "text-[color:var(--foreground)] bg-[color:var(--muted)] border-[color:var(--border)]" },
  pending: { icon: <Clock size={12} />, label: "Pending", color: "text-[color:var(--muted-foreground)] bg-[color:var(--background)] border-[color:var(--border)]" },
  fail: { icon: <X size={12} />, label: "Failed", color: "text-[color:var(--destructive)] bg-[color:var(--card)] border-[color:var(--destructive)]" },
  partial: { icon: <AlertTriangle size={12} />, label: "Partial", color: "text-[color:var(--f59e0b)] bg-[color:var(--card)] border-[color:var(--fde68a)]" },
};

export function StatusBadge({ status }: { status: StatusType }) {
  const c = statusConfig[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs border ${c.color}`}
      style={{ fontFamily: "var(--font-primary)", fontWeight: 500 }}>
      {c.icon} {c.label}
    </span>
  );
}

// ─── PROGRESS BAR ─────────────────────────────────────────────────────────────

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-[color:var(--border)] rounded-full overflow-hidden">
          <div
            className="h-full bg-[color:var(--primary)] rounded-full transition-all duration-700"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
        {label !== undefined && (
          <span className="text-sm text-[color:var(--muted-foreground)] w-10 text-right">{label ?? `${value}%`}</span>
        )}
    </div>
  );
}

// ─── CIRCULAR PROGRESS ────────────────────────────────────────────────────────

export function CircularProgress({ value, label }: { value: number; label?: string }) {
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  return (
    <div className="relative w-20 h-20 flex items-center justify-center">
      <svg width="80" height="80" className="-rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--border)" strokeWidth="6" />
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--primary)" strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" className="transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl" style={{ fontFamily: "var(--font-display)", fontWeight: 600, color: "var(--foreground)" }}>{value}%</span>
        {label && <span className="text-[10px] text-[color:var(--muted-foreground)]">{label}</span>}
      </div>
    </div>
  );
}

// ─── SPINNER ──────────────────────────────────────────────────────────────────

export function Spinner({ size = 16 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin text-[color:var(--foreground)]" />;
}

// ─── DIVIDER ──────────────────────────────────────────────────────────────────

export function Divider({ label }: { label?: string }) {
  if (!label) return <hr className="border-[color:var(--border)]" />;
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-px bg-[color:var(--border)]" />
      <span className="text-xs text-[color:var(--muted-foreground)]">{label}</span>
      <div className="flex-1 h-px bg-[color:var(--border)]" />
    </div>
  );
}

// ─── TOAST ────────────────────────────────────────────────────────────────────

type ToastType = "success" | "error" | "info";
interface ToastProps { message: string; type?: ToastType; onClose: () => void; }

export function Toast({ message, type = "info", onClose }: ToastProps) {
  const configs: Record<ToastType, { bg: string; icon: React.ReactNode }> = {
    success: { bg: "bg-black", icon: <Check size={14} className="text-white" /> },
    error: { bg: "bg-[#ef4444]", icon: <X size={14} className="text-white" /> },
    info: { bg: "bg-[#424242]", icon: <Info size={14} className="text-white" /> },
  };
  const c = configs[type];
  return (
    <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg text-white shadow-[0_10px_15px_rgba(0,0,0,0.1)] ${c.bg}`}>
      {c.icon}
      <span className="text-sm">{message}</span>
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">
        <X size={14} />
      </button>
    </div>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`bg-[color:var(--border)] rounded animate-pulse ${className}`} />;
}

// ─── STAT CARD ────────────────────────────────────────────────────────────────

export function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="flex flex-col gap-1">
      <p className="text-xs text-[color:var(--muted-foreground)] uppercase tracking-wide">{label}</p>
      <p className="text-2xl" style={{ fontFamily: "var(--font-display)", fontWeight: 600, color: "var(--foreground)" }}>{value}</p>
      {sub && <p className="text-xs text-[color:var(--muted-foreground)]">{sub}</p>}
    </Card>
  );
}
