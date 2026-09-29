import aiPic from "../../assets/AI PIC.webp";
import { AiChatPanel } from "../../components/ai/AiChatPanel";
import { CheckCircle2, FileCheck, Scan, Shield } from "lucide-react";
import type { BadgeLevel } from "../../components/ui";
import type { FileData } from "./DashboardData";

type NewTaskTabProps = {
  navigateToEngine: (engineId: string) => void;
  isDark: boolean;
  connectedRepo: string;
  workspacePath: string | null;
  workspaceFiles: FileData[];
  lightMode: boolean;
  selectedRepo: string;
  repoMeta: {
    overallScore: number;
    languageBreakdown: { name: string; percent: number }[];
  } | null;
  certificationLevel: BadgeLevel | null;
  engines: Array<{ id: string; name: string; score: number }>;
  fullPage?: boolean;
  autoPrompt?: string | null;
  initialContext?: string;
  onAutoPromptConsumed?: () => void;
};

export function NewTaskTab({
  navigateToEngine,
  isDark,
  connectedRepo,
  workspacePath,
  workspaceFiles,
  lightMode,
  selectedRepo,
  repoMeta,
  certificationLevel,
  engines,
  fullPage = false,
  autoPrompt,
  initialContext,
  onAutoPromptConsumed,
}: NewTaskTabProps) {
  return (
    <div className={`flex h-full min-h-0 animate-in fade-in duration-300 ${fullPage ? "w-full overflow-hidden" : "flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden"}`}>
      {!fullPage && (
      <div className={`hidden md:flex w-full md:w-[340px] shrink-0 flex-col border-b md:border-b-0 md:border-r p-5 md:p-6 gap-6 ${isDark ? 'border-white/10 bg-[#070709]' : 'border-gray-200 bg-white'}`}>
        <div>
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 border rounded-full text-xs font-semibold mb-4 ${isDark ? 'bg-white/5 border-white/10 text-neutral-300' : 'bg-gray-100 border-gray-200 text-gray-600'}`}>
            <img src={aiPic} alt="AI" className="w-4 h-4" /> Ready to evaluate
          </div>
          <h2 className={`text-2xl font-bold leading-tight mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: 'var(--font-display)' }}>JWB CORE AI</h2>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Ask anything about HIPAA, GDPR, FHIR, or paste code and errors for instant analysis.</p>
        </div>
        <div>
          <div className={`text-[10px] uppercase tracking-widest mb-3 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Quick Actions</div>
          <div className="space-y-2">
            {[
              { icon: Scan, label: 'FHIR Validation', sub: 'REST + schemas' },
              { icon: Shield, label: 'Privacy Sweep', sub: 'HIPAA + GDPR' },
              { icon: CheckCircle2, label: 'App Store Check', sub: 'Rejection risks' },
              { icon: FileCheck, label: 'Evidence Pack', sub: 'Full audit trail' },
            ].map((q, i) => {
              const routeTarget = q.label === 'FHIR Validation' ? 'fhir' : q.label === 'Privacy Sweep' ? 'privacy' : q.label === 'App Store Check' ? 'appstore' : 'evidence';
              return (
                <button
                  key={i}
                  onClick={() => navigateToEngine(routeTarget)}
                  className={`w-full flex items-center gap-4 border p-4 rounded-[1.25rem] text-left transition-colors shadow-sm ${isDark ? 'bg-[#141415] hover:bg-[#1a1a1c] border-white/5' : 'bg-gray-50 hover:bg-gray-100 border-gray-200'}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0 ${isDark ? 'bg-black border-white/5' : 'bg-gray-200 border-gray-300'}`}>
                    <q.icon size={16} className={isDark ? 'text-white/80' : 'text-gray-700'} />
                  </div>
                  <div>
                    <div className={`text-sm font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>{q.label}</div>
                    <div className={`text-xs font-medium mt-0.5 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>{q.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className={`mt-auto rounded-2xl border p-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
          <div className={`text-[10px] uppercase tracking-widest mb-2 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Repo context</div>
          <div className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{connectedRepo || "No repository connected"}</div>
          <div className={`text-[10px] mt-1 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>
            {connectedRepo ? "AI has access to this repo's compliance context" : "Connect and scan a repository to unlock repo-aware assistance"}
          </div>
        </div>
      </div>
      )}

      <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${fullPage ? "w-full" : "min-h-[500px] md:min-h-0"}`}>
        <AiChatPanel
          className="min-h-0 flex-1"
          placeholder={connectedRepo ? `Ask about compliance, paste code or errors... (repo: ${connectedRepo})` : "Connect a repository, then ask about compliance, code, or errors..."}
          initialContext={initialContext || `The user is working on repo ${connectedRepo}. Help them with HIPAA, GDPR, FHIR, code errors and compliance.`}
          autoPrompt={autoPrompt}
          onAutoPromptConsumed={onAutoPromptConsumed}
          workspacePath={workspacePath}
          repoName={connectedRepo}
          persistenceKey={`dashboard-main-${connectedRepo || "none"}`}
          issues={workspaceFiles.flatMap(f => (f.issues || []).map((iss) => ({ file: f.path, line: iss.line || 1, message: iss.message, severity: iss.severity || 'warning' })))}
          lightMode={lightMode}
          repoContext={{
            repoName: connectedRepo || selectedRepo || undefined,
            workspacePath,
            overallScore: repoMeta?.overallScore,
            certificationLevel: certificationLevel || undefined,
            languageBreakdown: repoMeta?.languageBreakdown || [],
            topIssues: workspaceFiles.flatMap(f => (f.issues || []).map((iss) => ({ file: f.path, message: iss.message, severity: iss.severity || 'warning' }))).slice(0, 8),
            engineScores: engines.map((engine) => ({ id: engine.id, name: engine.name, score: engine.score }))
          }}
          workspaceFiles={workspaceFiles.slice(0, 8)}
          quickActions={[
            { label: 'FHIR Validation', prompt: 'Run a complete FHIR R4 validation on all REST endpoints and check schemas.' },
            { label: 'HIPAA Privacy Sweep', prompt: 'Perform a deep privacy sweep for HIPAA compliance on my codebase. List all specific files that have issues and explain what to fix.' },
            { label: 'App Store Check', prompt: 'Evaluate my health app for potential App Store rejection risks and Play Store compliance.' },
            { label: 'Evidence Pack', prompt: 'Generate a full compliance evidence pack and audit trail report for all engines.' },
            { label: 'Recommend Fixes', prompt: 'Walk me through recommended fixes for every compliance issue in my workspace files one by one.' },
          ]}
        />
      </div>
    </div>
  );
}