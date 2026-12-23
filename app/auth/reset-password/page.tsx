// app/auth/reset-password/page.tsx

"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";

// ── Inner component that uses useSearchParams ──────────────────
// Must be separated so Suspense can wrap it properly.
function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();

  const email = params.get("email") ?? "";

  const [password, setPassword]               = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading]                 = useState(false);
  const [showPassword, setShowPassword]       = useState(false);
  const [showConfirm, setShowConfirm]         = useState(false);
  const [done, setDone]                       = useState(false);

  /* password strength */
  const strength = (() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 6)                     s++;
    if (password.length >= 10)                    s++;
    if (/[A-Z]/.test(password))                   s++;
    if (/[0-9]/.test(password))                   s++;
    if (/[^A-Za-z0-9]/.test(password))            s++;
    return s;
  })();

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"][strength];
  const strengthColor = ["", "var(--danger-text)", "var(--warning-text)", "var(--warning-text)", "var(--success)", "var(--success)"][strength];

  const handleReset = async () => {
    if (!password) {
      toast.error("Enter a new password");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      const res  = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!data.success) {
        toast.error(data.message);
        return;
      }

      toast.success("Password updated successfully!");
      setDone(true);
      setTimeout(() => router.push("/auth/login"), 2000);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center px-4 py-20 bg-background"
      style={{ paddingTop: "calc(64px + 40px)" }}
    >
      {/* glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] rounded-full"
        style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", filter: "blur(110px)" }}
      />

      {/* header */}
      <div className="relative z-10 text-center mb-8">
        <div className="inline-flex items-center gap-2 bg-surface border border-border-strong rounded-full px-4 py-1.5 mb-5">
          <span className="w-2 h-2 rounded-full bg-primary block" />
          <span className="font-mono text-[12px] text-muted">Step 3 of 3 — Set new password</span>
        </div>
        <h1 className="font-syne font-extrabold text-[32px] text-foreground tracking-tight mb-2">
          {done ? "Password updated! 🎉" : "Set new password"}
        </h1>
        <p className="font-mono text-[14px] text-muted">
          {done
            ? "Redirecting you to login..."
            : `Resetting password for ${email}`}
        </p>
      </div>

      {/* step indicators */}
      <div className="relative z-10 flex items-center gap-2 mb-8">
        {[
          { n: 1, label: "Email"    },
          { n: 2, label: "OTP"      },
          { n: 3, label: "Password" },
        ].map((s, i) => (
          <div key={s.n} className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center font-syne font-bold text-[12px] transition-all ${
                s.n < 3
                  ? "bg-[var(--success)] text-[var(--background)]"
                  : done
                  ? "bg-[var(--success)] text-[var(--background)]"
                  : "bg-primary text-on-primary shadow-[0_0_14px_color-mix(in srgb, var(--primary) 50%, transparent)]"
              }`}>
                {s.n < 3 ? "✓" : done ? "✓" : "3"}
              </div>
              <span className={`font-mono text-[11px] ${s.n === 3 ? "text-foreground" : "text-muted"}`}>
                {s.label}
              </span>
            </div>
            {i < 2 && <div className="w-8 h-px bg-[var(--border-strong)]" />}
          </div>
        ))}
      </div>

      {/* success state */}
      {done ? (
        <div className="relative z-10 w-full max-w-[420px] bg-surface border border-[var(--success)]/30 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--success)]/10 border border-[var(--success)]/30 flex items-center justify-center text-[32px] mx-auto mb-5">
            ✓
          </div>
          <p className="font-syne font-semibold text-[18px] text-[var(--success)] mb-2">Password Changed!</p>
          <p className="font-mono text-[13px] text-muted">
            You&apos;ll be redirected to login automatically...
          </p>
        </div>
      ) : (
        /* card */
        <div className="relative z-10 w-full max-w-[420px] bg-surface border border-border rounded-2xl p-8">

          <div className="flex flex-col gap-5">

            {/* new password */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Min. 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-background border border-border-strong rounded-xl px-4 py-3 pr-11 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none focus:border-primary transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-muted bg-transparent border-none cursor-pointer p-0 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* strength bar */}
              {password && (
                <div>
                  <div className="flex gap-1 mt-1.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="flex-1 h-1 rounded-full transition-all"
                        style={{ background: i <= strength ? strengthColor : "var(--border)" }}
                      />
                    ))}
                  </div>
                  <p className="font-mono text-[11px] mt-1" style={{ color: strengthColor }}>
                    {strengthLabel}
                  </p>
                </div>
              )}
            </div>

            {/* confirm password */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full bg-background border rounded-xl px-4 py-3 pr-11 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none transition-colors ${
                    confirmPassword && password !== confirmPassword
                      ? "border-[var(--danger-text)]"
                      : confirmPassword && password === confirmPassword
                      ? "border-[var(--success)]"
                      : "border-border-strong focus:border-primary"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-muted bg-transparent border-none cursor-pointer p-0 transition-colors"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="font-mono text-[11px] text-[var(--danger-text)]">Passwords do not match</p>
              )}
            </div>

            {/* submit */}
            <button
              onClick={handleReset}
              disabled={loading}
              className="w-full font-mono font-medium text-[14px] text-on-primary py-3.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 shadow-[0_0_24px_color-mix(in srgb, var(--primary) 35%, transparent)] hover:shadow-[0_0_36px_color-mix(in srgb, var(--primary) 50%, transparent)] transition-all mt-1"
            >
              {loading ? "Updating..." : "Update Password →"}
            </button>

          </div>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-soft" />
          </div>

          <p className="font-mono text-[13px] text-muted text-center">
            <Link
              href="/auth/login"
              className="text-primary hover:text-primary transition-colors no-underline"
            >
              ← Back to login
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}

// ── Page export — wraps the form in Suspense ───────────────────
// REQUIRED by Next.js whenever useSearchParams() is used in a page.
export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}