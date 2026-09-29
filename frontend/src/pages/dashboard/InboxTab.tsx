import type { ComponentType } from "react";
import { Cpu, Inbox, LayoutDashboard, Settings } from "lucide-react";

type InboxFilter = "all" | "compliance" | "system" | "approvals";

type InboxMessage = {
  id: string | number;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  icon: ComponentType<{ size?: number; className?: string }>;
  color: string;
  bg: string;
  type: string;
};

type InboxTabProps = {
  messages: InboxMessage[];
  filter: InboxFilter;
  isDark: boolean;
  onFilterChange: (filter: InboxFilter) => void;
  onMarkAllRead: () => void;
  onOpenPreferences: () => void;
  onNavigate: (tab: string) => void;
  onMarkRead: (id: string | number) => void;
  onReview: () => void;
};

function getLightModeIconBg(type: string) {
  switch (type) {
    case "Compliance Alert": return "bg-violet-50";
    case "Approval": return "bg-amber-50";
    case "Success": return "bg-emerald-50";
    case "Warning": return "bg-amber-50";
    case "Security Alert": return "bg-red-50";
    default: return "bg-gray-100";
  }
}

function getLightModeIconColor(type: string) {
  switch (type) {
    case "Compliance Alert": return "text-violet-700";
    case "Approval": return "text-amber-700";
    case "Success": return "text-emerald-700";
    case "Warning": return "text-amber-700";
    case "Security Alert": return "text-red-700";
    default: return "text-gray-700";
  }
}

export function InboxTab({
  messages,
  filter,
  isDark,
  onFilterChange,
  onMarkAllRead,
  onOpenPreferences,
  onNavigate,
  onMarkRead,
  onReview,
}: InboxTabProps) {
  const filteredMessages = messages.filter((message) => {
    if (filter === "all") return true;
    if (filter === "compliance") return String(message.type).toLowerCase().includes("compliance");
    if (filter === "system") return String(message.type).toLowerCase().includes("system");
    if (filter === "approvals") return String(message.type).toLowerCase().includes("approval");
    return true;
  });

  const complianceCount = messages.filter((message) => String(message.type).toLowerCase().includes("compliance")).length;
  const approvalCount = messages.filter((message) => !message.read && String(message.type).toLowerCase().includes("approval")).length;
  const systemCount = messages.filter((message) => String(message.type).toLowerCase().includes("system")).length;

  return (
    <div className="flex-1 p-6 md:p-8 overflow-y-auto animate-in fade-in duration-300 custom-scrollbar">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "var(--font-display)", color: isDark ? "#ffffff" : "#000000" }}>Inbox</h1>
          <p className="text-sm mt-1" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>Notifications, compliance alerts, and system messages</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onMarkAllRead}
            className="px-4 py-2 text-xs font-bold rounded-xl transition-colors"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}
          >
            Mark all read
          </button>
          <button
            onClick={onOpenPreferences}
            className="px-4 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}
          >
            <Settings size={13} /> Preferences
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: "Total", value: messages.length, color: isDark ? "#ffffff" : "#000000" },
          { label: "Unread", value: messages.filter((message) => !message.read).length, color: "#f87171" },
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
        <div className="w-full md:w-56 shrink-0 flex flex-col gap-1">
          {([
            { key: "all", label: "All Messages", count: messages.length },
            { key: "compliance", label: "Compliance Alerts", count: complianceCount },
            { key: "system", label: "System Logs", count: systemCount },
            { key: "approvals", label: "Approvals", count: approvalCount },
          ] as const).map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => onFilterChange(key)}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors"
              style={{
                backgroundColor: filter === key ? (isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb") : "transparent",
                color: filter === key ? (isDark ? "#ffffff" : "#000000") : (isDark ? "#9ca3af" : "#6b7280"),
                border: filter === key ? (isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb") : "transparent"
              }}
            >
              <span>{label}</span>
              {count > 0 && <span className="text-[10px] font-black min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#9ca3af" : "#6b7280" }}>{count}</span>}
            </button>
          ))}

          <div className="mt-4 pt-4 border-t" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            <p className="text-[10px] font-black uppercase tracking-wider px-3 mb-2" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>Quick Actions</p>
            <button onClick={() => onNavigate("overview")} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors" style={{ color: isDark ? "#9ca3af" : "#6b7280", backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}>
              <LayoutDashboard size={13} /> Go to Overview
            </button>
            <button onClick={() => onNavigate("engines")} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors" style={{ color: isDark ? "#9ca3af" : "#6b7280", backgroundColor: "transparent" }}>
              <Cpu size={13} /> View Engines
            </button>
          </div>
        </div>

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
            filteredMessages.map((message, index) => (
              <div
                key={message.id ?? index}
                onClick={() => {
                  if (!message.read) onMarkRead(message.id);
                }}
                className="relative flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer group"
                style={{
                  backgroundColor: message.read ? (isDark ? "rgba(255,255,255,0.02)" : "#f9fafb") : (isDark ? "rgba(255,255,255,0.08)" : "#ffffff"),
                  borderColor: message.read ? (isDark ? "rgba(255,255,255,0.05)" : "#e5e7eb") : (isDark ? "rgba(255,255,255,0.15)" : "#d1d5db")
                }}
              >
                <div className="relative">
                  {!message.read && (
                    <div className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full shadow-lg ${isDark ? 'bg-blue-500 shadow-blue-500/50' : 'bg-blue-600 shadow-blue-600/50'} shrink-0 animate-pulse`} />
                  )}
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${message.read
                      ? `${isDark ? 'bg-white/5 text-neutral-400' : 'bg-gray-200 text-gray-600'}`
                      : `${isDark ? message.bg : getLightModeIconBg(message.type)} ${isDark ? 'text-white' : getLightModeIconColor(message.type)}`
                    }`}>
                    <message.icon size={16} className={message.read ? (isDark ? 'text-neutral-400' : 'text-gray-600') : (isDark ? message.color : getLightModeIconColor(message.type))} />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider" style={{
                      color: message.type === 'Compliance Alert' ? (isDark ? '#a78bfa' : '#7c3aed') :
                        message.type === 'Approval' ? (isDark ? '#fbbf24' : '#d97706') :
                          message.type === 'Success' ? (isDark ? '#34d399' : '#059669') :
                            message.type === 'Warning' ? (isDark ? '#fbbf24' : '#d97706') :
                              message.type === 'Security Alert' ? (isDark ? '#f87171' : '#dc2626') : (isDark ? '#9ca3af' : '#6b7280')
                    }}>{message.type}</span>
                    <p className="text-[11px] font-medium shrink-0" style={{ color: isDark ? "#6b7280" : "#6b7280" }}>{message.time}</p>
                  </div>
                  <h4 className="text-sm mb-1 leading-snug" style={{
                    fontWeight: message.read ? '500' : '600',
                    color: message.read ? (isDark ? "#9ca3af" : "#4b5563") : (isDark ? "#ffffff" : "#000000")
                  }}>{message.title}</h4>
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: isDark ? "#6b7280" : "#6b7280" }}>{message.detail}</p>

                  {!message.read && (
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={(event) => { event.stopPropagation(); onReview(); }}
                        className="px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-colors"
                        style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb", color: isDark ? "#ffffff" : "#000000" }}
                      >
                        Review
                      </button>
                      <button
                        onClick={(event) => { event.stopPropagation(); onMarkRead(message.id); }}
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
}