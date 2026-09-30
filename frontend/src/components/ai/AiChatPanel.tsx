import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Trash2, User, Loader2, Copy, Check, ImagePlus, MonitorUp, X } from 'lucide-react';
import typingIcon from '../../assets/TYPING.webp';
import aiPic from '../../assets/AI PIC.webp';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: ChatImageAttachment[];
  timestamp?: string;
  // If the message was truncated for preview, fullContent holds the full text and truncated is true
  fullContent?: string;
  truncated?: boolean;
}

interface ChatImageAttachment {
  name: string;
  type: string;
  size: number;
  dataUrl?: string;
}

function messagesForStorage(messages: ChatMessage[]): ChatMessage[] {
  return messages.map(({ attachments, ...message }) => ({
    ...message,
    ...(attachments?.length ? {
      attachments: attachments.map(({ name, type, size }) => ({ name, type, size })),
    } : {}),
  }));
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
  /** Callback kept for API compatibility but AI never patches files — suggestions are copy-only */
  onApplyCodeSuggestion?: (filePath: string, newContent: string) => void;
  /** If provided, automatically send this prompt once when the component mounts or the value changes */
  autoPrompt?: string | null;
  onAutoPromptConsumed?: () => void;
  /** Whether to use light mode */
  lightMode?: boolean;
}

function MessageBubble({ msg, compact, lightMode }: { msg: ChatMessage; compact: boolean; lightMode?: boolean }) {
  const [copied, setCopied] = useState(false);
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
  // Show a Copy button whenever the assistant returns a code block — never auto-apply.
  const hasCodeBlock = !isUser && codeBlocks.length > 0;

  const [codeCopied, setCodeCopied] = useState(false);
  const copyCode = () => {
    navigator.clipboard.writeText(codeBlocks[0] || '').then(() => {
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 1800);
    });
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
        {msg.attachments?.length ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {msg.attachments.map((attachment, index) => (
              attachment.dataUrl ? (
                <img key={`${attachment.name}-${index}`} src={attachment.dataUrl} alt={attachment.name} className="max-h-44 max-w-[240px] rounded-lg object-contain" />
              ) : (
                <span key={`${attachment.name}-${index}`} className={`rounded-md border px-2 py-1 text-[10px] ${lightMode ? 'border-gray-200 bg-white text-gray-600' : 'border-white/10 bg-white/5 text-neutral-300'}`}>
                  {attachment.name}
                </span>
              )
            ))}
          </div>
        ) : null}

        {/* Copy message button */}
        {!isUser && (
          <button
            onClick={copy}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-white/10"
          >
            {copied ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} className="text-neutral-500" />}
          </button>
        )}

        {/* When AI returns a code block, offer Copy — never auto-apply to any file */}
        {hasCodeBlock && (
          <div className="mt-2 flex items-center gap-2">
            <span className={`text-[10px] ${lightMode ? 'text-gray-500' : 'text-neutral-500'}`}>
              Review the suggestion above and apply changes manually in your editor.
            </span>
            <button
              onClick={copyCode}
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-colors"
              style={{
                background: lightMode ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)',
                color: lightMode ? '#424242' : '#e6e6e6',
                border: lightMode ? '1px solid #eeeeee' : '1px solid rgba(255,255,255,0.1)',
              }}
            >
              {codeCopied ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
              {codeCopied ? 'Copied' : 'Copy code'}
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

export const AiChatPanel = function AiChatPanel({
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
  targetFilePath: _targetFilePath = null,
  onApplyCodeSuggestion: _onApplyCodeSuggestion,
  persistenceKey = undefined,
  autoPrompt = null,
  onAutoPromptConsumed,
  lightMode = false,
}: AiChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<ChatImageAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [isCapturingScreen, setIsCapturingScreen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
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
      window.localStorage.setItem(currentPersistenceKey, JSON.stringify(messagesForStorage(messages)));
    } catch (err) {
      console.warn('Failed to persist AI chat history, retrying with a trimmed history snapshot:', err);
      try {
        const trimmedMessages = messagesForStorage(messages.slice(-20));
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

  const handleImageFiles = async (files: File[]) => {
    const imageFiles = files.filter((file) => file.type.startsWith('image/'));
    const oversizedFiles = imageFiles.filter((file) => file.size > 2 * 1024 * 1024);
    const availableSlots = Math.max(0, 4 - pendingAttachments.length);
    const acceptedFiles = imageFiles.filter((file) => file.size <= 2 * 1024 * 1024).slice(0, availableSlots);
    const rejectedCount = files.length - acceptedFiles.length;

    if (!acceptedFiles.length) {
      setAttachmentError(rejectedCount ? 'Attach up to 4 images, 2 MB each.' : 'Choose an image file.');
      return;
    }

    setAttachmentError(oversizedFiles.length || rejectedCount > oversizedFiles.length
      ? 'Some files were skipped. Attach up to 4 images, 2 MB each.'
      : '');

    const loadedAttachments = await Promise.all(acceptedFiles.map((file) => new Promise<ChatImageAttachment | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string'
        ? { name: file.name, type: file.type, size: file.size, dataUrl: reader.result }
        : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    })));
    setPendingAttachments((previous) => [...previous, ...loadedAttachments.filter((attachment): attachment is ChatImageAttachment => Boolean(attachment))]);
  };

  const captureScreen = async () => {
    if (pendingAttachments.length >= 4) {
      setAttachmentError('Remove an image before attaching another.');
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setAttachmentError('Screen capture is unavailable here. Attach an image file instead.');
      return;
    }

    setIsCapturingScreen(true);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();
      await new Promise<void>((resolve) => {
        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) resolve();
        else video.addEventListener('loadeddata', () => resolve(), { once: true });
      });

      const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      const size = Math.round((dataUrl.length * 3) / 4);
      if (size > 2 * 1024 * 1024) {
        setAttachmentError('Capture is larger than 2 MB. Try a smaller window or attach a compressed image.');
        return;
      }

      setPendingAttachments((previous) => [...previous, {
        name: `screen-capture-${Date.now()}.jpg`,
        type: 'image/jpeg',
        size,
        dataUrl,
      }]);
      setAttachmentError('');
    } catch {
      setAttachmentError('Screen capture was cancelled or failed.');
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
      setIsCapturingScreen(false);
    }
  };

  const sendMessage = useCallback(async (promptOverride?: string) => {
    let text = (promptOverride || input).trim();
    const attachmentsToSend = pendingAttachments;
    if (!text && attachmentsToSend.length) text = 'Please review the attached image(s).';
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

    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      ...(attachmentsToSend.length ? { attachments: attachmentsToSend } : {}),
      timestamp: new Date().toISOString(),
    };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setPendingAttachments([]);
    setAttachmentError('');
    setIsLoading(true);

    // Track if this is the first message to set title from AI response
    const isFirstMessage = messages.length === 0;

    // Build history for API
    const history = messages.map(m => ({
      role: m.role,
      content: m.attachments?.length
        ? `${m.content}\n[Attached image files: ${m.attachments.map((attachment) => attachment.name).join(', ')}. Image contents are not available to the text-only assistant.]`
        : m.content,
    }));
    if (initialContext && messages.length === 0) {
      history.unshift({ role: 'user', content: `[Context]: ${initialContext}` });
    }

    try {
      let aiText = '';
      const candidateEndpoints = [
        '/api/ai/chat',
        'http://localhost:3001/api/ai/chat',
        'http://127.0.0.1:3001/api/ai/chat'
      ];

      const makeRepoSummary = (files: typeof workspaceFiles) => {
        try {
          const normalized = files || [];
          const readme = normalized.find((f: any) => /readme(\.|$)/i.test(f.path));
          const pkg = normalized.find((f: any) => /package.json$/i.test(f.path));
          let summary = '';
          if (pkg && pkg.content) {
            try {
              const pj = JSON.parse(pkg.content);
              if (pj.name) summary += `Name: ${pj.name}. `;
              if (pj.description) summary += `Description: ${pj.description}. `;
              if (pj.scripts) summary += `Has scripts: ${Object.keys(pj.scripts).slice(0, 3).join(', ')}. `;
            } catch {
              summary += (pkg.content || '').slice(0, 800) + ' ';
            }
          }
          if (readme && readme.content) {
            summary += '\n' + readme.content.slice(0, 1400);
          }
          if (!summary) {
            summary = 'Files: ' + normalized.slice(0, 10).map((f: any) => f.path).join(', ');
          }
          return summary.slice(0, 2000);
        } catch {
          return '';
        }
      };

      const repoSummary = makeRepoSummary(workspaceFiles || []);
      const outgoingHistory = [...history];

      const payload = {
        sessionId: currentPersistenceKey || repoName || workspacePath || `session-${Date.now()}`,
        message: attachmentsToSend.length
          ? `${text}\n\n[Attached image files: ${attachmentsToSend.map((attachment) => attachment.name).join(', ')}. Ask the user to describe relevant details if needed.]`
          : text,
        history: outgoingHistory,
        workspacePath,
        repoName,
        issues,
        repoContext,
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

      // Try candidates sequentially until one returns valid result
      for (const endpoint of candidateEndpoints) {
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

          if (res.ok) {
            const data = await res.json();
            if (data?.result) {
              aiText = data.result;
              break;
            }
          }
        } catch {
          // try next candidate
        }
      }

      // Universal client-side fallback — handles ANY question when backend is unreachable
      if (!aiText) {
        const lower = text.toLowerCase().trim();
        const words = lower.split(/\s+/);

        // Greetings
        if (/^(hi+|hello|hey|greetings|howdy|sup|hiya|yo|what'?s up)\b/.test(lower)) {
          aiText = `Hey! 👋 I'm **JWB CORE AI** — a general-purpose AI assistant.\n\nI can help with:\n- 💻 Code, bugs, architecture, debugging\n- 🏥 HIPAA, GDPR, FHIR R4, App Store compliance\n- 🧪 Science, math, history, general knowledge\n- ✍️ Writing, brainstorming, summaries\n- 🔧 Anything else you need\n\nWhat would you like to work on?`;

        // Math / calculations
        } else if (/\d+\s*[+\-*/^%]\s*\d+/.test(lower) || words.some(w => ['calculate','compute','solve','math','equation','formula','integral','derivative','algebra','geometry','calculus'].includes(w))) {
          const expr = text.replace(/[^0-9+\-*/().^% ]/g, '').trim();
          let mathResult = '';
          try {
            // Safe eval of simple arithmetic
            if (expr && /^[0-9+\-*/(). %]+$/.test(expr)) {
              // eslint-disable-next-line no-new-func
              const result = Function(`'use strict'; return (${expr})`)();
              if (typeof result === 'number' && isFinite(result)) mathResult = `\n\n**Result:** \`${expr} = ${result}\``;
            }
          } catch { /* ignore */ }
          aiText = `I can help with math and calculations!${mathResult}\n\n${mathResult ? 'If you need more complex work (calculus, linear algebra, statistics), describe the problem and I\'ll walk through it step by step.' : 'Share the expression or problem and I\'ll solve it for you.'}`;

        // Coding questions (general)
        } else if (words.some(w => ['code','function','class','array','loop','variable','string','algorithm','sort','search','recursion','async','promise','typescript','javascript','python','java','react','node','sql','css','html','api','rest','graphql'].includes(w)) || lower.includes('how do i') || lower.includes('write a')) {
          aiText = `### 💻 Code Help\n\nI can write, debug, explain, and optimize code in any language — TypeScript, JavaScript, Python, Java, Go, SQL, and more.\n\nShare the specific code, error message, or description of what you\'re trying to build and I\'ll give you a complete, working solution.\n\n${repoName ? `I also have context on your **${repoName}** workspace if the question relates to it.` : ''}`;

        // Science / facts
        } else if (words.some(w => ['science','physics','chemistry','biology','history','geography','economics','psychology','philosophy','space','planet','earth','human','animal','evolution','quantum','relativity','dna','atom','cell'].includes(w))) {
          aiText = `I can answer science, history, and general knowledge questions!\n\nAsk me anything — I'll give you a clear, accurate explanation. The backend AI (Groq) is temporarily unavailable, but I can help with fundamentals. What specifically would you like to know?`;

        // Writing / creative
        } else if (words.some(w => ['write','essay','poem','story','email','letter','summarize','summary','explain','describe','draft','template','format'].includes(w))) {
          aiText = `### ✍️ Writing Assistance\n\nI can help you:\n- Draft emails, reports, or documentation\n- Summarize long content\n- Write creative content (stories, poems)\n- Format and improve existing text\n\nShare what you need written or improved and I'll produce it immediately.`;

        // Recipes / cooking
        } else if (words.some(w => ['recipe','cook','food','ingredient','meal','breakfast','lunch','dinner','bake','grill','boil','fry','diet','nutrition','calorie'].includes(w))) {
          aiText = `### 🍳 Cooking Help\n\nI can suggest recipes, cooking techniques, substitutions, and nutritional info!\n\nTell me:\n- What ingredients do you have?
- What type of meal are you making?
- Any dietary restrictions?\n\nI'll give you a full recipe with steps.`;

        // Travel / places
        } else if (words.some(w => ['travel','visit','country','city','hotel','flight','trip','vacation','tourist','destination','passport','visa','currency'].includes(w))) {
          aiText = `### ✈️ Travel Info\n\nI can help with travel planning, destinations, cultural tips, and logistics!\n\nWhat would you like to know? I can cover:\n- Top things to do in a destination\n- Visa and entry requirements\n- Local customs and currency\n- Packing and itinerary tips`;

        // Compliance (HIPAA/GDPR/FHIR)
        } else if (lower.includes('hipaa') || lower.includes('phi') || lower.includes('gdpr') || lower.includes('fhir') || lower.includes('compliance') || lower.includes('privacy')) {
          aiText = `### 🔒 Healthcare Compliance\n\n**HIPAA Quick Reference:**\n- **Privacy Rule**: Minimum necessary PHI use, patient access rights, written authorizations\n- **Security Rule**: AES-256 encryption at rest, TLS 1.2+ in transit, role-based access, audit logs\n- **Breach Notification**: 60-day HHS notification window\n\n**GDPR (health data):**\n- Article 9: Explicit consent for special category health data\n- Article 17: Right to erasure (implement \`DELETE /api/user/:id\`)\n- Article 20: Data portability\n\nAsk me about a specific regulation, code implementation, or compliance gap.`;

        // General / unknown — acknowledge and invite more detail
        } else {
          const topicPreview = text.length > 80 ? text.slice(0, 77) + '...' : text;
          aiText = `I got your question about **"${topicPreview}"**.\n\nThe backend AI service is temporarily unreachable, so I'm running in offline mode. I can still help with:\n\n- 💻 Programming and code (any language)\n- 🧪 Science, math, history, general knowledge  \n- 🏥 HIPAA, GDPR, FHIR, App Store compliance\n- ✍️ Writing, emails, summaries\n- 🍳 Recipes, travel, and anything else\n\nCould you give me a bit more detail about what you need? I'll do my best to help directly.`;
        }
      }

      setIsLoading(false);

      if (isFirstMessage && activeSessionId) {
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

      const FULL_DISPLAY_THRESHOLD = 2000;
      const placeholderMsg: ChatMessage = { role: 'assistant', content: '', timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, placeholderMsg]);

      if (aiText.length > FULL_DISPLAY_THRESHOLD) {
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: aiText, timestamp: new Date().toISOString() };
          return updated;
        });
        setDisplayedText('');
      } else {
        animateText(aiText, () => {
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: 'assistant', content: aiText, timestamp: new Date().toISOString() };
            return updated;
          });
          setDisplayedText('');
        });
      }

    } catch (err: any) {
      setIsLoading(false);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `I'm here to help! ${err?.message || 'Please ask your question again.'}`,
        timestamp: new Date().toISOString()
      }]);
    }
  }, [input, isLoading, messages, pendingAttachments, initialContext, animateText, issues, repoContext, workspaceFiles, workspacePath, repoName, activeSessionId]);

  const sendMessageRef = useRef(sendMessage);
  const onAutoPromptConsumedRef = useRef(onAutoPromptConsumed);
  useEffect(() => { sendMessageRef.current = sendMessage; }, [sendMessage]);
  useEffect(() => { onAutoPromptConsumedRef.current = onAutoPromptConsumed; }, [onAutoPromptConsumed]);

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
      void sendMessageRef.current(autoPrompt);
      onAutoPromptConsumedRef.current?.();
    }, 120);
    return () => window.clearTimeout(t);
  }, [autoPrompt]);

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
    setPendingAttachments([]);
    setAttachmentError('');
    setDisplayedText('');
    if (typingRef.current) {
      clearTimeout(typingRef.current);
      typingRef.current = null;
    }
    setIsTyping(false);
  };

  const clearChat = () => {
    setMessages([]);
    setPendingAttachments([]);
    setAttachmentError('');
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
          <button onClick={clearChat} className={`flex items-center gap-1 transition-all duration-150 hover:-translate-y-0.5 active:scale-95 ${lightMode ? 'text-gray-500 hover:text-gray-900' : 'text-neutral-500 hover:text-white'}`}>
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
            className={`rounded-full border px-3 py-1 text-[11px] transition-all duration-150 hover:-translate-y-0.5 active:scale-95 ${lightMode ? 'border-gray-300 bg-gray-100 text-gray-900 hover:bg-gray-200' : 'border-white/10 bg-white/5 text-white hover:bg-white/10'}`}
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
              className={`px-2.5 py-1 border rounded-full text-[10px] transition-all duration-150 hover:-translate-y-0.5 active:scale-95 ${lightMode ? 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-700 hover:text-gray-900' : 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300 hover:text-white'}`}
            >
              {qa.label}
            </button>
          ))}
        </div>
      )}

      {/* Input — AI command bar */}
      <div className={`shrink-0 ${compact ? 'p-2.5' : 'px-4 pb-5 pt-3'}`}>
        <div className={`mx-auto w-full ${compact ? '' : 'max-w-5xl'}`}>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = '';
              void handleImageFiles(files);
            }}
          />

          {pendingAttachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {pendingAttachments.map((attachment, index) => (
                <div key={`${attachment.name}-${index}`} className={`relative h-16 w-16 overflow-hidden rounded-lg border ${lightMode ? 'border-gray-200 bg-gray-50' : 'border-white/10 bg-white/5'}`}>
                  <img src={attachment.dataUrl} alt={attachment.name} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPendingAttachments((previous) => previous.filter((_, itemIndex) => itemIndex !== index))}
                    title={`Remove ${attachment.name}`}
                    aria-label={`Remove ${attachment.name}`}
                    className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full shadow-sm ${lightMode ? 'bg-white text-gray-700' : 'bg-black/80 text-white'}`}
                  ><X size={12} /></button>
                </div>
              ))}
            </div>
          )}
          {attachmentError && <p className="mb-2 text-xs text-rose-500" role="status">{attachmentError}</p>}

          <div
            className={`relative mx-auto w-full rounded-2xl border shadow-sm transition-all duration-200 ${compact ? 'px-3 py-2' : 'px-3 py-2.5'} ${lightMode ? 'border-gray-200 bg-white focus-within:border-gray-400 focus-within:ring-2 focus-within:ring-black/5' : 'border-white/10 bg-[#121316] focus-within:border-white/20 focus-within:ring-2 focus-within:ring-white/5'}`}
          >
            <div className="flex items-end gap-2">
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
              aria-label="Message the AI assistant"
              style={{ resize: 'none', height: 'auto', minHeight: compact ? '22px' : '34px', maxHeight: compact ? '96px' : '160px', overflow: 'hidden' }}
              className={`min-w-0 flex-1 rounded-lg bg-transparent px-3 outline-none leading-relaxed ${compact ? 'text-[11px] py-1' : 'text-sm py-2'} ${lightMode ? 'text-gray-900 placeholder:text-gray-400' : 'text-white placeholder:text-neutral-400'}`}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={pendingAttachments.length >= 4}
                  title="Attach images (up to 4, 2 MB each)"
                  aria-label="Attach images"
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors disabled:opacity-40 ${lightMode ? 'text-gray-600 hover:bg-gray-100' : 'text-neutral-300 hover:bg-white/10'}`}
                ><ImagePlus size={15} /> {!compact && 'Attach'}</button>
                <button
                  type="button"
                  onClick={() => void captureScreen()}
                  disabled={isCapturingScreen || pendingAttachments.length >= 4}
                  title="Capture a browser tab or screen"
                  aria-label="Capture screen"
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors disabled:opacity-40 ${lightMode ? 'text-gray-600 hover:bg-gray-100' : 'text-neutral-300 hover:bg-white/10'}`}
                ><MonitorUp size={14} /> {!compact && (isCapturingScreen ? 'Capturing…' : 'Capture')}</button>
              </div>
              <div className="flex min-w-0 items-center gap-2">
                {pendingAttachments.length > 0 && !compact && (
                  <span className={`hidden truncate text-[10px] sm:block ${lightMode ? 'text-gray-500' : 'text-neutral-500'}`}>Images remain local; this assistant receives text only.</span>
                )}
                <button
                  type="button"
                  onClick={() => sendMessage()}
                  disabled={isLoading || (!input.trim() && pendingAttachments.length === 0)}
                  title="Send message (Enter)"
                  aria-label="Send message"
                  className={`flex shrink-0 items-center justify-center rounded-xl transition-all duration-150 hover:scale-105 active:scale-95 disabled:scale-100 disabled:opacity-30 disabled:cursor-not-allowed ${
                    (input.trim() || pendingAttachments.length > 0) && !isLoading
                      ? `${lightMode ? 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/20' : 'bg-emerald-500 text-black font-bold hover:bg-emerald-400 shadow-md shadow-emerald-500/25'}`
                      : `${lightMode ? 'bg-gray-100 border border-gray-200 text-gray-400' : 'bg-white/10 border border-white/10 text-neutral-500'}`
                  } ${compact ? 'w-8 h-8' : 'w-9 h-9'}`}
                >
                  {isLoading
                    ? <Loader2 size={compact ? 14 : 16} className="animate-spin" />
                    : <Send size={compact ? 14 : 16} className={compact ? '' : 'translate-x-0.5'} />
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
