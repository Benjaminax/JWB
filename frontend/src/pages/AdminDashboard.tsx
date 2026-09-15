import React, { useState, useEffect } from "react";
import { Layout, LayoutDashboard, FileText, DollarSign, Star, MessageSquare, Settings, LogOut, Menu, X, Home, Users, Shield, Activity, ChevronRight, Save, Plus, Trash2, Edit, Eye, EyeOff, PenTool, Sun, Moon } from "lucide-react";
import { api, setAuthToken } from "../lib/api";
import { LandingPageEditor } from "./admin/LandingPageEditor";
import { PricingPageEditor } from "./admin/PricingPageEditor";
import { FeaturesPageEditor } from "./admin/FeaturesPageEditor";
import { TestimonialsEditor } from "./admin/TestimonialsEditor";
import { BlogEditor } from "./admin/BlogEditor";
import { UsersManagement } from "./admin/UsersManagement";
import { NewsletterManagement } from "./admin/NewsletterManagement";

interface AdminDashboardProps {
  onNavigate: (page: string) => void;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: string;
  createdAt: string;
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSection, setActiveSection] = useState('overview');
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightMode, setLightMode] = useState(true);
  const isDark = !lightMode;

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const token = localStorage.getItem('jwb_access_token');
      
      if (!token) {
        onNavigate('admin-login');
        return;
      }

      const response = await api.get('/auth/me');
      setUser(response);
      
      // Check if user is admin
      if (response.role !== 'admin') {
        alert('Admin access required');
        onNavigate('dashboard');
        return;
      }
    } catch (error) {
      console.error('Failed to load user:', error);
      onNavigate('admin-login');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('jwb_access_token');
    setAuthToken('');
    onNavigate('landing');
  };

  const handleBackToOverview = () => {
    setActiveSection('overview');
  };

  const sidebarItems = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
    { id: 'landing', icon: Home, label: 'Landing Page' },
    { id: 'pricing', icon: DollarSign, label: 'Pricing' },
    { id: 'features', icon: Star, label: 'Features' },
    { id: 'testimonials', icon: MessageSquare, label: 'Testimonials' },
    { id: 'blog', icon: PenTool, label: 'Latest Updates' },
    { id: 'users', icon: Users, label: 'Members' },
    { id: 'newsletter', icon: MessageSquare, label: 'Newsletter' },
  ];

  if (loading) {
    return (
      <div
        className={`${isDark ? 'dark' : ''} min-h-screen flex items-center justify-center`}
        style={{ background: isDark ? "#050505" : "#f5f5f3", color: isDark ? "#e6e6e6" : "#212121" }}
      >
        <div className="text-center">
          <div
            className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4"
            style={{ borderBottomColor: isDark ? "#ffffff" : "#000000" }}
          ></div>
          <p className={isDark ? "text-[#9ca3af]" : "text-[#757575]"}>Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${isDark ? 'dark' : ''} min-h-screen flex`}
      style={{
        background: isDark ? "#050505" : "#f5f5f3",
        color: isDark ? "#e6e6e6" : "#212121",
      }}
    >
      <style>{`
        /* Dark mode overrides for hardcoded light arbitrary classes */
        .dark .text-\\[\\#111111\\] { color: #ffffff !important; }
        .dark .text-\\[\\#757575\\] { color: #9ca3af !important; }
        .dark .text-\\[\\#616161\\] { color: #d1d5db !important; }
        .dark .text-\\[\\#bdbdbd\\] { color: #6b7280 !important; }
        .dark .text-black { color: #ffffff !important; }
        .dark .text-white { color: #0a0a0a !important; }
        .dark .text-green-600 { color: #10b981 !important; }
        .dark .text-blue-600 { color: #3b82f6 !important; }
        .dark .text-red-600 { color: #ef4444 !important; }

        .dark .bg-white { background-color: #0a0a0a !important; color: #e6e6e6 !important; }
        .dark .bg-\\[\\#f5f5f3\\],
        .dark .bg-\\[\\#fafafa\\],
        .dark .bg-\\[\\#f5f5f5\\] { background-color: #0f0f0f !important; color: #e6e6e6 !important; }
        .dark .bg-black { background-color: #ffffff !important; color: #0a0a0a !important; }
        .dark .bg-green-50 { background-color: rgba(16,185,129,0.15) !important; }
        .dark .bg-blue-50 { background-color: rgba(59,130,246,0.15) !important; }
        .dark .bg-red-50 { background-color: rgba(239,68,68,0.15) !important; }
        .dark .hover\\:bg-red-50:hover { background-color: rgba(239,68,68,0.2) !important; }

        .dark .border-\\[\\#eeeeee\\] { border-color: #151515 !important; }
        .dark .border-black { border-color: #ffffff !important; }
        .dark .border-b-2 { border-color: #ffffff !important; }

        .dark .hover\\:bg-\\[\\#fafafa\\]:hover,
        .dark .hover\\:bg-\\[\\#f5f5f5\\]:hover { background-color: #141414 !important; }
        .dark .hover\\:text-black:hover { color: #ffffff !important; }
        .dark .hover\\:text-red-600:hover { color: #ef4444 !important; }

        .dark input,
        .dark textarea,
        .dark select {
          background-color: #0a0a0a !important;
          color: #e6e6e6 !important;
          border-color: #151515 !important;
        }
      `}</style>

      {/* Sidebar */}
      <div
        className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-white border-r border-[#eeeeee] min-h-screen transition-all duration-300 fixed left-0 top-0 z-50`}
      >
        <div className="p-6 border-b border-[#eeeeee]">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center font-bold"
              style={{
                background: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#0a0a0a" : "#ffffff",
              }}
            >
              A
            </div>
            {sidebarOpen && (
              <span className="text-lg font-bold text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>
                Admin
              </span>
            )}
          </div>
        </div>

        <nav className="p-4">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
                  activeSection === item.id
                    ? 'bg-black text-white'
                    : 'text-[#616161] hover:bg-[#fafafa]'
                }`}
              >
                <Icon size={20} />
                {sidebarOpen && <span className="font-medium">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-[#eeeeee]">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-[#616161] hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <LogOut size={20} />
            {sidebarOpen && <span className="font-medium">Logout</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className={`flex-1 ${sidebarOpen ? 'ml-64' : 'ml-20'} transition-all duration-300`}>
        {/* Header */}
        <header className="bg-white border-b border-[#eeeeee] px-8 py-4 sticky top-0 z-40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 hover:bg-[#fafafa] rounded-lg transition-colors"
              >
                {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
              <h1 className="text-2xl font-bold text-[#111111]" style={{ fontFamily: "var(--font-display)" }}>
                {sidebarItems.find(item => item.id === activeSection)?.label}
              </h1>
            </div>
            <div className="flex items-center gap-4">
              {/* Theme Toggle */}
              <button
                onClick={() => setLightMode(m => !m)}
                className="p-2 hover:bg-[#fafafa] rounded-lg transition-colors text-[#616161]"
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold"
                  style={{
                    background: isDark ? "#ffffff" : "#000000",
                    color: isDark ? "#0a0a0a" : "#ffffff",
                  }}
                >
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div className="hidden md:block">
                  <p className="text-sm font-medium text-[#111111]">{user?.name}</p>
                  <p className="text-xs text-[#757575]">{user?.email}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="p-8">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-[#eeeeee]">
                  <div className="flex items-center justify-between mb-4">
                    <Users className="text-[#616161]" size={24} />
                    <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">+12%</span>
                  </div>
                  <h3 className="text-3xl font-bold text-[#111111] mb-1">1,234</h3>
                  <p className="text-sm text-[#757575]">Total Users</p>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-[#eeeeee]">
                  <div className="flex items-center justify-between mb-4">
                    <MessageSquare className="text-[#616161]" size={24} />
                    <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">+8%</span>
                  </div>
                  <h3 className="text-3xl font-bold text-[#111111] mb-1">5,678</h3>
                  <p className="text-sm text-[#757575]">Newsletter Subscribers</p>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-[#eeeeee]">
                  <div className="flex items-center justify-between mb-4">
                    <Activity className="text-[#616161]" size={24} />
                    <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">Active</span>
                  </div>
                  <h3 className="text-3xl font-bold text-[#111111] mb-1">89</h3>
                  <p className="text-sm text-[#757575]">Active Scans</p>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-[#eeeeee]">
                  <div className="flex items-center justify-between mb-4">
                    <Shield className="text-[#616161]" size={24} />
                    <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">Secure</span>
                  </div>
                  <h3 className="text-3xl font-bold text-[#111111] mb-1">100%</h3>
                  <p className="text-sm text-[#757575]">Security Score</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#eeeeee]">
                <h2 className="text-xl font-bold text-[#111111] mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    onClick={() => setActiveSection('landing')}
                    className="flex items-center gap-3 p-4 border border-[#eeeeee] rounded-xl hover:bg-[#fafafa] transition-colors text-left"
                  >
                    <FileText className="text-black" size={20} />
                    <div>
                      <p className="font-medium text-[#111111]">Edit Landing Page</p>
                      <p className="text-xs text-[#757575]">Update hero, features, testimonials</p>
                    </div>
                    <ChevronRight className="ml-auto text-[#bdbdbd]" size={16} />
                  </button>

                  <button
                    onClick={() => setActiveSection('pricing')}
                    className="flex items-center gap-3 p-4 border border-[#eeeeee] rounded-xl hover:bg-[#fafafa] transition-colors text-left"
                  >
                    <DollarSign className="text-black" size={20} />
                    <div>
                      <p className="font-medium text-[#111111]">Edit Pricing</p>
                      <p className="text-xs text-[#757575]">Update plans and features</p>
                    </div>
                    <ChevronRight className="ml-auto text-[#bdbdbd]" size={16} />
                  </button>

                  <button
                    onClick={() => setActiveSection('users')}
                    className="flex items-center gap-3 p-4 border border-[#eeeeee] rounded-xl hover:bg-[#fafafa] transition-colors text-left"
                  >
                    <Users className="text-black" size={20} />
                    <div>
                      <p className="font-medium text-[#111111]">Manage Users</p>
                      <p className="text-xs text-[#757575]">View and manage user accounts</p>
                    </div>
                    <ChevronRight className="ml-auto text-[#bdbdbd]" size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'landing' && <LandingPageEditor onBack={handleBackToOverview} />}
          {activeSection === 'pricing' && <PricingPageEditor onBack={handleBackToOverview} />}
          {activeSection === 'features' && <FeaturesPageEditor onBack={handleBackToOverview} />}
          {activeSection === 'testimonials' && <TestimonialsEditor onBack={handleBackToOverview} />}
          {activeSection === 'blog' && <BlogEditor onBack={handleBackToOverview} />}
          {activeSection === 'users' && <UsersManagement onBack={handleBackToOverview} />}
          {activeSection === 'newsletter' && <NewsletterManagement onBack={handleBackToOverview} />}
        </main>
      </div>
    </div>
  );
}
