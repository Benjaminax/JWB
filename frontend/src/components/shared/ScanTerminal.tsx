import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Copy, Check, Download, Play, Sparkles, RefreshCw, Trash2 } from 'lucide-react';

export interface TerminalLine {
  text: string;
  type: 'success' | 'warning' | 'error' | 'info' | 'system';
  timestamp?: string;
}

interface ScanTerminalProps {
  lines: TerminalLine[];
  isDark: boolean;
  title?: string;
  className?: string;
  isScanning?: boolean;
  onRunScan?: () => void;
  onFixIssues?: (filter?: string) => Promise<void> | void;
}

export function ScanTerminal({
  lines,
  isDark,
  className = '',
  isScanning = false,
  onRunScan,
  onFixIssues,
}: ScanTerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [visibleCount, setVisibleCount] = useState(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [isFixing, setIsFixing] = useState<boolean>(false);

  const [commandInput, setCommandInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [customConsoleLogs, setCustomConsoleLogs] = useState<TerminalLine[]>([]);

  const prevLinesLength = useRef(0);

  // Stream lines smoothly into terminal buffer
  useEffect(() => {
    if (lines.length <= prevLinesLength.current) {
      if (lines.length === 0) {
        setVisibleCount(0);
        prevLinesLength.current = 0;
      }
      return;
    }

    const startFrom = prevLinesLength.current;
    prevLinesLength.current = lines.length;
    let i = startFrom;

    const timer = setInterval(() => {
      i++;
      setVisibleCount(i);
      if (i >= lines.length) clearInterval(timer);
    }, 15);

    return () => clearInterval(timer);
  }, [lines.length]);

  // Auto-scroll terminal buffer to bottom
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [visibleCount, customConsoleLogs.length]);

  const allLines = useMemo(() => {
    const streamed = lines.slice(0, visibleCount);
    return [...streamed, ...customConsoleLogs];
  }, [lines, visibleCount, customConsoleLogs]);

  // Command execution parser
  const executeCommand = async (cmd: string) => {
    const trimmed = cmd.trim();
    if (!trimmed) return;

    setHistory(prev => [...prev, trimmed]);
    setHistoryIndex(-1);

    const ts = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const userLine: TerminalLine = { text: `user@jwb-ide:~/workspace (main)$ ${trimmed}`, type: 'system', timestamp: ts };

    const parts = trimmed.split(' ');
    const mainCmd = parts[0].toLowerCase();
    const arg1 = parts[1]?.toLowerCase();

    const outputLines: TerminalLine[] = [userLine];

    switch (mainCmd) {
      case 'help':
        outputLines.push({
          type: 'info',
          text: `VS Code Integrated Terminal Reference:
  fix / fix all          Invoke AI Copilot to remediate detected issues
  scan / rerun           Trigger full repository compliance scan
  export [json|txt]      Export terminal log buffer
  clear                  Clear terminal scrollback buffer
  help                   Show this help menu`,
          timestamp: ts,
        });
        break;

      case 'fix':
      case 'remediate':
      case 'ai-fix':
        outputLines.push({
          type: 'info',
          text: `🤖 AI Copilot analyzing workspace AST findings...`,
          timestamp: ts,
        });
        setCustomConsoleLogs(prev => [...prev, ...outputLines.slice(1)]);
        setCommandInput('');
        setIsFixing(true);

        if (onFixIssues) {
          try {
            await onFixIssues(arg1 || 'all');
            const doneTs = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
            setCustomConsoleLogs(prev => [
              ...prev,
              { type: 'success', text: `✓ AI Remediation complete! Source files updated and verified.`, timestamp: doneTs }
            ]);
          } catch (err: any) {
            const errTs = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
            setCustomConsoleLogs(prev => [
              ...prev,
              { type: 'error', text: `✗ AI Remediation error: ${err.message || 'Execution failed'}`, timestamp: errTs }
            ]);
          } finally {
            setIsFixing(false);
          }
        } else {
          outputLines.push({ type: 'warning', text: `AI Remediation handler active. Connect a workspace to execute.`, timestamp: ts });
          setIsFixing(false);
        }
        return;

      case 'scan':
      case 'rerun':
      case 'rescan':
        outputLines.push({
          type: 'info',
          text: `🚀 Executing compliance scan across all 5 AF-HIT engines...`,
          timestamp: ts,
        });
        if (onRunScan) {
          onRunScan();
        }
        break;

      case 'export':
        if (arg1 === 'json') {
          downloadFile(JSON.stringify(allLines, null, 2), 'terminal-export.json', 'application/json');
          outputLines.push({ type: 'success', text: 'Exported terminal-export.json', timestamp: ts });
        } else {
          const plainTxt = allLines.map(l => `[${l.timestamp || ''}] ${l.text}`).join('\n');
          downloadFile(plainTxt, 'terminal-export.txt', 'text/plain');
          outputLines.push({ type: 'success', text: 'Exported terminal-export.txt', timestamp: ts });
        }
        break;

      case 'clear':
        setCustomConsoleLogs([]);
        setCommandInput('');
        return;

      default:
        outputLines.push({
          type: 'error',
          text: `bash: ${mainCmd}: command not found. Type "help" for commands.`,
          timestamp: ts,
        });
        break;
    }

    setCustomConsoleLogs(prev => [...prev, ...outputLines.slice(1)]);
    setCommandInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      executeCommand(commandInput);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const nextIdx = historyIndex < history.length - 1 ? historyIndex + 1 : historyIndex;
        setHistoryIndex(nextIdx);
        setCommandInput(history[history.length - 1 - nextIdx] || '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setCommandInput(history[history.length - 1 - nextIdx] || '');
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setCommandInput('');
      }
    }
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyLogs = () => {
    const logText = allLines.map(l => `[${l.timestamp || ''}] ${l.text}`).join('\n');
    navigator.clipboard.writeText(logText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const formatLogText = (text: string) => {
    const parts = text.split(/(\b[\w/-]+\.(?:ts|tsx|js|jsx|py|json|md|yaml)\b|ERR-\d+|http[s]?:\/\/[^\s]+)/g);
    return parts.map((part, idx) => {
      if (/\b[\w/-]+\.(?:ts|tsx|js|jsx|py|json|md|yaml)\b/.test(part)) {
        return <span key={idx} className="underline text-cyan-400 font-semibold cursor-pointer hover:text-cyan-300">{part}</span>;
      }
      if (/ERR-\d+/.test(part)) {
        return <span key={idx} className="px-1 bg-red-950 text-red-400 rounded font-mono font-bold">{part}</span>;
      }
      if (/http[s]?:\/\/[^\s]+/.test(part)) {
        return <a key={idx} href={part} target="_blank" rel="noreferrer" className="text-blue-400 underline hover:text-blue-300">{part}</a>;
      }
      return part;
    });
  };

  const typeColors: Record<TerminalLine['type'], string> = {
    success: '#34d399',
    warning: '#fbbf24',
    error: '#f87171',
    info: '#9ca3af',
    system: '#60a5fa',
  };

  return (
    <div
      className={`w-full h-full flex flex-col flex-1 bg-[#1e1e1e] text-[#cccccc] font-mono text-xs select-none ${className}`}
      onClick={() => inputRef.current?.focus()}
    >
      {/* TERMINAL BUFFER CONTAINER */}
      <div
        ref={containerRef}
        className="flex-1 w-full overflow-y-auto overflow-x-hidden p-3 space-y-1 custom-scrollbar cursor-text"
        style={{
          fontFamily: "'Consolas', 'Cascadia Code', 'Fira Code', 'Monaco', monospace",
          lineHeight: '1.5',
          background: isDark ? '#1e1e1e' : '#f3f3f3',
          color: isDark ? '#cccccc' : '#222222',
        }}
      >
        <div className="opacity-50 text-[11px] mb-2">
          JWB Integrated Terminal v2.4.0 (bash) — Type <span className="text-cyan-400 font-bold">"fix"</span> for AI remediation or <span className="text-emerald-400 font-bold">"scan"</span> to rescan.
        </div>

        {allLines.map((line, i) => {
          const color = typeColors[line.type];
          return (
            <div key={i} className="flex items-start gap-2 hover:bg-white/[0.04] px-1 rounded transition-colors">
              {line.timestamp && (
                <span className="text-[10px] shrink-0 pt-0.5 opacity-40">
                  {line.timestamp}
                </span>
              )}
              <span className="flex-1 whitespace-pre-wrap break-all" style={{ color: color || (isDark ? '#cccccc' : '#222222') }}>
                {formatLogText(line.text)}
              </span>
            </div>
          );
        })}

        {/* AUTHENTIC INLINE BASH PROMPT (NO BOX/BORDER) */}
        <div className="flex items-center gap-1.5 pt-1.5 mt-1 border-t border-white/5">
          <span className="text-emerald-400 font-bold">user@jwb-ide</span>
          <span className="text-gray-500">:</span>
          <span className="text-cyan-400 font-bold">~/workspace</span>
          <span className="text-purple-400 font-bold">(main)</span>
          <span className="text-emerald-400 font-bold">$</span>
          
          <input
            ref={inputRef}
            type="text"
            value={commandInput}
            onChange={e => setCommandInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder=""
            className="flex-1 bg-transparent border-0 outline-none ring-0 shadow-none text-white font-mono text-xs p-0 m-0 focus:outline-none focus:ring-0 focus:border-0 focus:shadow-none"
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
          />

          <span
            className="inline-block w-2 h-4 bg-emerald-400 rounded-sm shrink-0"
            style={{ animation: 'terminal-blink 1s step-end infinite' }}
          />

          {/* Minimal Floating Quick Action Buttons */}
          <div className="flex items-center gap-1.5 ml-auto opacity-70 hover:opacity-100 transition-opacity">
            <button
              onClick={e => {
                e.stopPropagation();
                executeCommand('fix all');
              }}
              disabled={isFixing}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold text-[10px] shadow active:scale-95 disabled:opacity-50"
              title="Invoke AI Copilot to fix compliance issues"
            >
              {isFixing ? <RefreshCw size={10} className="animate-spin" /> : <Sparkles size={10} className="text-amber-300" />}
              <span>AI FIX</span>
            </button>

            {onRunScan && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  executeCommand('scan');
                }}
                disabled={isScanning}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] shadow active:scale-95 disabled:opacity-50"
                title="Run scan"
              >
                <Play size={10} />
                <span>SCAN</span>
              </button>
            )}

            <button
              onClick={e => {
                e.stopPropagation();
                executeCommand('clear');
              }}
              className="p-1 text-gray-400 hover:text-white rounded hover:bg-white/10"
              title="Clear Console"
            >
              <Trash2 size={12} />
            </button>

            <button
              onClick={e => {
                e.stopPropagation();
                handleCopyLogs();
              }}
              className="p-1 text-gray-400 hover:text-white rounded hover:bg-white/10"
              title="Copy Terminal Logs"
            >
              {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes terminal-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
