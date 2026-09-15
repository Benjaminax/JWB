import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Copy, Check, Play, Sparkles, RefreshCw, Trash2, Terminal } from 'lucide-react';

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
          text: `JWB Terminal Reference:\n  recommend / fix    Get AI-recommended fixes for detected issues\n  scan / rerun       Trigger full repository compliance scan\n  export [json|txt]  Export terminal log buffer\n  clear              Clear terminal scrollback buffer\n  help               Show this help menu`,
          timestamp: ts,
        });
        break;

      case 'fix':
      case 'remediate':
      case 'recommend':
      case 'ai-fix':
        outputLines.push({
          type: 'info',
          text: `Analyzing workspace findings to generate recommendations...`,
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
              { type: 'success', text: `✓ Recommendations generated. Review the AI panel for suggested fixes.`, timestamp: doneTs }
            ]);
          } catch (err: any) {
            const errTs = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
            setCustomConsoleLogs(prev => [
              ...prev,
              { type: 'error', text: `✗ Error: ${err.message || 'Execution failed'}`, timestamp: errTs }
            ]);
          } finally {
            setIsFixing(false);
          }
        } else {
          outputLines.push({ type: 'warning', text: `Connect a workspace to generate recommendations.`, timestamp: ts });
          setIsFixing(false);
        }
        return;

      case 'scan':
      case 'rerun':
      case 'rescan':
        outputLines.push({
          type: 'info',
          text: `Running compliance scan across all AF-HIT engines...`,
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
          text: `bash: ${mainCmd}: command not found. Type "help" for available commands.`,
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
        return (
          <span
            key={idx}
            className="underline cursor-pointer"
            style={{ color: isDark ? '#e6e6e6' : '#424242', textDecorationColor: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)' }}
          >
            {part}
          </span>
        );
      }
      if (/ERR-\d+/.test(part)) {
        return (
          <span
            key={idx}
            className="px-1 rounded font-mono font-bold"
            style={{
              background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
              color: isDark ? '#f87171' : '#dc2626',
            }}
          >
            {part}
          </span>
        );
      }
      if (/http[s]?:\/\/[^\s]+/.test(part)) {
        return (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noreferrer"
            style={{ color: isDark ? '#9ca3af' : '#6b7280', textDecoration: 'underline' }}
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };

  // Themed type colors that match the app palette
  const typeColors: Record<TerminalLine['type'], string> = isDark
    ? {
        success: '#10b981',   // emerald — app success token
        warning: '#f59e0b',   // amber — app warning token
        error:   '#f87171',   // muted red
        info:    '#9ca3af',   // muted gray — muted foreground token
        system:  '#e6e6e6',   // foreground token
      }
    : {
        success: '#059669',
        warning: '#d97706',
        error:   '#dc2626',
        info:    '#6b7280',
        system:  '#424242',
      };

  // Derived theme values
  const bg           = isDark ? '#000000' : '#ffffff';
  const border       = isDark ? 'rgba(255,255,255,0.08)' : '#eeeeee';
  const promptUser   = isDark ? '#e6e6e6' : '#424242';
  const promptPath   = isDark ? '#9ca3af' : '#757575';
  const promptBranch = isDark ? '#9ca3af' : '#9e9e9e';
  const inputColor   = isDark ? '#e6e6e6' : '#212121';
  const cursorColor  = isDark ? '#ffffff' : '#000000';
  const dimText      = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)';

  return (
    <div
      className={`w-full h-full flex flex-col flex-1 ${className}`}
      style={{ background: bg, fontFamily: "'Consolas', 'Cascadia Code', 'Fira Code', 'Monaco', monospace" }}
      onClick={() => inputRef.current?.focus()}
    >
      {/* ── Toolbar ── */}
      <div
        className="flex items-center justify-between px-4 py-2 shrink-0"
        style={{ borderBottom: `1px solid ${border}` }}
      >
        {/* Left: branding */}
        <div className="flex items-center gap-2">
          <Terminal size={12} style={{ color: dimText }} />
          <span
            className="text-[10px] uppercase tracking-widest font-semibold"
            style={{ color: dimText, fontFamily: "'Inter Tight', 'Plus Jakarta Sans', sans-serif" }}
          >
            Terminal
          </span>
        </div>

        {/* Right: action buttons */}
        <div className="flex items-center gap-1">
          {/* AI Recommend */}
          <button
            onClick={e => {
              e.stopPropagation();
              executeCommand('recommend all');
            }}
            disabled={isFixing}
            title="Get AI-recommended fixes for detected compliance issues"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider transition-all active:scale-95 disabled:opacity-40"
            style={{
              fontFamily: "'Inter Tight', 'Plus Jakarta Sans', sans-serif",
              background: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
              color: isDark ? '#e6e6e6' : '#424242',
              border: `1px solid ${border}`,
            }}
          >
            {isFixing
              ? <RefreshCw size={9} style={{ animation: 'terminal-spin 1s linear infinite' }} />
              : <Sparkles size={9} />
            }
            <span>Recommend</span>
          </button>

          {/* Scan */}
          {onRunScan && (
            <button
              onClick={e => {
                e.stopPropagation();
                executeCommand('scan');
              }}
              disabled={isScanning}
              title="Run compliance scan"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider transition-all active:scale-95 disabled:opacity-40"
              style={{
                fontFamily: "'Inter Tight', 'Plus Jakarta Sans', sans-serif",
                background: isDark ? '#ffffff' : '#000000',
                color: isDark ? '#000000' : '#ffffff',
              }}
            >
              {isScanning
                ? <RefreshCw size={9} style={{ animation: 'terminal-spin 1s linear infinite' }} />
                : <Play size={9} />
              }
              <span>Scan</span>
            </button>
          )}

          {/* Divider */}
          <div className="w-px h-4 mx-0.5" style={{ background: border }} />

          {/* Clear */}
          <button
            onClick={e => {
              e.stopPropagation();
              executeCommand('clear');
            }}
            title="Clear console"
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: dimText }}
            onMouseEnter={e => (e.currentTarget.style.color = isDark ? '#e6e6e6' : '#212121')}
            onMouseLeave={e => (e.currentTarget.style.color = dimText)}
          >
            <Trash2 size={11} />
          </button>

          {/* Copy logs */}
          <button
            onClick={e => {
              e.stopPropagation();
              handleCopyLogs();
            }}
            title="Copy terminal logs"
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: dimText }}
            onMouseEnter={e => (e.currentTarget.style.color = isDark ? '#e6e6e6' : '#212121')}
            onMouseLeave={e => (e.currentTarget.style.color = dimText)}
          >
            {copied ? <Check size={11} style={{ color: '#10b981' }} /> : <Copy size={11} />}
          </button>
        </div>
      </div>

      {/* ── Log buffer ── */}
      <div
        ref={containerRef}
        className="flex-1 w-full overflow-y-auto overflow-x-hidden px-4 py-3 space-y-0.5 cursor-text"
        style={{ fontSize: '11px', lineHeight: '1.6', background: bg }}
      >
        {/* Hint line */}
        <div className="mb-2 text-[10px]" style={{ color: dimText, fontFamily: "'Inter Tight', sans-serif" }}>
          JWB Terminal v2.4.0 — type{' '}
          <span style={{ color: isDark ? '#e6e6e6' : '#424242' }}>"recommend"</span>
          {' '}or{' '}
          <span style={{ color: isDark ? '#e6e6e6' : '#424242' }}>"scan"</span>
        </div>

        {allLines.map((line, i) => (
          <div key={i} className="flex items-start gap-2.5 px-0.5 rounded transition-colors hover:bg-white/[0.02]">
            {line.timestamp && (
              <span className="text-[10px] shrink-0 pt-px" style={{ color: dimText, fontVariantNumeric: 'tabular-nums' }}>
                {line.timestamp}
              </span>
            )}
            <span
              className="flex-1 whitespace-pre-wrap break-all"
              style={{ color: typeColors[line.type] }}
            >
              {formatLogText(line.text)}
            </span>
          </div>
        ))}

        {/* ── Inline bash prompt ── */}
        <div
          className="flex items-center gap-1 pt-2 mt-1"
          style={{ borderTop: `1px solid ${border}` }}
        >
          <span style={{ color: promptUser }}>user@jwb-ide</span>
          <span style={{ color: dimText }}>:</span>
          <span style={{ color: promptPath }}>~/workspace</span>
          <span style={{ color: promptBranch }}> (main)</span>
          <span style={{ color: promptUser }}> $</span>

          <input
            ref={inputRef}
            type="text"
            value={commandInput}
            onChange={e => setCommandInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder=""
            className="flex-1 border-0 outline-none ring-0 shadow-none p-0 m-0 ml-1 focus:outline-none focus:ring-0"
            style={{
              background: 'transparent',
              color: inputColor,
              fontFamily: 'inherit',
              fontSize: 'inherit',
            }}
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
          />

          {/* Blinking cursor */}
          <span
            className="inline-block w-[7px] h-[14px] rounded-sm shrink-0"
            style={{ background: cursorColor, animation: 'terminal-blink 1s step-end infinite', opacity: 0.8 }}
          />
        </div>
      </div>

      <style>{`
        @keyframes terminal-blink {
          0%, 100% { opacity: 0.8; }
          50% { opacity: 0; }
        }
        @keyframes terminal-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
