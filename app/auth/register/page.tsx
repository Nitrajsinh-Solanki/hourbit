// app/auth/register/page.tsx

"use client";

import { useState } from "react";
import Button from "@/app/components/ui/Button";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";

const FULL_NAME_MAX = 60;
const EMAIL_MAX = 120;
const COMPANY_NAME_MAX = 80;
const PASSWORD_MAX = 64;

const WORK_HOUR_OPTIONS = Array.from({ length: 23 }, (_, i) => 4 + i * 0.5); // 4 to 15 inclusive

export default function RegisterPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    companyName: "",
    defaultWorkHours: 8.5,
  });

  const updateField = (field: keyof typeof form, value: string | number) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedFullName = form.fullName.trim();
    const trimmedEmail = form.email.trim();
    const trimmedCompanyName = form.companyName.trim();

    if (!trimmedFullName) {
      toast.error("Full name is required");
      return;
    }

    if (!trimmedEmail) {
      toast.error("Email is required");
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          fullName: trimmedFullName,
          email: trimmedEmail,
          companyName: trimmedCompanyName,
        }),
      });

      const data = await res.json();

      if (data.success) {
        toast.success("Account created! Check your email for OTP.");
        router.push(`/auth/verify?email=${encodeURIComponent(trimmedEmail)}`);
      } else {
        toast.error(data.message || "Registration failed");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="relative flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10 bg-background"
      style={{ paddingTop: "calc(64px + 32px)" }}
    >
      {/* background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[700px] h-[350px] rounded-full"
        style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", filter: "blur(110px)" }}
      />

      {/* header */}
      <div className="relative z-10 text-center mb-8">
        <div className="inline-flex items-center gap-2 bg-surface border border-border-strong rounded-full px-4 py-1.5 mb-5">
          <span className="w-2 h-2 rounded-full bg-success-soft block animate-pulse-glow" />
          <span className="font-mono text-[12px] text-muted">
            Free forever · No credit card
          </span>
        </div>

        <h1 className="font-syne font-extrabold text-[32px] text-foreground tracking-tight mb-2">
          Create your account
        </h1>

        <p className="font-mono text-[14px] text-muted">
          Start tracking your work hours in under 60 seconds
        </p>
      </div>

      {/* card */}
      <div className="relative z-10 w-full max-w-[460px] bg-surface border border-border rounded-2xl p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* full name */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                Full Name
              </label>
              <span className="font-mono text-[11px] text-muted">
                {form.fullName.length}/{FULL_NAME_MAX}
              </span>
            </div>

            <input
              required
              maxLength={FULL_NAME_MAX}
              placeholder="Nitrajsinh Solanki"
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              className="w-full bg-background border border-border-strong rounded-xl px-4 py-3 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {/* email */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                Email Address
              </label>
              <span className="font-mono text-[11px] text-muted">
                {form.email.length}/{EMAIL_MAX}
              </span>
            </div>

            <input
              required
              type="email"
              autoComplete="email"
              maxLength={EMAIL_MAX}
              placeholder="you@company.com"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              className="w-full bg-background border border-border-strong rounded-xl px-4 py-3 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {/* company name + target hours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* company */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                  Company <span className="text-muted">(optional)</span>
                </label>
                <span className="font-mono text-[11px] text-muted">
                  {form.companyName.length}/{COMPANY_NAME_MAX}
                </span>
              </div>

              <input
                maxLength={COMPANY_NAME_MAX}
                placeholder="Acme Inc."
                value={form.companyName}
                onChange={(e) => updateField("companyName", e.target.value)}
                className="w-full bg-background border border-border-strong rounded-xl px-4 py-3 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            {/* target hours */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                Default Work Hours
              </label>

              <select
                value={form.defaultWorkHours}
                onChange={(e) => updateField("defaultWorkHours", Number(e.target.value))}
                className="w-full bg-background border border-border-strong rounded-xl px-4 py-3 font-mono text-[14px] text-foreground focus:outline-none focus:border-primary transition-colors appearance-none"
              >
                {WORK_HOUR_OPTIONS.map((hour) => (
                  <option key={hour} value={hour} className="bg-surface text-foreground">
                    {hour.toFixed(1)} hrs
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* password */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                Password
              </label>
              <span className="font-mono text-[11px] text-muted">
                {form.password.length}/{PASSWORD_MAX}
              </span>
            </div>

            <div className="relative">
              <input
                required
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                maxLength={PASSWORD_MAX}
                placeholder="Min. 6 characters"
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                className="w-full bg-background border border-border-strong rounded-xl px-4 py-3 pr-11 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none focus:border-primary transition-colors"
              />

              <Button variant="ghost"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-muted bg-transparent border-none cursor-pointer p-0 transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </Button>
            </div>

            <p className="font-mono text-[11px] text-muted">
              Use at least 8 characters
            </p>
          </div>

          {/* confirm password */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <label className="font-mono text-[12px] text-muted tracking-wide uppercase">
                Confirm Password
              </label>
              <span className="font-mono text-[11px] text-muted">
                {form.confirmPassword.length}/{PASSWORD_MAX}
              </span>
            </div>

            <div className="relative">
              <input
                required
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                maxLength={PASSWORD_MAX}
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) => updateField("confirmPassword", e.target.value)}
                className={`w-full bg-background border rounded-xl px-4 py-3 pr-11 font-mono text-[14px] text-foreground placeholder:text-muted focus:outline-none transition-colors ${
                  form.confirmPassword && form.password !== form.confirmPassword
                    ? "border-danger focus:border-danger"
                    : form.confirmPassword && form.password === form.confirmPassword
                    ? "border-success focus:border-success"
                    : "border-border-strong focus:border-primary"
                }`}
              />

              <Button variant="ghost"
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-muted bg-transparent border-none cursor-pointer p-0 transition-colors"
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </Button>
            </div>

            {form.confirmPassword && form.password !== form.confirmPassword && (
              <p className="font-mono text-[11px] text-danger-text">
                Passwords do not match
              </p>
            )}

            {form.confirmPassword &&
              form.password === form.confirmPassword &&
              form.password.length >= 6 && (
                <p className="font-mono text-[11px] text-success">
                  Passwords match
                </p>
              )}
          </div>

          {/* submit */}
          <Button variant="primary" fullWidth
            type="submit"
            disabled={loading}
            className="w-full font-mono font-medium text-[14px] text-on-primary py-3.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 shadow-[0_0_24px_color-mix(in srgb, var(--primary) 35%, transparent)] hover:shadow-[0_0_36px_color-mix(in srgb, var(--primary) 50%, transparent)] transition-all mt-1"
          >
            {loading ? "Creating account..." : "Create Account →"}
          </Button>
        </form>

        {/* divider */}
        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-soft" />
          <span className="font-mono text-[11px] text-muted">or</span>
          <div className="flex-1 h-px bg-soft" />
        </div>

        {/* login link */}
        <p className="font-mono text-[13px] text-muted text-center">
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="text-primary hover:text-primary transition-colors no-underline font-medium"
          >
            Sign in →
          </Link>
        </p>
      </div>
    </div>
  );
}