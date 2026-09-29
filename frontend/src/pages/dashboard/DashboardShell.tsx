import type { ComponentType, CSSProperties } from 'react';
import { EvaluationsHistory } from '../EvaluationsHistory';
import { EvaluationStatus } from '../EvaluationStatus';
import { VisualWorkflowTab } from './VisualWorkflowTab';

interface NavItem {
  label: string;
  icon: ComponentType<{ size?: number; className?: string; style?: CSSProperties }>;
  tab: string;
  badge?: number;
  tag?: string;
}

type DashboardShellProps = Record<string, any> & {
  activeRepoTechStacks: string[];
  TECH_STACKS: Array<{ name: string; label: string }>;
  getTechStackConfig: (stackName: string) => { name: string; label: string };
  repositoriesList: string[];
};

export function DashboardShell(props: DashboardShellProps) {
  const { AnimatedCertificateCard, ArrowRight, BanterLoader, BookOpen, CheckCircle2, CheckSquare, ChevronDown, Cpu, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Github, GlassSurface, History, Inbox, LayoutDashboard, Library, Menu, Moon, NewTaskTab, RepoSelectorCheckIcon, Rocket, Search, Settings, Sun, TECH_STACKS, X, activeRepoTechStacks, activeTab, certificationLevel, completedScanData, connectedRepo, disconnectRepository, engines, getStackIssuesCount, getTechStackConfig, hoveredNavItem, hoveredStack, isDark, isMobileMenuOpen, isScanning, lightMode, modalContent, modalOpen, navigateToEngine, openLanguageEditor, removeRepository, renderCodeEditor, renderEngineBuilder, renderEngineDetail, renderEngines, renderInbox, renderKnowledge, renderLibrary, renderLibraryViewer, renderNoConnection, renderOverview, renderReleases, renderSettings, renderSidebarStackIcon, renderSubmitReview, repoDropdownOpen, repoInputValue, repoMeta, repositoriesList, runFullScan, scanAbortController, scanProgress, selectedEvalId, selectedRepo, selectedStack, setActiveTab, setHoveredNavItem, setHoveredStack, setIsMobileMenuOpen, setIsScanning, setModalOpen, setRepoDropdownOpen, setRepoInputValue, setScanAbortController, setScanProgress, setScanStartTime, setSelectedEvalId, setShowScanCompletionOverlay, setSidebarCollapsed, showConnectRepositoryModal, showScanCompletionOverlay, showToast, sidebarCollapsed, toastMessage, unreadInboxCount, updateTheme, user, workspaceFiles, workspacePath } = props;
  return (
    <div
      className={`${isDark ? 'dashboard-monochrome' : 'dashboard-light-mode'} h-screen w-full flex overflow-hidden font-sans relative`}
      style={{
        background: isDark ? "#050505" : "#f3f4f6",
        color: isDark ? "#f5f5f5" : "#111827",
        fontFamily: '"Outfit", "Plus Jakarta Sans", "Inter", sans-serif',
        ['--font-display' as any]: '"Outfit", "Plus Jakarta Sans", "Inter", sans-serif',
        ['--font-primary' as any]: '"Outfit", "Plus Jakarta Sans", "Inter", sans-serif',
      }}
    >
      <style>{`
        .dashboard-monochrome {
          background: #050505 !important;
          color: #f5f5f5;
          font-family: "Inter Tight", "Plus Jakarta Sans", sans-serif;
        }
        .dashboard-monochrome * {
          box-sizing: border-box;
          border-color: rgba(255, 255, 255, 0.08);
        }
        /* Style light-colored text variants to dark mode compatibility */
        .dashboard-monochrome h1, 
        .dashboard-monochrome h2, 
        .dashboard-monochrome h3, 
        .dashboard-monochrome h4 {
          color: #ffffff !important;
        }
        .dashboard-monochrome .text-\[\#111111\] {
          color: #ffffff !important;
        }
        .dashboard-monochrome .text-\[\#212121\] {
          color: #ffffff !important;
        }
        .dashboard-monochrome .text-\[\#424242\] {
          color: #d4d4d4 !important;
        }
        .dashboard-monochrome .text-\[\#757575\] {
          color: #a3a3a3 !important;
        }
        .dashboard-monochrome .text-\[\#9e9e9e\] {
          color: #a3a3a3 !important;
        }
        
        /* Style light-colored backgrounds to dark theme gray */
        .dashboard-monochrome .bg-\[\#fafafa\],
        .dashboard-monochrome .bg-\[\#f5f5f5\],
        .dashboard-monochrome .bg-\[\#eeeeee\] {
          background-color: #121316 !important;
          color: #ffffff !important;
        }
        .dashboard-monochrome border-\[\#eeeeee\],
        .dashboard-monochrome border-\[\#f5f5f5\] {
          border-color: rgba(255, 255, 255, 0.08) !important;
        }

        /* Inputs, selects, and textareas */
        .dashboard-monochrome input,
        .dashboard-monochrome select,
        .dashboard-monochrome textarea {
          background-color: #121316 !important;
          color: #ffffff !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
        }
        .dashboard-monochrome .ai-chat-theme-container textarea {
          background-color: transparent !important;
          border: 0 !important;
          box-shadow: none !important;
        }
        
        /* Keep colored indicators and text classes working */
        .dashboard-monochrome .text-emerald-500, 
        .dashboard-monochrome .text-emerald-400 { color: #10b981 !important; }
        .dashboard-monochrome .bg-emerald-500\/20 { background-color: rgba(16, 185, 129, 0.2) !important; }
        .dashboard-monochrome .bg-emerald-500 { background-color: #10b981 !important; }
        
        .dashboard-monochrome .text-rose-500, 
        .dashboard-monochrome .text-rose-400 { color: #ef4444 !important; }
        .dashboard-monochrome .bg-rose-500\/20 { background-color: rgba(239, 68, 68, 0.2) !important; }
        .dashboard-monochrome .bg-rose-500 { background-color: #ef4444 !important; }

        .dashboard-monochrome .text-amber-500, 
        .dashboard-monochrome .text-amber-400 { color: #f59e0b !important; }
        .dashboard-monochrome .bg-amber-500\/20 { background-color: rgba(245, 158, 11, 0.2) !important; }
        .dashboard-monochrome .bg-amber-500 { background-color: #f59e0b !important; }

        .dashboard-monochrome .text-blue-500, 
        .dashboard-monochrome .text-blue-400 { color: #3b82f6 !important; }
        .dashboard-monochrome .bg-blue-500\/20 { background-color: rgba(59, 130, 246, 0.2) !important; }
        .dashboard-monochrome .bg-blue-500 { background-color: #3b82f6 !important; }

        .dashboard-monochrome .custom-scrollbar {
          /* Allow vertical scrolling by default; avoid forcing horizontal overflow hidden which prevents legitimate horizontal scroll areas.
             Use the dedicated .allow-horizontal-scroll class to enable horizontal scrolling where required. */
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,0.18) transparent;
        }
        .dashboard-monochrome .allow-horizontal-scroll {
          /* Scoped override to enable horizontal scrolling for tabs and other horizontal containers */
          overflow-x: auto !important;
        }
        .dashboard-monochrome .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .dashboard-monochrome .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.04);
        }
        .dashboard-monochrome .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.14);
          border-radius: 999px;
        }
        .dashboard-monochrome .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.24);
        }
        .dashboard-monochrome .bg-white {
          background-color: #1f2937 !important;
          color: #ffffff !important;
        }
        .dashboard-monochrome .text-black {
          color: #ffffff !important;
        }
        .dashboard-monochrome button.bg-white,
        .dashboard-monochrome [class*="bg-white"]:not(.bg-white\/5):not(.bg-white\/10):not(.bg-white\/20) {
          background-color: #212121 !important;
          color: #ffffff !important;
          border-color: rgba(255,255,255,0.1) !important;
        }

        /* â”€â”€ LIGHT MODE OVERRIDES (COMPREHENSIVE DASHBOARD & IDE) â”€â”€ */
        .dashboard-light-mode {
          background: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dashboard-light-mode * {
          box-sizing: border-box;
          border-color: rgba(0,0,0,0.08) !important;
        }
        /* All Dashboard Cards, Outer Sidebars & Inner Container Backgrounds */
        /* Primary: robust hex-substring attribute selectors (most reliable for Tailwind arbitrary bg classes) */
        .dashboard-light-mode [class*="050505"],
        .dashboard-light-mode [class*="070709"],
        .dashboard-light-mode [class*="090a0c"],
        .dashboard-light-mode [class*="0a0a0c"],
        .dashboard-light-mode [class*="0b0b0e"],
        .dashboard-light-mode .bg-neutral-950,
        .dashboard-light-mode .bg-neutral-950\/60,
        .dashboard-light-mode .bg-\[\#050505\],
        .dashboard-light-mode .bg-\[\#070709\],
        .dashboard-light-mode .bg-\[\#090a0c\],
        .dashboard-light-mode .bg-\[\#0a0a0c\],
        .dashboard-light-mode .bg-\[\#0b0b0e\],
        .dashboard-light-mode .bg-[#050505] {
          background-color: #ffffff !important;
          color: #111827 !important;
          box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05) !important;
        }
        /* All nested text inside white cards inherits dark fg (no invisibility) */
        .dashboard-light-mode [class*="050505"] > *,
        .dashboard-light-mode [class*="070709"] > *,
        .dashboard-light-mode [class*="090a0c"] > *,
        .dashboard-light-mode [class*="0a0a0c"] > *,
        .dashboard-light-mode [class*="0b0b0e"] > *,
        .dashboard-light-mode [class*="050505"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]),
        .dashboard-light-mode [class*="070709"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]),
        .dashboard-light-mode [class*="090a0c"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]),
        .dashboard-light-mode [class*="0a0a0c"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]),
        .dashboard-light-mode [class*="0b0b0e"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black):not(.text-rose-*):not(.text-amber-*):not(.text-emerald-*):not(.text-violet-*):not(.text-blue-*):not([class*="bg-rose"]):not([class*="bg-amber"]):not([class*="bg-emerald"]):not([class*="bg-violet"]):not([class*="bg-blue"]) {
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode [class*="141415"],
        .dashboard-light-mode [class*="141416"],
        .dashboard-light-mode [class*="111111"],
        .dashboard-light-mode [class*="121316"],
        .dashboard-light-mode [class*="1a1a1c"],
        .dashboard-light-mode [class*="212121"],
        .dashboard-light-mode .bg-\[\#141415\],
        .dashboard-light-mode .bg-\[\#141416\],
        .dashboard-light-mode .bg-\[\#111111\],
        .dashboard-light-mode .bg-\[\#121316\],
        .dashboard-light-mode .bg-\[\#1a1a1c\],
        .dashboard-light-mode .bg-\[\#212121\] {
          background-color: #f9fafb !important;
          color: #111827 !important;
        }
        /* All nested text inside light-gray cards inherits dark fg */
        .dashboard-light-mode [class*="141415"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="141416"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="111111"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="121316"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="1a1a1c"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black),
        .dashboard-light-mode [class*="212121"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]):not(.bg-neutral-800 *):not(button.bg-neutral-800):not(.bg-neutral-900 *):not(button.bg-neutral-900):not(.bg-black *):not(button.bg-black) {
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode .bg-neutral-900,
        .dashboard-light-mode .bg-neutral-900\/50 {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-neutral-800,
        .dashboard-light-mode .bg-neutral-800\/30,
        .dashboard-light-mode .bg-neutral-800\/50 {
          background-color: #e5e7eb !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-neutral-700,
        .dashboard-light-mode .bg-neutral-700\/20,
        .dashboard-light-mode .bg-neutral-700\/50 {
          background-color: #d1d5db !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-black {
          background-color: #111827 !important;
          color: #ffffff !important;
        }
        .dashboard-light-mode .bg-black\/10 {
          background-color: rgba(0,0,0,0.06) !important;
        }
        .dashboard-light-mode .bg-black\/30 {
          background-color: rgba(0,0,0,0.08) !important;
        }
        .dashboard-light-mode .bg-white\/5,
        .dashboard-light-mode .bg-white\/\[0\.04\] {
          background-color: rgba(0,0,0,0.03) !important;
        }
        .dashboard-light-mode .bg-white\/10 {
          background-color: rgba(0,0,0,0.06) !important;
        }
        .dashboard-light-mode .bg-white\/20,
        .dashboard-light-mode .hover\:bg-white\/20:hover {
          background-color: rgba(0,0,0,0.1) !important;
        }
        /* Buttons in Light Mode */
        .dashboard-light-mode button.bg-white\/5,
        .dashboard-light-mode button.bg-white\/10,
        .dashboard-light-mode .border-white\/10 {
          border-color: rgba(0, 0, 0, 0.12) !important;
          color: #111827 !important;
        }
        /* Primary action buttons - proper light mode styling (solid fill, white text) */
        .dashboard-light-mode .bg-\[\#1a56db\] {
          background-color: #111827 !important;
          color: #ffffff !important;
          box-shadow: 0 1px 2px 0 rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode .bg-\[\#1a56db\]:hover {
          background-color: #030712 !important;
          color: #ffffff !important;
        }
        /* Ensure solid dark filled buttons keep white text in light mode (contrast) */
        .dashboard-light-mode .bg-\[\#1a56db\] *,
        .dashboard-light-mode .bg-neutral-800 *,
        .dashboard-light-mode button.bg-neutral-800,
        .dashboard-light-mode button.bg-neutral-900,
        .dashboard-light-mode button.bg-black {
          color: #ffffff !important;
        }
        .dashboard-light-mode .bg-neutral-800:hover,
        .dashboard-light-mode button.bg-neutral-800:hover {
          background-color: #111827 !important;
        }
        /* Hover states for icon/button cards bg-[#141415] */
        .dashboard-light-mode .hover\:bg-\[\#1a1a1c\]:hover {
          background-color: #e5e7eb !important;
          color: #111827 !important;
        }
        /* Accent colored badges/text (rose, amber, violet, blue) keep contrast */
        .dashboard-light-mode .text-rose-300 { color: #e11d48 !important; }
        .dashboard-light-mode .text-violet-300 { color: #7c3aed !important; }
        .dashboard-light-mode .text-amber-300 { color: #d97706 !important; }
        .dashboard-light-mode .text-emerald-300 { color: #059669 !important; }
        .dashboard-light-mode .text-blue-300 { color: #2563eb !important; }
        /* Full colored-text spectrum - prevent .text-white override / wildcard cascade from stripping color identity */
        .dashboard-light-mode .text-emerald-400 { color: #059669 !important; }
        .dashboard-light-mode .text-emerald-500 { color: #047857 !important; }
        .dashboard-light-mode .text-emerald-700 { color: #065f46 !important; }
        .dashboard-light-mode .text-emerald-500\/70 { color: rgba(5,150,105,0.7) !important; }
        .dashboard-light-mode .text-rose-400 { color: #e11d48 !important; }
        .dashboard-light-mode .text-rose-500 { color: #dc2626 !important; }
        .dashboard-light-mode .text-rose-700 { color: #9f1239 !important; }
        .dashboard-light-mode .text-amber-400 { color: #d97706 !important; }
        .dashboard-light-mode .text-amber-500 { color: #d97706 !important; }
        .dashboard-light-mode .text-amber-700 { color: #92400e !important; }
        .dashboard-light-mode .text-blue-400 { color: #2563eb !important; }
        .dashboard-light-mode .text-blue-500 { color: #2563eb !important; }
        .dashboard-light-mode .text-blue-600 { color: #1d4ed8 !important; }
        .dashboard-light-mode .text-blue-700 { color: #1e40af !important; }
        .dashboard-light-mode .text-violet-400 { color: #7c3aed !important; }
        .dashboard-light-mode .text-violet-500 { color: #6d28d9 !important; }
        .dashboard-light-mode .text-violet-700 { color: #5b21b6 !important; }
        /* Colored action buttons (blue/emerald/rose/violet/amber/indigo) MUST keep white text in light mode (contrast + identity) */
        .dashboard-light-mode [class*="bg-blue-600"][class*="text-white"],
        .dashboard-light-mode [class*="bg-blue-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-emerald-600"][class*="text-white"],
        .dashboard-light-mode [class*="bg-emerald-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-rose-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-violet-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-amber-500"][class*="text-white"],
        .dashboard-light-mode [class*="bg-indigo-600"][class*="text-white"] {
          color: #ffffff !important;
        }
        .dashboard-light-mode [class*="bg-blue-600"] > *,
        .dashboard-light-mode [class*="bg-emerald-600"] > *,
        .dashboard-light-mode [class*="bg-emerald-500"] > *,
        .dashboard-light-mode [class*="bg-rose-500"] > * {
          color: #ffffff !important;
        }
        /* Button hover states consistent with their solid counterparts */
        .dashboard-light-mode .hover\:bg-blue-500:hover { background-color: #1d4ed8 !important; }
        .dashboard-light-mode .hover\:bg-emerald-500:hover { background-color: #059669 !important; }
        .dashboard-light-mode .hover\:bg-rose-500\/20:hover { background-color: rgba(225,29,72,0.2) !important; }
        /* IDE tab indicator: solid border-white (e.g. Issues tab active underline) â†’ dark border on light bg */
        .dashboard-light-mode .border-white { border-color: #111827 !important; }
        /* Accent borders - must override wildcard * border-color override to preserve color identity */
        .dashboard-light-mode .border-emerald-500 { border-color: rgb(16,185,129) !important; }
        .dashboard-light-mode .border-emerald-500\/20 { border-color: rgba(16,185,129,0.2) !important; }
        .dashboard-light-mode .border-emerald-500\/30 { border-color: rgba(16,185,129,0.3) !important; }
        .dashboard-light-mode .border-emerald-500\/40 { border-color: rgba(16,185,129,0.4) !important; }
        .dashboard-light-mode .border-rose-500 { border-color: rgb(239,68,68) !important; }
        .dashboard-light-mode .border-rose-500\/20 { border-color: rgba(239,68,68,0.2) !important; }
        .dashboard-light-mode .border-rose-500\/30 { border-color: rgba(239,68,68,0.3) !important; }
        .dashboard-light-mode .border-amber-500 { border-color: rgb(245,158,11) !important; }
        .dashboard-light-mode .border-amber-500\/20 { border-color: rgba(245,158,11,0.2) !important; }
        .dashboard-light-mode .border-amber-500\/30 { border-color: rgba(245,158,11,0.3) !important; }
        .dashboard-light-mode .border-blue-500 { border-color: rgb(59,130,246) !important; }
        .dashboard-light-mode .border-blue-500\/20 { border-color: rgba(59,130,246,0.2) !important; }
        .dashboard-light-mode .focus\:border-blue-500:focus { border-color: rgb(59,130,246) !important; }
        .dashboard-light-mode .border-violet-500 { border-color: rgb(139,92,246) !important; }
        .dashboard-light-mode .border-violet-500\/20 { border-color: rgba(139,92,246,0.2) !important; }
        /* Placeholder text light mode */
        .dashboard-light-mode .placeholder\:text-neutral-200::placeholder,
        .dashboard-light-mode .placeholder\:text-neutral-500::placeholder {
          color: #9ca3af !important;
        }
        .dashboard-light-mode .focus\:border-white\/30:focus {
          border-color: #111827 !important;
        }
        /* Text Hierarchy */
        .dashboard-light-mode .text-white {
          color: #111827 !important;
        }
        .dashboard-light-mode .text-white\/70,
        .dashboard-light-mode .text-white\/75,
        .dashboard-light-mode .text-white\/80 {
          color: #374151 !important;
        }
        .dashboard-light-mode .text-neutral-200,
        .dashboard-light-mode .text-neutral-300 {
          color: #374151 !important;
        }
        .dashboard-light-mode .text-neutral-400 {
          color: #6b7280 !important;
        }
        .dashboard-light-mode .text-neutral-500 {
          color: #9ca3af !important;
        }
        .dashboard-light-mode h1,
        .dashboard-light-mode h2,
        .dashboard-light-mode h3,
        .dashboard-light-mode h4,
        .dashboard-light-mode h5,
        .dashboard-light-mode h6 {
          color: #111827 !important;
        }
        /* Border Overrides */
        .dashboard-light-mode .border-white\/5,
        .dashboard-light-mode .border-white\/10,
        .dashboard-light-mode .border-white\/20,
        .dashboard-light-mode .border-white\/\[0\.07\],
        .dashboard-light-mode .border-white\/\[0\.08\] {
          border-color: rgba(0,0,0,0.08) !important;
        }
        /* Form Inputs & Controls */
        .dashboard-light-mode input,
        .dashboard-light-mode select,
        .dashboard-light-mode textarea {
          background-color: #ffffff !important;
          color: #111827 !important;
          border: 1px solid rgba(0,0,0,0.12) !important;
        }
        /* Custom scrollbars */
        .dashboard-light-mode .custom-scrollbar {
          scrollbar-color: rgba(0,0,0,0.18) transparent;
        }
        .dashboard-light-mode .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0,0,0,0.14);
        }
        /* Action Buttons with White Text */
        .btn-action-dark {
          background-color: #374151 !important;
          color: #ffffff !important;
        }
        .btn-action-dark:hover {
          background-color: #1f2937 !important;
          color: #ffffff !important;
        }
        /* AI chat panel light mode overrides */
        .dashboard-light-mode .ai-chat-theme-container {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container .text-white,
        .dashboard-light-mode .ai-chat-theme-container .text-white\/70,
        .dashboard-light-mode .ai-chat-theme-container .text-white\/80 {
          color: #374151 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container select {
          background-color: #f9fafb !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container .bg-neutral-900,
        .dashboard-light-mode .ai-chat-theme-container .bg-neutral-900\/50,
        .dashboard-light-mode .ai-chat-theme-container .bg-neutral-950 {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container .bg-neutral-800\/30 {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .ai-chat-theme-container textarea {
          color: #111827 !important;
          background-color: transparent !important;
          border: 0 !important;
          box-shadow: none !important;
        }
        /* Green/emerald action and send buttons pure white text */
        .dashboard-light-mode .ai-chat-theme-container .bg-emerald-600,
        .dashboard-light-mode .ai-chat-theme-container .bg-emerald-600 *,
        .dashboard-light-mode .ai-chat-theme-container button.bg-neutral-700,
        .dashboard-light-mode .ai-chat-theme-container button.bg-neutral-700 * {
          color: #ffffff !important;
        }
        /* Header glass navbar & repo selector */
        .dashboard-light-mode .glass-header {
          background: rgba(255,255,255,0.85) !important;
          border-bottom: 1px solid rgba(0,0,0,0.07) !important;
        }
        .dashboard-light-mode .repo-selector {
          background: #ffffff !important;
          border-color: rgba(0,0,0,0.12) !important;
          color: #111827 !important;
        }
        /* Inbox, Releases & Knowledge pages light mode overrides */
        .dashboard-light-mode .theme-card,
        .dashboard-light-mode .theme-bg {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .theme-sidebar {
          background-color: #f9fafb !important;
          border-color: rgba(0,0,0,0.08) !important;
        }
        .dashboard-light-mode .theme-logo {
          filter: invert(1) brightness(0.2);
        }
        /* Additional missing light mode overrides */
        .dashboard-light-mode .text-\[\#bdbdbd\] {
          color: #6b7280 !important;
        }
        .dashboard-light-mode .text-\[\#f5f5f5\] {
          color: #111827 !important;
        }
        .dashboard-light-mode .border-\[\#262a2e\] {
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode .bg-\[\#1a1a1a\] {
          background-color: #e5e7eb !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .hover\:bg-\[\#1a1a1a\]:hover {
          background-color: #e5e7eb !important;
        }
        .dashboard-light-mode .hover\:text-\[\#f5f5f5\]:hover {
          color: #111827 !important;
        }
        .dashboard-light-mode .hover\:text-white:hover {
          color: #111827 !important;
        }
        .dashboard-light-mode .hover\:bg-white\/5:hover {
          background-color: rgba(0,0,0,0.06) !important;
        }
        .dashboard-light-mode .hover\:bg-white\/10:hover {
          background-color: rgba(0,0,0,0.08) !important;
        }
        /* Tooltip light mode */
        .dashboard-light-mode .bg-\[\#111111\] {
          background-color: #1f2937 !important;
        }
        .dashboard-light-mode .tooltip-arrow-border {
          border-right-color: #1f2937 !important;
        }
        /* Active indicator dot light mode */
        .dashboard-light-mode .active-dot {
          background-color: #111827 !important;
          border-color: rgba(255,255,255,0.6) !important;
        }
        /* Issue badge border override */
        .dashboard-light-mode .border-neutral-900 {
          border-color: rgba(0,0,0,0.15) !important;
        }
        /* DropdownMenu hover overrides for dark base classes that use light hover */
        .dashboard-light-mode .hover\:bg-\[\#f5f5f5\]:hover {
          background-color: #f3f4f6 !important;
        }
        .dashboard-light-mode .hover\:text-\[\#0f0f10\]:hover {
          color: #111827 !important;
        }
        .dashboard-light-mode .data-\[highlighted\]\:bg-\[\#f5f5f5\][data-highlighted] {
          background-color: #f3f4f6 !important;
        }
        .dashboard-light-mode .data-\[highlighted\]\:text-\[\#0f0f10\][data-highlighted] {
          color: #111827 !important;
        }
        /* Tech Stack Icons - keep original brand colors in light mode */
        .dashboard-light-mode .text-slate-900 {
          color: #111827 !important;
        }
        /* Dropdown menus & selects */
        .dashboard-light-mode .bg-\[\#141416\] {
          background-color: #ffffff !important;
          border-color: rgba(0,0,0,0.12) !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-\[\#141416\] * {
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-\[\#111111\] {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-\[\#111111\] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]) {
          color: #111827 !important;
        }
        .dashboard-light-mode .tooltip-arrow-border {
          border-right-color: #ffffff !important;
        }
        .dashboard-light-mode .bg-\[\#111111\].text-\[\#f5f5f5\] {
          color: #111827 !important;
        }
        .dashboard-light-mode select.bg-\[\#111111\],
        .dashboard-light-mode select.bg-\[\#141416\] {
          background-color: #ffffff !important;
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode select.bg-\[\#111111\] option,
        .dashboard-light-mode select.bg-\[\#141416\] option {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        /* Action Modal */
        .dashboard-light-mode .bg-\[\#141415\] {
          background-color: #ffffff !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .bg-\[\#141415\] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]) {
          color: #111827 !important;
        }
        /* Chevron icons in repo selector */
        .dashboard-light-mode .text-white\/80,
        .dashboard-light-mode .text-white\/70,
        .dashboard-light-mode .text-white\/60 {
          color: rgba(17,24,39,0.8) !important;
        }
        /* Action modal inputs and selects */
        .dashboard-light-mode .bg-white\/5,
        .dashboard-light-mode .bg-white\/10,
        .dashboard-light-mode .bg-white\/20 {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
        }
        .dashboard-light-mode .border-white\/10,
        .dashboard-light-mode .border-white\/20 {
          border-color: rgba(0,0,0,0.1) !important;
        }
        .dashboard-light-mode .placeholder\:text-neutral-200::placeholder {
          color: rgba(17,24,39,0.5) !important;
        }
        /* Cancel / hover buttons on white bg */
        .dashboard-light-mode button.bg-white\/5,
        .dashboard-light-mode button.bg-white\/10,
        .dashboard-light-mode button:is(.hover\:bg-white\/10, .hover\:bg-white\/20) {
          background-color: #f3f4f6 !important;
          color: #111827 !important;
          border-color: rgba(0,0,0,0.1) !important;
        }
        .dashboard-light-mode button.bg-white\/5:hover,
        .dashboard-light-mode button.bg-white\/10:hover {
          background-color: #e5e7eb !important;
        }
        .dashboard-light-mode .active-dot {
          background-color: #111827 !important;
          border-color: rgba(255,255,255,0.9) !important;
        }
        /* Settings page inputs & panels with unique hex */
        .dashboard-light-mode [class*="111113"],
        .dashboard-light-mode .bg-\[\#111113\] {
          background-color: #ffffff !important;
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        .dashboard-light-mode [class*="111113"] *:not(.bg-\[\#1a56db\] *):not(button.bg-\[\#1a56db\]) {
          color: #111827 !important;
          border-color: rgba(0,0,0,0.12) !important;
        }
        /* Primary button hover consistent with light-mode dark swap */
        .dashboard-light-mode .hover\:bg-\[\#1546b5\]:hover {
          background-color: #030712 !important;
          color: #ffffff !important;
        }
        /* Dark-mode toast notification (bg-white text-black in source) */
        .dashboard-monochrome .bg-white.text-black,
        .dashboard-monochrome [class*="bg-white"][class*="text-black"] {
          background-color: #1f2937 !important;
          color: #ffffff !important;
        }
        /* Header glass navbar text and icon fixes */
        .dashboard-light-mode .text-\[\#f5f5f5\] {
          color: #111827 !important;
        }
        .dashboard-light-mode button:not(.bg-\[\#1a56db\]):not(.bg-neutral-800):not(.bg-neutral-900):not(.bg-black):not(.bg-rose-500):not(.bg-\[\#1a1a1a\]):not(.bg-\[\#212121\]):not(.bg-\[\#111111\]).text-white:not(.bg-\[\#141416\]) {
          color: #111827 !important;
        }
      `}</style>
      <div className="absolute inset-0 z-0 pointer-events-none opacity-40 dark:opacity-10 mix-blend-overlay" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #ffffff 0%, transparent 60%)' }}></div>

      {/* â”€â”€ MOBILE SIDEBAR BACKDROP â”€â”€ */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90] md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* â”€â”€ REDESIGNED UNIFIED COLLAPSIBLE SIDEBAR â”€â”€ */}
      <div
        className={`flex flex-col flex-shrink-0 z-[100] transition-all duration-300 md:relative absolute inset-y-0 left-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} ${sidebarCollapsed ? 'w-20' : 'w-64'} theme-sidebar`}
        style={{
          background: isDark ? "rgba(7, 7, 9, 0.75)" : "rgba(255, 255, 255, 0.85)",
          backdropFilter: "blur(20px)",
          borderRight: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.08)",
          boxShadow: isDark ? "4px 0 24px rgba(0, 0, 0, 0.25)" : "4px 0 24px rgba(0, 0, 0, 0.03)"
        }}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between shrink-0 px-4 border-b transition-all duration-300" style={{ borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)" }}>
          <div className={`flex items-center transition-all duration-300 overflow-hidden ${sidebarCollapsed ? 'w-0 opacity-0 pointer-events-none' : 'w-auto opacity-100'}`}>
            <button
              onClick={() => setActiveTab("overview")}
              className="flex items-center gap-2 hover:opacity-90 transition-opacity bg-transparent whitespace-nowrap"
            >
              <img src="/logo.svg" alt="JWB Core" className="w-7 h-7 object-contain drop-shadow-md bg-transparent" />
              <span className="text-sm font-black tracking-tight ml-1" style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.02em", color: isDark ? "#ffffff" : "#111827" }}>
                JWB CORE
              </span>
              <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)", color: isDark ? "#d1d5db" : "#6b7280" }}>v1.0</span>
            </button>
          </div>

          <div className={`animated-hamburger-wrapper transition-all duration-300 ${sidebarCollapsed ? 'w-full flex justify-center' : ''} ${isDark ? 'text-white hover:text-white' : 'text-gray-700 hover:text-black'}`}>
            <input
              type="checkbox"
              id="sidebar-checkbox"
              checked={!sidebarCollapsed}
              onChange={() => setSidebarCollapsed(!sidebarCollapsed)}
            />
            <label htmlFor="sidebar-checkbox" className="toggle" title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}>
              <div className="bar bar--top" />
              <div className="bar bar--middle" />
              <div className="bar bar--bottom" />
            </label>
          </div>
        </div>

        {/* Scrollable Navigation Sections */}
        <div className="flex-1 overflow-y-auto py-5 px-3 flex flex-col gap-6 no-scrollbar">
          {/* Main Navigation Groups (GENERAL, BUILD, RESOURCES) */}
          {([
            {
              group: "GENERAL",
              items: [
                { label: "Overview", icon: LayoutDashboard, tab: "overview" },
                { label: "Inbox", icon: Inbox, tab: "inbox", badge: unreadInboxCount },
                { label: "Releases", icon: Rocket, tab: "releases" },
                { label: "History", icon: History, tab: "history" },
              ]
            },
            {
              group: "BUILD",
              items: [
                { label: "Tasks", icon: CheckSquare, tab: "new-task", tag: "BETA" },
                { label: "Engines", icon: Cpu, tab: "engines", tag: "NEW" },
              ]
            },
            {
              group: "RESOURCES",
              items: [
                { label: "Library", icon: Library, tab: "library" },
                { label: "Knowledge", icon: BookOpen, tab: "knowledge" },
              ]
            },
          ] as { group: string; items: NavItem[] }[]).map((section) => (
            <div key={section.group} className="flex flex-col gap-1">
              {!sidebarCollapsed ? (
                <h6 className="text-[9px] font-black tracking-[0.18em] uppercase mb-2 px-3" style={{ color: isDark ? "#bdbdbd" : "#9ca3af" }}>{section.group}</h6>
              ) : (
                <div className="w-6 h-[1px] mx-auto my-1" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" }} />
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = item.tab && (activeTab === item.tab || (item.tab === "engines" && activeTab === "engine-detail"));
                  return (
                    <div
                      key={item.label}
                      className="relative group"
                      onMouseEnter={() => setHoveredNavItem(item.tab)}
                      onMouseLeave={() => setHoveredNavItem(null)}
                    >
                      <button
                        onClick={() => {
                          if (item.tab) {
                            setActiveTab(item.tab);
                            setIsMobileMenuOpen(false);
                          }
                        }}
                        className={`w-full flex items-center rounded-xl text-xs font-semibold transition-all relative ${sidebarCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2"
                          }`}
                        style={{
                          backgroundColor: isActive
                            ? (isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)")
                            : "transparent",
                          color: isActive
                            ? (isDark ? "#ffffff" : "#111827")
                            : (isDark ? "#d1d5db" : "#6b7280"),
                        }}
                        onMouseEnter={(e) => {
                          if (!isActive) {
                            (e.currentTarget as HTMLButtonElement).style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
                            (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#ffffff" : "#111827";
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isActive) {
                            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                            (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#d1d5db" : "#6b7280";
                          }
                        }}
                      >
                        {isActive && (
                          <span
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full"
                            style={{ background: isDark ? '#ffffff' : '#111827', opacity: 0.8 }}
                          />
                        )}
                        <item.icon size={16} style={{ color: isActive ? (isDark ? "#ffffff" : "#111827") : (isDark ? "#d1d5db" : "#6b7280") }} />

                        {!sidebarCollapsed && (
                          <>
                            <span className="flex-1 text-left">{item.label}</span>
                            {item.badge && item.badge > 0 && (
                              <span className="text-[9px] font-black min-w-4 h-4 px-1 rounded-full flex items-center justify-center border" style={{ backgroundColor: isDark ? "rgba(244,63,94,0.2)" : "rgba(244,63,94,0.1)", color: isDark ? "#fda4af" : "#e11d48", borderColor: isDark ? "rgba(244,63,94,0.3)" : "rgba(244,63,94,0.2)" }}>
                                {item.badge}
                              </span>
                            )}
                            {item.tag && (
                              <span className="text-[8px] font-black px-1 py-0.5 rounded uppercase tracking-wider" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)", color: isDark ? "#d1d5db" : "#6b7280" }}>
                                {item.tag}
                              </span>
                            )}
                          </>
                        )}
                      </button>

                      {/* Tooltip in Collapsed State */}
                      {sidebarCollapsed && hoveredNavItem === item.tab && (
                        <div
                          className="absolute left-16 top-1/2 -translate-y-1/2 z-50 pointer-events-none"
                          style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}
                        >
                          <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5" style={{ color: "#ffffff", backgroundColor: isDark ? "#111111" : "#111827", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)", borderWidth: 1 }}>
                            {item.label}
                            {item.badge && item.badge > 0 && (
                              <span className="px-1 py-0.5 rounded text-[9px]" style={{ backgroundColor: isDark ? "rgba(244,63,94,0.3)" : "rgba(244,63,94,0.2)", color: isDark ? "#fecdd3" : "#fecaca" }}>
                                {item.badge}
                              </span>
                            )}
                            <div className="tooltip-arrow-border absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: isDark ? "#111111" : "#111827" }} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Languages Section */}
          <div className="flex flex-col gap-1">
            {!sidebarCollapsed ? (
              <h6 className="text-[9px] font-black tracking-[0.18em] uppercase mb-2 px-3" style={{ color: isDark ? "#bdbdbd" : "#9ca3af" }}>LANGUAGES</h6>
            ) : (
              <div className="w-6 h-[1px] mx-auto my-1" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" }} />
            )}
            <div className="space-y-1">
              {((activeRepoTechStacks.length > 0 ? activeRepoTechStacks : TECH_STACKS.map(s => s.name)).map(getTechStackConfig)).map((stack, i) => {
                const issuesCount = getStackIssuesCount(stack.name);
                const isActive = selectedStack === stack.name && activeTab === "ide";
                return (
                  <div
                    key={stack.name}
                    className="relative group"
                    onMouseEnter={() => setHoveredStack(i)}
                    onMouseLeave={() => setHoveredStack(null)}
                  >
                    <button
                      onClick={() => openLanguageEditor(stack.name)}
                      className={`w-full flex items-center rounded-xl text-xs font-semibold transition-all relative ${sidebarCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2"
                        }`}
                      style={{
                        backgroundColor: isActive
                          ? (isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)")
                          : "transparent",
                        color: isActive
                          ? (isDark ? "#ffffff" : "#111827")
                          : (isDark ? "#d1d5db" : "#6b7280"),
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
                          (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#ffffff" : "#111827";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                          (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#d1d5db" : "#6b7280";
                        }
                      }}
                    >
                      {isActive && (
                        <span
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full"
                          style={{ background: isDark ? '#ffffff' : '#111827', opacity: 0.8 }}
                        />
                      )}

                      <div className="flex items-center justify-center w-4 h-4 dashboard-icon-wrapper relative">
                        {renderSidebarStackIcon(stack.name, 16, isDark)}
                        {issuesCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 border border-black shadow-[0_0_4px_#ef4444] animate-pulse animate-duration-1000" />
                        )}
                      </div>

                      {!sidebarCollapsed && (
                        <>
                          <span className={`flex-1 text-left ${issuesCount > 0 ? 'text-rose-400 font-bold' : ''}`}>{stack.label}</span>
                          {issuesCount > 0 && (
                            <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center border shadow-sm leading-none animate-pulse" style={{ borderColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.8)" }}>
                              {issuesCount}
                            </span>
                          )}
                        </>
                      )}

                      {/* Collapsed Absolute Badge */}
                      {sidebarCollapsed && issuesCount > 0 && (
                        <span className="absolute top-1 right-1 z-30 min-w-[12px] h-3 px-0.5 rounded-full bg-rose-500 text-white text-[8px] font-black flex items-center justify-center border border-white/30 shadow-sm leading-none animate-pulse">
                          {issuesCount}
                        </span>
                      )}
                    </button>

                    {/* Tooltip in Collapsed State */}
                    {sidebarCollapsed && hoveredStack === i && (
                      <div
                        className="absolute left-16 top-1/2 -translate-y-1/2 z-50 pointer-events-none"
                        style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}
                      >
                        <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5" style={{ color: "#ffffff", backgroundColor: isDark ? "#111111" : "#111827", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)", borderWidth: 1 }}>
                          {stack.label}
                          {issuesCount > 0 && (
                            <span className="px-1 py-0.5 rounded text-white text-[9px]" style={{ backgroundColor: "#f43f5e" }}>
                              {issuesCount} issues
                            </span>
                          )}
                          <div className="tooltip-arrow-border absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: isDark ? "#111111" : "#111827" }} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer actions: Settings and User avatar */}
        <div className="p-3 border-t flex flex-col gap-2" style={{ borderColor: isDark ? "rgba(238,238,238,0.1)" : "rgba(0,0,0,0.08)" }}>
          {/* Settings */}
          <div
            className="relative group"
            onMouseEnter={() => setHoveredNavItem("settings")}
            onMouseLeave={() => setHoveredNavItem(null)}
          >
            <button
              onClick={() => { setActiveTab("settings"); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center rounded-xl text-xs font-semibold transition-all relative ${sidebarCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2"
                }`}
              style={{
                backgroundColor: activeTab === "settings"
                  ? (isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)")
                  : "transparent",
                color: activeTab === "settings"
                  ? (isDark ? "#ffffff" : "#111827")
                  : (isDark ? "#d1d5db" : "#6b7280"),
              }}
              onMouseEnter={(e) => {
                if (activeTab !== "settings") {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
                  (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#ffffff" : "#111827";
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== "settings") {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLButtonElement).style.color = isDark ? "#d1d5db" : "#6b7280";
                }
              }}
            >
              {activeTab === "settings" && (
                <span
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full"
                  style={{ background: isDark ? '#ffffff' : '#111827', opacity: 0.8 }}
                />
              )}
              <Settings size={16} style={{ color: activeTab === "settings" ? (isDark ? "#ffffff" : "#000000") : (isDark ? "#9ca3af" : "#6b7280") }} />
              {!sidebarCollapsed && <span>Settings</span>}
            </button>

            {/* Settings Tooltip */}
            {sidebarCollapsed && hoveredNavItem === "settings" && (
              <div
                className="absolute left-16 top-1/2 -translate-y-1/2 z-50 pointer-events-none"
                style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}
              >
                <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap" style={{ color: "#ffffff", backgroundColor: isDark ? "#111111" : "#111827", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)", borderWidth: 1 }}>
                  Settings
                  <div className="tooltip-arrow-border absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: isDark ? "#111111" : "#111827" }} />
                </div>
              </div>
            )}
          </div>

          {/* User Account / Avatar */}
          <div className="pt-2 border-t" style={{ borderColor: isDark ? "rgba(238,238,238,0.1)" : "rgba(0,0,0,0.08)" }}>
            {!sidebarCollapsed ? (
              <div className="flex items-center gap-3 px-2 py-1.5 rounded-xl border" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" }}>
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover border shrink-0" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
                ) : (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                    style={{ background: "linear-gradient(135deg, #1a56db, #3b82f6)", boxShadow: "0 2px 10px rgba(26,86,219,0.3)", color: "#ffffff" }}
                  >
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'B'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate" style={{ color: isDark ? "#ffffff" : "#111827" }}>{user?.name || "Benjamin"}</p>
                  <p className="text-[10px] truncate" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>{user?.email || "ben@jwbcore.com"}</p>
                </div>
              </div>
            ) : (
              <div
                className="relative group flex justify-center py-1"
                onMouseEnter={() => setHoveredNavItem("profile")}
                onMouseLeave={() => setHoveredNavItem(null)}
              >
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover border shrink-0" style={{ borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }} />
                ) : (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                    style={{ background: "linear-gradient(135deg, #1a56db, #3b82f6)", boxShadow: "0 2px 10px rgba(26,86,219,0.3)", color: "#ffffff" }}
                  >
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'B'}
                  </div>
                )}

                {/* Profile Tooltip */}
                {hoveredNavItem === "profile" && (
                  <div
                    className="absolute left-16 top-1/2 -translate-y-1/2 z-50 pointer-events-none"
                    style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))" }}
                  >
                    <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex flex-col items-start" style={{ color: "#ffffff", backgroundColor: isDark ? "#111111" : "#111827", borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)", borderWidth: 1 }}>
                      <span className="font-semibold">{user?.name || "Benjamin"}</span>
                      <span className="text-[10px] font-normal" style={{ color: isDark ? "#9ca3af" : "#d1d5db" }}>{user?.email || "ben@jwbcore.com"}</span>
                      <div className="tooltip-arrow-border absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: isDark ? "#111111" : "#111827" }} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* â”€â”€ MAIN CONTENT â”€â”€ */}
      <div className={`flex-1 flex flex-col min-w-0 relative overflow-hidden ${!connectedRepo ? (isDark ? 'bg-black' : 'bg-[#f3f4f6]') : (isDark ? 'bg-[#070709]' : 'bg-[#f3f4f6]')}`}>
        {/* Top Bar */}
        <div className="h-14 flex items-center justify-between px-4 md:px-6 shrink-0 z-[60] sticky top-0 relative bg-transparent glass-header">
          <div className="absolute inset-0 z-[-1]">
            <GlassSurface
              width="100%"
              height={56}
              borderRadius={0}
              blur={1}
              distortionScale={0}
              backgroundOpacity={isDark ? 0.05 : 0.1}
              className={`border-b ${isDark ? 'border-white/10' : 'border-gray-200/50'}`}
            />
          </div>
          <div className="relative z-10 w-full flex items-center justify-between">
            <div className="flex-1 flex items-center gap-3">
              <button
                className="md:hidden w-8 h-8 rounded-xl flex items-center justify-center transition-colors"
                style={{
                  color: isDark ? "#d1d5db" : "#6b7280",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                }}
                onClick={() => setIsMobileMenuOpen(true)}
              >
                <Menu size={18} />
              </button>
            </div>

            {/* Centered Repo Selector */}
            <div className={`flex items-center gap-1.5 text-xs font-semibold relative ${isDark ? 'text-neutral-300' : 'text-gray-600'}`}>
              <DropdownMenu open={repoDropdownOpen} onOpenChange={setRepoDropdownOpen}>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`repo-selector flex items-center gap-2 px-3 py-1.5 rounded-xl transition-colors border ${isDark ? 'text-[#f5f5f5] border-[#262a2e] bg-[#111111] hover:bg-[#1a1a1a]' : 'text-gray-900 border-gray-300 bg-gray-100 hover:bg-gray-200'}`}
                  >
                    {connectedRepo || selectedRepo ? (
                      <>
                        <span className="truncate max-w-[150px] text-sm font-semibold">{connectedRepo || selectedRepo}</span>
                        <span className="ml-1"><RepoSelectorCheckIcon isDark={isDark} /></span>
                      </>
                    ) : (
                      <>
                        <Github size={14} className={isDark ? 'text-neutral-200' : 'text-gray-600'} />
                        <span className={isDark ? 'text-neutral-200' : 'text-gray-600'}>Select repository</span>
                      </>
                    )}
                    <ChevronDown size={14} className="ml-1" style={{ color: isDark ? "#ffffff" : "#000000" }} />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent sideOffset={8} align="start" className={`w-72 shadow-xl rounded-2xl p-1 ${isDark ? 'bg-[#141416] border border-white/10 text-white' : 'bg-white border-gray-200 text-gray-900'}`}>
                  <DropdownMenuLabel className={`px-3 py-2 text-[10px] uppercase tracking-[0.3em] ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>Repositories</DropdownMenuLabel>
                  <DropdownMenuItem
                    className={`group px-3 py-3 rounded-xl mb-1 ${isDark ? 'hover:bg-[#f5f5f5] hover:text-[#0f0f10] data-[highlighted]:bg-[#f5f5f5] data-[highlighted]:text-[#0f0f10] text-white' : 'hover:bg-gray-100 hover:text-gray-900 data-[highlighted]:bg-gray-100 data-[highlighted]:text-gray-900 text-gray-900'}`}
                    onSelect={() => {
                      setRepoDropdownOpen(false);
                      showConnectRepositoryModal(connectedRepo || selectedRepo || "");
                    }}
                  >
                    <div className={`flex items-center justify-between gap-2 w-full transition-colors ${isDark ? 'text-white group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-900 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`}>
                      <span className={`text-sm font-medium transition-colors ${isDark ? 'text-white group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-900 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`}>{connectedRepo || selectedRepo ? 'Change repository' : 'Connect repository'}</span>
                      <Github size={14} className={`transition-colors ${isDark ? 'text-neutral-300 group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-600 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`} />
                    </div>
                  </DropdownMenuItem>

                  {(connectedRepo || selectedRepo) && (
                    <DropdownMenuItem
                      className="group px-3 py-3 rounded-xl mb-1"
                      onSelect={() => {
                        setRepoDropdownOpen(false);
                        disconnectRepository();
                      }}
                      style={{
                        color: "#6b7280",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 w-full transition-colors">
                        <span className="text-sm font-medium">Disconnect repository</span>
                        <X size={14} strokeWidth={2} />
                      </div>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuSeparator className={`my-1 ${isDark ? 'bg-white/10' : 'bg-gray-200'}`} />

                  {repositoriesList.length === 0 ? (
                    <DropdownMenuItem disabled className={`px-3 py-3 rounded-xl text-center text-[11px] ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>
                      No repositories connected
                    </DropdownMenuItem>
                  ) : (
                    repositoriesList.map(repo => (
                      <DropdownMenuItem
                        key={repo}
                        className={`group px-3 py-3 rounded-xl mb-1 ${isDark ? 'hover:bg-[#f5f5f5] hover:text-[#0f0f10] data-[highlighted]:bg-[#f5f5f5] data-[highlighted]:text-[#0f0f10] text-white' : 'hover:bg-gray-100 hover:text-gray-900 data-[highlighted]:bg-gray-100 data-[highlighted]:text-gray-900 text-gray-900'}`}
                        onSelect={() => runFullScan(repo)}
                      >
                        <div className={`flex items-center justify-between gap-2 w-full transition-colors ${isDark ? 'text-white group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-900 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`}>
                          <span className={`truncate text-sm transition-colors ${isDark ? 'text-white group-hover:text-[#0f0f10] group-data-[highlighted]:text-[#0f0f10]' : 'text-gray-900 group-hover:text-gray-900 group-data-[highlighted]:text-gray-900'}`}>{repo}</span>
                          <div className="flex items-center gap-2">
                            {selectedRepo === repo && <RepoSelectorCheckIcon isDark={isDark} />}
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                removeRepository(repo);
                              }}
                              className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${isDark ? 'text-rose-300 hover:text-rose-100' : 'text-rose-600 hover:text-rose-700'}`}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex-1 flex justify-end items-center gap-2 relative z-10">
              <button
                onClick={() => updateTheme(isDark ? 'light' : 'dark')}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${isDark ? 'text-neutral-400 hover:text-white hover:bg-white/5' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? <Sun size={15} /> : <Moon size={15} />}
              </button>
              <button
                onClick={() => setActiveTab("inbox")}
                className={`animated-bell-btn w-8 h-8 rounded-xl flex items-center justify-center transition-all relative ${activeTab === "inbox" ? (isDark ? "bg-white/10 text-white" : "bg-gray-200 text-gray-900") : (isDark ? "text-neutral-400 hover:text-[#f5f5f5] hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100")
                  }`}
                title="Notifications"
              >
                <svg viewBox="0 0 448 512" className="bell-icon w-3.5 h-3.5">
                  <path
                    fill="currentColor"
                    d="M224 0c-17.7 0-32 14.3-32 32V49.9C119.5 61.4 64 124.2 64 200v33.4c0 45.4-15.5 89.5-43.8 124.9L5.3 377c-5.8 7.2-6.9 17.1-2.9 25.4S14.8 416 24 416H424c9.2 0 17.6-5.3 21.6-13.6s2.9-18.2-2.9-25.4l-14.9-18.6C399.5 322.9 384 278.8 384 233.4V200c0-75.8-55.5-138.6-128-150.1V32c0-17.7-14.3-32-32-32zm0 96h8c57.4 0 104 46.6 104 104v33.4c0 47.9 13.9 94.6 39.7 134.6H72.3C98.1 328 112 281.3 112 233.4V200c0-57.4 46.6-104 104-104h8zm64 352H224 160c0 17 6.7 33.3 18.7 45.3s28.3 18.7 45.3 18.7s33.3-6.7 45.3-18.7s18.7-28.3 18.7-45.3z"
                  />
                </svg>
                {unreadInboxCount > 0 && <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#e53935]" />}
              </button>
              <button
                onClick={() => setActiveTab("new-task")}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${activeTab === "new-task"
                  ? (isDark ? "bg-white/10 text-white" : "bg-gray-200 text-gray-900")
                  : (isDark ? "text-neutral-400 hover:text-[#f5f5f5] hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100")
                  }`}
              >
                <Search size={15} />
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors"
                style={{
                  backgroundColor: activeTab === "settings" ? (isDark ? "#212121" : "#e5e7eb") : "transparent",
                  color: activeTab === "settings" ? (isDark ? "#ffffff" : "#000000") : (isDark ? "#9ca3af" : "#6b7280")
                }}
              >
                <Settings size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* View Router */}
        <div className={`flex-1 overflow-auto ${!connectedRepo ? (isDark ? 'bg-black' : 'bg-[#f3f4f6]') : ''}`}>
          {!connectedRepo ? (
            <div key={activeTab} className="h-full w-full tab-view-transition">
              {activeTab === "settings" ? renderSettings() : renderNoConnection()}
            </div>
          ) : (
            <div key={activeTab} className="h-full w-full tab-view-transition">
              {activeTab === "overview" && renderOverview()}
              {activeTab === "engines" && renderEngines()}
              {activeTab === "engine-detail" && renderEngineDetail()}
              {activeTab === "ide" && renderCodeEditor()}
              {activeTab === "new-task" && (
                <VisualWorkflowTab
                  isDark={isDark}
                  connectedRepo={connectedRepo}
                  workspacePath={workspacePath}
                  workspaceFiles={workspaceFiles}
                  lightMode={lightMode}
                  selectedRepo={selectedRepo}
                  repoMeta={repoMeta}
                  certificationLevel={certificationLevel}
                  engines={engines}
                  onNavigateToEngine={navigateToEngine}
                  onRunCompliance={() => runFullScan(selectedRepo || connectedRepo)}
                />
              )}
              {activeTab === "inbox" && renderInbox()}
              {activeTab === "releases" && renderReleases()}
              {activeTab === "library" && renderLibrary()}
              {activeTab === "knowledge" && renderKnowledge()}
              {activeTab === "library-viewer" && renderLibraryViewer()}
              {activeTab === "engine-builder" && renderEngineBuilder()}
              {activeTab === "submit-review" && renderSubmitReview()}
              {activeTab === "settings" && renderSettings()}
              {activeTab === "history" && (
                <EvaluationsHistory
                  isDark={isDark}
                  onNavigate={(page, params) => {
                    if (page === "eval-status" && params?.evaluationId) {
                      setSelectedEvalId(params.evaluationId);
                      setActiveTab("eval-status");
                    } else {
                      setActiveTab(page);
                    }
                  }}
                />
              )}
              {activeTab === "eval-status" && (
                <EvaluationStatus
                  evaluationId={selectedEvalId}
                  onNavigate={(page) => {
                    setActiveTab(page === "history" ? "history" : page);
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <div className="fixed inset-0 pointer-events-none z-[100] flex items-end justify-center pb-12 transition-opacity duration-300" style={{ opacity: toastMessage ? 1 : 0 }}>
        <div className="bg-white text-black px-6 py-3 rounded-full shadow-2xl font-bold text-sm tracking-tight flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-500" />
          {toastMessage}
        </div>
      </div>

      {/* Action Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200" style={{ backgroundColor: isDark ? "#0a0a0a" : "#ffffff", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
            <div className="px-6 py-5 border-b flex items-center justify-between" style={{ backgroundColor: isDark ? "#171717" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#f3f4f6" }}>
                  <Github size={16} style={{ color: isDark ? "#ffffff" : "#000000" }} />
                </div>
                <h3 className="font-bold" style={{ color: isDark ? "#ffffff" : "#000000" }}>{modalContent.title}</h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors" style={{ color: isDark ? "#ffffff" : "#000000" }}>
                <X size={16} />
              </button>
            </div>
            <div className="p-6">
              {modalContent.customContent ? (
                typeof modalContent.customContent === 'function'
                  ? modalContent.customContent({ repoInputValue, setRepoInputValue })
                  : modalContent.customContent
              ) : (
                <>
                  {modalContent.action && (
                    <p className="text-sm mb-6 leading-relaxed" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{modalContent.action}</p>
                  )}
                  <div className="rounded-xl p-4 mb-6" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f9fafb", borderColor: isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb" }}>
                    <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: isDark ? "#e5e7eb" : "#6b7280" }}>Target Repository</div>
                    <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: isDark ? "#ffffff" : "#000000" }}>
                      <div className="w-2 h-2 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.15)]" style={{ backgroundColor: isDark ? "#ffffff" : "#000000" }} />
                      {connectedRepo}
                    </div>
                  </div>
                </>
              )}
              <div className="flex gap-3 justify-end mt-6">
                <button onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors" style={{ color: isDark ? "#e5e7eb" : "#6b7280", backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6" }}>
                  Cancel
                </button>
                <button onClick={() => { if (modalContent.onConfirm) modalContent.onConfirm(); else setModalOpen(false); }} className="px-5 py-2 text-sm font-bold rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-2" style={{ backgroundColor: isDark ? "#ffffff" : "#000000", color: isDark ? "#000000" : "#ffffff" }}>
                  Confirm <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scan Completion Screen-Dimmed Center Certificate Overlay */}
      {showScanCompletionOverlay && completedScanData && (
        <div
          className={`fixed inset-0 z-[120] flex items-center justify-center p-4 backdrop-blur-xl animate-in fade-in duration-300 select-none ${isDark ? "bg-black/80" : "bg-slate-900/40"
            }`}
          onClick={() => setShowScanCompletionOverlay(false)}
        >
          <div
            className="relative w-full max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <AnimatedCertificateCard
              score={completedScanData.score}
              certificationLevel={completedScanData.certificationLevel}
              repoName={completedScanData.repoName}
              evaluationId={completedScanData.evaluationId}
              evaluatedAt={completedScanData.evaluatedAt}
              isDark={isDark}
              onClose={() => setShowScanCompletionOverlay(false)}
            />
          </div>
        </div>
      )}

      {/* Banter Loader Page Overlay */}
      {isScanning && (
        <BanterLoader
          isDark={isDark}
          stage={scanProgress.stage || "Analyzing repository compliance & architecture..."}
          current={scanProgress.current}
          total={scanProgress.total}
          onCancel={() => {
            if (scanAbortController) {
              try { scanAbortController.abort(); } catch {}
            }
            setIsScanning(false);
            setScanProgress({ current: 0, total: 0, stage: '' });
            setScanStartTime(null);
            setScanAbortController(null);
            showToast("Scan cancelled.");
          }}
        />
      )}
    </div>
  );
}
