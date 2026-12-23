// app/components/Footer.tsx
import Link from "next/link";
import { Mail, Twitter, Linkedin, Github, Globe, PenLine } from "lucide-react";

const FEATURE_LINKS = [
  { href: "/#tools", label: "All Tools" },
  { href: "/leave-time-calculator", label: "Free Leave-Time Calculator" },
  { href: "/about", label: "About Hour Bit" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
  { href: "/contact", label: "Contact" },
  { href: "/auth/register", label: "Create an Account" },
  { href: "/auth/login", label: "Sign In" },
];

const TOOL_LINKS = [
  { label: "Work Hours Tracker", href: "/work-hours-tracker" },
  { label: "Brain Quiz & XP", href: "/brain-quiz" },
  { label: "Personal Diary", href: "/online-diary" },
  { label: "Typing Speed Test", href: "/typing-speed-test" },
  { label: "Expense Tracker", href: "/expense-tracker" },
  { label: "Daily To-Do List", href: "/todo-list" },
];

const SOCIAL_LINKS = [
  { href: "mailto:nrsolanki2005@gmail.com", label: "nrsolanki2005@gmail.com", icon: <Mail size={15} />, rel: undefined },
  { href: "https://medium.com/@nrsolanki2005", label: "Medium", icon: <PenLine size={15} />, rel: "noopener noreferrer" },
  { href: "https://x.com/Nitrajsinh_S", label: "X / Twitter", icon: <Twitter size={15} />, rel: "noopener noreferrer" },
  { href: "https://www.linkedin.com/in/nitrajsinh-solanki-647b11293", label: "LinkedIn", icon: <Linkedin size={15} />, rel: "noopener noreferrer" },
  { href: "https://github.com/Nitrajsinh-Solanki", label: "GitHub", icon: <Github size={15} />, rel: "noopener noreferrer" },
  { href: "https://nitrajsinh-solanki.vercel.app/", label: "Portfolio", icon: <Globe size={15} />, rel: "noopener noreferrer" },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface" aria-label="Site footer" itemScope itemType="https://schema.org/WPFooter">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <p className="mb-1 text-[18px] font-bold text-primary" itemProp="name">Hour Bit</p>
            <p className="mb-5 text-[12px] leading-[1.75] text-muted">
              Your free all-in-one productivity suite. Track work hours, test your brain, journal your days, measure typing speed, and manage expenses — all in one place.
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success px-3 py-1.5 text-[11px] text-success" style={{ background: "var(--success-soft)" }}>
              <span className="block h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
              Currently Free · No Payment Card
            </span>
          </div>

          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[2px] text-muted">Navigate</p>
            <ul className="flex flex-col gap-2.5" role="list">
              {FEATURE_LINKS.map(({ href, label }) => (
                <li key={href}><Link href={href} className="text-[13px] text-muted no-underline transition-colors hover:text-primary">{label}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[2px] text-muted">Tools</p>
            <ul className="flex flex-col gap-2.5" role="list">
              {TOOL_LINKS.map(({ href, label }) => (
                <li key={label}><Link href={href} className="text-[13px] text-muted no-underline transition-colors hover:text-primary">{label}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[2px] text-muted">Connect</p>
            <ul className="flex flex-col gap-2.5" role="list">
              {SOCIAL_LINKS.map(({ href, label, icon, rel }) => (
                <li key={label}>
                  <Link href={href} target={rel ? "_blank" : undefined} rel={rel} className="flex items-center gap-2 text-[13px] text-muted no-underline transition-colors hover:text-primary" aria-label={label}>
                    <span aria-hidden="true">{icon}</span>{label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 sm:flex-row sm:px-6 lg:px-8">
          <p className="text-[12px] text-muted">
            © {new Date().getFullYear()} Hour Bit · Built with{" "}
            <span className="text-danger-text" aria-hidden="true">♥</span> by{" "}
            <Link href="https://nitrajsinh-solanki.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-muted no-underline transition-colors hover:text-primary">
              Nitrajsinh (Nikul) Solanki
            </Link>
          </p>
          <p className="text-[11px] text-muted">Free to use · Account-based tools</p>
        </div>
      </div>
    </footer>
  );
}
