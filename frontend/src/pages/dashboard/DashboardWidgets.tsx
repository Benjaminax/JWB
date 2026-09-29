import { useEffect, useRef, useState } from "react";
import { Github, X } from "lucide-react";

export type RepoConnectionModalBodyProps = {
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

export function RepoConnectionModalBody({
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

export function RepoSelectorCheckIcon({ isDark }: { isDark: boolean }) {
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