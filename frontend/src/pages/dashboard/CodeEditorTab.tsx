import Editor from '@monaco-editor/react';
import { AlertCircle, ArrowLeft, ChevronDown, FileCode, Github, MessageSquare, PanelRightClose, PanelRightOpen, Play, Save, Terminal, X } from 'lucide-react';
import { AiChatPanel } from '../../components/ai/AiChatPanel';
import { ScanTerminal } from '../../components/shared/ScanTerminal';
import type { FileData } from './DashboardData';
import { useEffect, useRef, useState, type Dispatch, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type SetStateAction } from 'react';

type CodeEditorTabProps = Record<string, any> & {
  activeFiles: FileData[];
  activeRepoTechStacks: string[];
  currentProject: { name: string; files: FileData[] };
  selectedLanguageFile: FileData | undefined;
  workspaceFiles: FileData[];
  workspacePath: string | null;
  setWorkspaceFiles: Dispatch<SetStateAction<FileData[]>>;
  TECH_STACKS: Array<{ name: string; label: string }>;
  getTechStackConfig: (stackName: string) => { name: string; label: string };
  completedScanData?: any;
};

export function CodeEditorTab(props: CodeEditorTabProps) {
  const { activeFiles, activeRepoTechStacks, activeTerminalTab, aiAutoPrompt, applySuggestedCode, completedScanData, connectedRepo, currentProject, editorCode, executeCode, executionInput, executionIssues, executionOutput, executionStatus, getTechStackConfig, handleAiFixAll, handleMouseDownResizeTerminal, ideChatOpen, isDark, isExecutingCode, isScanning, lightMode, mapDetectedLanguageToStack, mobilePanels, normalizeStackName, openLanguageEditor, renderSidebarStackIcon, repoInputValue, revertActiveFile, runFullScan, saveActiveFile, selectFile, selectedFilePath, selectedLanguageFile, selectedRepo, selectedStack, setActiveTab, setActiveTerminalTab, setAiAutoPrompt, setEditorCode, setExecutionInput, setIdeChatOpen, setWorkspaceFiles, terminalHeight, terminalLogs, togglePanel, workspaceFiles, workspacePath, TECH_STACKS } = props;
  const [fileExplorerWidth, setFileExplorerWidth] = useState(256);
  const [issuePanelWidth, setIssuePanelWidth] = useState(320);
  const [issuePanelCollapsed, setIssuePanelCollapsed] = useState(false);
  const workspaceRowRef = useRef<HTMLDivElement>(null);
  const isResizingFileExplorerRef = useRef(false);
  const isResizingIssuePanelRef = useRef(false);
  const minimumEditorWidth = 280;
  const file = selectedLanguageFile;
  const project = currentProject;
  const hasWorkspaceFiles = workspacePath && activeFiles.length > 0 && file;
  const stackOptions = (activeRepoTechStacks.length > 0 ? activeRepoTechStacks : TECH_STACKS.map(s => s.name)).map(getTechStackConfig);
  const effectiveSelectedStack = selectedStack && stackOptions.some((stack) => stack.name === selectedStack)
      ? selectedStack
      : (stackOptions[0]?.name ?? 'typescript');
  const visibleFiles = ((): FileData[] => {
      if (!effectiveSelectedStack) return activeFiles;
      const matchingFiles = activeFiles.filter((f) => {
        const ext = (f.path.split('.').pop() || '').toLowerCase();
        const detected = mapDetectedLanguageToStack((f.language || '').toLowerCase()) || mapDetectedLanguageToStack(ext);
        if (!detected) return true; // non-programming file - always show
        return normalizeStackName(detected) === normalizeStackName(effectiveSelectedStack || '');
      });
      return matchingFiles.length > 0 ? matchingFiles : activeFiles;
    })();

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (!workspaceRowRef.current) return;
      const bounds = workspaceRowRef.current.getBoundingClientRect();
      if (isResizingFileExplorerRef.current) {
        const reservedRight = issuePanelCollapsed ? 36 : issuePanelWidth + 16;
        const maxExplorerWidth = Math.max(190, Math.min(520, bounds.width - reservedRight - minimumEditorWidth - 8));
        setFileExplorerWidth(Math.max(190, Math.min(maxExplorerWidth, event.clientX - bounds.left)));
      }
      if (isResizingIssuePanelRef.current) {
        const maxIssueWidth = Math.max(220, Math.min(520, bounds.width - fileExplorerWidth - minimumEditorWidth - 16));
        setIssuePanelWidth(Math.max(220, Math.min(maxIssueWidth, bounds.right - event.clientX)));
      }
    };
    const stopResizing = () => {
      if (!isResizingFileExplorerRef.current && !isResizingIssuePanelRef.current) return;
      isResizingFileExplorerRef.current = false;
      isResizingIssuePanelRef.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopResizing);
    window.addEventListener('pointercancel', stopResizing);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopResizing);
      window.removeEventListener('pointercancel', stopResizing);
      stopResizing();
    };
  }, [fileExplorerWidth, issuePanelCollapsed, issuePanelWidth, minimumEditorWidth]);

  useEffect(() => {
    const row = workspaceRowRef.current;
    if (!row || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(([entry]) => {
      const availableWidth = entry.contentRect.width;
      const expandedMinimum = 190 + 220 + minimumEditorWidth + 16;
      if (availableWidth < expandedMinimum) {
        setIssuePanelCollapsed(true);
        const maxExplorer = Math.max(190, availableWidth - 36 - minimumEditorWidth - 8);
        setFileExplorerWidth((width) => Math.min(width, maxExplorer));
        return;
      }

      if (issuePanelCollapsed) {
        const maxExplorer = Math.max(190, Math.min(520, availableWidth - 36 - minimumEditorWidth - 8));
        setFileExplorerWidth((width) => Math.min(width, maxExplorer));
        return;
      }

      const paneSpace = availableWidth - minimumEditorWidth - 16;
      const nextExplorer = Math.min(fileExplorerWidth, Math.max(190, paneSpace - 220));
      const nextIssuePanel = Math.min(issuePanelWidth, Math.max(220, paneSpace - nextExplorer));
      setFileExplorerWidth(nextExplorer);
      setIssuePanelWidth(nextIssuePanel);
    });

    observer.observe(row);
    return () => observer.disconnect();
  }, [fileExplorerWidth, hasWorkspaceFiles, issuePanelCollapsed, issuePanelWidth, minimumEditorWidth]);

  useEffect(() => {
    const row = workspaceRowRef.current;
    if (!row || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const availableWidth = entry.contentRect.width;
      const reservedRight = issuePanelCollapsed ? 36 : issuePanelWidth + 16;
      const maxExplorerWidth = Math.max(190, Math.min(520, availableWidth - reservedRight - 320 - 8));
      const maxIssueWidth = Math.max(220, Math.min(520, availableWidth - fileExplorerWidth - 320 - 16));
      setFileExplorerWidth((width) => Math.min(width, maxExplorerWidth));
      setIssuePanelWidth((width) => Math.min(width, maxIssueWidth));
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, [fileExplorerWidth, issuePanelCollapsed, issuePanelWidth]);

  const startFileExplorerResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    isResizingFileExplorerRef.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const startIssuePanelResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    isResizingIssuePanelRef.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const handleFileExplorerResizeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setFileExplorerWidth((width) => Math.max(190, width - 16));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setFileExplorerWidth((width) => Math.min(520, width + 16));
    }
  };

  const handleIssuePanelResizeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setIssuePanelWidth((width) => Math.min(520, width + 16));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setIssuePanelWidth((width) => Math.max(220, width - 16));
    }
  };

  const handleCollapsedIssuePanelKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setIssuePanelCollapsed(false);
    }
  };

  return (
      <div className="flex h-full animate-in fade-in duration-300 overflow-hidden">
        <div className={`flex-1 flex flex-col min-h-0 ${isDark ? 'bg-[#070709]' : 'bg-white'}`}>
          <div className={`flex flex-col md:flex-row items-start md:items-center justify-between px-4 md:px-8 py-4 md:py-6 border-b gap-4 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-500 mb-2">Integrated Development Environment</div>
              <h1 className={`text-3xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: "var(--font-display)" }}>{project.name}</h1>
              <p className={`text-sm mt-1 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>
                {hasWorkspaceFiles
                  ? "Review code, run tests, and fix compliance issues directly in the browser."
                  : "Connect and scan a repository to load real files into the IDE."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("overview")}
                className="w-10 h-10 border rounded-xl flex items-center justify-center transition-colors"
                style={{
                  backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6",
                  borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb",
                  color: isDark ? "#ffffff" : "#000000",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6";
                }}
                title="Exit IDE"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {!hasWorkspaceFiles ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className={`max-w-xl w-full rounded-3xl border p-8 text-center ${isDark ? 'border-white/10 bg-neutral-950' : 'border-gray-200 bg-white'}`}>
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                  <Github size={20} className={isDark ? 'text-neutral-200' : 'text-gray-600'} />
                </div>
                <h2 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>No repository files loaded</h2>
                <p className={`text-sm mb-5 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
                  Connect a repository or local project path, then run a scan to load editable files and keep your IDE changes persistent.
                </p>
                <button
                  onClick={() => setActiveTab("overview")}
                  className="px-4 py-2 text-sm font-semibold rounded-xl transition-colors"
                  style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
                >
                  Connect Source
                </button>
              </div>
            </div>
          ) : (
            <div ref={workspaceRowRef} className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
              {/* File Explorer Sidebar - Desktop only */}
              <div
                className={`hidden md:flex border-b md:border-b-0 md:border-r flex flex-col shrink-0 overflow-hidden h-auto md:max-h-none ${isDark ? 'border-white/10 bg-[#090a0c]' : 'border-gray-200 bg-gray-50'}`}
                style={{ width: `${fileExplorerWidth}px`, flexBasis: `${fileExplorerWidth}px` }}
              >
                <div className={`p-5 border-b ${isDark ? 'border-white/5' : 'border-gray-200'}`}>
                  <div className={`text-[10px] font-bold uppercase tracking-[0.28em] mb-3 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Language Runtime</div>
                  <div className="relative">
                    <select
                      id="select-language-runtime"
                      name="languageRuntime"
                      value={effectiveSelectedStack}
                      onChange={(e) => openLanguageEditor(e.target.value)}
                      className={`w-full text-sm font-semibold border rounded-xl px-4 py-2.5 appearance-none focus:outline-none cursor-pointer ${isDark ? 'bg-[#111111] text-white border-white/10 focus:border-white/30' : 'bg-white text-gray-900 border-gray-200 focus:border-gray-400'}`}
                    >
                      {stackOptions.map(stack => (
                        <option key={stack.name} value={stack.name}>{stack.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: isDark ? "#ffffff" : "#000000" }} />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  <div className={`text-[10px] uppercase tracking-[0.28em] mb-3 flex items-center justify-between ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
                    <span>Files</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] ${isDark ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}>{visibleFiles.length}</span>
                  </div>
                  <div className="space-y-1">
                    {visibleFiles.map((f) => {
                      const isSelected = f.path === selectedFilePath;
                      const issueCount = f.issues?.length || 0;
                      return (
                        <button
                          key={f.path}
                          onClick={() => selectFile(f.path)}
                          className={`w-full text-left rounded-xl px-3 py-2.5 flex items-start gap-3 transition-all ${isSelected ? (isDark ? 'bg-white/10 text-white shadow-sm' : 'bg-gray-200 text-gray-900 shadow-sm') : (isDark ? 'text-neutral-200 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900')}`}
                          style={{
                            borderColor: issueCount > 0 ? (isDark ? 'rgba(239,68,68,0.2)' : 'rgba(239,68,68,0.15)') : undefined,
                            borderWidth: issueCount > 0 ? '1px' : undefined
                          }}
                        >
                          <div className="w-4 h-4 flex items-center justify-center shrink-0 mt-0.5 relative">
                            {renderSidebarStackIcon(f.language || f.path.split('.').pop() || 'file', 14, isDark)}
                            {issueCount > 0 && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_4px_#ef4444]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-xs font-semibold truncate ${issueCount > 0 ? 'text-red-500 font-bold' : (isDark ? 'text-white' : 'text-gray-900')}`}>{f.path.split('/').pop()}</div>
                            <div className={`text-[10px] truncate ${isDark ? 'text-neutral-300' : 'text-gray-500'}`}>{f.path.split('/').slice(0, -1).join('/')}</div>
                            {issueCount > 0 && (
                              <div className="mt-1.5 space-y-0.5 border-l-2 border-red-500/40 pl-2">
                                {f.issues.map((iss: any, idx: number) => (
                                  <div key={idx} className="text-[9px] text-red-400 font-semibold leading-tight whitespace-normal break-all">
                                    Line {iss.line}: {iss.message}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          {issueCount > 0 && (
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 mt-0.5 leading-none ${f.issues.some((i: any) => i.severity === 'error') ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                              {issueCount}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize file explorer"
                aria-valuemin={190}
                aria-valuemax={520}
                aria-valuenow={fileExplorerWidth}
                tabIndex={0}
                onPointerDown={startFileExplorerResize}
                onKeyDown={handleFileExplorerResizeKeyDown}
                className="group hidden w-2 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none md:flex focus-visible:ring-2 focus-visible:ring-emerald-500/50"
                style={{ touchAction: 'none' }}
                title="Drag to widen or narrow the file explorer; use left and right arrow keys when focused"
              >
                <span className={`h-12 w-1 rounded-full transition-colors ${isDark ? 'bg-white/10 group-hover:bg-emerald-400/70' : 'bg-gray-300 group-hover:bg-emerald-600'}`} />
              </div>

              {/* Main Editor Area */}
              <div className={`flex-1 flex flex-col overflow-hidden ${isDark ? 'bg-[#070709]' : 'bg-white'}`}>
                {/* File Tabs & Actions */}
                <div className={`flex items-center justify-between border-b shrink-0 px-4 ${isDark ? 'border-white/5 bg-[#070709]' : 'border-gray-200 bg-gray-50'}`}>
                  <div className="flex items-center gap-3">
                    {selectedFilePath ? (
                      <div className={`text-sm truncate ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>{selectedFilePath.split('/').pop()}</div>
                    ) : (
                      <div className={`text-sm ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>No file selected</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {workspacePath && (
                      <>
                        <button
                          onClick={() => saveActiveFile(undefined, true)}
                          className="px-3 py-1.5 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-[0_0_10px_rgba(59,130,246,0.15)]"
                          style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
                        >
                          <Save size={12} /> Save
                        </button>
                        <button
                          onClick={revertActiveFile}
                          className="px-3 py-1.5 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1.5 border"
                          style={{ backgroundColor: isDark ? "#ffffff" : "#000000", borderColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
                        >
                          <ArrowLeft size={12} /> Revert
                        </button>
                      </>
                    )}
                    <button
                      onClick={executeCode}
                      disabled={isExecutingCode}
                      className="px-3 py-1.5 disabled:opacity-70 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-[0_0_10px_rgba(16,185,129,0.15)]"
                      style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}
                    >
                      <Play size={12} /> {isExecutingCode ? "Running..." : "Run"}
                    </button>
                  </div>
                </div>


                <div className="flex-1 flex flex-col overflow-hidden">
                  <div className="flex-1 min-h-0 relative">
                    <Editor
                      height="100%"
                      language={file?.language}
                      value={editorCode}
                      onChange={(value) => {
                        const nextContent = value ?? "";
                        setEditorCode(nextContent);
                        if (selectedFilePath) {
                          setWorkspaceFiles(prev => prev.map(file => file.path === selectedFilePath ? { ...file, content: nextContent } : file));
                        }
                      }}
                      theme={isDark ? "vs-dark" : "vs"}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 12,
                        wordWrap: "on",
                        roundedSelection: false,
                        scrollBeyondLastLine: false,
                        smoothScrolling: true,
                        lineNumbers: "on",
                        automaticLayout: true,
                        scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
                      }}
                    />
                  </div>

                  {/* Drag Handle Bar for IDE Console Resizing */}
                  <div
                    onMouseDown={handleMouseDownResizeTerminal}
                    className="h-1.5 w-full hover:bg-emerald-500/60 active:bg-emerald-500 cursor-row-resize transition-colors z-30 shrink-0 border-t border-b"
                    style={{
                      borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                      backgroundColor: isDark ? "#0b0b0e" : "#f3f4f6"
                    }}
                    title="Drag to resize IDE console height"
                  />

                  {/* Terminal / Output Bottom Panel - Resizable & Collapsible */}
                  <div
                    style={{ height: `${terminalHeight}px` }}
                    className={`${mobilePanels['ide-terminal'] ? 'flex' : 'hidden'} md:flex shrink-0 flex-col border-t ${isDark ? 'border-white/10 bg-[#0b0b0e]' : 'border-gray-200 bg-gray-50'}`}
                  >
                    <div className={`flex items-center justify-between border-b px-3 md:px-5 pt-2 shrink-0 ${isDark ? 'border-white/5 bg-[#070709]' : 'border-gray-200 bg-white'}`}>
                      <div className="flex items-center gap-3 md:gap-6 overflow-x-auto">
                        <button
                          onClick={() => setActiveTerminalTab("problems")}
                          className={`text-[10px] md:text-[11px] font-medium uppercase tracking-wider transition-colors pb-2 whitespace-nowrap ${activeTerminalTab === "problems" ? (isDark ? "text-white border-b-2 border-emerald-500" : "text-gray-900 border-b-2 border-emerald-500") : (isDark ? "text-neutral-300 hover:text-white" : "text-gray-600 hover:text-gray-900")}`}
                        >
                          Problems {([...(file?.issues ?? []), ...executionIssues].length) > 0 && <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] ${isDark ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}>{([...(file?.issues ?? []), ...executionIssues].length)}</span>}
                        </button>
                        <button
                          onClick={() => setActiveTerminalTab("output")}
                          className={`text-[10px] md:text-[11px] font-medium uppercase tracking-wider transition-colors pb-2 whitespace-nowrap ${activeTerminalTab === "output" ? (isDark ? "text-white border-b-2 border-emerald-500" : "text-gray-900 border-b-2 border-emerald-500") : (isDark ? "text-neutral-300 hover:text-white" : "text-gray-600 hover:text-gray-900")}`}
                        >
                          Output
                        </button>
                        <button
                          onClick={() => setActiveTerminalTab("debug")}
                          className={`text-[10px] md:text-[11px] font-medium uppercase tracking-wider transition-colors pb-2 whitespace-nowrap ${activeTerminalTab === "debug" ? (isDark ? "text-white border-b-2 border-emerald-500" : "text-gray-900 border-b-2 border-emerald-500") : (isDark ? "text-neutral-300 hover:text-white" : "text-gray-600 hover:text-gray-900")}`}
                        >
                          Debug Console
                        </button>
                        <button
                          onClick={() => setActiveTerminalTab("terminal")}
                          className={`text-[10px] md:text-[11px] font-medium uppercase tracking-wider transition-colors pb-2 whitespace-nowrap ${activeTerminalTab === "terminal" ? (isDark ? "text-white border-b-2 border-emerald-500" : "text-gray-900 border-b-2 border-emerald-500") : (isDark ? "text-neutral-300 hover:text-white" : "text-gray-600 hover:text-gray-900")}`}
                        >
                          Terminal
                        </button>
                      </div>
                      <div className="flex items-center gap-2 md:gap-3 pb-2 shrink-0">
                        <span className={`text-[9px] md:text-[10px] font-mono ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Status: <span className={isDark ? 'text-white' : 'text-gray-900'}>{executionStatus}</span></span>
                        <button
                          onClick={() => togglePanel('ide-terminal')}
                          className="md:hidden p-1 rounded hover:bg-white/10"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 flex overflow-hidden">
                      {activeTerminalTab === "output" && (
                        <>
                          <div className={`hidden md:flex w-1/4 border-r p-4 flex-col ${isDark ? 'border-white/5 bg-[#070709]/50' : 'border-gray-200 bg-gray-100'}`}>
                            <label className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>Standard Input (stdin)</label>
                            <textarea
                              id="input-stdin"
                              name="stdin"
                              value={executionInput}
                              onChange={(event) => setExecutionInput(event.target.value)}
                              placeholder="Optional arguments..."
                              className={`flex-1 w-full resize-none bg-transparent text-xs font-mono outline-none custom-scrollbar ${isDark ? 'text-neutral-200 placeholder:text-neutral-700' : 'text-gray-800 placeholder:text-gray-400'}`}
                            />
                          </div>
                          <div className={`flex-1 p-3 md:p-4 flex flex-col overflow-y-auto custom-scrollbar ${isDark ? 'bg-[#0b0b0e]' : 'bg-white'}`}>
                            <div className="text-[11px] md:text-[12px] font-mono leading-relaxed whitespace-pre-wrap">
                              {isExecutingCode ? (
                                <span className="text-emerald-500/70 animate-pulse">~ Running code on JWB CORE Judge0 instances...</span>
                              ) : (
                                <span className={executionIssues.length > 0 ? "text-rose-400" : (isDark ? "text-neutral-300" : "text-gray-700")}>{executionOutput}</span>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                      {activeTerminalTab === "problems" && (
                        <div className="flex-1 p-3 md:p-4 overflow-y-auto custom-scrollbar">
                          {([...(file?.issues ?? []), ...executionIssues].length) === 0 ? (
                            <div className={`text-xs mt-2 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>No problems have been detected in the workspace.</div>
                          ) : (
                            <div className="space-y-2">
                              {[...(file?.issues ?? []), ...executionIssues].map((issue, idx) => (
                                <div key={idx} className="flex items-start gap-3 py-1 text-xs">
                                  <span className={issue.severity === 'error' ? 'text-rose-400' : 'text-amber-400'}>
                                    <AlertCircle size={14} />
                                  </span>
                                  <div className={`flex-1 font-mono ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>{issue.message}</div>
                                  <div className={`font-mono shrink-0 ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>Line {issue.line}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      {activeTerminalTab === "debug" && (
                        <div className={`flex-1 p-3 md:p-4 flex items-center justify-center text-xs ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
                          Debug console is not available in the current context. Start a debugging session to see output.
                        </div>
                      )}
                      {activeTerminalTab === "terminal" && (
                        <div className="flex-1 w-full h-full overflow-hidden p-1">
                          <ScanTerminal
                            lines={terminalLogs}
                            isDark={isDark}
                            isScanning={isScanning}
                            onRunScan={() => runFullScan(selectedRepo || repoInputValue)}
                            onFixIssues={handleAiFixAll}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {issuePanelCollapsed ? (
                <div className={`hidden md:flex w-9 shrink-0 items-start justify-center border-l pt-2 ${isDark ? 'border-white/10 bg-[#090a0c]' : 'border-gray-200 bg-gray-50'}`}>
                  <button
                    type="button"
                    onClick={() => setIssuePanelCollapsed(false)}
                    onKeyDown={handleCollapsedIssuePanelKeyDown}
                    title="Show Issues and AI Chat"
                    aria-label="Show Issues and AI Chat"
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${isDark ? 'text-neutral-300 hover:bg-white/10 hover:text-white' : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900'}`}
                  ><PanelRightOpen size={15} /></button>
                </div>
              ) : (
                <>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize Issues and AI Chat panel"
                aria-valuemin={220}
                aria-valuemax={520}
                aria-valuenow={issuePanelWidth}
                tabIndex={0}
                onPointerDown={startIssuePanelResize}
                onKeyDown={handleIssuePanelResizeKeyDown}
                className="group hidden w-2 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none md:flex focus-visible:ring-2 focus-visible:ring-emerald-500/50"
                style={{ touchAction: 'none' }}
                title="Drag to resize the Issues and AI Chat panel; use left and right arrow keys when focused"
              >
                <span className={`h-12 w-1 rounded-full transition-colors ${isDark ? 'bg-white/10 group-hover:bg-emerald-400/70' : 'bg-gray-300 group-hover:bg-emerald-600'}`} />
              </div>

              <div className={`hidden md:flex border-t md:border-t-0 md:border-l flex flex-col shrink-0 overflow-hidden ${isDark ? 'border-white/10 bg-[#090a0c]' : 'border-gray-200 bg-gray-50'}`} style={{ width: `${issuePanelWidth}px`, flexBasis: `${issuePanelWidth}px` }}>
                {/* Tab header */}
                <div className={`flex border-b shrink-0 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <button
                    onClick={() => setIdeChatOpen(false)}
                    className={`flex-1 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${!ideChatOpen ? (isDark ? 'text-white bg-white/5 border-b-2 border-white' : 'text-gray-900 bg-gray-200 border-b-2 border-gray-400') : (isDark ? 'text-neutral-300 hover:text-white' : 'text-gray-600 hover:text-gray-900')
                      }`}
                  >
                    Issues {([...(file?.issues ?? []), ...executionIssues].length) > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[9px]">
                        {[...(file?.issues ?? []), ...executionIssues].length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setIdeChatOpen(true)}
                    className={`flex-1 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${ideChatOpen ? (isDark ? 'text-white bg-white/5 border-b-2 border-emerald-500' : 'text-gray-900 bg-gray-200 border-b-2 border-emerald-500') : (isDark ? 'text-neutral-300 hover:text-white' : 'text-gray-600 hover:text-gray-900')
                      }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    AI Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => setIssuePanelCollapsed(true)}
                    title="Collapse Issues and AI Chat"
                    aria-label="Collapse Issues and AI Chat"
                    className={`flex w-9 shrink-0 items-center justify-center transition-colors ${isDark ? 'text-neutral-300 hover:bg-white/10 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
                  ><PanelRightClose size={14} /></button>
                </div>

                {/* Issues tab */}
                {!ideChatOpen && (
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                    {/* Issues list */}
                    <div className={`text-[10px] uppercase tracking-[0.28em] mb-3 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Detected Issues</div>
                    {[...(file?.issues ?? []), ...executionIssues].map((issue, idx) => (
                      <div key={`${issue.message}-${idx}`} className={`rounded-2xl border p-3 ${isDark ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-gray-100'}`}>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`text-[11px] font-bold uppercase tracking-wider ${issue.severity === 'error' ? 'text-rose-400' : 'text-amber-400'}`}>
                            {issue.severity}
                          </span>
                          <span className={`text-[10px] ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Line {issue.line}</span>
                        </div>
                        <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-200' : 'text-gray-800'}`}>{issue.message}</p>
                        <button
                          onClick={() => {
                            const target = selectedFilePath || (selectedLanguageFile && selectedLanguageFile.path) || 'unknown-file';
                            // Ask for a specific recommendation â€” never a full file replacement.
                            const prompt = `For the file ${target}, I have this compliance issue at line ${issue.line}: "${issue.message}". Please explain what specific change I should make at that line to resolve this issue and why it fixes the compliance problem. Do not rewrite the whole file.`;
                            setAiAutoPrompt(prompt);
                            setIdeChatOpen(true);
                            window.setTimeout(() => setAiAutoPrompt(null), 400);
                          }}
                          className="mt-2 text-[10px] text-emerald-400 hover:underline flex items-center gap-1"
                        >
                          View recommended fix â†’
                        </button>
                      </div>
                    ))}
                    {([...(file?.issues ?? []), ...executionIssues].length) === 0 && (
                      <div className={`rounded-2xl border p-4 text-xs ${isDark ? 'border-white/10 bg-white/5 text-neutral-200' : 'border-gray-200 bg-gray-100 text-gray-700'}`}>
                        No issues detected in this file.
                      </div>
                    )}

                    {/* Assessment impact */}
                    <div className={`rounded-2xl border p-4 mt-4 ${isDark ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-gray-100'}`}>
                      <div className={`text-[10px] uppercase tracking-wider mb-3 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Assessment Impact</div>
                      <div className="space-y-2">
                        <div className={`rounded-xl border p-3 ${isDark ? 'border-white/10 bg-black/30' : 'border-gray-200 bg-gray-200'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>FHIR Scanner</span>
                            <span className={`text-[11px] font-semibold ${executionIssues.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                              {executionIssues.length > 0 ? 'Fails' : 'Pass'}
                            </span>
                          </div>
                        </div>
                        <div className={`rounded-xl border p-3 ${isDark ? 'border-white/10 bg-black/30' : 'border-gray-200 bg-gray-200'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Compliance Review</span>
                            <span className={`text-[11px] font-semibold ${executionIssues.length > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {executionIssues.length > 0 ? 'Needs review' : 'Pass'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* AI Chat tab */}
                {ideChatOpen && (
                  <AiChatPanel
                    compact={true}
                    className="flex-1 overflow-hidden"
                    placeholder="Ask about this error or file..."
                    initialContext={`The user is looking at a ${file?.language} file at ${file?.path}. Issues in this file: ${[...(file?.issues ?? [])].map((i: any) => `Line ${i.line}: ${i.message}`).join('; ') || 'none'}. Help explain errors and suggest fixes.`}
                    workspacePath={workspacePath}
                    repoName={connectedRepo}
                    repoContext={completedScanData?.raw || completedScanData?.scan || null}
                    persistenceKey={`dashboard-ide-${connectedRepo || "none"}-${file?.path || "nofile"}`}
                    issues={workspaceFiles.flatMap(f => (f.issues || []).map((iss: any) => ({ file: f.path, line: iss.line || 1, message: iss.message, severity: iss.severity || 'warning' })))}
                    quickActions={[
                      { label: 'Explain errors', prompt: `Explain all the issues in my ${file?.language} file and how to fix them: ${[...(file?.issues ?? []), ...executionIssues].map((i: any) => `Line ${i.line}: ${i.message}`).join('; ')}` },
                      { label: 'HIPAA check', prompt: `Does this ${file?.language} code have any HIPAA compliance issues? Be specific about lines and field names.` },
                      { label: 'Recommend fixes', prompt: `Show me recommended fixes for all compliance errors and warnings in this code.` },
                      { label: 'FHIR compliance', prompt: `Check this file for FHIR R4 compliance issues.` },
                    ]}
                    targetFilePath={selectedFilePath}
                    onApplyCodeSuggestion={(filePath: string | undefined, content: string) => applySuggestedCode(filePath, content)}
                    autoPrompt={aiAutoPrompt}
                    lightMode={lightMode}
                  />
                )}
              </div>
                </>
              )}
            </div>
          )}

          {/* Mobile floating action buttons */}
          <div className="md:hidden fixed bottom-4 right-4 z-50 flex flex-col gap-2">
            {/* File selector button */}
            <button
              onClick={() => togglePanel('ide-files')}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${isDark ? 'bg-blue-600 hover:bg-blue-500' : 'bg-blue-600 hover:bg-blue-500'} text-white`}
            >
              <FileCode size={20} />
            </button>
            {/* Terminal button */}
            <button
              onClick={() => togglePanel('ide-terminal')}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${isDark ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-emerald-600 hover:bg-emerald-500'} text-white`}
            >
              <Terminal size={20} />
            </button>
            {/* AI Chat button */}
            <button
              onClick={() => togglePanel('ide-chat')}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${isDark ? 'bg-purple-600 hover:bg-purple-500' : 'bg-purple-600 hover:bg-purple-500'} text-white`}
            >
              <MessageSquare size={20} />
            </button>
          </div>

          {/* Mobile file selector modal */}
          {mobilePanels['ide-files'] && (
            <div className="md:hidden fixed inset-0 z-40">
              <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={() => togglePanel('ide-files')}
              />
              <div className={`absolute bottom-20 left-4 right-4 rounded-2xl shadow-2xl overflow-hidden max-h-96 ${isDark ? 'bg-[#070709] border border-white/10' : 'bg-white border border-gray-200'}`}>
                <div className={`p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <div className={`text-[10px] font-bold uppercase tracking-[0.28em] mb-3 ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>Language Runtime</div>
                  <div className="relative">
                    <select
                      value={effectiveSelectedStack}
                      onChange={(e) => {
                        openLanguageEditor(e.target.value);
                        togglePanel('ide-files');
                      }}
                      className={`w-full text-sm font-semibold border rounded-xl px-4 py-2.5 appearance-none focus:outline-none cursor-pointer ${isDark ? 'bg-[#111111] text-white border-white/10 focus:border-white/30' : 'bg-white text-gray-900 border-gray-200 focus:border-gray-400'}`}
                    >
                      {stackOptions.map(stack => (
                        <option key={stack.name} value={stack.name}>{stack.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: isDark ? "#ffffff" : "#000000" }} />
                  </div>
                </div>
                <div className="p-4 max-h-64 overflow-y-auto custom-scrollbar">
                  <div className={`text-[10px] uppercase tracking-[0.28em] mb-3 flex items-center justify-between ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
                    <span>Files</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] ${isDark ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-700'}`}>{visibleFiles.length}</span>
                  </div>
                  <div className="space-y-1">
                    {visibleFiles.map((f) => {
                      const isSelected = f.path === selectedFilePath;
                      const issueCount = f.issues?.length || 0;
                      return (
                        <button
                          key={f.path}
                          onClick={() => {
                            selectFile(f.path);
                            togglePanel('ide-files');
                          }}
                          className={`w-full text-left rounded-xl px-3 py-2.5 flex items-start gap-3 transition-all ${isSelected ? (isDark ? 'bg-white/10 text-white shadow-sm' : 'bg-gray-200 text-gray-900 shadow-sm') : (isDark ? 'text-neutral-200 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900')}`}
                          style={{
                            borderColor: issueCount > 0 ? (isDark ? 'rgba(239,68,68,0.2)' : 'rgba(239,68,68,0.15)') : undefined,
                            borderWidth: issueCount > 0 ? '1px' : undefined
                          }}
                        >
                          <div className="w-4 h-4 flex items-center justify-center shrink-0 mt-0.5 relative">
                            {renderSidebarStackIcon(f.language || f.path.split('.').pop() || 'file', 14, isDark)}
                            {issueCount > 0 && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 shadow-[0_0_4px_#ef4444]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-xs font-bold truncate ${issueCount > 0 ? 'text-red-500 font-bold' : (isDark ? 'text-white' : 'text-gray-900')}`}>{f.path.split('/').pop()}</div>
                            <div className={`text-[10px] truncate ${isDark ? 'text-neutral-300' : 'text-gray-500'}`}>{f.path.split('/').slice(0, -1).join('/')}</div>
                            {issueCount > 0 && (
                              <div className="mt-1.5 space-y-0.5 border-l-2 border-red-500/40 pl-2">
                                {f.issues.map((iss: any, idx: number) => (
                                  <div key={idx} className="text-[9px] text-red-400 font-semibold leading-tight whitespace-normal break-all">
                                    Line {iss.line}: {iss.message}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          {issueCount > 0 && (
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 mt-0.5 leading-none ${f.issues.some((i: any) => i.severity === 'error') ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                              {issueCount}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mobile AI Chat modal */}
          {mobilePanels['ide-chat'] && (
            <div className="md:hidden fixed inset-0 z-40">
              <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={() => togglePanel('ide-chat')}
              />
              <div className={`absolute bottom-20 left-4 right-4 rounded-2xl shadow-2xl overflow-hidden h-96 ${isDark ? 'bg-[#070709] border border-white/10' : 'bg-white border border-gray-200'}`}>
                <div className={`flex items-center justify-between p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>AI Chat</span>
                  <button
                    onClick={() => togglePanel('ide-chat')}
                    className={`p-1 rounded ${isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'}`}
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="h-full">
                  <AiChatPanel
                    compact={true}
                    className="h-full"
                    placeholder="Ask about this error or file..."
                    initialContext={`The user is looking at a ${file?.language} file at ${file?.path}. Issues in this file: ${[...(file?.issues ?? [])].map((i: any) => `Line ${i.line}: ${i.message}`).join('; ') || 'none'}. Help explain errors and suggest fixes.`}
                    workspacePath={workspacePath}
                    repoName={connectedRepo}
                    repoContext={completedScanData?.raw || completedScanData?.scan || null}
                    persistenceKey={`dashboard-ide-${connectedRepo || "none"}-${file?.path || "nofile"}`}
                    issues={workspaceFiles.flatMap(f => (f.issues || []).map((iss: any) => ({ file: f.path, line: iss.line || 1, message: iss.message, severity: iss.severity || 'warning' })))}
                    quickActions={[
                      { label: 'Explain errors', prompt: `Explain all the issues in my ${file?.language} file and how to fix them: ${[...(file?.issues ?? []), ...executionIssues].map((i: any) => `Line ${i.line}: ${i.message}`).join('; ')}` },
                      { label: 'HIPAA check', prompt: `Does this ${file?.language} code have any HIPAA compliance issues? Be specific about lines and field names.` },
                      { label: 'Recommend fixes', prompt: `Show me recommended fixes for all compliance errors and warnings in this code.` },
                      { label: 'FHIR compliance', prompt: `Check this file for FHIR R4 compliance issues.` },
                    ]}
                    targetFilePath={selectedFilePath}
                    onApplyCodeSuggestion={(filePath: string | undefined, content: string) => applySuggestedCode(filePath, content)}
                    autoPrompt={aiAutoPrompt}
                    lightMode={lightMode}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
}
