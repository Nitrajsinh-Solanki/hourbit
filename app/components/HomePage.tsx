import Link from "next/link";
import { ArrowRight, Brain, BookOpen, Calculator, Clock, Keyboard, Lightbulb, ListChecks, Sparkles, Wallet } from "lucide-react";

interface FAQ { q: string; a: string; }
const TOOLS = [
  { href: "/work-hours-tracker", title: "Work hours tracker", description: "Record work sessions and breaks, then see your productive time at a glance.", icon: Clock },
  { href: "/leave-time-calculator", title: "Leave-time calculator", description: "Estimate your finish time from your start, target hours and breaks.", icon: Calculator },
  { href: "/brain-quiz", title: "Brain quiz", description: "Practise by category and level, earn XP and review your answers.", icon: Brain },
  { href: "/online-diary", title: "Personal diary", description: "Keep dated journal entries and revisit your notes in one private space.", icon: BookOpen },
  { href: "/typing-speed-test", title: "Typing speed test", description: "Measure WPM and accuracy, then follow your progress over time.", icon: Keyboard },
  { href: "/expense-tracker", title: "Expense tracker", description: "Record money in and out and understand where your money goes.", icon: Wallet },
  { href: "/expense-tracker", title: "AI spending review", description: "Get an AI-generated monthly review of spending patterns, category focus areas and practical budgeting suggestions.", icon: Lightbulb },
  { href: "/todo-list", title: "Daily to-do", description: "Plan today, prepare tomorrow and keep track of completed tasks.", icon: ListChecks },
  { href: "/dashboard/ai", title: "Hourbit AI", description: "Ask questions about your workday, tasks and personal activity.", icon: Sparkles },
];
const STEPS = [
  { number: "01", title: "Create your account", description: "Sign up once and keep your personal workspace in one place." },
  { number: "02", title: "Choose a tool", description: "Track time, plan tasks, practise a skill, journal or review spending." },
  { number: "03", title: "Build a useful routine", description: "Return to your records and see how your days add up." },
];
export const HOME_FAQS: FAQ[] = [
  { q: "Is Hour Bit free to use?", a: "Hour Bit is currently free to use. Account-based tools are available after registration, while the leave-time calculator can be used without signing in." },
  { q: "What tools does Hour Bit include?", a: "Hour Bit includes Work Hours Tracker, Leave-Time Calculator, Brain Quiz, Personal Diary, Typing Speed Test, Expense Tracker with AI Spending Review, Daily To-Do and Hourbit AI chat." },
  { q: "Can Hour Bit analyse my expenses with AI?", a: "Yes. Open Expense Tracker and use AI Spending Review to get a monthly summary, compare spending with the previous period and see cautious suggestions based on your recorded expenses. Add expenses for the month before requesting a review." },
  { q: "Can I use the leave-time calculator without an account?", a: "Yes. The public calculator works in your browser without registration. Saving work logs and using your personal workspace requires an account." },
  { q: "Can I track flexible work hours?", a: "Yes. Set your own productive-hours target and record the start time and breaks that apply to your workday." },
  { q: "Is the personal diary private?", a: "Diary entries are stored against your account and diary APIs require authentication. Keep your sign-in details private." },
  { q: "How does the Brain Quiz XP system work?", a: "You earn XP by completing quiz levels. Hints can affect the XP earned, and your results help you review your answers and progress." },
  { q: "Can I plan tasks for tomorrow?", a: "Yes. The Daily To-Do tool supports today and tomorrow views, task completion and recent history." },
  { q: "Does Hour Bit support dark mode?", a: "Yes. Choose light or dark mode with the theme button. Your choice is saved in this browser." },
];

export default function HomePage() {
  return (
    <div className="overflow-x-hidden bg-background text-foreground">
      <section className="mx-auto grid min-h-[620px] max-w-[1200px] items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-24">
        <div className="max-w-[620px]">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.12em] text-primary">Your daily workspace</p>
          <h1 className="text-[32px] font-semibold leading-[40px] tracking-[-0.04em] sm:text-[40px] sm:leading-[48px] lg:text-[44px] lg:leading-[52px]">Make every hour count.</h1>
          <p className="mt-5 max-w-[56ch] text-base leading-[26px] text-muted">A calmer place to track work, plan your day, practise skills and keep personal records together.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/auth/register" className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-primary bg-primary px-[22px] text-[15px] font-medium text-on-primary no-underline transition-colors duration-[120ms] hover:bg-primary-hover">Get started free <ArrowRight size={17} aria-hidden="true" /></Link>
            <Link href="/leave-time-calculator" className="inline-flex min-h-[46px] items-center justify-center rounded-[10px] border-[1.5px] border-border-strong bg-surface px-[22px] text-[15px] font-medium text-foreground no-underline transition-colors duration-[120ms] hover:border-primary hover:bg-soft">Try the leave calculator</Link>
          </div>
          <p className="mt-4 text-xs text-muted">No account needed for the leave-time calculator.</p>
        </div>
        <div className="rounded-[14px] border border-border bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-soft text-soft-foreground"><Clock size={20} aria-hidden="true" /></span>
              <div><p className="text-sm font-medium">Work hours</p><p className="text-xs text-muted">Today’s overview</p></div>
            </div>
            <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-medium text-success">On track</span>
          </div>
          <div className="py-7">
            <p className="text-xs font-medium text-muted">Productive time</p>
            <p className="mt-2 font-mono text-[44px] font-semibold leading-[52px] tracking-[-0.04em] tabular-nums">06:42:18</p>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-soft" role="progressbar" aria-label="Workday progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={79}><div className="h-full w-[79%] rounded-full bg-primary" /></div>
            <div className="mt-2 flex justify-between text-xs text-muted"><span>Daily target</span><span className="font-mono tabular-nums">8h 30m</span></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[10px] bg-soft p-3"><p className="text-xs text-muted">Started at</p><p className="mt-1 font-mono text-lg font-medium tabular-nums">9:30 AM</p></div>
            <div className="rounded-[10px] bg-soft p-3"><p className="text-xs text-muted">Estimated finish</p><p className="mt-1 font-mono text-lg font-medium tabular-nums">6:12 PM</p></div>
          </div>
          <p className="mt-4 text-xs text-muted">Product preview · illustrative values</p>
        </div>
      </section>

      <section id="tools" className="border-y border-border bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-[560px]">
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-primary">One workspace</p>
            <h2 className="text-[26px] font-semibold leading-9 tracking-tight sm:text-[30px]">Everything for your workday</h2>
            <p className="mt-2 text-sm leading-[22px] text-muted">Nine practical tools, one consistent place to use them.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLS.map(({ href, title, description, icon: Icon }) => (
              <article key={title} className="flex min-h-[210px] flex-col rounded-[12px] border border-border bg-background p-4 transition-colors duration-[120ms] hover:border-primary">
                <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-[10px] bg-soft text-soft-foreground"><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span>
                <h3 className="text-[16px] font-medium leading-6">{title}</h3>
                <p className="mt-2 flex-1 text-[13px] leading-5 text-muted">{description}</p>
                <Link href={href} className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-primary no-underline hover:underline">Learn more <ArrowRight size={14} aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-8 max-w-[560px]">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-primary">A simple rhythm</p>
          <h2 className="text-[26px] font-semibold leading-9 tracking-tight sm:text-[30px]">Start with one useful habit</h2>
        </div>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.number} className="rounded-[12px] border border-border bg-surface p-5">
              <span className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-soft text-sm font-medium text-soft-foreground">{step.number}</span>
              <h3 className="text-[16px] font-medium">{step.title}</h3>
              <p className="mt-2 text-[13px] leading-5 text-muted">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-border bg-surface py-12">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-5 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-[620px]">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-primary">Free public tool</p>
            <h2 className="mt-2 text-[22px] font-semibold">Know when your workday is complete.</h2>
            <p className="mt-2 text-sm leading-[22px] text-muted">Enter your start time, required hours and breaks to estimate your finish time. No sign-in required.</p>
          </div>
          <Link href="/leave-time-calculator" className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-border-strong bg-surface px-4 text-sm font-medium text-foreground no-underline hover:border-primary hover:bg-soft">Open calculator <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-[820px] px-4 py-16 sm:px-6 sm:py-20">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-primary">Frequently asked questions</p>
        <h2 className="mb-7 text-[26px] font-semibold leading-9 tracking-tight sm:text-[30px]">A few things to know</h2>
        <div className="space-y-3">
          {HOME_FAQS.map((faq) => (
            <details key={faq.q} className="rounded-[12px] border border-border bg-surface p-4">
              <summary className="cursor-pointer text-sm font-medium">{faq.q}</summary>
              <p className="mt-3 max-w-[68ch] text-[13px] leading-5 text-muted">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-surface px-4 py-16 text-center sm:py-20">
        <div className="mx-auto max-w-[620px]">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-primary">Make space for focus</p>
          <h2 className="text-[28px] font-semibold leading-9 tracking-tight sm:text-[34px] sm:leading-[42px]">Your day, in one place.</h2>
          <p className="mx-auto mt-3 max-w-[56ch] text-sm leading-[22px] text-muted">Start with a free account and bring your everyday productivity tools together.</p>
          <Link href="/auth/register" className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-primary bg-primary px-[22px] text-[15px] font-medium text-on-primary no-underline hover:bg-primary-hover">Create your account <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
    </div>
  );
}
