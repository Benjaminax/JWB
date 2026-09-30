import React, { useState, useEffect } from "react";
import { AlertCircle, Loader2, Eye, EyeOff, CheckCircle2, ArrowLeft } from "lucide-react";
import { api } from "../lib/api";
import { setAuthToken } from "../lib/api";
import { ShootingStars } from "../components/ui/shooting-stars";
import { StarsBackground } from "../components/ui/stars-background";

interface ResetPasswordPageProps {
  onNavigate: (page: string) => void;
}

export function ResetPasswordPage({ onNavigate }: ResetPasswordPageProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [token, setToken] = useState("");

  useEffect(() => {
    // Extract token from URL hash (#reset-password?token=XYZ)
    const urlParams = new URLSearchParams(window.location.hash.split("?")[1]);
    const urlToken = urlParams.get("token");
    if (urlToken) {
      setToken(urlToken);
    } else {
      setError("No reset token found in URL.");
    }
  }, []);

  const passwordsMatch = password === confirmPassword;
  const showMismatch = touched && confirmPassword.length > 0 && !passwordsMatch;

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (!passwordsMatch) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await api.post("/auth/reset-password", { token, newPassword: password });
      // Auto-login with the returned token
      if (response.accessToken) {
        setAuthToken(response.accessToken);
      }
      setSuccess(true);
      setTimeout(() => {
        onNavigate("dashboard");
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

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
            onClick={() => onNavigate("login")}
            className="flex items-center gap-2 text-sm font-medium text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors group mb-6"
          >
            <ArrowLeft size={15} className="group-hover:-translate-x-1 transition-transform" />
            Back to Sign In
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
              Reset your password
            </h2>
            <p className="text-sm text-[color:var(--muted-foreground)] mt-1 text-center">Enter your new password below</p>
          </div>

          {/* Card */}
          <div className="bg-[color:var(--card)]/80 backdrop-blur-md border border-[color:var(--border)]/60 rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.08)] p-6 sm:p-8">
            
            {success ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full bg-[color:var(--jwb-success)]/10 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 size={32} className="text-[color:var(--jwb-success)]" />
                </div>
                <p className="text-[color:var(--jwb-heading)] font-semibold text-lg mb-2">Password reset successful!</p>
                <p className="text-sm text-[color:var(--muted-foreground)]">Redirecting to dashboard...</p>
              </div>
            ) : (
              <form onSubmit={handleReset} className="flex flex-col gap-4">
                {error && (
                  <div className="p-3 rounded-xl bg-[color:var(--destructive)]/10 border border-[color:var(--destructive)]/20 text-[color:var(--destructive)] text-sm font-medium flex items-start gap-2">
                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[color:var(--card-foreground)]">New Password</label>
                  <div className="relative">
                    <input
                      id="input-reset-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Must be at least 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading || !token}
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
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[color:var(--card-foreground)]">Confirm Password</label>
                  <div className="relative">
                    <input
                      id="input-reset-confirm-password"
                      name="confirm-password"
                      type={showConfirm ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); setTouched(true); }}
                      disabled={loading || !token}
                      className={`h-11 w-full bg-[color:var(--input-background)] border rounded-xl px-4 pr-11 text-[color:var(--card-foreground)] placeholder-[color:var(--muted-foreground)] focus:outline-none focus:bg-[color:var(--card)] transition-all text-sm ${
                        showMismatch ? "border-[color:var(--destructive)] focus:border-[color:var(--destructive)]" : "border-[color:var(--border)] focus:border-[color:var(--primary)]"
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
                
                <button
                  type="submit"
                  disabled={loading || !token || showMismatch || (touched && !passwordsMatch && confirmPassword.length > 0)}
                  className="h-11 w-full mt-2 rounded-xl bg-[color:var(--primary)] text-[color:var(--primary-foreground)] text-sm font-semibold hover:bg-[color:var(--jwb-dark-accent)] active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : "Reset Password"}
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
