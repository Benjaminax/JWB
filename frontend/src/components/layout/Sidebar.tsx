import React from "react";

import { LayoutDashboard, FileText, BarChart2, Settings, LogOut, X } from "lucide-react";



interface SidebarProps {

  activePage: string;

  onNavigate: (page: string) => void;

  onClose?: () => void;

}



const navItems = [

  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },

  { id: "evaluations", label: "Evaluations", icon: FileText },

  { id: "reports", label: "Reports", icon: BarChart2 },

  { id: "settings", label: "Settings", icon: Settings },

];



export function Sidebar({ activePage, onNavigate, onClose }: SidebarProps) {

  return (

    <aside className="w-[260px] min-w-[260px] h-full bg-[color:var(--sidebar)] border-r border-[color:var(--sidebar-border)] flex flex-col">

      {/* Logo */}

      <div className="flex items-center justify-between px-6 py-6 border-b border-[color:var(--sidebar-border)]">

        <span className="text-xl" style={{ fontFamily: "var(--font-display)", fontWeight: 600, color: "var(--sidebar-foreground)" }}>

          JWB CORE

        </span>

        {onClose && (

          <button onClick={onClose} className="p-1 hover:bg-[color:var(--muted)] rounded-lg lg:hidden">

            <X size={18} className="text-[color:var(--muted-foreground)]" />

          </button>

        )}

      </div>



      {/* Navigation */}

      <nav className="flex-1 px-4 pt-8 flex flex-col gap-1">

        {navItems.map(({ id, label, icon: Icon }) => {

          const active = activePage === id;

          return (

            <button

              key={id}

              onClick={() => onNavigate(id)}

              className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left transition-colors duration-150 ${

                active

                      ? "bg-[color:var(--sidebar-primary)] text-[color:var(--sidebar-primary-foreground)]"

                        : "text-[color:var(--muted-foreground)] hover:bg-[color:var(--muted)] hover:text-[color:var(--jwb-heading)]"

              }`}

            >

              <Icon size={18} strokeWidth={1.5} />

              <span className="text-sm font-medium">{label}</span>

            </button>

          );

        })}

      </nav>



      {/* User section */}

      <div className="px-4 pb-6 border-t border-[color:var(--sidebar-border)] pt-4">

        <div className="flex items-center gap-3 mb-4">

          <div className="w-8 h-8 rounded-full bg-[color:var(--sidebar-primary)] flex items-center justify-center text-[color:var(--sidebar-primary-foreground)] text-xs font-semibold flex-shrink-0">

            B

          </div>

          <div className="flex-1 min-w-0">

            <p className="text-sm font-medium text-[color:var(--sidebar-foreground)] truncate">Benjamin</p>

            <p className="text-xs text-[color:var(--muted-foreground)] truncate">ben@jwbcore.com</p>

          </div>

        </div>

        <button onClick={() => onNavigate('landing')} className="flex items-center gap-2 text-sm text-[color:var(--muted-foreground)] hover:text-[color:var(--jwb-heading)] transition-colors w-full px-3 py-2 rounded-lg hover:bg-[color:var(--muted)]">

          <LogOut size={16} strokeWidth={1.5} />

          Sign Out

        </button>

      </div>

    </aside>

  );

}



export function AppShell({

  activePage,

  onNavigate,

  children,

}: {

  activePage: string;

  onNavigate: (page: string) => void;

  children: React.ReactNode;

}) {

  const [sidebarOpen, setSidebarOpen] = React.useState(false);



  return (

    <div className="flex h-screen bg-[color:var(--background)] overflow-hidden">

      {/* Desktop sidebar */}

      <div className="hidden lg:flex flex-shrink-0">

        <Sidebar activePage={activePage} onNavigate={(p) => { onNavigate(p); }} />

      </div>



      {/* Mobile sidebar overlay */}

      {sidebarOpen && (

        <div className="fixed inset-0 z-50 flex lg:hidden">

          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />

          <div className="relative z-10 h-full">

            <Sidebar activePage={activePage} onNavigate={(p) => { onNavigate(p); setSidebarOpen(false); }} onClose={() => setSidebarOpen(false)} />

          </div>

        </div>

      )}



      {/* Main content */}

      <main className="flex-1 overflow-y-auto">

        <div className="max-w-6xl mx-auto w-full h-full">

          {children}

        </div>

      </main>

    </div>

  );

}

