import React, { useState } from "react";
import { Github, Eye, EyeOff, CheckCircle2, ArrowLeft, AlertCircle, Loader2 } from "lucide-react";
import { api } from "../lib/api";
import { ShootingStars } from "../components/ui/shooting-stars";
import { StarsBackground } from "../components/ui/stars-background";

interface SignUpPageProps {
  onNavigate: (page: string) => void;
  previousPage?: string;
}

/** Converts an email prefix into a formatted display name.
 *  "john.doe@example.com" → "John Doe"
 *  "janesmith@example.com" → "Janesmith"
 */
function extractNameFromEmail(email: string): string {
  const prefix = email.split("@")[0] || "";
  return prefix
    .replace(/[._\-+]/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

// Google SVG icon
const GoogleIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

export function SignUpPage({ onNavigate, previousPage = "landing" }: SignUpPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [name, setName] = useState("");
  const [nameEdited, setNameEdited] = useState(false); // track if user manually edited
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCheckEmail, setShowCheckEmail] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "github" | null>(null);

  const handleEmailChange = (val: string) => {
    setEmail(val);
    // Only auto-fill name if user hasn't manually edited it
    if (!nameEdited) {
      setName(extractNameFromEmail(val));
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordsMatch) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await api.post("/auth/register", { name, email, password });

      if (response.requireGithubAuth) {
        // Redirect browser to GitHub so the user authorizes and completes registration
        window.location.href = response.redirectUrl;
        return;
      }

      setShowCheckEmail(true);
    } catch (err: any) {
      setError(err.message || "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = (provider: "google" | "github") => {
    setOauthLoading(provider);
    // VITE_API_URL already contains /api (e.g. http://localhost:3001/api)
    const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:3001/api").replace(/\/$/, '');
    if (provider === "google") {
      window.location.href = `${apiUrl}/auth/google`;
    } else {
      window.location.href = `${apiUrl}/auth/github`;
    }
  };

  const strength = (() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return s;
  })();

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthColor = ["", "var(--destructive)", "var(--jwb-warning)", "var(--primary)", "var(--jwb-success)"][strength];

  const passwordsMatch = password === confirmPassword;
  const showMismatch = touched && confirmPassword.length > 0 && !passwordsMatch;

  return (
    <div className="min-h-[100dvh] flex relative overflow-hidden" style={{ background: "var(--background)" }}>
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
      <div className="flex-1 flex items-center justify-center px-4 z-10 py-8 sm:py-16">
        <div className="w-full max-w-[420px]">

          {/* Back button */}
          <button
            onClick={() => {
              // Try browser history first, fall back to navigation
              if (window.history.length > 1) {
                window.history.back();
              } else {
                onNavigate(previousPage);
              }
            }}
            className="flex items-center gap-2 text-sm font-medium text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors group mb-6"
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
                style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--jwb-heading)", letterSpacing: "-0.02em" }}
              >
                JWB CORE
              </span>
            </button>
            <h2 className="text-[color:var(--jwb-heading)] text-center" style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1.5rem" }}>
              Create your account
            </h2>
            <p className="text-sm text-[color:var(--muted-foreground)] mt-1 text-center">Start your free health app certification today</p>
          </div>

          {/* Card */}
          <div className="bg-[color:var(--card)]/80 backdrop-blur-md border border-[color:var(--border)]/60 rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.08)] p-6 sm:p-8">

            {/* Social sign-up buttons first */}
            <div className="flex flex-col gap-2 mb-5">
              <button
                type="button"
                disabled={!!oauthLoading || loading}
                onClick={() => handleOAuth("google")}
                className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--card)] text-sm font-medium text-[color:var(--card-foreground)] hover:bg-[color:var(--muted)] transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                {oauthLoading === "google" ? <Loader2 size={16} className="animate-spin" /> : <GoogleIcon />} Continue with Google
              </button>
              <button
                type="button"
                disabled={!!oauthLoading || loading}
                onClick={() => handleOAuth("github")}
                className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--card)] text-sm font-medium text-[color:var(--card-foreground)] hover:bg-[color:var(--muted)] transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                {oauthLoading === "github" ? <Loader2 size={16} className="animate-spin" /> : <Github size={16} />} Continue with GitHub
              </button>
            </div>

            <div className="relative flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-[color:var(--border)]" />
              <span className="text-xs text-[color:var(--muted-foreground)] font-medium">or sign up with email</span>
              <div className="flex-1 h-px bg-[color:var(--border)]" />
            </div>

            {showCheckEmail ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full bg-[color:var(--primary)]/10 flex items-center justify-center mx-auto mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[color:var(--primary)]">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                </div>
                <p className="text-[color:var(--jwb-heading)] font-semibold text-lg mb-2">Check your email</p>
                <p className="text-sm text-[color:var(--muted-foreground)] mb-4">We've sent a verification link to <span className="font-medium">{email}</span></p>
                <p className="text-xs text-[color:var(--muted-foreground)]">Click the link in the email to verify your account and access the dashboard.</p>
              </div>
            ) : (
              <form onSubmit={handleSignUp} className="flex flex-col gap-4">

              {/* Email first — drives name extraction */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[color:var(--card-foreground)]">Email address</label>
                <input
                  id="input-signup-email"
                  name="email"
                  type="email"
                  placeholder="developer@example.com"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  className="h-11 w-full bg-[color:var(--input-background)] border border-[color:var(--border)] rounded-xl px-4 text-[color:var(--card-foreground)] placeholder-[color:var(--muted-foreground)] focus:outline-none focus:border-[color:var(--primary)] focus:bg-[color:var(--card)] transition-all text-sm"
                />
              </div>

              {/* Name — auto-filled from email, editable */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[color:var(--card-foreground)] flex items-center justify-between">
                  Full name
                  {name && !nameEdited && (
                    <span className="text-[10px] font-normal text-[color:var(--muted-foreground)] bg-[color:var(--muted)] px-2 py-0.5 rounded-full">auto-filled</span>
                  )}
                </label>
                <input
                  id="input-signup-name"
                  name="name"
                  type="text"
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setNameEdited(true); }}
                  className="h-11 w-full bg-[color:var(--input-background)] border border-[color:var(--border)] rounded-xl px-4 text-[color:var(--card-foreground)] placeholder-[color:var(--muted-foreground)] focus:outline-none focus:border-[color:var(--primary)] focus:bg-[color:var(--card)] transition-all text-sm"
                />
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[color:var(--card-foreground)]">Password</label>
                <div className="relative">
                  <input
                    id="input-signup-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Min. 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full bg-[color:var(--input-background)] border border-[color:var(--border)] rounded-xl px-4 pr-11 text-[color:var(--card-foreground)] placeholder-[color:var(--muted-foreground)] focus:outline-none focus:border-[color:var(--primary)] focus:bg-[color:var(--card)] transition-all text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#bbb] hover:text-[#555] transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {password && (
                  <div className="flex gap-1 mt-0.5 items-center">
                    {[1, 2, 3, 4].map((i) => (
                        <div
                        key={i}
                        className="h-1 flex-1 rounded-full transition-all duration-300"
                        style={{ background: i <= strength ? `var(${strengthColor.replace(/var\(|\)/g, '')})` : "var(--border)" }}
                      />
                    ))}
                    <span className="text-xs ml-2 font-medium w-10" style={{ color: `var(${strengthColor.replace(/var\(|\)/g, '')})` }}>
                      {strengthLabel}
                    </span>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[color:var(--card-foreground)]">Confirm password</label>
                <div className="relative">
                  <input
                    id="input-signup-confirm-password"
                    name="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); setTouched(true); }}
                    className={`h-11 w-full bg-[color:var(--input-background)] border rounded-xl px-4 pr-11 text-[color:var(--card-foreground)] placeholder-[color:var(--muted-foreground)] focus:outline-none focus:bg-[color:var(--card)] transition-all text-sm ${
                      showMismatch ? "border-red-400 focus:border-red-500" : "border-[color:var(--border)] focus:border-[color:var(--primary)]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#bbb] hover:text-[#555] transition-colors"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {showMismatch && (
                  <div className="flex items-center gap-1.5 text-[color:var(--destructive)] text-xs mt-0.5">
                    <AlertCircle size={12} /> Passwords don't match
                  </div>
                )}
                {touched && confirmPassword.length > 0 && passwordsMatch && (
                  <div className="flex items-center gap-1.5 text-[color:var(--jwb-success)] text-xs mt-0.5">
                    <CheckCircle2 size={12} /> Passwords match
                  </div>
                )}
              </div>

              <p className="text-xs text-[color:var(--muted-foreground)]">
                By creating an account, you agree to our{" "}
                <button type="button" className="text-[#555] hover:text-black hover:underline transition-colors">Terms</button> and{" "}
                <button type="button" className="text-[#555] hover:text-black hover:underline transition-colors">Privacy Policy</button>.
              </p>

              {error && (
                <div className="p-3 rounded-xl bg-[color:var(--destructive)]/10 border border-[color:var(--destructive)]/20 text-[color:var(--destructive)] text-sm font-medium flex items-start gap-2">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || showMismatch || (touched && !passwordsMatch && confirmPassword.length > 0)}
                className="mt-1 h-11 w-full rounded-xl bg-[color:var(--primary)] text-[color:var(--primary-foreground)] text-sm font-semibold hover:bg-[color:var(--jwb-dark-accent)] active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <><CheckCircle2 size={16} /> Create Account</>}
              </button>
            </form>
            )}

            <p className="text-center text-sm text-[color:var(--muted-foreground)] mt-6">
              Already have an account?{" "}
              <button className="text-[color:var(--foreground)] font-semibold hover:underline" onClick={() => onNavigate("login")}>
                Sign in
              </button>
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
