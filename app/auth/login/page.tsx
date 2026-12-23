// app/auth/login/page.tsx

"use client";

import { useState, useEffect } from "react";
import Button from "@/app/components/ui/Button";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [rememberMe, setRememberMe]     = useState(false);
  const [loading, setLoading]           = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking]         = useState(true);

  // ── Auto-login: if valid token exists, route by role ──────────────────────
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          if (data.user?.role === "admin") {
            router.replace("/admin");
          } else {
            router.replace("/dashboard");
          }
        } else {
          setChecking(false);
        }
      })
      .catch(() => setChecking(false));
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast.error("Email and password required");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.message);
        return;
      }

      toast.success("Login successful");

      // ── Fetch role after login and redirect accordingly ───────────────────
      const meRes  = await fetch("/api/auth/me");
      const meData = await meRes.json();

      setTimeout(() => {
        if (meData.success && meData.user?.role === "admin") {
          router.push("/admin");
        } else {
          router.push("/dashboard");
        }
      }, 1000);

    } catch {
      toast.error("Login failed");
    } finally {
      setLoading(false);
    }
  };

  // Show nothing while checking token — prevents flash of login form
  if (checking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="font-mono text-[13px] text-muted">Checking session...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center px-4 py-20 bg-background"
      style={{ paddingTop: "calc(64px + 40px)" }}
    >
      {/* background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] rounded-full"
        style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", filter: "blur(110px)" }}
      />

      {/* header */}
      <div className="relative z-10 text-center mb-8">
        <div className="inline-flex items-center gap-2 bg-surface border border-border-strong rounded-full px-4 py-1.5 mb-5">
          <span className="w-2 h-2 rounded-full bg-success-soft block animate-pulse-glow" />
          <span className="font-mono text-[12px] text-muted">Secure sign-in</span>
        </div>
        <h1 className="font-syne font-extrabold text-[32px] text-foreground tracking-tight mb-2">
          Welcome back
        </h1>
        <p className="font-mono text-[14px] text-muted">
          Sign in to your Hour Bit account
        </p>
      </div>

      {/* card */}
      <div className="relative z-10 w-full max-w-[420px] bg-surface border border-border rounded-2xl p-8">

        <form onSubmit={handleLogin} className="flex flex-col gap-5">

          {/* email */}
          <div className="flex flex-col gap-2">
            <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
              Email address
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-background border border-border-strong rounded-xl px-4 py-3 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {/* password */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                Password
              </label>
              <Link
                href="/auth/forgot-password"
                className="font-mono text-[12px] text-primary hover:text-primary transition-colors no-underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-background border border-border-strong rounded-xl px-4 py-3 pr-11 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none focus:border-primary transition-colors"
              />
              <Button variant="ghost"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-muted transition-colors bg-transparent border-none cursor-pointer p-0"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </Button>
            </div>
          </div>

          {/* remember me */}
          <label className="flex items-center gap-3 cursor-pointer group">
            <div
              onClick={() => setRememberMe(!rememberMe)}
              className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                rememberMe
                  ? "bg-primary border-primary"
                  : "bg-background border-border-strong group-hover:border-primary/50"
              }`}
            >
              {rememberMe && (
                <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                  <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </div>
            <span className="font-mono text-[13px] text-muted group-hover:text-foreground transition-colors">
              Remember me for 90 days
            </span>
          </label>

          {/* submit */}
          <Button variant="primary" fullWidth
            type="submit"
            disabled={loading}
            className="w-full font-mono font-medium text-[14px] text-on-primary py-3.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 shadow-[0_0_24px_color-mix(in srgb, var(--primary) 35%, transparent)] hover:shadow-[0_0_36px_color-mix(in srgb, var(--primary) 50%, transparent)] transition-all mt-1"
          >
            {loading ? "Signing in..." : "Sign In →"}
          </Button>

        </form>

        {/* divider */}
        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-soft" />
          <span className="font-mono text-[11px] text-muted">or</span>
          <div className="flex-1 h-px bg-soft" />
        </div>

        {/* register link */}
        <p className="font-mono text-[13px] text-muted text-center">
          Don&apos;t have an account?{" "}
          <Link
            href="/auth/register"
            className="text-primary hover:text-primary transition-colors no-underline font-medium"
          >
            Create one free →
          </Link>
        </p>
      </div>

      {/* bottom note */}
      <p className="relative z-10 font-mono text-[12px] text-muted text-center mt-6">
        Free forever · No credit card · Setup in 60 seconds
      </p>
    </div>
  );
}