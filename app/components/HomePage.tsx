// app/components/HomePage.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Fully redesigned — 2025
// Showcases: Work Tracker · Brain Quiz · Diary · Typing Test · Expense Tracker · To-Do List
// Fully SEO + AEO (Answer Engine Optimization) optimised
// ─────────────────────────────────────────────────────────────────────────────

import Link from "next/link";

/* ─── Types ─────────────────────────────────────────────── */
interface Tool {
  id:       string;
  href:     string;
  emoji:    string;
  accent:   string;
  accentBg: string;
  title:    string;
  tagline:  string;
  bullets:  string[];
}

interface Step    { num: string; title: string; desc: string; }
interface FAQ     { q: string; a: string; }

/* ─── Data ───────────────────────────────────────────────── */

const TOOLS: Tool[] = [
  {
    id:       "work-tracker",
    href:     "/work-hours-tracker",
    emoji:    "⏱️",
    accent:   "var(--primary)",
    accentBg: "color-mix(in srgb, var(--primary) 10%, transparent)",
    title:    "Work Hours Tracker",
    tagline:  "Know exactly when you've done 8.5 hours — live.",
    bullets: [
      "Real-time productive hours counter",
      "Smart break deduction every second",
      "Predicted leave time — auto-updated",
      "Edit any past date's attendance log",
      "Holiday management & auto-exclusion",
      "Monthly workday analytics and summaries",
    ],
  },
  {
    id:       "brain-quiz",
    href:     "/brain-quiz",
    emoji:    "🧠",
    accent:   "var(--warning-text)",
    accentBg: "color-mix(in srgb, var(--warning-text) 10%, transparent)",
    title:    "Brain Quiz & XP",
    tagline:  "Challenge your mind. Earn XP. Climb the leaderboard.",
    bullets: [
      "Multiple categories & subcategories",
      "Level-based quiz progression",
      "XP rewards for correct answers",
      "Hint system with XP deductions",
      "Live leaderboard ranking",
      "Detailed result breakdown per question",
    ],
  },
  {
    id:       "diary",
    href:     "/online-diary",
    emoji:    "📓",
    accent:   "var(--primary)",
    accentBg: "color-mix(in srgb, var(--danger-text) 10%, transparent)",
    title:    "Personal Diary",
    tagline:  "Your private daily journal — secured by your account.",
    bullets: [
      "Date-tagged journal entries",
      "Full-text search across all entries",
      "Custom diary settings",
      "After-work diary prompts",
      "Calendar-based date picker",
      "Account-protected diary entries",
    ],
  },
  {
    id:       "typing-test",
    href:     "/typing-speed-test",
    emoji:    "⌨️",
    accent:   "var(--success)",
    accentBg: "color-mix(in srgb, var(--success) 10%, transparent)",
    title:    "Typing Speed Test",
    tagline:  "Measure your WPM. Track improvement. Type faster.",
    bullets: [
      "Accurate WPM & accuracy measurement",
      "Multiple timer modes",
      "Full test history saved",
      "Performance analytics & trends",
      "Compare sessions over time",
      "Track your personal best",
    ],
  },
  {
    id:       "expenses",
    href:     "/expense-tracker",
    emoji:    "💰",
    accent:   "var(--success)",
    accentBg: "color-mix(in srgb, var(--success) 10%, transparent)",
    title:    "Expense Tracker",
    tagline:  "Log spending, manage your wallet, understand your habits.",
    bullets: [
      "Personal digital wallet",
      "Add money & log expenses",
      "Category-based transaction tagging",
      "Transaction history & batch delete",
      "Spending analysis with charts",
      "Daily & monthly financial breakdown",
    ],
  },
  {
    id: "todo-list", href: "/todo-list", emoji: "✅", accent: "var(--primary)", accentBg: "color-mix(in srgb, var(--primary) 10%, transparent)",
    title: "Daily To-Do List", tagline: "Plan today, prepare tomorrow and track completed tasks.",
    bullets: ["Create and edit daily tasks", "Mark tasks as complete", "Plan tomorrow's priorities", "Review recent task history", "Up to 20 tasks per day"],
  },
];

const STATS = [
  { num: "6",       label: "Free Tools"          },
  { num: "Live",    label: "Work Hours Counter"   },
  { num: "XP",      label: "Brain Quiz Rewards"   },
  { num: "WPM",     label: "Typing Speed Tracked" },
  { num: "Free",    label: "Current access"       },
];

const STEPS: Step[] = [
  {
    num:   "01",
    title: "Create Your Free Account",
    desc:  "Create your account and verify your email with a one-time code. Your account-based tools are then available in one personal workspace.",
  },
  {
    num:   "02",
    title: "Pick Your Tool & Start",
    desc:  "Clock in for the day, take a Brain Quiz, write a diary entry, run a typing test, add an expense, or plan your tasks. Use the tools that fit your day.",
  },
  {
    num:   "03",
    title: "Build Habits. See Growth.",
    desc:  "Your work logs, quiz XP, diary entries, WPM scores, expenses and tasks are organised in your account. Review your analytics and watch your productivity compound every week.",
  },
];

export const HOME_FAQS: FAQ[] = [
  {
    q: "Is Hour Bit completely free?",
    a: "Hour Bit is currently free to use. The registration form does not ask for payment details. The account-based tools are available after you create an account, and the leave-time calculator can be used without signing in.",
  },
  {
    q: "What tools does Hour Bit include?",
    a: "Hour Bit includes six account-based tools: Work Hours Tracker, Brain Quiz, Personal Diary, Typing Speed Test, Expense Tracker and Daily To-Do List. A separate leave-time calculator is also available publicly without signing in.",
  },
  {
    q: "How does the work hours leave time prediction work?",
    a: "Hour Bit tracks your clock-in time, deducts all logged break durations from the running total, and calculates the exact moment you will complete your target productive hours (default 8.5h). The predicted leave time updates live every second throughout the day.",
  },
  {
    q: "Can I edit past work attendance records?",
    a: "Yes. Use the 'Go Date Wise' feature to retroactively add or update any past date's work log — including entry time, individual breaks, and exit time — as accurately as if you had tracked it live on that day.",
  },
  {
    q: "How does the Brain Quiz XP system work?",
    a: "You earn base XP for completing a quiz level correctly. Using hints deducts XP. A leaderboard ranks all users by total XP. You can progress through levels in each subcategory — correct answers advance you, while exhausting attempts unlocks the next level with a penalty multiplier.",
  },
  {
    q: "Is the personal diary private?",
    a: "Diary entries are stored against your account and diary APIs require authentication. Keep your sign-in details private. You can search past entries, configure diary settings and receive an after-work prompt after recording a completed work session.",
  },
  {
    q: "Can I use Hour Bit for flexible work hours (not 9-to-5)?",
    a: "Yes. Hour Bit is purpose-built for flexible timing employees. Set your own daily target hours and the tracker adapts. You are not locked into a fixed 9-to-5 or any set schedule.",
  },
  {
    q: "Does Hour Bit include a To-Do List?",
    a: "Yes. The dashboard includes a daily To-Do List with today and tomorrow views, task completion and recent history.",
  },
  {
    q: "Can I use the leave-time calculator without an account?",
    a: "Yes. The public leave-time calculator works in your browser without registration. Saving work logs and using the dashboard requires an account.",
  },
  {
    q: "Is Hour Bit secure?",
    a: "Yes. Hour Bit uses JWT authentication, bcrypt password hashing, email OTP verification for sensitive account changes, per-device session management, and rate limiting on selected login, registration and OTP-related endpoints.",
  },
];



/* ─── Component ──────────────────────────────────────────── */
export default function HomePage() {
  return (
    <div className="bg-[var(--background)] text-[var(--foreground)] overflow-x-hidden">

      {/* ══════════════════════════════════════════════════════
          HERO
      ══════════════════════════════════════════════════════ */}
      <section
        aria-label="Hour Bit — Free Productivity Suite for Employees"
        className="relative w-full flex flex-col items-center justify-center text-center px-6 pb-24"
        style={{ minHeight: "calc(100vh - 60px)", paddingTop: "80px" }}
      >
        {/* grid overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(color-mix(in srgb, var(--muted) 50%, transparent) 1px,transparent 1px)," +
              "linear-gradient(90deg,color-mix(in srgb, var(--muted) 50%, transparent) 1px,transparent 1px)",
            backgroundSize: "56px 56px",
            WebkitMaskImage:
              "radial-gradient(ellipse 80% 70% at 50% 0%,black 20%,transparent 80%)",
            maskImage:
              "radial-gradient(ellipse 80% 70% at 50% 0%,black 20%,transparent 80%)",
          }}
        />

        {/* hero glow */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full pointer-events-none"
          style={{ background: "color-mix(in srgb, var(--primary) 9%, transparent)", filter: "blur(140px)" }}
        />

        {/* floating tool icons */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          {[
            { emoji: "⏱️", top: "18%", left: "8%",  size: 28, delay: "0s"    },
            { emoji: "🧠", top: "22%", right: "9%",  size: 30, delay: "0.6s"  },
            { emoji: "📓", top: "65%", left: "6%",  size: 26, delay: "1.2s"  },
            { emoji: "⌨️", top: "70%", right: "8%",  size: 28, delay: "1.8s"  },
            { emoji: "💰", top: "42%", left: "4%",  size: 24, delay: "0.9s"  },
          ].map(({ emoji, top, left, right, size, delay }, i) => (
            <span
              key={i}
              className="absolute animate-float-slow select-none opacity-20"
              style={{ top, left, right, fontSize: size, animationDelay: delay }}
            >
              {emoji}
            </span>
          ))}
        </div>

        {/* badge */}
        <div className="relative z-10 inline-flex items-center gap-2 bg-[var(--surface)] border border-[var(--border-strong)] rounded-full px-4 py-2 mb-8 animate-fade-up">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[var(--success)] animate-pulse-glow block"
          />
          <span className="font-mono text-[12px] text-[var(--muted)]">
            6 Free Tools · 1 Productivity Workspace
          </span>
        </div>

        {/* H1 */}
        <h1
          className="relative z-10 font-extrabold leading-[0.92] tracking-tight mb-6 animate-fade-up delay-1"
          style={{ fontSize: "clamp(42px, 7vw, 84px)", fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
         
        >
          Free Work Hours
          <br />
          <span className="gradient-text">Tracker & Tools</span>
          <br />
          for Your Day
        </h1>

        {/* subtitle */}
        <p
          className="relative z-10 font-mono text-[15px] text-[var(--muted)] leading-[1.88] mb-10 animate-fade-up delay-2"
          style={{ maxWidth: 560 }}
         
        >
          Track work hours &amp; predict leave time · Challenge yourself with Brain Quizzes ·
          Journal your day · Measure typing speed · Manage expenses.{" "}
          <strong className="text-[var(--foreground)] font-normal">
            Six tools. One account. No payment card at sign-up.
          </strong>
        </p>

        {/* CTA */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 mb-20 animate-fade-up delay-3">
          <Link
            href="/auth/register"
            className="font-mono text-[14px] font-semibold text-on-primary px-8 py-3.5 rounded-xl transition-all no-underline"
            style={{
              background: "linear-gradient(135deg,var(--primary),var(--primary-hover))",
              boxShadow:  "0 0 30px color-mix(in srgb, var(--primary) 40%, transparent)",
            }}
            aria-label="Create free Hour Bit account — all 6 tools, no credit card"
          >
            Start Free — All 6 Tools →
          </Link>
          <Link
            href="/auth/login"
            className="font-mono text-[14px] text-[var(--muted)] hover:text-[var(--foreground)] px-8 py-3.5 rounded-xl border border-[var(--border-strong)] hover:border-[var(--primary)]/40 hover:bg-[var(--primary)]/10 transition-all no-underline"
            aria-label="Sign in to your Hour Bit account"
          >
            Sign In
          </Link>
          <Link href="/leave-time-calculator" className="font-mono text-[14px] text-[var(--success)] hover:text-on-primary px-8 py-3.5 rounded-xl border border-[var(--success)]/30 hover:border-[var(--success)]/60 transition-all no-underline">
            Try Free Calculator →
          </Link>
        </div>

        {/* stats bar */}
        <div
          className="relative z-10 w-full max-w-[760px] grid grid-cols-5 bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-up delay-4"
          role="list"
          aria-label="Hour Bit key stats"
        >
          {STATS.map((s, i) => (
            <div
              key={i}
              role="listitem"
              className={`flex flex-col items-center justify-center py-5 px-2 ${i < 4 ? "border-r border-[var(--border)]" : ""}`}
            >
              <span
                className="font-extrabold text-xl leading-none mb-1.5"
                style={{
                  color:       "var(--primary)",
                  fontFamily: "var(--font-manrope), system-ui, sans-serif",
                }}
              >
                {s.num}
              </span>
              <span className="font-mono text-[10px] text-[var(--muted)] text-center leading-tight">
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SOCIAL PROOF STRIP
      ══════════════════════════════════════════════════════ */}
      <section
        aria-label="Who Hour Bit is designed for"
        className="px-6 py-10 border-y border-[var(--border)] bg-[var(--background)]"
      >
        <div className="max-w-[900px] mx-auto flex flex-wrap items-center justify-center gap-x-12 gap-y-5">
          <p className="font-mono text-[12px] text-[var(--muted)] tracking-widest uppercase">
            Designed for
          </p>
          {["Startups", "IT Companies", "Remote Teams", "BPO Firms", "Freelancers", "Agencies"].map(
            (label) => (
              <span key={label} className="font-extrabold text-[14px] text-[var(--soft)]"
                style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}>
                {label}
              </span>
            )
          )}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          6 TOOLS GRID
      ══════════════════════════════════════════════════════ */}
      <section
        id="tools"
        aria-label="Hour Bit productivity tools and features"
        className="px-6 py-24"
      >
        <div className="max-w-[1140px] mx-auto">
          <p className="font-mono text-[11px] text-[var(--primary)] tracking-[2px] uppercase mb-3">
            All Features
          </p>
          <h2
            className="font-extrabold leading-[1.05] mb-5"
            style={{ fontSize: "clamp(28px,4vw,46px)", fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
          >
            6 Tools in 1 Free Workspace
          </h2>
          <p className="font-mono text-[14px] text-[var(--muted)] leading-[1.82] mb-14" style={{ maxWidth: 560 }}>
            Most productivity apps charge separately for every tool. Hour Bit gives you an entire
            employee productivity suite — work tracking, mental training, journaling, typing, and
            finances — all free under one login.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TOOLS.map((tool) => (
              <article
                key={tool.id}
                id={tool.id}
                className="shimmer-card p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--primary)]/35 hover:-translate-y-1 transition-all duration-300 cursor-default"
                aria-label={`${tool.title} — ${tool.tagline}`}
              >
                {/* icon */}
                <div
                  aria-hidden="true"
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-5"
                  style={{ background: tool.accentBg, border: `1px solid ${tool.accent}22` }}
                >
                  {tool.emoji}
                </div>

                {/* title + tagline */}
                <h3 className="font-semibold text-[16px] text-[var(--foreground)] mb-1.5" style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}>
                  <Link href={tool.href} className="transition hover:text-[var(--primary)]">{tool.title}</Link>
                </h3>
                <p className="font-mono text-[12px] mb-5" style={{ color: tool.accent }}>
                  {tool.tagline}
                </p>

                {/* bullets */}
                <ul className="flex flex-col gap-2" role="list">
                  {tool.bullets.map((b) => (
                    <li key={b} className="font-mono text-[12px] text-[var(--muted)] flex items-start gap-2">
                      <span aria-hidden="true" style={{ color: tool.accent }} className="shrink-0 mt-0.5">✓</span>
                      {b}
                    </li>
                  ))}
                </ul>
                <Link href={tool.href} className="mt-5 inline-flex text-xs font-mono text-[var(--primary)] transition hover:text-on-primary">Explore {tool.title} →</Link>
              </article>
            ))}

            {/* CTA card — fills 6th cell in 3-col grid */}
            <div
              className="p-6 rounded-2xl flex flex-col items-start justify-between border border-dashed border-[var(--border-strong)] hover:border-[var(--primary)]/40 transition-all duration-300 cursor-default"
              style={{ background: "color-mix(in srgb, var(--primary) 4%, transparent)" }}
            >
              <div>
                <p className="font-mono text-[11px] text-[var(--muted)] tracking-[2px] uppercase mb-3">
                  Everything included
                </p>
                <h3
                  className="font-bold text-[20px] text-[var(--foreground)] mb-3 leading-tight"
                  style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
                >
                  All 6 Tools
                  <br />
                  Currently Free
                </h3>
                <p className="font-mono text-[13px] text-[var(--muted)] leading-[1.72] mb-6">
                  No feature gating. No premium tier. Create one free account and access every tool
                  from day one.
                </p>
              </div>
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 font-mono text-[13px] font-medium text-on-primary px-5 py-3 rounded-xl transition-all no-underline"
                style={{
                  background: "linear-gradient(135deg,var(--primary),var(--primary-hover))",
                  boxShadow:  "0 0 22px color-mix(in srgb, var(--primary) 30%, transparent)",
                }}
              >
                Get Started Free →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          WORK TRACKER SPOTLIGHT
      ══════════════════════════════════════════════════════ */}
      <section
        aria-label="Work hours tracker — real-time leave time prediction"
        className="px-6 py-24 bg-[var(--background)]"
      >
        <div className="max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">

          {/* copy */}
          <div>
            <div
              aria-hidden="true"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl text-[22px] mb-5"
              style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--primary) 20%, transparent)" }}
            >
              ⏱️
            </div>
            <p className="font-mono text-[11px] text-[var(--primary)] tracking-[2px] uppercase mb-3">
              Work Hours Tracker
            </p>
            <h2
              className="font-extrabold leading-[1.06] mb-5"
              style={{ fontSize: "clamp(26px,3.5vw,42px)", fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
            >
              Know Exactly
              <br />
              When to Leave Work
            </h2>
            <p className="font-mono text-[14px] text-[var(--muted)] leading-[1.88] mb-5">
              Employees with flexible timing spend minutes every day mentally calculating —
              &ldquo;have I done 8.5 hours?&rdquo; Hour Bit eliminates this with a{" "}
              <strong className="text-[var(--foreground)] font-normal">real-time work hours tracker</strong>{" "}
              that auto-deducts breaks and shows your predicted leave time live.
            </p>
            <p className="font-mono text-[14px] text-[var(--muted)] leading-[1.88] mb-8">
              Forgot to log yesterday? Use <strong className="text-[var(--foreground)] font-normal">Go Date Wise</strong>{" "}
              to retroactively fill any past date. Mark public holidays and they&apos;re auto-excluded
              from your productivity averages.
            </p>
            <div className="flex flex-col gap-3">
              {[
                "Auto-calculates productive hours from clock-in",
                "Deducts every break in real time",
                "Predicted leave time updates every second",
                "Edit any past day's attendance record",
                "Holiday auto-excluded from weekly stats",
                "Productivity charts · Monthly summaries",
              ].map((item) => (
                <p key={item} className="font-mono text-[12px] text-[var(--success)] flex items-center gap-2">
                  <span aria-hidden="true">✓</span>{item}
                </p>
              ))}
            </div>
          </div>

          {/* live timer UI preview */}
          <div
            className="relative animate-float"
            aria-label="Work hours tracker showing 5:42 productive hours and 6:29 PM leave prediction"
            role="img"
          >
            <div
              aria-hidden="true"
              className="absolute -inset-6 rounded-3xl blur-3xl"
              style={{ background: "color-mix(in srgb, var(--primary) 7%, transparent)" }}
            />
            <div className="relative bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6">
              {/* window chrome */}
              <div aria-hidden="true" className="flex items-center gap-1.5 mb-6">
                <div className="w-2.5 h-2.5 rounded-full bg-[var(--danger-text)]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[var(--warning-text)]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[var(--success)]" />
                <span className="font-mono text-[11px] text-[var(--muted)] ml-2">
                  hourbit — illustrative work-session preview
                </span>
              </div>

              <p className="font-mono text-[11px] text-[var(--muted)] tracking-widest uppercase mb-2">
                Productive Hours · Target 8.5h
              </p>
              <p
                className="font-extrabold text-[var(--primary)] leading-none tracking-tight mb-5"
                style={{ fontSize: 52, fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
              >
                05:42:17
              </p>

              {/* progress bar */}
              <div className="mb-5">
                <div className="flex justify-between font-mono text-[11px] text-[var(--muted)] mb-2">
                  <span>Daily progress</span>
                  <span className="text-[var(--success)]">67.3% complete</span>
                </div>
                <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: "67.3%", background: "linear-gradient(to right,var(--primary),var(--primary))" }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-[var(--background)] rounded-xl p-3.5">
                  <p className="font-mono text-[10px] text-[var(--muted)] mb-1.5">Break Time</p>
                  <p
                    className="font-semibold text-[17px] text-[var(--warning-text)]"
                    style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
                  >
                    00:50:00
                  </p>
                </div>
                <div className="bg-[var(--background)] rounded-xl p-3.5">
                  <p className="font-mono text-[10px] text-[var(--muted)] mb-1.5">Leave at</p>
                  <p
                    className="font-semibold text-[17px] text-[var(--success)]"
                    style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
                  >
                    06:29 PM
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[var(--success)] animate-pulse-glow block" />
                <span className="font-mono text-[12px] text-[var(--success)]">
                  Live — 2h 47m remaining
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          BRAIN QUIZ SPOTLIGHT
      ══════════════════════════════════════════════════════ */}
      <section
        aria-label="Brain Quiz with XP rewards and leaderboard"
        className="px-6 py-24"
      >
        <div className="max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">

          {/* quiz UI preview */}
          <div
            className="relative animate-float-slow order-2 lg:order-1"
            aria-label="Brain Quiz showing XP progress and leaderboard rankings"
            role="img"
          >
            <div
              aria-hidden="true"
              className="absolute -inset-6 rounded-3xl blur-3xl"
              style={{ background: "color-mix(in srgb, var(--warning-text) 6%, transparent)" }}
            />
            <div className="relative bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6">
              <div aria-hidden="true" className="flex items-center gap-1.5 mb-6">
                <div className="w-2.5 h-2.5 rounded-full bg-[var(--danger-text)]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[var(--warning-text)]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[var(--success)]" />
                <span className="font-mono text-[11px] text-[var(--muted)] ml-2">
                  hourbit — brain quiz · science
                </span>
              </div>

              {/* XP counter */}
              <p className="font-mono text-[11px] text-[var(--muted)] tracking-widest uppercase mb-2">
                Example XP Balance
              </p>
              <p
                className="font-extrabold leading-none mb-6"
                style={{ fontSize: 48, fontFamily: "var(--font-manrope), system-ui, sans-serif", color: "var(--warning-text)" }}
              >
                2,480 XP
              </p>

              {/* last result */}
              <div className="bg-[var(--background)] rounded-xl p-4 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-mono text-[11px] text-[var(--muted)]">Example quiz result · Level 3</p>
                  <span
                    className="font-mono text-[10px] px-2 py-0.5 rounded-full"
                    style={{ background: "color-mix(in srgb, var(--success) 10%, transparent)", color: "var(--success)" }}
                  >
                    +120 XP
                  </span>
                </div>
                <div className="flex justify-between font-mono text-[12px] text-[var(--muted)]">
                  <span>Score: <strong className="text-[var(--foreground)]">80%</strong></span>
                  <span>8/10 correct</span>
                  <span>Time: 4m 12s</span>
                </div>
              </div>

              {/* mini leaderboard */}
              <p className="font-mono text-[10px] text-[var(--muted)] tracking-widest uppercase mb-3">
                Sample leaderboard preview
              </p>
              <div className="flex flex-col gap-2">
                {[
                  { rank: "🥇", name: "You",   xp: "2,480", color: "var(--warning-text)" },
                  { rank: "🥈", name: "Raj",   xp: "2,210", color: "var(--muted)" },
                  { rank: "🥉", name: "Priya", xp: "1,990", color: "var(--warning-text)" },
                ].map((row) => (
                  <div key={row.name} className="flex items-center justify-between">
                    <span className="font-mono text-[12px] text-[var(--muted)]">
                      {row.rank} {row.name}
                    </span>
                    <span className="font-mono text-[12px] font-semibold" style={{ color: row.color }}>
                      {row.xp} XP
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* copy */}
          <div className="order-1 lg:order-2">
            <div
              aria-hidden="true"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl text-[22px] mb-5"
              style={{ background: "color-mix(in srgb, var(--warning-text) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 20%, transparent)" }}
            >
              🧠
            </div>
            <p className="font-mono text-[11px] tracking-[2px] uppercase mb-3" style={{ color: "var(--warning-text)" }}>
              Brain Quiz
            </p>
            <h2
              className="font-extrabold leading-[1.06] mb-5"
              style={{ fontSize: "clamp(26px,3.5vw,42px)", fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
            >
              Challenge Your Mind
              <br />
              Every Single Day
            </h2>
            <p className="font-mono text-[14px] text-[var(--muted)] leading-[1.88] mb-8">
              Hour Bit&apos;s Brain Quiz system lets you test your knowledge across categories
              and levels. Earn XP for correct answers, lose XP for hints, and compete on a
              live leaderboard. It&apos;s daily mental training with real rewards built in.
            </p>
            <div className="flex flex-col gap-3">
              {[
                "Multiple categories & sub-categories",
                "Progressive level system",
                "XP earned for every correct answer",
                "Hint system with XP cost",
                "Live leaderboard ranking",
                "Per-question detailed result breakdown",
              ].map((item) => (
                <p key={item} className="font-mono text-[12px] flex items-center gap-2" style={{ color: "var(--warning-text)" }}>
                  <span aria-hidden="true">✓</span>{item}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          DIARY · TYPING · EXPENSES  (3 col mini-showcase)
      ══════════════════════════════════════════════════════ */}
      <section
        aria-label="Personal Diary, Typing Speed Test, and Expense Tracker features"
        className="px-6 py-24 bg-[var(--background)]"
      >
        <div className="max-w-[1100px] mx-auto">
          <p className="font-mono text-[11px] text-[var(--primary)] tracking-[2px] uppercase mb-3">
            More Tools
          </p>
          <h2
            className="font-extrabold leading-[1.05] mb-14"
            style={{ fontSize: "clamp(26px,3.5vw,42px)", fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
          >
            More Ways to Organise Your Day,
            <br />
            Across One Workspace
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Diary */}
            <article
              className="shimmer-card bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 hover:border-[var(--primary)]/30 hover:-translate-y-1 transition-all duration-300"
              aria-label="Personal Diary — private daily journaling"
            >
              <div
                aria-hidden="true"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-xl mb-5"
                style={{ background: "color-mix(in srgb, var(--danger-text) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--danger-text) 20%, transparent)" }}
              >
                📓
              </div>
              <h3
                className="font-semibold text-[16px] text-[var(--foreground)] mb-2"
                style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
              >
                Personal Diary
              </h3>
              <p className="font-mono text-[12px] mb-5" style={{ color: "var(--primary)" }}>
                Your private daily journal
              </p>
              <p className="font-mono text-[13px] text-[var(--muted)] leading-[1.75] mb-5">
                Write dated journal entries, search your history, receive an after-work diary prompt after a completed work session, and configure diary preferences.
              </p>
              <div className="bg-[var(--background)] rounded-xl p-4">
                <p className="font-mono text-[10px] text-[var(--muted)] mb-2.5 tracking-wider uppercase">
                  Example diary entry
                </p>
                <p className="font-mono text-[12px] text-[var(--muted)] leading-[1.6] italic">
                  &ldquo;Had a productive morning session. Completed the feature review and submitted
                  the weekly report before lunch...&rdquo;
                </p>
              </div>
            </article>

            {/* Typing Test */}
            <article
                            className="shimmer-card bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 hover:border-[var(--success)]/30 hover:-translate-y-1 transition-all duration-300"
              aria-label="Typing Speed Test — measure WPM and track improvement"
            >
              <div
                aria-hidden="true"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-xl mb-5"
                style={{ background: "color-mix(in srgb, var(--success) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 20%, transparent)" }}
              >
                ⌨️
              </div>
              <h3
                className="font-semibold text-[16px] text-[var(--foreground)] mb-2"
                style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
              >
                Typing Speed Test
              </h3>
              <p className="font-mono text-[12px] mb-5" style={{ color: "var(--success)" }}>
                Measure WPM. Track improvement.
              </p>
              <p className="font-mono text-[13px] text-[var(--muted)] leading-[1.75] mb-5">
                Take timed typing tests, track WPM and accuracy across all sessions, view
                your history, and watch your speed improve over time with analytics.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[var(--background)] rounded-xl p-3">
                  <p className="font-mono text-[10px] text-[var(--muted)] mb-1">Best WPM</p>
                  <p
                    className="font-bold text-[20px] text-[var(--success)]"
                    style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
                  >
                    84
                  </p>
                </div>
                <div className="bg-[var(--background)] rounded-xl p-3">
                  <p className="font-mono text-[10px] text-[var(--muted)] mb-1">Accuracy</p>
                  <p
                    className="font-bold text-[20px] text-[var(--primary)]"
                    style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
                  >
                    97%
                  </p>
                </div>
              </div>
              <p className="mt-3 font-mono text-[10px] text-[var(--muted)]">Illustrative WPM and accuracy values, not a real user result.</p>
            </article>

            {/* Expense Tracker */}
            <article
                            className="shimmer-card bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 hover:border-[var(--success)]/30 hover:-translate-y-1 transition-all duration-300"
              aria-label="Expense Tracker — manage your wallet and daily spending"
            >
              <div
                aria-hidden="true"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-xl mb-5"
                style={{ background: "color-mix(in srgb, var(--success) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 20%, transparent)" }}
              >
                💰
              </div>
              <h3
                className="font-semibold text-[16px] text-[var(--foreground)] mb-2"
                style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
              >
                Expense Tracker
              </h3>
              <p className="font-mono text-[12px] mb-5" style={{ color: "var(--success)" }}>
                Wallet · Spending · Analysis
              </p>
              <p className="font-mono text-[13px] text-[var(--muted)] leading-[1.75] mb-5">
                Maintain a personal digital wallet. Add money, log categorized expenses,
                delete batches of transactions, and get clear spending analysis with charts.
              </p>
              <div className="flex flex-col gap-2">
                {[
                  { label: "Food & Dining",   pct: 42, color: "var(--warning-text)" },
                  { label: "Transport",        pct: 25, color: "var(--primary)" },
                  { label: "Shopping",         pct: 21, color: "var(--primary)" },
                  { label: "Other",            pct: 12, color: "var(--muted)" },
                ].map(({ label, pct, color }) => (
                  <div key={label}>
                    <div className="flex justify-between font-mono text-[10px] text-[var(--muted)] mb-1">
                      <span>{label}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1 bg-[var(--border)] rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  </div>
                ))}
              </div>
            </article>

          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          HOW IT WORKS
      ══════════════════════════════════════════════════════ */}
      <section
        id="how-it-works"
        aria-label="How to get started with Hour Bit in 3 steps"
        className="px-6 py-24"
      >
        <div className="max-w-[800px] mx-auto">
          <p className="font-mono text-[11px] text-[var(--primary)] tracking-[2px] uppercase mb-3">
            Getting Started
          </p>
          <h2
            className="font-extrabold leading-[1.05] mb-4"
            style={{ fontSize: "clamp(26px,3.5vw,42px)", fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
           
          >
            Up & Running in 3 Steps
          </h2>
          <p className="font-mono text-[14px] text-[var(--muted)] leading-[1.82] mb-14">
            No training required. No complex setup. Start using all 6 productivity tools
            in under 60 seconds.
          </p>

          <ol className="relative list-none" style={{ paddingLeft: 0 }}>
            <div
              aria-hidden="true"
              className="absolute left-[23px] top-6 bottom-6 w-px"
              style={{
                background:
                  "linear-gradient(to bottom,var(--primary),color-mix(in srgb, var(--primary) 15%, transparent),transparent)",
              }}
            />
            {STEPS.map((s, i) => (
              <li
                key={i}
                className="flex gap-6 py-7"
              >
                <div
                  aria-hidden="true"
                  className="shrink-0 w-12 h-12 rounded-full bg-[var(--surface)] border border-[var(--border-strong)] flex items-center justify-center relative z-10"
                >
                  <span
                    className="font-bold text-[13px] text-[var(--primary)]"
                    style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
                  >
                    {s.num}
                  </span>
                </div>
                <div className="pt-2.5">
                  <h3
                    className="font-semibold text-[16px] text-[var(--foreground)] mb-2"
                    style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
                   
                  >
                    {s.title}
                  </h3>
                  <p className="font-mono text-[13px] text-[var(--muted)] leading-[1.75]">
                    {s.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* WHY HOUR BIT */}
      <section aria-label="Why use Hour Bit" className="px-6 py-20 bg-[var(--background)]">
        <div className="mx-auto max-w-[900px]">
          <p className="mb-3 text-center font-mono text-[11px] uppercase tracking-[2px] text-[var(--primary)]">One workspace</p>
          <h2 className="mb-5 text-center text-3xl font-extrabold text-foreground">Everyday productivity tools, together</h2>
          <p className="mx-auto max-w-3xl text-center font-mono text-[14px] leading-8 text-[var(--muted)]">
            Hour Bit brings time tracking, personal planning, learning, journaling and expense records into one account.
            Use the public leave-time calculator for a quick estimate, then sign in when you want to keep your own history.
          </p>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Track a flexible workday", "Record work sessions, breaks and daily productive-hours targets."],
              ["Plan tasks", "Organise today's priorities and prepare tomorrow's task list."],
              ["Build a learning habit", "Practise with the Brain Quiz and review your typing results."],
              ["Keep personal notes", "Write dated diary entries in your account."],
              ["Review personal spending", "Record transactions and view category-based summaries."],
              ["Calculate leave time", "Estimate your finish time instantly without creating an account."],
            ].map(([title, description]) => (
              <div key={title} className="rounded-xl border border-[var(--surface)] bg-[var(--surface)] p-5">
                <h3 className="font-semibold text-[var(--foreground)]">{title}</h3>
                <p className="mt-2 font-mono text-[12px] leading-6 text-[var(--muted)]">{description}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/leave-time-calculator" className="inline-flex rounded-xl border border-[var(--soft-foreground)] px-5 py-3 font-mono text-sm text-[var(--soft-foreground)] transition hover:border-[var(--primary)] hover:text-on-primary">Try the free leave-time calculator →</Link>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FAQ — AEO optimised
          Targets Google "People Also Ask" + AI assistants
      ══════════════════════════════════════════════════════ */}
      <section
        id="faq"
        aria-label="Frequently asked questions about Hour Bit"
        className="px-6 py-24"
      >
        <div className="max-w-[800px] mx-auto">
          <p className="font-mono text-[11px] text-[var(--primary)] tracking-[2px] uppercase mb-3">
            FAQ
          </p>
          <h2
            className="font-extrabold leading-[1.05] mb-4"
            style={{ fontSize: "clamp(26px,3.5vw,40px)", fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
          >
            Frequently Asked Questions
          </h2>
          <p className="font-mono text-[14px] text-[var(--muted)] leading-[1.82] mb-14">
            Everything you need to know about Hour Bit&apos;s six free productivity tools.
          </p>

          <div className="flex flex-col gap-4">
            {HOME_FAQS.map((faq, i) => (
              <div
                key={i}
                className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
              >
                <h3
                  className="font-semibold text-[15px] text-[var(--foreground)] mb-3"
                  style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
                 
                >
                  {faq.q}
                </h3>
                <div
                 
                >
                  <p className="font-mono text-[13px] text-[var(--muted)] leading-[1.78]">
                    {faq.a}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FINAL CTA BANNER
      ══════════════════════════════════════════════════════ */}
      <section
        aria-label="Sign up free for Hour Bit — 5 productivity tools in 1 account"
        className="px-6 py-28 bg-[var(--background)] text-center relative overflow-hidden"
      >
        {/* glow */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-0 -translate-x-1/2 w-[700px] h-[300px] rounded-full pointer-events-none"
          style={{ background: "color-mix(in srgb, var(--primary) 8%, transparent)", filter: "blur(100px)" }}
        />

        <div className="relative max-w-[640px] mx-auto">
          {/* tool emoji row */}
          <div aria-hidden="true" className="flex items-center justify-center gap-4 text-[28px] mb-8">
            {["⏱️", "🧠", "📓", "⌨️", "💰"].map((e, i) => (
              <span
                key={i}
                className="animate-float"
                style={{ animationDelay: `${i * 0.3}s`, animationDuration: `${4 + i * 0.4}s` }}
              >
                {e}
              </span>
            ))}
          </div>

          <h2
            className="font-extrabold leading-[1.1] mb-5"
            style={{ fontSize: "clamp(26px,4.5vw,46px)", fontFamily: "var(--font-manrope), system-ui, sans-serif" }}
          >
            Six Tools.
            <br />
            <span className="gradient-text">One Free Account.</span>
          </h2>
          <p className="font-mono text-[14px] text-[var(--muted)] leading-[1.85] mb-10">
            Keep common daily activities together in one workspace. Hour Bit brings a work-hours tracker,
            Brain Quiz, diary, typing test, expense tracker and daily To-Do List into one account.
            The leave-time calculator is also available publicly without sign-in.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2 font-mono text-[14px] font-semibold text-on-primary px-8 py-4 rounded-xl transition-all no-underline"
              style={{
                background: "linear-gradient(135deg,var(--primary),var(--primary-hover))",
                boxShadow:  "0 0 36px color-mix(in srgb, var(--primary) 40%, transparent)",
              }}
              aria-label="Create your free Hour Bit account — all 6 tools, no credit card"
            >
              Create Free Account →
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 font-mono text-[14px] text-[var(--muted)] hover:text-[var(--foreground)] px-8 py-4 rounded-xl border border-[var(--border-strong)] hover:border-[var(--primary)]/40 hover:bg-[var(--primary)]/08 transition-all no-underline"
              aria-label="Sign in to your existing Hour Bit account"
            >
              Already have an account?
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            {[
              "✓  Free to use today",
              "✓  No credit card",
              "✓  All 6 tools included",
              "✓  Setup in 60 seconds",
            ].map((item) => (
              <span key={item} className="font-mono text-[11px] text-[var(--muted)]">
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}