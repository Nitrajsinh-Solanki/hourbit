// app/components/Navbar.tsx
"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import Button from "./ui/Button";

const NAV_LINKS = [
  { href: "/#tools", label: "Tools" },
  { href: "/leave-time-calculator", label: "Free Calculator" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#faq", label: "FAQ" },
];

const outlineLink = "inline-flex items-center justify-center rounded-[10px] border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground no-underline transition-colors hover:border-primary hover:bg-soft";
const primaryLink = "inline-flex items-center justify-center rounded-[10px] border border-primary bg-primary px-5 py-2 text-sm font-semibold text-on-primary no-underline transition-colors hover:border-primary-hover hover:bg-primary-hover";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className="sticky top-0 z-50 border-b border-border transition-all duration-300"
      style={{
        background: scrolled
          ? "color-mix(in srgb, var(--surface) 96%, transparent)"
          : "color-mix(in srgb, var(--surface) 88%, transparent)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        boxShadow: scrolled ? "0 4px 32px color-mix(in srgb, var(--foreground) 8%, transparent)" : "none",
      }}
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[60px] items-center justify-between gap-3">
          <Link href="/" aria-label="Hour Bit — go to homepage" className="shrink-0 no-underline">
            <Logo />
          </Link>

          <div className="hidden items-center gap-1 md:flex" role="list">
            {NAV_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} role="listitem" className="rounded-lg px-4 py-2 text-sm font-medium text-muted no-underline transition-colors hover:bg-soft hover:text-foreground">
                {label}
              </Link>
            ))}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            <Link href="/auth/login" className={outlineLink} aria-label="Sign in to your Hour Bit account">Sign In</Link>
            <Link href="/auth/verify-account" className={outlineLink} aria-label="Verify your Hour Bit account">Verify Account</Link>
            <Link href="/auth/register" className={primaryLink} aria-label="Create free Hour Bit account">Get Started Free</Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="md"
              iconOnly
              className="h-10 w-10 rounded-xl"
              onClick={() => setMenuOpen((previous) => !previous)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </div>

      {menuOpen ? (
        <div className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted no-underline transition-colors hover:bg-soft hover:text-foreground" onClick={() => setMenuOpen(false)}>
                {label}
              </Link>
            ))}
            <div className="my-2 border-t border-border" />
            <Link href="/auth/login" className={outlineLink} onClick={() => setMenuOpen(false)}>Sign In</Link>
            <Link href="/auth/verify-account" className={outlineLink} onClick={() => setMenuOpen(false)}>Verify Account</Link>
            <Link href="/auth/register" className={primaryLink} onClick={() => setMenuOpen(false)}>Get Started Free</Link>
          </div>
        </div>
      ) : null}
    </nav>
  );
}
