import React, { useState } from "react";
import { Shield, Eye, EyeOff, ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { api, setAuthToken } from "../lib/api";

interface AdminLoginPageProps {
  onNavigate: (page: string) => void;
}

export function AdminLoginPage({ onNavigate }: AdminLoginPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) { setError("Please enter your email address."); return; }
    if (!password.trim()) { setError("Please enter your password."); return; }

    setLoading(true);

    try {
      const response = await api.post('/auth/login', { email, password });

      if (response.accessToken) {
        setAuthToken(response.accessToken);
      }

      // Check if user is admin
      const userResponse = await api.get('/auth/me');

      if (userResponse.role !== 'admin') {
        setError('Admin access required. This account does not have admin privileges.');
        return;
      }

      // Navigate to admin dashboard
      window.location.hash = '#admin';
      onNavigate("admin");
    } catch (err: any) {
      setError(err.message || 'An error occurred during sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
              <Shield className="text-black" size={24} />
            </div>
            <h1 className="text-3xl font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>
              Admin Portal
            </h1>
          </div>
          <p className="text-[#757575]">Sign in to access the admin dashboard</p>
        </div>

        {/* Login Form */}
        <div className="bg-[#1a1a1a] rounded-2xl p-8 border border-[#333]">
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-3">
              <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={18} />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <form onSubmit={handleSignIn} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-[#e0e0e0] mb-2">
                Email Address
              </label>
              <input
                id="input-admin-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-[#111111] border border-[#333] rounded-lg text-white placeholder-[#757575] focus:outline-none focus:ring-2 focus:ring-white transition-colors"
                placeholder="admin@example.com"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#e0e0e0] mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="input-admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-[#111111] border border-[#333] rounded-lg text-white placeholder-[#757575] focus:outline-none focus:ring-2 focus:ring-white transition-colors pr-12"
                  placeholder="••••••••"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#757575] hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-white text-black rounded-lg font-semibold hover:bg-[#e0e0e0] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Signing in...
                </>
              ) : (
                "Sign In to Admin Portal"
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#333]">
            <button
              onClick={() => onNavigate("landing")}
              className="flex items-center gap-2 text-sm text-[#757575] hover:text-white transition-colors"
            >
              <ArrowLeft size={16} />
              Back to Home
            </button>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-6 text-center">
          <p className="text-xs text-[#555]">
            🔒 Protected by enterprise-grade security. Admin access requires verified credentials.
          </p>
        </div>
      </div>
    </div>
  );
}
