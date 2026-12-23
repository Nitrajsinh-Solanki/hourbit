"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import Button from "./ui/Button";

const NAV_LINKS = [
  { href: "/#tools", label: "Tools" },
  { href: "/leave-time-calculator", label: "Leave calculator" },
  { href: "/#faq", label: "FAQ" },
];
const outlineLink = "inline-flex min-h-[38px] items-center justify-center rounded-[10px] border-[1.5px] border-border-strong bg-surface px-4 text-sm font-medium text-foreground no-underline transition-colors duration-[120ms] hover:border-primary hover:bg-soft";
const primaryLink = "inline-flex min-h-[38px] items-center justify-center rounded-[10px] border-[1.5px] border-primary bg-primary px-4 text-sm font-medium text-on-primary no-underline transition-colors duration-[120ms] hover:border-primary-hover hover:bg-primary-hover";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface">
      <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Hour Bit home" className="shrink-0 no-underline"><Logo /></Link>
        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="rounded-[10px] px-3 py-2 text-sm font-medium text-muted no-underline transition-colors duration-[120ms] hover:bg-soft hover:text-foreground">{label}</Link>
          ))}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          <Link href="/auth/login" className={outlineLink}>Log in</Link>
          <Link href="/auth/register" className={primaryLink}>Get started</Link>
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Button type="button" variant="outline" iconOnly onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="hourbit-mobile-menu">
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </Button>
        </div>
      </nav>
      {menuOpen ? (
        <div id="hourbit-mobile-menu" className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-1">
            {NAV_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} onClick={() => setMenuOpen(false)} className="rounded-[10px] px-3 py-3 text-sm font-medium text-muted no-underline hover:bg-soft hover:text-foreground">{label}</Link>
            ))}
            <div className="my-2 border-t border-border" />
            <Link href="/auth/login" onClick={() => setMenuOpen(false)} className={outlineLink}>Log in</Link>
            <Link href="/auth/register" onClick={() => setMenuOpen(false)} className={primaryLink}>Get started</Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
