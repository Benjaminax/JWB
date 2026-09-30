import { useState, useEffect } from "react";
import { Search, Download, Filter, ChevronDown, ChevronUp, ArrowLeft, ArrowRight, ExternalLink, Loader2, AlertCircle, RefreshCw } from "lucide-react";

import { CertBadge } from "../components/ui";
import { api } from "../lib/api";

interface EvaluationsHistoryProps {
  onNavigate: (page: string, params?: any) => void;
  isDark?: boolean;
}

type SortKey = "app" | "date" | "score";
type SortDir = "asc" | "desc";

interface EvalRow {
  id: string;
  app: string;
  repo: string;
  date: string;
  score: number;
  cert: "gold" | "silver" | "bronze" | "fail";
}

const PAGE_SIZE = 5;

function certLevelToKey(level: string | undefined): EvalRow["cert"] {
  switch ((level || "").toLowerCase()) {
    case "gold": return "gold";
    case "silver": return "silver";
    case "bronze": return "bronze";
    default: return "fail";
  }
}

export function EvaluationsHistory({ onNavigate, isDark = true }: EvaluationsHistoryProps) {
  const [allEvals, setAllEvals] = useState<EvalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  const fetchEvaluations = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get("/evaluations");
      const items: any[] = Array.isArray(data?.items) ? data.items : [];
      const rows: EvalRow[] = items.map((item: any) => ({
        id: item._id || item.id || String(Math.random()),
        app: item.githubUrl
          ? item.githubUrl.replace(/^https?:\/\//, "").split("/").slice(-2).join("/")
          : "Unknown",
        repo: item.githubUrl || "",
        date: item.completedAt
          ? new Date(item.completedAt).toISOString().split("T")[0]
          : new Date(item.createdAt || Date.now()).toISOString().split("T")[0],
        score: typeof item.percentage === "number" ? item.percentage : 0,
        cert: certLevelToKey(item.certificationLevel),
      }));
      setAllEvals(rows);
    } catch (err: any) {
      setError(err?.message || "Failed to load evaluations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvaluations();
  }, []);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  };

  const filtered = allEvals
    .filter((e) =>
      e.app.toLowerCase().includes(search.toLowerCase()) ||
      e.repo.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      let diff = 0;
      if (sortKey === "app") diff = a.app.localeCompare(b.app);
      else if (sortKey === "date") diff = a.date.localeCompare(b.date);
      else if (sortKey === "score") diff = a.score - b.score;
      return sortDir === "asc" ? diff : -diff;
    });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const SortIcon = ({ colKey }: { colKey: SortKey }) =>
    sortKey === colKey
      ? sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />
      : null;

  return (
    <div
      className="p-6 lg:p-8 flex flex-col gap-6 min-h-full"
      style={{ backgroundColor: isDark ? "#000000" : "#f3f4f6", color: isDark ? "#ffffff" : "#111827" }}
    >
      {/* Toast */}
      {toast && (
        <div
          className="fixed top-4 right-4 z-50 px-5 py-3 rounded-2xl text-sm font-semibold shadow-2xl animate-in slide-in-from-top-2 duration-300"
          style={{ backgroundColor: isDark ? "#18181b" : "#ffffff", color: isDark ? "#34d399" : "#059669", border: `1px solid ${isDark ? "rgba(52,211,153,0.3)" : "rgba(5,150,105,0.3)"}` }}
        >
          {toast}
          <button onClick={() => setToast(null)} className="ml-3 opacity-60 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: isDark ? "#ffffff" : "#111827" }}>
          All Evaluations
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchEvaluations}
            title="Refresh"
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", color: isDark ? "#a3a3a3" : "#6b7280" }}
          >
            <RefreshCw size={14} />
          </button>
          <button
            onClick={() => setToast("CSV exported!")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", color: isDark ? "#a3a3a3" : "#6b7280" }}
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6", color: isDark ? "#a3a3a3" : "#6b7280" }}
          >
            <Filter size={14} /> Filter
          </button>
        </div>
      </div>

      {/* Search */}
      <div
        className="rounded-2xl border p-2"
        style={{ backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}
      >
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: isDark ? "#6b7280" : "#9ca3af" }} />
            <input
              id="input-evaluations-search"
              name="search"
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by app name or repository..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm focus:outline-none transition-all"
              style={{
                backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f9fafb",
                border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "#e5e7eb"}`,
                color: isDark ? "#ffffff" : "#111827",
              }}
            />
          </div>
          <select
            id="select-evaluations-status"
            name="status"
            className="text-sm border-l pl-3 outline-none cursor-pointer h-10"
            style={{
              backgroundColor: "transparent",
              borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb",
              color: isDark ? "#6b7280" : "#9ca3af",
            }}
          >
            <option>All Statuses</option>
            <option>Gold</option>
            <option>Silver</option>
            <option>Bronze</option>
            <option>Failed</option>
          </select>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-16 gap-3" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>
          <Loader2 size={20} className="animate-spin" />
          <span className="text-sm">Loading evaluations…</span>
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div
          className="flex items-center gap-4 py-5 px-5 rounded-2xl border"
          style={{ backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}
        >
          <AlertCircle size={20} className="text-red-500 shrink-0" />
          <div>
            <p className="text-sm font-medium" style={{ color: isDark ? "#ffffff" : "#111827" }}>Failed to load evaluations</p>
            <p className="text-xs mt-0.5" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>{error}</p>
          </div>
          <button
            onClick={fetchEvaluations}
            className="ml-auto px-3 py-1.5 rounded-xl text-sm font-semibold transition-colors"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#f3f4f6", color: isDark ? "#ffffff" : "#111827" }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <div
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: isDark ? "#0a0a0c" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ backgroundColor: isDark ? "#111113" : "#f9fafb", borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "#f0f0f0"}` }}>
                  {[
                    { label: "Repository", key: "app" as SortKey },
                    { label: "Date", key: "date" as SortKey },
                    { label: "Score", key: "score" as SortKey },
                    { label: "Certification", key: null },
                    { label: "Actions", key: null },
                  ].map((col) => (
                    <th
                      key={col.label}
                      className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wide whitespace-nowrap select-none ${col.key ? "cursor-pointer" : ""}`}
                      style={{ color: isDark ? "#6b7280" : "#9ca3af" }}
                      onClick={() => col.key && handleSort(col.key)}
                    >
                      <span className="inline-flex items-center gap-1 hover:opacity-80 transition-opacity">
                        {col.label}
                        {col.key && <SortIcon colKey={col.key} />}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>
                      {allEvals.length === 0
                        ? "No evaluations yet — run a scan to see results here."
                        : "No evaluations match your search."}
                    </td>
                  </tr>
                ) : (
                  paged.map((row, idx) => (
                    <tr
                      key={row.id}
                      className="transition-colors"
                      style={{
                        borderBottom: idx < paged.length - 1 ? `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "#f0f0f0"}` : undefined,
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = isDark ? "rgba(255,255,255,0.03)" : "#f9fafb")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    >
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>{row.app}</p>
                        <p className="text-xs mt-0.5 truncate max-w-[240px]" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>{row.repo}</p>
                      </td>
                      <td className="px-6 py-4 text-sm whitespace-nowrap" style={{ color: isDark ? "#a3a3a3" : "#6b7280" }}>{row.date}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#111827" }}>{row.score}%</span>
                          <div
                            className="w-16 h-1.5 rounded-full overflow-hidden"
                            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${row.score}%`,
                                backgroundColor: row.score >= 80 ? "#10b981" : row.score >= 60 ? "#f59e0b" : "#ef4444",
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <CertBadge level={row.cert} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => onNavigate("eval-status", { evaluationId: row.id })}
                            className="flex items-center gap-1 text-sm font-medium transition-colors"
                            style={{ color: isDark ? "#a3a3a3" : "#6b7280" }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = isDark ? "#ffffff" : "#111827")}
                            onMouseLeave={(e) => (e.currentTarget.style.color = isDark ? "#a3a3a3" : "#6b7280")}
                          >
                            View <ExternalLink size={12} />
                          </button>
                          <button
                            onClick={() => setToast("Report downloading…")}
                            className="transition-colors"
                            style={{ color: isDark ? "#6b7280" : "#9ca3af" }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = isDark ? "#ffffff" : "#111827")}
                            onMouseLeave={(e) => (e.currentTarget.style.color = isDark ? "#6b7280" : "#9ca3af")}
                          >
                            <Download size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div
              className="px-6 py-4 flex items-center justify-between"
              style={{ borderTop: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "#f0f0f0"}` }}
            >
              <p className="text-xs" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>
                Showing {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} evaluations
              </p>
              <div className="flex items-center gap-1">
                <button
                  className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors disabled:opacity-30"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  style={{ color: isDark ? "#a3a3a3" : "#6b7280", backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6" }}
                >
                  <ArrowLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className="w-8 h-8 rounded-xl text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: p === page
                        ? (isDark ? "#ffffff" : "#000000")
                        : (isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6"),
                      color: p === page
                        ? (isDark ? "#000000" : "#ffffff")
                        : (isDark ? "#a3a3a3" : "#6b7280"),
                    }}
                  >
                    {p}
                  </button>
                ))}
                <button
                  className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors disabled:opacity-30"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  style={{ color: isDark ? "#a3a3a3" : "#6b7280", backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6" }}
                >
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
