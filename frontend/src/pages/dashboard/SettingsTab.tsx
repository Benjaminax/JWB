import type { Dispatch, ReactNode, SetStateAction } from "react";
import {
  Bell,
  ChevronDown,
  Key,
  LayoutDashboard,
  Link as LinkIcon,
  Monitor,
  Moon,
  Plus,
  Shield,
  Sun,
  Users,
  XCircle,
} from "lucide-react";
import { AnimatedDeleteButton } from "../../components/AnimatedDeleteButton";
import { DASHBOARD_SESSION_STORAGE_KEY } from "./DashboardData";

type ThemeMode = "light" | "dark" | "system";
type NotificationSettings = {
  emailScanCompletions: boolean;
  pushCriticalIssues: boolean;
  weeklySummary: boolean;
  repoActivityAlerts: boolean;
};
type UserState = { name: string; email: string; avatarUrl?: string; theme?: string } | null;
type SettingsUser = NonNullable<UserState> & { firstName?: string; lastName?: string };
type ModalContent = {
  title: string;
  action: string;
  onConfirm?: () => void;
  customContent?: ReactNode | ((controls: { repoInputValue: string; setRepoInputValue: (value: string) => void }) => ReactNode);
};

type SettingsTabProps = {
  isDark: boolean;
  settingsTab: string;
  setSettingsTab: (tab: string) => void;
  mobilePanels: Record<string, boolean>;
  togglePanel: (id: string) => void;
  user: SettingsUser | null;
  setUser: Dispatch<SetStateAction<UserState>>;
  setModalContent: Dispatch<SetStateAction<ModalContent>>;
  setModalOpen: (open: boolean) => void;
  notificationSettings: NotificationSettings;
  setNotificationSettings: Dispatch<SetStateAction<NotificationSettings>>;
  themeMode: ThemeMode;
  updateTheme: (theme: ThemeMode) => Promise<void>;
  accentColor: string;
  setAccentColor: (color: string) => void;
  onNavigate: (page: string) => void;
  showToast: (message: string) => void;
};

export function SettingsTab({
  isDark,
  settingsTab,
  setSettingsTab,
  mobilePanels,
  togglePanel,
  user,
  setUser,
  setModalContent,
  setModalOpen,
  notificationSettings,
  setNotificationSettings,
  themeMode,
  updateTheme,
  accentColor,
  setAccentColor,
  onNavigate,
  showToast,
}: SettingsTabProps) {
  return (
    <div
      className="flex-1 flex flex-col h-full animate-in fade-in duration-300"
      style={{
        backgroundColor: isDark ? "#070709" : "#ffffff",
        color: isDark ? "#f5f5f5" : "#111827"
      }}
    >
      <div
        className="px-8 py-8 border-b"
        style={{ borderColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)" }}
      >
        <h1 className="text-3xl font-bold text-white tracking-tight" style={{ fontFamily: "var(--font-display)" }}>Settings</h1>
        <p className="text-sm text-neutral-200 mt-1">Manage your account, workspaces, and security preferences</p>
      </div>

      <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
        <div className="w-full md:w-56 border-b md:border-b-0 md:border-r border-white/5 flex flex-col shrink-0">
          <button onClick={() => togglePanel('settings')} className="w-full px-5 py-4 flex items-center justify-between bg-white/5 hover:bg-white/10 border-b border-white/10 transition-colors focus:outline-none">
            <span className="text-xs font-bold uppercase tracking-wider text-white">Settings Menu</span>
            <ChevronDown size={16} className={`transition-transform ${mobilePanels['settings'] !== false ? 'rotate-180' : ''}`} style={{ color: isDark ? "#ffffff" : "#000000" }} />
          </button>
          <div className={`flex-col md:flex-col space-y-1 p-4 pt-4 ${mobilePanels['settings'] !== false ? 'flex' : 'hidden'}`}>
            {[
              { id: "account", label: "Account Details", icon: Users },
              { id: "security", label: "Security & Keys", icon: Shield },
              { id: "notifications", label: "Notifications", icon: Bell },
              { id: "appearance", label: "Appearance", icon: LayoutDashboard },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSettingsTab(tab.id)}
                className={`flex-shrink-0 md:w-full flex items-center gap-2 md:gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${settingsTab === tab.id
                  ? "bg-white/10 text-white"
                  : "text-neutral-300 hover:bg-white/5 hover:text-neutral-300"
                  }`}
              >
                <tab.icon size={16} className={settingsTab === tab.id ? "text-white" : "text-neutral-300"} />
                {tab.label}
              </button>
            ))}

            <div className="mt-auto pt-4 border-t border-white/10 md:border-t md:border-white/10 mt-4">
              <button
                onClick={async () => {
                  try {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const apiBaseUrl = (import.meta as any).env?.VITE_API_URL || "http://localhost:3001";
                    await fetch(`${apiBaseUrl}/api/auth/logout`, { method: 'POST', credentials: 'include' });
                  } catch { /* ignore network errors — still log out */ }
                  localStorage.removeItem('jwb_access_token');
                  localStorage.removeItem(DASHBOARD_SESSION_STORAGE_KEY);
                  onNavigate("landing");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <XCircle size={16} />
                Log Out
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 p-4 md:p-8 overflow-y-auto">
          <div className="max-w-2xl">
            {settingsTab === "account" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-lg font-bold text-white mb-4">Profile Information</h3>
                  <div className="flex items-center gap-6 mb-6">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} className="w-20 h-20 rounded-2xl object-cover shadow-lg border border-white/10" />
                    ) : (
                      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-2xl font-black text-white shadow-lg">
                        {user?.name ? user.name.charAt(0).toUpperCase() : 'B'}
                      </div>
                    )}
                    <div>
                      <button
                        onClick={() => { setModalContent({ title: "Change Avatar", action: "File upload dialog would open here." }); setModalOpen(true); }}
                        className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold rounded-xl transition-colors mb-2"
                      >
                        Change Avatar
                      </button>
                      <p className="text-xs text-neutral-300">JPG, GIF or PNG. Max size of 800K</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-neutral-200 mb-1.5 uppercase tracking-wider">First Name</label>
                      <input id="input-settings-firstname" name="firstName" type="text" key={`fn-${user?.firstName || user?.name}`} defaultValue={user?.firstName || (user?.name ? user.name.split(/\s+/)[0] : "Benjamin")} className="w-full bg-[#111113] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-white/30 transition-colors" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-200 mb-1.5 uppercase tracking-wider">Last Name</label>
                      <input id="input-settings-lastname" name="lastName" type="text" key={`ln-${user?.lastName || user?.name}`} defaultValue={user?.lastName || (user?.name ? user.name.split(/\s+/).slice(1).join(" ") : "App")} className="w-full bg-[#111113] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-white/30 transition-colors" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-bold text-neutral-200 mb-1.5 uppercase tracking-wider">Email Address</label>
                      <input id="input-settings-email" name="email" type="email" key={`email-${user?.email}`} defaultValue={user?.email || "benjamin@jwb-core.io"} className="w-full bg-[#111113] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-white/30 transition-colors" />
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-white/5">
                  <h3 className="text-lg font-bold text-rose-500 mb-2">Danger Zone</h3>
                  <p className="text-sm text-neutral-300 mb-4">Once you delete your account, there is no going back. Please be certain.</p>
                  <div className="flex items-center gap-4">
                    <AnimatedDeleteButton
                      title="Delete account permanently"
                      onClick={() => {
                        setModalContent({
                          title: "Delete Account",
                          action: "Are you sure you want to permanently delete your account and all associated data? This action cannot be undone.",
                          onConfirm: async () => {
                            try {
                              // eslint-disable-next-line @typescript-eslint/no-explicit-any
                              const apiBaseUrl = (import.meta as any).env?.VITE_API_URL || "http://localhost:3001";
                              const token = localStorage.getItem('jwb_access_token');
                              const response = await fetch(`${apiBaseUrl}/api/auth/account`, {
                                method: 'DELETE',
                                credentials: 'include',
                                headers: token ? { Authorization: `Bearer ${token}` } : {},
                              });
                              if (!response.ok) {
                                const error = await response.json().catch(() => ({}));
                                showToast(`Failed to delete account: ${error.message || response.statusText}`);
                                return;
                              }
                            } catch {
                              showToast('Network error — could not reach server.');
                              return;
                            }
                            localStorage.removeItem('jwb_access_token');
                            localStorage.removeItem(DASHBOARD_SESSION_STORAGE_KEY);
                            localStorage.removeItem('jwb_theme_preference');
                            setUser(null);
                            setModalOpen(false);
                            showToast('Account deleted. Redirecting…');
                            setTimeout(() => onNavigate('landing'), 1200);
                          },
                        });
                        setModalOpen(true);
                      }}
                    />
                    <span className="text-sm text-neutral-400">Permanently delete account and all data</span>
                  </div>
                </div>
              </div>
            )}

            {settingsTab === "security" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div>
                  <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>API Keys</h3>
                  <p className={`text-sm mb-6 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Manage API keys to access JWB CORE endpoints programmatically.</p>

                  <div className={`border rounded-2xl overflow-hidden mb-4 ${isDark ? 'bg-[#111113] border-white/10' : 'bg-gray-100 border-gray-200'}`}>
                    <div className={`px-5 py-4 border-b flex items-center justify-between ${isDark ? 'border-white/5' : 'border-gray-200'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}><Key size={14} className={isDark ? 'text-white' : 'text-gray-600'} /></div>
                        <div>
                          <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Production Key</div>
                          <div className={`text-[10px] ${isDark ? 'text-neutral-300' : 'text-gray-500'}`}>Created Oct 24, 2025</div>
                        </div>
                      </div>
                      <button
                        onClick={() => { setModalContent({ title: "Revoke API Key", action: "Are you sure you want to revoke this API key? Applications using it will immediately lose access." }); setModalOpen(true); }}
                        className={`text-xs transition-colors ${isDark ? 'text-neutral-200 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}
                      >
                        Revoke
                      </button>
                    </div>
                    <div className={`px-5 py-3 flex items-center justify-between font-mono text-xs ${isDark ? 'bg-[#090a0c] text-neutral-300' : 'bg-gray-200 text-gray-700'}`}>
                      <span>sk_live_••••••••••••••••••••••••</span>
                      <button
                        onClick={() => { setModalContent({ title: "Key Copied", action: "API Key copied to clipboard." }); setModalOpen(true); }}
                        className={`transition-colors ${isDark ? 'text-white/50 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
                      >
                        <LinkIcon size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className={`font-bold mb-1 text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>Active API Keys</h4>
                      <p className={`text-xs ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Manage keys used to integrate JWB with external CI/CD pipelines.</p>
                    </div>
                    <button onClick={() => showToast("Generated new API Key")} className={`px-4 py-2 border text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-2 ${isDark ? 'bg-neutral-950 border-white/10 text-white hover:bg-white/10' : 'bg-white border-gray-300 text-gray-900 hover:bg-gray-100'}`}>
                      <Plus size={14} /> Generate Key
                    </button>
                  </div>
                </div>
              </div>
            )}

            {settingsTab === "notifications" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div>
                  <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Notification Preferences</h3>
                  <p className={`text-sm mb-6 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Configure how and when you receive notifications about your compliance scans and repository activity.</p>

                  <div className="space-y-4">
                    {[
                      { key: 'emailScanCompletions', label: "Email notifications for scan completions", desc: "Receive an email when a compliance scan finishes" },
                      { key: 'pushCriticalIssues', label: "Push notifications for critical issues", desc: "Get notified immediately when critical compliance issues are detected" },
                      { key: 'weeklySummary', label: "Weekly summary reports", desc: "Receive a weekly digest of your compliance status" },
                      { key: 'repoActivityAlerts', label: "Repository activity alerts", desc: "Get notified when new commits are pushed to connected repositories" }
                    ].map((item, index) => (
                      <div key={index} className={`flex items-center justify-between p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                        <div>
                          <div className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.label}</div>
                          <div className={`text-xs mt-0.5 ${isDark ? 'text-neutral-400' : 'text-gray-500'}`}>{item.desc}</div>
                        </div>
                        <button
                          onClick={() => setNotificationSettings(previous => ({ ...previous, [item.key]: !previous[item.key as keyof typeof previous] }))}
                          className={`w-12 h-6 rounded-full transition-colors ${notificationSettings[item.key as keyof typeof notificationSettings] ? 'bg-emerald-500' : (isDark ? 'bg-neutral-700' : 'bg-gray-300')}`}
                        >
                          <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${notificationSettings[item.key as keyof typeof notificationSettings] ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {settingsTab === "appearance" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                <div>
                  <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Appearance</h3>
                  <p className={`text-sm mb-6 ${isDark ? 'text-neutral-200' : 'text-gray-600'}`}>Customize the look and feel of your JWB CORE dashboard.</p>

                  <div className="space-y-6">
                    <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="text-sm font-semibold mb-3">Theme</div>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          onClick={() => updateTheme('dark')}
                          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${themeMode === 'dark' ? (isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-gray-200 border-gray-300 text-gray-900') : (isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100')}`}
                        >
                          <Moon size={16} /><span className="text-sm">Dark</span>
                        </button>
                        <button
                          onClick={() => updateTheme('light')}
                          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${themeMode === 'light' ? (isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-gray-200 border-gray-300 text-gray-900') : (isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100')}`}
                        >
                          <Sun size={16} /><span className="text-sm">Light</span>
                        </button>
                        <button
                          onClick={() => updateTheme('system')}
                          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${themeMode === 'system' ? (isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-gray-200 border-gray-300 text-gray-900') : (isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100')}`}
                        >
                          <Monitor size={16} /><span className="text-sm">System</span>
                        </button>
                      </div>
                    </div>

                    <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="text-sm font-semibold mb-3">Display Density</div>
                      <div className="flex gap-3">
                        <button className={`flex-1 px-4 py-2 rounded-lg border text-sm transition-colors ${isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100'}`}>Compact</button>
                        <button className={`flex-1 px-4 py-2 rounded-lg border text-sm transition-colors ${isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-gray-200 border-gray-300 text-gray-900'}`}>Comfortable</button>
                        <button className={`flex-1 px-4 py-2 rounded-lg border text-sm transition-colors ${isDark ? 'border-white/10 text-neutral-400 hover:bg-white/5' : 'border-gray-200 text-gray-600 hover:bg-gray-100'}`}>Spacious</button>
                      </div>
                    </div>

                    <div className={`p-4 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="text-sm font-semibold mb-3">Accent Color</div>
                      <div className="flex gap-3">
                        {['blue', 'emerald', 'violet', 'rose'].map((color) => (
                          <button
                            key={color}
                            onClick={() => setAccentColor(color)}
                            className={`w-8 h-8 rounded-full border-2 transition-colors ${accentColor === color ? 'border-white' : 'border-transparent hover:border-white/50'}`}
                            style={{ backgroundColor: color === 'blue' ? '#3b82f6' : color === 'emerald' ? '#10b981' : color === 'violet' ? '#8b5cf6' : '#f43f5e' }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}