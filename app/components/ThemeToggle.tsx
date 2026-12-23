"use client";

import { useCallback, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function useHourbitTheme() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem("hourbit-theme", nextDark ? "dark" : "light");
    } catch {
      // The current page theme still changes when storage is unavailable.
    }
    setDark(nextDark);
  }, []);

  return { dark, toggle };
}

export default function ThemeToggle() {
  const { dark, toggle } = useHourbitTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      aria-pressed={dark}
      title={dark ? "Switch to Light mode" : "Switch to Dark mode"}
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-strong bg-surface text-foreground transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  );
}
