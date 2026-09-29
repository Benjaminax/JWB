import { ArrowRight, Github } from 'lucide-react';

type NoConnectionStateProps = Record<string, any>;

export function NoConnectionState(props: NoConnectionStateProps) {
  const { ArrowRight, Github, isDark, showConnectRepositoryModal } = props;
  return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-full min-h-[500px]" style={{ background: isDark ? '#000000' : '#f3f4f6', color: isDark ? '#ffffff' : '#111827' }}>
        <div className="max-w-md w-full p-8 rounded-3xl border shadow-2xl flex flex-col items-center gap-6 animate-in fade-in duration-500" style={{ backgroundColor: isDark ? '#0a0a0c' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }}>
          <div className="w-16 h-16 rounded-2xl border flex items-center justify-center shadow-inner" style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }}>
            <Github size={32} style={{ color: isDark ? 'rgba(255,255,255,0.6)' : '#4b5563' }} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: isDark ? '#ffffff' : '#111827' }}>No Repository Connected</h2>
            <p className="text-sm leading-relaxed" style={{ color: isDark ? '#a3a3a3' : '#4b5563' }}>
              Connect a GitHub repository or local workspace folder to begin scanning your codebase for compliance.
            </p>
          </div>
          <button
            onClick={() => showConnectRepositoryModal()}
            className="w-full py-3 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg hover:opacity-90"
            style={{
              backgroundColor: isDark ? '#ffffff' : '#000000',
              color: isDark ? '#000000' : '#ffffff'
            }}
          >
            Connect Repository <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
}
