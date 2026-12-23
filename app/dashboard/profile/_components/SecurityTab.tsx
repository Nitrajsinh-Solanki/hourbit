// app/dashboard/profile/_components/SecurityTab.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { toast } from "react-hot-toast";

type Step = "form" | "otp" | "done";

// ── Cooldown hook ─────────────────────────────────────────────────────────────
function useCooldown(initial = 0) {
  const [remaining, setRemaining] = useState(initial);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = (seconds: number) => {
    setRemaining(seconds);
    if (ref.current) clearInterval(ref.current);
    ref.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) { clearInterval(ref.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => () => { if (ref.current) clearInterval(ref.current); }, []);
  return { remaining, start };
}

// ── Password input ────────────────────────────────────────────────────────────
function PasswordInput({
  label, value, onChange, placeholder, disabled,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; disabled?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label
        className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-1.5"
        style={{ color: "var(--muted)" }}
      >
        <KeyRound className="w-3 h-3" style={{ color: "var(--primary)" }} />
        {label}
      </label>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={placeholder ?? "••••••••"}
          className="w-full rounded-xl py-2.5 pl-4 pr-10 text-sm outline-none transition-all disabled:opacity-60"
          style={{
            background: "var(--soft)",
            border: "1px solid var(--border-strong)",
            color: "var(--foreground)",
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "color-mix(in srgb, var(--primary) 55%, transparent)";
            e.currentTarget.style.boxShadow = "0 0 0 3px color-mix(in srgb, var(--primary) 8%, transparent)";
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = "var(--border-strong)";
            e.currentTarget.style.boxShadow = "none";
          }}
        />
        <button
          type="button"
          onClick={() => setShow((p) => !p)}
          disabled={disabled}
          tabIndex={-1}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-0.5 border-none bg-transparent cursor-pointer disabled:opacity-40"
          style={{ color: "var(--muted)" }}
        >
          {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}

// ── OTP boxes — FIXED: compact squares, centered, never stretch ───────────────
function OtpBoxes({
  value, onChange, disabled,
}: {
  value: string; onChange: (v: string) => void; disabled: boolean;
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  const handleKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) { next[i] = ""; }
      else if (i > 0) { next[i - 1] = ""; inputs.current[i - 1]?.focus(); }
      onChange(next.join(""));
    }
    if (e.key === "ArrowLeft" && i > 0) inputs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleChange = (i: number, raw: string) => {
    const char = raw.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = char || "";
    onChange(next.join(""));
    if (char && i < 5) inputs.current[i + 1]?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length) { onChange(pasted); inputs.current[Math.min(pasted.length, 5)]?.focus(); }
    e.preventDefault();
  };

  return (
    /* KEY FIX: inline-flex so the group never stretches to full width */
    <div className="flex justify-center">
      <div className="inline-flex gap-2">
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => { inputs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            disabled={disabled}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKey(i, e)}
            onPaste={handlePaste}
            /* KEY FIX: fixed pixel width + height, never auto */
            style={{
              width: 46,
              height: 52,
              flexShrink: 0,
              flexGrow: 0,
              borderRadius: 12,
              textAlign: "center",
              fontSize: 20,
              fontWeight: 700,
              outline: "none",
              transition: "all 0.15s",
              background: digit ? "color-mix(in srgb, var(--primary) 12%, transparent)" : "var(--soft)",
              border: digit ? "2px solid color-mix(in srgb, var(--primary) 55%, transparent)" : "1.5px solid var(--border-strong)",
              color: "var(--foreground)",
              caretColor: "var(--primary)",
              opacity: disabled ? 0.5 : 1,
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = "color-mix(in srgb, var(--primary) 70%, transparent)";
              e.currentTarget.style.boxShadow = "0 0 0 3px color-mix(in srgb, var(--primary) 12%, transparent)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = digit ? "color-mix(in srgb, var(--primary) 55%, transparent)" : "var(--border-strong)";
              e.currentTarget.style.boxShadow = "none";
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Step progress bar ─────────────────────────────────────────────────────────
function StepBar({ step }: { step: Step }) {
  const steps: Step[] = ["form", "otp", "done"];
  const labels = ["Set Password", "Verify OTP", "Complete"];
  const current = steps.indexOf(step);

  return (
    <div className="flex items-center gap-0">
      {steps.map((s, i) => {
        const past    = current > i;
        const active  = current === i;
        return (
          <div key={s} className="flex items-center" style={{ flex: i < 2 ? "1" : "0" }}>
            {/* dot + label */}
            <div className="flex flex-col items-center gap-1">
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11,
                  fontWeight: 700,
                  background: past ? "var(--success)" : active ? "var(--primary)" : "var(--soft)",
                  color: past || active ? "var(--on-primary)" : "var(--muted)",
                  border: active ? "2px solid color-mix(in srgb, var(--primary) 35%, transparent)" : "1.5px solid var(--border-strong)",
                  transition: "all 0.2s",
                  flexShrink: 0,
                }}
              >
                {past ? "✓" : i + 1}
              </div>
              <span
                className="text-[10px] font-semibold whitespace-nowrap hidden sm:block"
                style={{ color: active ? "var(--foreground)" : past ? "var(--success)" : "var(--muted)" }}
              >
                {labels[i]}
              </span>
            </div>

            {/* connector line between steps */}
            {i < 2 && (
              <div
                style={{
                  flex: 1,
                  height: 2,
                  marginBottom: 16,
                  marginLeft: 6,
                  marginRight: 6,
                  borderRadius: 99,
                  background: past ? "var(--success)" : "var(--border-strong)",
                  transition: "background 0.3s",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Security checks sidebar card ──────────────────────────────────────────────
function SecurityStatusCard() {
  return (
    <div
      className="rounded-2xl overflow-hidden h-fit"
      style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
    >
      <div className="px-4 py-3.5" style={{ borderBottom: "1px solid var(--border-strong)" }}>
        <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
          Security Checks
        </p>
        <p className="text-sm font-semibold mt-0.5" style={{ color: "var(--foreground)" }}>
          Password Protection
        </p>
      </div>

      <div className="p-4 space-y-2.5">
        {[
          "Email verified",
          "OTP required",
          "Current password checked",
          "Bcrypt hashed",
        ].map((label) => (
          <div key={label} className="flex items-center gap-2.5">
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: "color-mix(in srgb, var(--success) 10%, transparent)",
                border: "1px solid color-mix(in srgb, var(--success) 22%, transparent)",
              }}
            >
              <CheckCircle2 className="w-3 h-3" style={{ color: "var(--success)" }} />
            </div>
            <p className="text-xs" style={{ color: "var(--foreground)" }}>{label}</p>
          </div>
        ))}
      </div>

      <div
        className="mx-4 mb-4 rounded-xl px-3 py-3"
        style={{
          background: "color-mix(in srgb, var(--success) 6%, transparent)",
          border: "1px solid color-mix(in srgb, var(--success) 16%, transparent)",
        }}
      >
        <p className="text-[11px] font-semibold mb-1" style={{ color: "var(--success)" }}>
          🔒 Secure Flow
        </p>
        <p className="text-[11px] leading-[1.6]" style={{ color: "var(--muted)" }}>
          Passwords are never stored in plain text. OTP adds an extra verification layer.
        </p>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function SecurityTab({ email }: { email: string }) {
  const [step,            setStep]            = useState<Step>("form");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [sendingOtp,      setSendingOtp]      = useState(false);
  const [otp,             setOtp]             = useState("");
  const [verifyingOtp,    setVerifyingOtp]    = useState(false);
  const [changingPw,      setChangingPw]      = useState(false);
  const cooldown = useCooldown();

  // ── handlers (identical logic to original) ────────────────────────────────
  const handleSendOtp = async () => {
    if (!currentPassword.trim())              { toast.error("Enter your current password."); return; }
    if (!newPassword.trim())                  { toast.error("Enter your new password."); return; }
    if (newPassword.length < 8)               { toast.error("New password must be at least 8 characters."); return; }
    if (newPassword !== confirmPassword)      { toast.error("Passwords do not match."); return; }
    if (currentPassword === newPassword)      { toast.error("New password must differ from current."); return; }

    setSendingOtp(true);
    try {
      const res  = await fetch("/api/auth/change-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-otp", currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.status === 429) { cooldown.start(data.cooldownRemaining ?? 60); toast.error(data.message); return; }
      if (!data.success)      { toast.error(data.message); return; }
      toast.success(data.message);
      cooldown.start(60);
      setStep("otp");
    } catch { toast.error("Network error. Please try again.");
    } finally { setSendingOtp(false); }
  };

  const handleResendOtp = async () => {
    if (cooldown.remaining > 0) return;
    setSendingOtp(true);
    try {
      const res  = await fetch("/api/auth/change-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-otp", currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.status === 429) { cooldown.start(data.cooldownRemaining ?? 60); toast.error(data.message); return; }
      if (!data.success)      { toast.error(data.message); return; }
      setOtp(""); toast.success("OTP resent."); cooldown.start(60);
    } catch { toast.error("Network error. Please try again.");
    } finally { setSendingOtp(false); }
  };

  const handleVerifyOtp = async () => {
    if (otp.replace(/\D/g, "").length < 6) { toast.error("Enter the full 6-digit OTP."); return; }
    setVerifyingOtp(true);
    try {
      const res  = await fetch("/api/auth/change-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify-otp", otp }),
      });
      const data = await res.json();
      if (!data.success) { toast.error(data.message); return; }
      toast.success(data.message);
      setStep("done");
    } catch { toast.error("Network error. Please try again.");
    } finally { setVerifyingOtp(false); }
  };

  const handleChangePassword = async () => {
    setChangingPw(true);
    try {
      const res  = await fetch("/api/auth/change-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "change-password", otp, newPassword }),
      });
      const data = await res.json();
      if (!data.success) { toast.error(data.message); return; }
      toast.success(data.message);
      setStep("form");
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setOtp("");
    } catch { toast.error("Network error. Please try again.");
    } finally { setChangingPw(false); }
  };

  // ── shared button styles ──────────────────────────────────────────────────
  const btnPrimary: React.CSSProperties = {
    background: "var(--primary)",
    color: "var(--on-primary)",
    border: "none",
    borderRadius: 12,
    padding: "10px 20px",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    boxShadow: "0 4px 14px color-mix(in srgb, var(--primary) 30%, transparent)",
    transition: "all 0.15s",
    whiteSpace: "nowrap",
  };

  const btnSecondary: React.CSSProperties = {
    background: "var(--soft)",
    color: "var(--foreground)",
    border: "1px solid var(--border-strong)",
    borderRadius: 12,
    padding: "10px 18px",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    transition: "all 0.15s",
    whiteSpace: "nowrap",
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_260px] gap-5 items-start">

      {/* ── LEFT ── */}
      <div className="space-y-4">

        {/* Step bar card */}
        <div
          className="rounded-2xl px-5 pt-4 pb-5"
          style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                Change Password
              </p>
              <p className="text-sm font-semibold mt-0.5" style={{ color: "var(--foreground)" }}>
                {step === "form" && "Step 1 — Set your new password"}
                {step === "otp"  && "Step 2 — Verify your identity"}
                {step === "done" && "Step 3 — Confirm the change"}
              </p>
            </div>
          </div>
          <StepBar step={step} />
        </div>

        {/* ── STEP 1: password form ── */}
        {step === "form" && (
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
          >
            {/* card header */}
            <div
              className="flex items-center justify-between px-5 py-3.5"
              style={{ borderBottom: "1px solid var(--border-strong)" }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-xl flex items-center justify-center"
                  style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)" }}
                >
                  <LockKeyhole className="w-3.5 h-3.5" style={{ color: "var(--primary)" }} />
                </div>
                <span className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                  Password Details
                </span>
              </div>
              <span
                className="text-[10px] font-bold uppercase tracking-widest rounded-lg px-2 py-1"
                style={{
                  background: "color-mix(in srgb, var(--primary) 10%, transparent)",
                  color: "var(--primary)",
                  border: "1px solid color-mix(in srgb, var(--primary) 20%, transparent)",
                }}
              >
                OTP Protected
              </span>
            </div>

            {/* form fields */}
            <div className="p-5 space-y-3.5">
              <PasswordInput
                label="Current Password"
                value={currentPassword}
                onChange={setCurrentPassword}
                placeholder="Enter your current password"
                disabled={sendingOtp}
              />
              <PasswordInput
                label="New Password"
                value={newPassword}
                onChange={setNewPassword}
                placeholder="At least 8 characters"
                disabled={sendingOtp}
              />
              <PasswordInput
                label="Confirm New Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Re-enter your new password"
                disabled={sendingOtp}
              />

              {/* email notice */}
              <div
                className="flex items-start gap-2.5 rounded-xl px-3.5 py-3"
                style={{ background: "var(--soft)", border: "1px solid var(--border-strong)" }}
              >
                <MailCheck className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
                <p className="text-xs leading-[1.6]" style={{ color: "var(--muted)" }}>
                  An OTP will be sent to{" "}
                  <span className="font-semibold" style={{ color: "var(--foreground)" }}>{email}</span>.
                  {" "}Verify it to confirm the change.
                </p>
              </div>

              {/* action row */}
              <div className="flex justify-end pt-1">
                <button
                  onClick={handleSendOtp}
                  disabled={sendingOtp || !currentPassword || !newPassword || !confirmPassword}
                  style={{
                    ...btnPrimary,
                    opacity: (sendingOtp || !currentPassword || !newPassword || !confirmPassword) ? 0.45 : 1,
                  }}
                >
                  {sendingOtp
                    ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending OTP…</>
                    : <><MailCheck className="w-3.5 h-3.5" /> Send OTP to Email</>
                  }
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 2: OTP verification ── */}
        {step === "otp" && (
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: "var(--surface)", border: "1px solid color-mix(in srgb, var(--primary) 25%, transparent)" }}
          >
            {/* card header */}
            <div
              className="flex items-center justify-between px-5 py-3.5"
              style={{ borderBottom: "1px solid var(--border-strong)" }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-xl flex items-center justify-center"
                  style={{ background: "color-mix(in srgb, var(--success) 10%, transparent)" }}
                >
                  <MailCheck className="w-3.5 h-3.5" style={{ color: "var(--success)" }} />
                </div>
                <span className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                  OTP Verification
                </span>
              </div>
              <button
                onClick={() => { setStep("form"); setOtp(""); }}
                className="text-[12px] font-semibold cursor-pointer border-none bg-transparent"
                style={{ color: "var(--muted)" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "var(--foreground)")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted)")}
              >
                ← Back
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* sent notice */}
              <div
                className="flex items-start gap-2.5 rounded-xl px-3.5 py-3"
                style={{ background: "color-mix(in srgb, var(--success) 7%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 18%, transparent)" }}
              >
                <MailCheck className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "var(--success)" }} />
                <p className="text-xs leading-[1.6]" style={{ color: "var(--foreground)" }}>
                  We sent a 6-digit OTP to{" "}
                  <span className="font-semibold break-all" style={{ color: "var(--success)" }}>
                    {email}
                  </span>
                  . Valid for 10 minutes.
                </p>
              </div>

              {/* OTP input section */}
              <div>
                <p
                  className="text-[11px] font-semibold uppercase tracking-wider text-center mb-3"
                  style={{ color: "var(--muted)" }}
                >
                  Enter 6-digit code
                </p>
                {/* THE FIX: OtpBoxes uses inline-flex internally */}
                <OtpBoxes value={otp} onChange={setOtp} disabled={verifyingOtp} />
              </div>

              {/* resend + verify row */}
              <div className="flex items-center justify-between gap-3 pt-1">
                {/* resend */}
                <div>
                  {cooldown.remaining > 0 ? (
                    <div
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      style={{
                        background: "color-mix(in srgb, var(--warning-text) 10%, transparent)",
                        color: "var(--warning-text)",
                        border: "1px solid color-mix(in srgb, var(--warning-text) 20%, transparent)",
                      }}
                    >
                      <Timer className="w-3 h-3" />
                      Resend in {cooldown.remaining}s
                    </div>
                  ) : (
                    <button
                      onClick={handleResendOtp}
                      disabled={sendingOtp}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold border-none bg-transparent cursor-pointer disabled:opacity-50"
                      style={{ color: "var(--primary)" }}
                    >
                      <RefreshCw className={`w-3 h-3 ${sendingOtp ? "animate-spin" : ""}`} />
                      Resend OTP
                    </button>
                  )}
                </div>

                {/* verify */}
                <button
                  onClick={handleVerifyOtp}
                  disabled={verifyingOtp || otp.replace(/\D/g, "").length < 6}
                  style={{
                    ...btnPrimary,
                    opacity: (verifyingOtp || otp.replace(/\D/g, "").length < 6) ? 0.45 : 1,
                  }}
                >
                  {verifyingOtp
                    ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying…</>
                    : <><ShieldCheck className="w-3.5 h-3.5" /> Verify OTP</>
                  }
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 3: confirmed, change password ── */}
        {step === "done" && (
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: "var(--surface)", border: "1px solid color-mix(in srgb, var(--success) 28%, transparent)" }}
          >
            <div
              className="flex items-center justify-between px-5 py-3.5"
              style={{ borderBottom: "1px solid color-mix(in srgb, var(--success) 15%, transparent)" }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-xl flex items-center justify-center"
                  style={{ background: "color-mix(in srgb, var(--success) 12%, transparent)" }}
                >
                  <ShieldCheck className="w-3.5 h-3.5" style={{ color: "var(--success)" }} />
                </div>
                <span className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                  Identity Verified
                </span>
              </div>
              <span
                className="text-[10px] font-bold uppercase tracking-widest rounded-lg px-2 py-1"
                style={{
                  background: "color-mix(in srgb, var(--success) 10%, transparent)",
                  color: "var(--success)",
                  border: "1px solid color-mix(in srgb, var(--success) 22%, transparent)",
                }}
              >
                OTP ✓
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div
                className="flex items-start gap-3 rounded-xl px-4 py-3"
                style={{ background: "color-mix(in srgb, var(--success) 6%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 18%, transparent)" }}
              >
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--success)" }} />
                <div>
                  <p className="text-sm font-semibold" style={{ color: "var(--success)" }}>
                    OTP Verified ✓
                  </p>
                  <p className="text-xs mt-1 leading-[1.6]" style={{ color: "var(--muted)" }}>
                    Your identity is confirmed. Click{" "}
                    <strong style={{ color: "var(--foreground)" }}>Change Password</strong>{" "}
                    to finalise the update.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setStep("otp")}
                  style={btnSecondary}
                >
                  ← Re-enter OTP
                </button>
                <button
                  onClick={handleChangePassword}
                  disabled={changingPw}
                  style={{ ...btnPrimary, opacity: changingPw ? 0.5 : 1 }}
                >
                  {changingPw
                    ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Changing…</>
                    : <><LockKeyhole className="w-3.5 h-3.5" /> Change Password</>
                  }
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ── RIGHT: security status sidebar ── */}
      <SecurityStatusCard />

    </div>
  );
}