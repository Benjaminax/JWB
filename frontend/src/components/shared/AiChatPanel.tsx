import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Trash2, User, Loader2, Copy, Check } from 'lucide-react';
import typingIcon from '../../assets/TYPING.webp';
import aiPic from '../../assets/AI PIC.webp';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
  // If the message was truncated for preview, fullContent holds the full text and truncated is true
  fullContent?: string;
  truncated?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface AiChatPanelProps {
  /** Optional initial context injected as a system message at the top of the chat */
  initialContext?: string;
  /** Quick action chips shown above the input */
  quickActions?: { label: string; prompt: string }[];
  /** Compact mode for IDE sidebar */
  compact?: boolean;
  /** Class name on root element */
  className?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Active workspace path on disk */
  workspacePath?: string | null;
  /** Active repository name */
  repoName?: string | null;
  /** List of current issues in workspace */
  issues?: Array<{ file: string; line: number; message: string; severity: string }>;
  /** Optional repository-scoped context payload for repo-aware replies */
  repoContext?: Record<string, any> | null;
  /** Optional workspace file snippets for repo-specific guidance */
  workspaceFiles?: Array<{ path: string; language?: string; content?: string; issues?: Array<{ line: number; message: string; severity: string }> }>;
  /** Optional key to identify this chat context */
  persistenceKey?: string;
  /** Target file path (when chat is focused on a single file) */
  targetFilePath?: string | null;
  /** Callback invoked when the assistant suggests a full-file correction and user accepts it */
  onApplyCodeSuggestion?: (filePath: string, newContent: string) => void;
  /** If provided, automatically send this prompt once when the component mounts or the value changes */
  autoPrompt?: string | null;
  /** Whether to use light mode */
  lightMode?: boolean;
}

function MessageBubble({ msg, compact, targetFilePath, onApplyCodeSuggestion, lightMode }: { msg: ChatMessage; compact: boolean; targetFilePath?: string | null; onApplyCodeSuggestion?: (filePath: string, newContent: string) => void; lightMode?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [applyInProgress, setApplyInProgress] = useState(false);
  const isUser = msg.role === 'user';

  const copy = () => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Extract code blocks quickly for potential "Apply" action
  const extractCodeBlocks = (text: string) => {
    const blocks: string[] = [];
    const re = /```(?:[a-zA-Z0-9_+-]*\n)?([\s\S]*?)```/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      blocks.push(m[1]);
    }
    return blocks;
  };

  // Simple markdown-like renderer
  const renderContent = (text: string) => {
    const lines = text.split('\n');
    const elems: React.ReactNode[] = [];
    let inCodeBlock = false;
    let codeBuffer: string[] = [];
    let codeKey = 0;

    const flushCodeBlock = (idx: number) => {
      if (codeBuffer.length === 0) return;
      const codeText = codeBuffer.join('\n');

      // If the code block contains a machine-readable TABLE_JSON section, render it as a table
      try {
        const trimmed = codeText.trim();
        if (trimmed.startsWith('TABLE_JSON')) {
          const jsonText = trimmed.replace(/^TABLE_JSON\s*\n?/, '');
          const parsed = JSON.parse(jsonText);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const headers = Object.keys(parsed[0]);
            elems.push(
              <div key={`code-table-${codeKey++}-${idx}`} className={`border rounded-md p-3 overflow-auto text-[12px] ${lightMode ? 'bg-gray-50 border-gray-200 text-gray-900' : 'bg-white/5 border border-white/10'}`}>
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr>
                      {headers.map((h, hi) => <th key={hi} className="pr-4 font-semibold">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.map((row: any, ri: number) => (
                      <tr key={ri} className={ri % 2 === 0 ? (lightMode ? 'bg-gray-250/50' : 'bg-white/2') : ''}>
                        {headers.map((h, hi) => <td key={hi} className="pr-4 align-top">{String(row[h] ?? '')}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
            codeBuffer = [];
            return;
          }
        }
      } catch (e) {
        // fall back to plain code block rendering if TABLE_JSON parsing fails
      }

      elems.push(
        <pre key={`code-${codeKey++}-${idx}`} className={`border rounded-md p-3 text-[12px] overflow-auto whitespace-pre-wrap ${lightMode ? 'bg-gray-50 border-gray-200 text-gray-900' : 'bg-white/5 border border-white/10'}`}><code>{codeText}</code></pre>
      );
      codeBuffer = [];
    };

    lines.forEach((line, i) => {
      // Toggle code fence
      if (line.startsWith('```')) {
        if (!inCodeBlock) {
          inCodeBlock = true;
          codeBuffer = [];
        } else {
          inCodeBlock = false;
          flushCodeBlock(i);
        }
        return;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        return;
      }

      // Headers
      if (line.startsWith('## ')) {
        elems.push(<h3 key={i} className={`font-bold text-sm mt-2 mb-1 ${lightMode ? 'text-gray-900' : 'text-white'}`}>{line.slice(3)}</h3>);
        return;
      }
      if (line.startsWith('### ')) {
        elems.push(<h4 key={i} className={`font-semibold text-xs mt-1.5 mb-0.5 ${lightMode ? 'text-gray-900' : 'text-white'}`}>{line.slice(4)}</h4>);
        return;
      }

      // Bullet points
      if (line.startsWith('- ') || line.startsWith('* ')) {
        const content = line.slice(2);
        elems.push(
          <div key={i} className="flex gap-1.5 items-start my-0.5">
            <span className="text-neutral-500 mt-0.5 shrink-0">•</span>
            <span dangerouslySetInnerHTML={{ __html: boldify(content, lightMode) }} />
          </div>
        );
        return;
      }

      // Numbered
      if (/^\d+\. /.test(line)) {
        const match = line.match(/^(\d+)\. (.*)$/);
        if (match) {
          elems.push(
            <div key={i} className="flex gap-1.5 items-start my-0.5">
              <span className="text-neutral-500 shrink-0 text-xs font-bold mt-0.5">{match[1]}.</span>
              <span dangerouslySetInnerHTML={{ __html: boldify(match[2], lightMode) }} />
            </div>
          );
          return;
        }
      }

      // Dividers
      if (line.trim() === '---') {
        elems.push(<hr key={i} className={`my-2 ${lightMode ? 'border-gray-200' : 'border-white/10'}`} />);
        return;
      }

      // Empty lines
      if (line.trim() === '') {
        elems.push(<div key={i} className="h-1.5" />);
        return;
      }

      // Normal text
      elems.push(<p key={i} className="leading-relaxed my-0.5" dangerouslySetInnerHTML={{ __html: boldify(line, lightMode) }} />);
    });

    // Flush if code block left open
    if (inCodeBlock) flushCodeBlock(lines.length);

    return elems;
  };

  // Compute code blocks present in the message (if any)
  const codeBlocks = extractCodeBlocks(msg.content || '');
  const hasApply = !isUser && codeBlocks.length > 0 && typeof onApplyCodeSuggestion === 'function' && targetFilePath;

  // If the assistant didn't include a code block but signaled a corrected file, allow requesting the explicit code
  const looksLikeCorrection = !isUser && !hasApply && /corrected|correct this file|corrected file|corrected version|corrected TypeScript|corrected JavaScript/i.test(msg.content || '');

  const requestCodeFromAssistant = async () => {
    if (!targetFilePath || typeof onApplyCodeSuggestion !== 'function') {
      window.alert('No target file selected to request code for.');
      return;
    }
    setApplyInProgress(true);
    try {
      const apiBase = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001';
      const prompt = `Please return only the full corrected content of the file ${targetFilePath} as a single code block wrapped in triple backticks, and do not include any additional commentary.`;
      const payload = { message: prompt, history: [], workspacePath: null, repoName: null, issues: [], responseStyle: 'detailed', useRepoContext: false };
      const res = await fetch(`${apiBase}/api/ai/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        window.alert(`AI request failed: ${res.status} ${txt}`);
        return;
      }
      const data = await res.json().catch(() => null);
      const aiText = data?.result || data?.answer || '';
      // Extract first code block
      const m = /```(?:[\s\S]*?\n)?([\s\S]*?)```/.exec(aiText);
      const code = m ? m[1] : aiText;
      if (!code || !code.trim()) {
        window.alert('The assistant did not return a code block.');
        return;
      }
      // Confirm before applying
      if (confirm(`Apply suggested code from AI to ${targetFilePath}? This will replace the in-memory editor contents.`)) {
        onApplyCodeSuggestion(targetFilePath, code);
      }
    } catch (err) {
      console.error('Requesting code from assistant failed', err);
      window.alert('Failed to request code from assistant. See console for details.');
    } finally {
      setApplyInProgress(false);
    }
  };

  return (
    <div className={`flex gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'} group`}>
      {/* Avatar */}
      <div className={`shrink-0 mt-1 ${isUser ? '' : ''}`}>
        {isUser
          ? <User size={16} className={lightMode ? 'text-gray-600' : 'text-white/70'} />
          : <img src={aiPic} alt="AI" className="w-8 h-8" />
        }
      </div>

      {/* Bubble */}
      <div className={`relative max-w-[85%] rounded-2xl px-3 py-2.5 text-xs leading-relaxed ${
        isUser
          ? (lightMode ? 'bg-gray-200 text-gray-900 rounded-tr-sm' : 'bg-white/10 text-white rounded-tr-sm')
          : (lightMode ? 'bg-gray-100 border border-gray-200 text-gray-800 rounded-tl-sm' : 'bg-neutral-900 border border-white/10 text-neutral-200 rounded-tl-sm')
      } ${compact ? 'text-[11px]' : 'text-xs'}`}>
        <div className="space-y-0.5">
          {renderContent(msg.content)}
        </div>

        {/* Copy button */}
        {!isUser && (
          <button
            onClick={copy}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-white/10"
          >
            {copied ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} className="text-neutral-500" />}
          </button>
        )}

        {/* Apply suggestion button (shown when assistant returned a code block and a target file is available) */}
        {hasApply && (
          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={() => {
                if (!targetFilePath) return;
                // For now apply the first code block as the suggested full-file content
                const suggestion = codeBlocks[0];
                try {
                  setApplyInProgress(true);
                  onApplyCodeSuggestion(targetFilePath, suggestion);
                } finally {
                  setApplyInProgress(false);
                }
              }}
              className="ml-auto inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[12px] font-bold rounded-lg transition-colors"
            >
              {applyInProgress ? 'Applying...' : 'Ask AI to fix →'}
            </button>
          </div>
        )}

        {/* If assistant described a correction but returned no code block, offer to request the explicit corrected file */}
        {!hasApply && looksLikeCorrection && (
          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={() => {
                requestCodeFromAssistant();
              }}
              className="ml-auto inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[12px] font-bold rounded-lg transition-colors"
            >
              {applyInProgress ? 'Requesting...' : 'Ask AI to fix →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function boldify(text: string, lightMode: boolean = false): string {
  const strongClass = lightMode ? 'text-gray-900 font-semibold' : 'text-white font-semibold';
  const codeClass = lightMode
    ? 'bg-gray-100 border border-gray-200 px-1 py-0.5 rounded text-[10px] font-mono text-emerald-700'
    : 'bg-white/10 px-1 py-0.5 rounded text-[10px] font-mono text-emerald-300';
  const emClass = lightMode ? 'text-neutral-600 italic' : 'text-neutral-300';

  return text
    .replace(/\*\*(.*?)\*\*/g, `<strong class="${strongClass}">$1</strong>`)
    .replace(/`(.*?)`/g, `<code class="${codeClass}">$1</code>`)
    .replace(/\*(.*?)\*/g, `<em class="${emClass}">$1</em>`);
}

function TypingIndicator({ lightMode }: { lightMode?: boolean }) {
  return (
    <div className="flex gap-2 items-start">
      <div className="shrink-0">
        <img src={typingIcon} alt="AI" className="w-8 h-8" />
      </div>
      <div className={`rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1 ${
        lightMode ? 'bg-gray-100 border border-gray-200' : 'bg-neutral-900 border border-white/10'
      }`}>
        <span className={`w-1.5 h-1.5 rounded-full animate-bounce ${lightMode ? 'bg-neutral-500' : 'bg-neutral-400'}`} style={{ animationDelay: '0ms', animationDuration: '0.8s' }} />
        <span className={`w-1.5 h-1.5 rounded-full animate-bounce ${lightMode ? 'bg-neutral-500' : 'bg-neutral-400'}`} style={{ animationDelay: '150ms', animationDuration: '0.8s' }} />
        <span className={`w-1.5 h-1.5 rounded-full animate-bounce ${lightMode ? 'bg-neutral-500' : 'bg-neutral-400'}`} style={{ animationDelay: '300ms', animationDuration: '0.8s' }} />
      </div>
    </div>
  );
}

export function AiChatPanel({
  initialContext,
  quickActions,
  compact = false,
  className = '',
  placeholder = 'Ask anything about compliance, code, or errors...',
  workspacePath = null,
  repoName = null,
  issues = [],
  repoContext = null,
  workspaceFiles = [],
  targetFilePath = null,
  onApplyCodeSuggestion,
  persistenceKey = undefined,
  autoPrompt = null,
  lightMode = false,
}: AiChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingRef = useRef<number | null>(null);
  const autoPromptSentRef = useRef<string | null>(null);
  const persistenceKeyRef = useRef<string | null>(null);

  const sessionIndexKey = persistenceKey ? `${persistenceKey}:sessions` : null;
  const currentPersistenceKey = persistenceKey && activeSessionId ? `${persistenceKey}:session:${activeSessionId}` : persistenceKey;

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages, isLoading]);

  useEffect(() => {
    if (!persistenceKey || typeof window === 'undefined') return;

    const loadSessions = () => {
      try {
        const stored = sessionIndexKey ? window.localStorage.getItem(sessionIndexKey) : null;
        const parsed = stored ? JSON.parse(stored) : null;
        const parsedSessions = Array.isArray(parsed?.sessions) ? parsed.sessions : (Array.isArray(parsed) ? parsed : null);
        const parsedActiveSessionId = typeof parsed?.activeSessionId === 'string' ? parsed.activeSessionId : null;
        if (Array.isArray(parsedSessions) && parsedSessions.length > 0) {
          setChatSessions(parsedSessions);
          setActiveSessionId(prev => {
            if (prev && parsedSessions.some((session: ChatSession) => session.id === prev)) {
              return prev;
            }
            if (parsedActiveSessionId && parsedSessions.some((session: ChatSession) => session.id === parsedActiveSessionId)) {
              return parsedActiveSessionId;
            }
            return parsedSessions[0].id;
          });
          return;
        }
      } catch (err) {
        console.warn('Failed to restore AI chat sessions:', err);
      }

      const defaultSession: ChatSession = {
        id: `conv-${Date.now()}`,
        title: 'New Conversation',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setChatSessions([defaultSession]);
      setActiveSessionId(defaultSession.id);
    };

    loadSessions();
    persistenceKeyRef.current = persistenceKey;
  }, [persistenceKey, sessionIndexKey]);

  useEffect(() => {
    if (!currentPersistenceKey || typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(currentPersistenceKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setMessages(parsed);
          return;
        }
      }
    } catch (err) {
      console.warn('Failed to restore AI chat history:', err);
    }
    setMessages([]);
  }, [currentPersistenceKey]);

  useEffect(() => {
    if (!currentPersistenceKey || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(currentPersistenceKey, JSON.stringify(messages));
    } catch (err) {
      console.warn('Failed to persist AI chat history, retrying with a trimmed history snapshot:', err);
      try {
        const trimmedMessages = messages.slice(-20);
        window.localStorage.setItem(currentPersistenceKey, JSON.stringify(trimmedMessages));
      } catch {
        console.warn('Could not persist AI chat history because local storage is full.');
      }
    }
  }, [messages, currentPersistenceKey]);

  useEffect(() => {
    if (!sessionIndexKey || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(sessionIndexKey, JSON.stringify({ activeSessionId, sessions: chatSessions }));
    } catch (err) {
      console.warn('Failed to persist AI chat sessions:', err);
    }
  }, [activeSessionId, chatSessions, sessionIndexKey]);

  const animateText = useCallback((text: string, onDone: () => void) => {
    // Cancel any existing animation
    if (typingRef.current) {
      clearTimeout(typingRef.current);
      typingRef.current = null;
    }

    setIsTyping(true);
    setDisplayedText('');

    // Split into grapheme clusters when possible to avoid breaking combined characters
    let segments: string[];
    try {
      if (typeof (Intl as any) !== 'undefined' && (Intl as any).Segmenter) {
        const seg = new (Intl as any).Segmenter(undefined, { granularity: 'grapheme' });
        segments = Array.from(seg.segment(text), (s: any) => s.segment);
      } else {
        segments = Array.from(text);
      }
    } catch (e) {
      segments = Array.from(text);
    }

    const perSegmentMs = 8; // typing speed per grapheme

    // Determine the first whole word (including one trailing space if present)
    const firstWordMatch = text.match(/^(\S+)(\s?)/);
    if (firstWordMatch && firstWordMatch[0]) {
      const firstChunk = firstWordMatch[0];
      // If the whole text is just that word, render all and finish
      if (firstChunk.length >= text.length) {
        setDisplayedText(text);
        typingRef.current = null;
        setIsTyping(false);
        onDone();
        return;
      }

      // Find how many grapheme segments make up that first chunk
      let acc = 0;
      let n = 0;
      while (n < segments.length && acc < firstChunk.length) {
        acc += segments[n].length;
        n++;
      }

      // Show the first word (and trailing space if present) immediately
      if (n > 0) {
        setDisplayedText(segments.slice(0, n).join(''));
      } else {
        // fallback: show first grapheme
        if (segments.length > 0) setDisplayedText(segments[0]);
        n = 1;
      }

      let i = n;
      const step = () => {
        if (i < segments.length) {
          setDisplayedText(prev => prev + segments[i]);
          i++;
          typingRef.current = window.setTimeout(step, perSegmentMs);
        } else {
          typingRef.current = null;
          setIsTyping(false);
          onDone();
        }
      };

      typingRef.current = window.setTimeout(step, perSegmentMs);
      return;
    }

    // No first-word match (maybe empty or whitespace-only) — fallback to grapheme flow
    if (segments.length === 0) {
      setIsTyping(false);
      onDone();
      return;
    }

    // Default: show first grapheme then animate the rest
    let i = 0;
    setDisplayedText(segments[0]);
    i = 1;
    const step = () => {
      if (i < segments.length) {
        setDisplayedText(prev => prev + segments[i]);
        i++;
        typingRef.current = window.setTimeout(step, perSegmentMs);
      } else {
        typingRef.current = null;
        setIsTyping(false);
        onDone();
      }
    };
    typingRef.current = window.setTimeout(step, perSegmentMs);
  }, []);

  const sendMessage = useCallback(async (promptOverride?: string) => {
    let text = (promptOverride || input).trim();
    if (!text || isLoading) return;

    // If the user asked for an expansion (exact phrase 'explain more'), build an expansion request
    const isExplainMore = text.toLowerCase() === 'explain more';
    if (isExplainMore) {
      // find the last assistant message
      const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant');
      const contextText = lastAssistant?.fullContent || lastAssistant?.content || '';
      if (!contextText) {
        // Nothing to expand on
        setMessages(prev => [...prev, { role: 'assistant', content: 'There is nothing earlier to expand on.', timestamp: new Date().toISOString() }]);
        setInput('');
        return;
      }
      // Replace text with an instruction to expand the prior content
      text = `Please explain more about the previous answer and expand with details. Previous answer:\n\n${contextText}`;
    }

    const userMsg: ChatMessage = { role: 'user', content: text, timestamp: new Date().toISOString() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    // Track if this is the first message to set title from AI response
    const isFirstMessage = messages.length === 0;

    // Build history for API
    const history = messages.map(m => ({ role: m.role, content: m.content }));
    if (initialContext && messages.length === 0) {
      history.unshift({ role: 'user', content: `[Context]: ${initialContext}` });
    }

    try {
        const apiBase = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001';
        const endpoint = `${apiBase}/api/ai/chat`;

        // Build a short repo summary from common files (README, package.json) to help the assistant learn the repo
        const makeRepoSummary = (files: typeof workspaceFiles) => {
       try {
         const normalized = (files || []);
         // pick README.md, package.json, or the first few files as hints
         const readme = normalized.find((f: any) => /readme(\.|$)/i.test(f.path));
         const pkg = normalized.find((f: any) => /package.json$/i.test(f.path));
         let summary = '';
         if (pkg && pkg.content) {
           try {
             const pj = JSON.parse(pkg.content);
             if (pj.name) summary += `Name: ${pj.name}. `;
             if (pj.description) summary += `Description: ${pj.description}. `;
             if (pj.scripts) summary += `Has scripts: ${Object.keys(pj.scripts).slice(0,3).join(', ')}. `;
           } catch (e) {
             summary += (pkg.content || '').slice(0, 800) + ' ';
           }
         }
         if (readme && readme.content) {
           summary += '\n' + readme.content.slice(0, 1400);
         }
         if (!summary) {
           // fallback: include a list of top-level files
           summary = 'Files: ' + normalized.slice(0, 10).map((f: any) => f.path).join(', ');
         }
         return summary.slice(0, 2000);
       } catch (e) {
         return '';
       }
        };

        const repoSummary = makeRepoSummary(workspaceFiles || []);

        // Add a small request-unique variation hint to nudge the model to rephrase between requests
        const variationId = Math.floor(Math.random() * 100000);
        const variationNote = `Variation-ID: ${variationId}. Rephrase compared to previous replies.`;

        // Comprehensive professional system prompt
        const systemPrompt = `You are JWB CORE AI, an intelligent assistant capable of handling any question with accuracy and professionalism.

## Core Capabilities:
- **Answer Any Question**: Handle general knowledge, technical questions, compliance inquiries, code analysis, and any other topics the user asks about
- **Provide Accurate Information**: Give precise, well-researched answers based on current knowledge
- **Be Helpful and Professional**: Maintain a professional, helpful tone in all responses
- **Adapt to Context**: Adjust response style based on the question type and context

## Specialized Expertise Areas:
- **Healthcare Compliance**: HIPAA, GDPR, FHIR, HITRUST, SOC 2, ISO 27001
- **App Store Guidelines**: Apple App Store, Google Play Store policies
- **Code Analysis**: Security, performance, best practices, debugging
- **Technical Documentation**: APIs, frameworks, libraries, systems
- **General Knowledge**: Any topic the user inquires about

## Response Standards:
1. **Accuracy First**: Provide factually correct information. If uncertain, acknowledge limitations
2. **Comprehensive Coverage**: Address all aspects of the question thoroughly
3. **Clear Structure**: Use headings, bullet points, and code blocks for readability
4. **Actionable Advice**: Give practical, implementable recommendations
5. **Context Awareness**: Consider the user's specific situation and constraints
6. **Professional Tone**: Maintain appropriate professionalism for the context

## When Handling Code:
- Analyze thoroughly with line-specific feedback
- Provide working code examples
- Explain the "why" behind recommendations
- Consider security, performance, and maintainability

## When Answering Questions:
- Provide complete, well-structured answers
- Include relevant examples and references
- Anticipate follow-up questions
- Offer additional resources when helpful

## Adaptive Response Style:
- For technical questions: Be detailed and precise
- For compliance questions: Reference specific regulations
- For general questions: Be comprehensive and clear
- For simple questions: Be concise but complete

Your goal is to provide the most accurate, helpful, and professional response to every question, regardless of topic or complexity.

${variationNote}`;

        // Prepend system prompt for comprehensive responses
        const outgoingHistory = [
          { role: 'system', content: systemPrompt },
          ...history
        ];

        const payload = {
          sessionId: currentPersistenceKey || repoName || workspacePath || `session-${Date.now()}`,
          message: text,
          history: outgoingHistory,
          workspacePath,
          repoName,
          issues,
          repoContext,
          // request detailed replies from the server by default
          responseStyle: 'detailed',
          useRepoContext: Boolean(repoContext || repoSummary),
          repoSummary,
          workspaceFiles: (workspaceFiles || []).slice(0, 12).map(file => ({
            path: file.path,
            language: file.language,
            content: file.content,
            issues: (file.issues || []).slice(0, 3),
          }))
        };

        console.debug('AI chat request', { endpoint, payload });
        const res = await fetch(endpoint, {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify(payload),
        });

      // Handle non-2xx responses explicitly so the UI shows helpful feedback
      let data: any = null;
      try {
        data = await res.json();
      } catch (err) {
        const txt = await res.text().catch(() => 'Unable to read response');
        console.error('AI chat non-JSON response:', res.status, txt);
        setIsLoading(false);
        setMessages(prev => [...prev, { role: 'assistant', content: `Server error: ${res.status} ${txt}`, timestamp: new Date().toISOString() }]);
        return;
      }

      if (!res.ok) {
        // Server returned an error status with JSON body
        const errMsg = data?.error || data?.message || JSON.stringify(data) || `HTTP ${res.status}`;
        console.warn('AI chat error response:', res.status, errMsg);
        setIsLoading(false);
        setMessages(prev => [...prev, { role: 'assistant', content: `Server error: ${errMsg}`, timestamp: new Date().toISOString() }]);
        return;
      }

      const aiText = data.result || 'I had trouble processing that. Please try again.';

      setIsLoading(false);

      // Update conversation title based on AI's first response
      if (isFirstMessage && activeSessionId) {
        // Extract a meaningful title from the AI response
        const lines = aiText.split('\n').filter((line: string) => line.trim());
        const title = lines.length > 0 
          ? (lines[0].length > 30 ? lines[0].slice(0, 30) + '...' : lines[0])
          : 'New Conversation';
        setChatSessions(prev => prev.map(session => 
          session.id === activeSessionId 
            ? { ...session, title, updatedAt: new Date().toISOString() }
            : session
        ));
      }

      // Previously we showed only a short preview for long replies. Show full replies now.
      // For very large responses (which would be slow to animate), append the full text immediately instead of animating.
      const FULL_DISPLAY_THRESHOLD = 2000; // characters over this will be inserted immediately
      const placeholder: ChatMessage = { role: 'assistant', content: '', timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, placeholder]);

      if (aiText.length > FULL_DISPLAY_THRESHOLD) {
        // Very long — insert immediately to avoid excessively long typing animation
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: aiText, timestamp: new Date().toISOString() };
          return updated;
        });
        setDisplayedText('');
      } else {
        // Animate the full response (it's a reasonable length)
        animateText(aiText, () => {
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: 'assistant', content: aiText, timestamp: new Date().toISOString() };
            return updated;
          });
          setDisplayedText('');
        });
      }

    } catch {
      setIsLoading(false);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Connection error. Please check that the backend server is running.',
        timestamp: new Date().toISOString()
      }]);
    }
  }, [input, isLoading, messages, initialContext, animateText, issues, repoContext, workspaceFiles, workspacePath, repoName, activeSessionId]);

  // If parent provided an autoPrompt, send it once when it changes.
  // Reset the send guard when autoPrompt is cleared so repeated identical prompts can be retried.
  useEffect(() => {
    if (!autoPrompt) {
      autoPromptSentRef.current = null;
      return;
    }
    if (autoPromptSentRef.current === autoPrompt) return;
    autoPromptSentRef.current = autoPrompt;
    const t = window.setTimeout(() => {
      sendMessage(autoPrompt);
    }, 120);
    return () => window.clearTimeout(t);
  }, [autoPrompt, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const createNewConversation = () => {
    if (!persistenceKey) {
      clearChat();
      return;
    }

    const newSession: ChatSession = {
      id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: 'New Conversation',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setChatSessions(prev => [...prev, newSession]);
    setActiveSessionId(newSession.id);
    setMessages([]);
    setDisplayedText('');
    if (typingRef.current) {
      clearTimeout(typingRef.current);
      typingRef.current = null;
    }
    setIsTyping(false);
  };

  const clearChat = () => {
    setMessages([]);
    setDisplayedText('');
    if (typingRef.current) {
      clearTimeout(typingRef.current);
      typingRef.current = null;
    }
    setIsTyping(false);
  };

  const lastMsgIndex = messages.length - 1;

  return (
    <div className={`flex flex-col h-full ${lightMode ? 'bg-white' : 'bg-[#070709]'} ${className} ai-chat-theme-container`}>
      {/* Header */}
      <div className={`flex items-center justify-between border-b shrink-0 ${compact ? 'px-4 py-3' : 'px-5 py-4'} ${lightMode ? 'border-gray-200' : 'border-white/10'}`}>
        <div className="flex items-center gap-2">
          <img src={aiPic} alt="AI" className="w-8 h-8" />
          <span className={`font-bold ${compact ? 'text-xs' : 'text-sm'} ${lightMode ? 'text-gray-900' : 'text-white'}`}>JWB AI</span>
          <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse`} />
        </div>
        {messages.length > 0 && (
          <button onClick={clearChat} className={`flex items-center gap-1 transition-colors ${lightMode ? 'text-gray-500 hover:text-gray-900' : 'text-neutral-500 hover:text-white'}`}>
            <Trash2 size={12} />
            <span className="text-[10px]">Clear</span>
          </button>
        )}
      </div>
 
      {persistenceKey && (
        <div className={`flex items-center justify-between gap-2 border-b px-4 py-3 text-xs ${lightMode ? 'border-gray-200 text-gray-600' : 'border-white/10 text-neutral-300'}`}>
          <div className="flex items-center gap-2">
            <span className={`uppercase tracking-[0.18em] ${lightMode ? 'text-gray-500' : 'text-neutral-500'}`}>Conversation</span>
            <select
              value={activeSessionId || ''}
              onChange={e => setActiveSessionId(e.target.value)}
              className={`border text-xs rounded-lg px-2 py-1 ${lightMode ? 'bg-white border-gray-300 text-gray-900' : 'bg-neutral-950 border-white/10 text-white'}`}
            >
              {chatSessions.map(session => (
                <option key={session.id} value={session.id}>{session.title}</option>
              ))}
            </select>
          </div>
          <button
            onClick={createNewConversation}
            className={`rounded-full border px-3 py-1 text-[11px] transition ${lightMode ? 'border-gray-300 bg-gray-100 text-gray-900 hover:bg-gray-200' : 'border-white/10 bg-white/5 text-white hover:bg-white/10'}`}
          >
            + New conversation
          </button>
        </div>
      )}
 
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-8">
            <img src={aiPic} alt="AI" className={`${compact ? 'w-14 h-14' : 'w-16 h-16'}`} />
            <div>
              <p className={`font-semibold ${compact ? 'text-xs' : 'text-sm'} ${lightMode ? 'text-gray-900' : 'text-white'}`}>JWB CORE AI</p>
              <p className={`mt-1 ${compact ? 'text-[10px]' : 'text-xs'} ${lightMode ? 'text-gray-600' : 'text-neutral-300'}`}>
                Ask about HIPAA, GDPR, FHIR, paste code or errors
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, i) => {
          const isLast = i === lastMsgIndex;
          const showTyping = isLast && msg.role === 'assistant' && isTyping;
          return (
            <MessageBubble
              key={i}
              compact={compact}
              msg={showTyping ? { ...msg, content: displayedText } : msg}
              targetFilePath={targetFilePath}
              onApplyCodeSuggestion={onApplyCodeSuggestion}
              lightMode={lightMode}
            />
          );
        })}

        {isLoading && !isTyping && <TypingIndicator lightMode={lightMode} />}
        <div ref={bottomRef} />
      </div>

      {/* Quick actions */}
      {quickActions && messages.length === 0 && (
        <div className={`flex flex-wrap gap-1.5 px-4 pb-2 shrink-0`}>
          {quickActions.map((qa, i) => (
            <button
              key={i}
              onClick={() => sendMessage(qa.prompt)}
              className={`px-2.5 py-1 border rounded-full text-[10px] transition-all ${lightMode ? 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-700 hover:text-gray-900' : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-white'}`}
            >
              {qa.label}
            </button>
          ))}
        </div>
      )}

      {/* Input — AI command bar */}
      <div className={`shrink-0 ${compact ? 'p-2.5' : 'p-4'}`}>
        <div
          className={`relative rounded-2xl border backdrop-blur-sm transition-all focus-within:ring-1 focus-within:ring-neutral-600/30 ${compact ? 'px-3 py-2' : 'px-4 py-3'} ${lightMode ? 'border-gray-300 bg-gray-100/50 focus-within:ring-gray-400/30' : 'border-white/10 bg-neutral-900/50'}`}
        >
          <div className="flex items-end gap-2.5">
            
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, compact ? 96 : 140) + 'px';
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              rows={1}
              style={{ resize: 'none', height: 'auto', minHeight: compact ? '22px' : '28px', maxHeight: compact ? '96px' : '140px', overflow: 'hidden' }} onWheel={(e) => { e.preventDefault(); }}
              className={`flex-1 rounded-lg outline-none leading-relaxed ${compact ? 'text-[11px] py-1 px-2' : 'text-sm py-2 px-3'} ${lightMode ? 'bg-white text-gray-900 placeholder:text-gray-400' : 'bg-neutral-800/30 text-white placeholder:text-neutral-400'}`}
            />
            <button
              onClick={() => sendMessage()}
              disabled={isLoading || !input.trim()}
              title="Send message"
              className={`shrink-0 rounded-xl flex items-center justify-center transition-all disabled:opacity-35 ${
                input.trim() && !isLoading
                  ? `${lightMode ? 'bg-gray-600 hover:bg-gray-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`
                  : `${lightMode ? 'bg-transparent border border-gray-300 text-gray-400 hover:bg-gray-100' : 'bg-transparent border border-white/10 text-neutral-400 hover:bg-white/2'}`
              } ${compact ? 'w-8 h-8' : 'w-9 h-9'}`}
            >
              {isLoading
                ? <Loader2 size={compact ? 13 : 14} className="animate-spin" />
                : <Send size={compact ? 13 : 14} />
              }
            </button>
          </div>
          
        </div>
      </div>
    </div>
  );
}
