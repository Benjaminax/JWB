import React, { useState } from "react";
import { Github, Eye, EyeOff, ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { ShootingStars } from "../components/ui/shooting-stars";
import { StarsBackground } from "../components/ui/stars-background";
import { api, setAuthToken } from "../lib/api";

// Google SVG icon
const GoogleIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

interface LoginPageProps {
  onNavigate: (page: string) => void;
  previousPage?: string;
}

export function LoginPage({ onNavigate, previousPage = "landing" }: LoginPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "github" | null>(null);
  // Set-password flow for OAuth users
  const [setPasswordMode, setSetPasswordMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [setPasswordSuccess, setSetPasswordSuccess] = useState(false);

  // Forgot Password flow
  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);

  // Setup test credentials function (accessible via console)
  React.useEffect(() => {
    (window as any).setupTestCredentials = (testEmail: string, testPassword: string) => {
      const credentials = { email: testEmail, password: testPassword };
      localStorage.setItem('jwb_test_credentials', JSON.stringify(credentials));
      console.log('Test credentials set:', testEmail);
    };
    
    // Set up default test credentials if not already set
    if (!localStorage.getItem('jwb_test_credentials')) {
      const defaultCredentials = { email: 'test@example.com', password: 'password123' };
      localStorage.setItem('jwb_test_credentials', JSON.stringify(defaultCredentials));
      console.log('Default test credentials set: test@example.com / password123');
    }
  }, []);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get("error");
    if (err) {
      if (err === "github_account_required") {
        setError("Sign up failed: Your email is not associated with any public GitHub account. A GitHub account is required to register.");
      } else if (err === "oauth_error") {
        setError("OAuth authentication failed. Please try again.");
      } else {
        setError(`Authentication error: ${err.replace(/_/g, ' ')}`);
      }
      
      // Clean up search parameters from URL so they don't persist on page refresh
      const newUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);

  /** Simulates POST /auth/login — replace with real fetch when backend is ready */
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) { setError("Please enter your email address."); return; }
    if (!password.trim()) { setError("Please enter your password."); return; }

    setLoading(true);

    try {
      setError("");
      const response = await api.post('/auth/login', { email, password, rememberMe: remember });

      if (response.accessToken) {
        setAuthToken(response.accessToken);
      }

      onNavigate(previousPage === "landing" ? "dashboard" : previousPage);
    } catch (err: any) {
      if (err.message && err.message.includes('Google or GitHub')) {
        setSetPasswordMode(true);
        setError("");
      } else {
        setError(err.message || 'An error occurred during sign in');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = (provider: "google" | "github") => {
    setOauthLoading(provider);
    // VITE_API_URL already contains /api (e.g. http://localhost:3001/api)
    // so we only append /auth/<provider> to avoid /api/api/ double-prefix
    const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:3001/api").replace(/\/$/, '');
    if (provider === "google") {
      window.location.href = `${apiUrl}/auth/google`;
    } else {
      window.location.href = `${apiUrl}/auth/github`;
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    setLoading(true);
    setError("");
    try {
      const response = await api.post('/auth/link-password', { email, newPassword });
      if (response.accessToken) {
        setAuthToken(response.accessToken);
      }
      setSetPasswordSuccess(true);
      setTimeout(() => onNavigate("dashboard"), 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to set password.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) { setError("Please enter your email address first."); return; }
    setLoading(true);
    setError("");
    try {
      await api.post('/auth/forgot-password', { email });
      setForgotPasswordSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex relative overflow-hidden" style={{ background: "#f5f5f3" }}>
      {/* Background effects */}
      <StarsBackground starDensity={0.0002} />
      <ShootingStars
        starColor="#111111"
        trailColor="#888888"
        minSpeed={10}
        maxSpeed={20}
        minDelay={800}
        maxDelay={2500}
        starWidth={100}
        starHeight={2}
      />

      {/* Centered Card */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12 z-10">
        <div className="w-full max-w-[420px]">

          {/* Back button */}
          <button
            onClick={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                onNavigate(previousPage);
              }
            }}
            className="flex items-center gap-2 text-sm font-medium text-[#888] hover:text-black transition-colors group mb-6"
          >
            <ArrowLeft size={15} className="group-hover:-translate-x-1 transition-transform" />
            Go back
          </button>

          {/* Logo area */}
          <div className="flex flex-col items-center mb-8">
            <button
              onClick={() => onNavigate("landing")}
              className="flex items-center gap-3 mb-4 hover:opacity-80 transition-opacity"
            >
              <img src="/logo.svg" alt="JWB Core Logo" className="h-14 w-auto" />
              <span
                className="text-2xl tracking-tight"
                style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "#111", letterSpacing: "-0.02em" }}
              >
                JWB CORE
              </span>
            </button>
            <h2 className="text-[#111] text-center" style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1.5rem" }}>
              Welcome back
            </h2>
            <p className="text-sm text-[#888] mt-1 text-center">Sign in to your account to continue</p>
            
            {/* Backend unavailable notice */}
            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-start gap-2">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Backend server is offline.</span> Use test credentials: <span className="font-mono bg-amber-100 px-1 rounded">test@example.com</span> / <span className="font-mono bg-amber-100 px-1 rounded">password123</span>
              </div>
            </div>
          </div>

          {/* Card */}
          <div className="bg-white/80 backdrop-blur-md border border-white/60 rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.08)] p-6 sm:p-8">

            {/* Social sign-in */}
            <div className="flex flex-col gap-2 mb-5">
              <button
                type="button"
                id="btn-google-signin"
                disabled={!!oauthLoading || loading}
                onClick={() => handleOAuth("google")}
                className="h-11 w-full rounded-xl border border-[#e8e8e8] bg-white text-sm font-medium text-[#333] hover:bg-[#f8f8f8] transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {oauthLoading === "google"
                  ? <Loader2 size={16} className="animate-spin text-[#888]" />
                  : <GoogleIcon />}
                Continue with Google
              </button>
              <button
                type="button"
                id="btn-github-signin"
                disabled={!!oauthLoading || loading}
                onClick={() => handleOAuth("github")}
                className="h-11 w-full rounded-xl border border-[#e8e8e8] bg-white text-sm font-medium text-[#333] hover:bg-[#f8f8f8] transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {oauthLoading === "github"
                  ? <Loader2 size={16} className="animate-spin text-[#888]" />
                  : <Github size={16} />}
                Continue with GitHub
              </button>
            </div>

            <div className="relative flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-[#eeeeee]" />
              <span className="text-xs text-[#bbb] font-medium">or sign in with email</span>
              <div className="flex-1 h-px bg-[#eeeeee]" />
            </div>

            <form onSubmit={handleSignIn} className="flex flex-col gap-4">
              {setPasswordMode && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 mb-1">
                  {setPasswordSuccess ? (
                    <p className="text-xs font-semibold text-emerald-700 text-center">✓ Password set! Redirecting to dashboard…</p>
                  ) : (
                    <form onSubmit={handleSetPassword} className="flex flex-col gap-3">
                      <p className="text-xs font-semibold text-blue-800">
                        This email is linked to a Google/GitHub account. Set a password to also sign in with email:
                      </p>
                      <div className="relative">
                        <input
                          id="input-new-password"
                          name="new-password"
                          type={showNewPassword ? "text" : "password"}
                          placeholder="New password (min 8 chars)"
                          value={newPassword}
                          onChange={e => setNewPassword(e.target.value)}
                          disabled={loading}
                          className="h-10 w-full bg-white border border-blue-200 rounded-xl px-4 pr-10 text-[#333] placeholder-[#bbb] focus:outline-none focus:border-blue-500 text-sm disabled:opacity-60"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#bbb] hover:text-[#555] transition-colors"
                        >
                          {showNewPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                      {error && <p className="text-xs text-red-600 font-medium flex items-center gap-1"><AlertCircle size={12} />{error}</p>}
                      <div className="flex gap-2">
                        <button type="submit" disabled={loading} className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-1">
                          {loading ? <Loader2 size={14} className="animate-spin" /> : "Set Password & Sign In"}
                        </button>
                        <button type="button" onClick={() => { setSetPasswordMode(false); setError(""); }} className="px-3 h-9 text-xs text-[#888] hover:text-[#333] transition-colors">Cancel</button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            {!setPasswordMode && error && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-start gap-2">
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#333]">Email address</label>
                <input
                  id="input-email-signin"
                  type="email"
                  placeholder="developer@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className="h-11 w-full bg-[#fafafa] border border-[#e8e8e8] rounded-xl px-4 text-[#333] placeholder-[#bbb] focus:outline-none focus:border-black focus:bg-white transition-all text-sm disabled:opacity-60"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#333]">Password</label>
                <div className="relative">
                  <input
                    id="input-password-signin"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="h-11 w-full bg-[#fafafa] border border-[#e8e8e8] rounded-xl px-4 pr-10 text-[#333] placeholder-[#bbb] focus:outline-none focus:border-black focus:bg-white transition-all text-sm disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#bbb] hover:text-[#555] transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <button
                  type="button"
                  id="btn-forgot-password"
                  onClick={() => { setForgotPasswordMode(true); setError(""); }}
                  className="text-xs text-[#888] hover:text-black transition-colors self-start"
                >
                  Forgot password?
                </button>
              </div>

              {forgotPasswordMode && (
                <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 mt-2">
                  {forgotPasswordSuccess ? (
                    <p className="text-xs font-semibold text-emerald-700 text-center">✓ Reset link sent to {email}</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <p className="text-xs font-semibold text-purple-800">
                        We'll send a password reset link to your email.
                      </p>
                      <div className="flex gap-2">
                        <button type="button" onClick={handleForgotPassword} disabled={loading} className="flex-1 h-9 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-1">
                          {loading ? <Loader2 size={14} className="animate-spin" /> : "Send Reset Link"}
                        </button>
                        <button type="button" onClick={() => { setForgotPasswordMode(false); setError(""); }} className="px-3 h-9 text-xs text-[#888] hover:text-[#333] transition-colors">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  id="input-remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 accent-black rounded"
                />
                <span className="text-sm text-[#666]">Remember me for 30 days</span>
              </label>

              <button
                id="btn-submit-signin"
                type="submit"
                disabled={loading || !!oauthLoading}
                className="mt-1 h-11 w-full rounded-xl bg-black text-white text-sm font-semibold hover:bg-[#1a1a1a] active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Signing in…
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>

            <p className="text-center text-sm text-[#999] mt-6">
              Don't have an account?{" "}
              <button className="text-black font-semibold hover:underline" onClick={() => onNavigate("signup")}>
                Create one free
              </button>
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
