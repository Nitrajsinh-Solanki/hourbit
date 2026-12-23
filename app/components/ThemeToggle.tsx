"use client";

import { useCallback, useEffect, useState } from "react";
import { Moon, Sun, SunMoon } from "lucide-react";
import Button from "./ui/Button";

export function useHourbitTheme() {
  const [dark, setDark] = useState<boolean | null>(null);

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
    <Button
      type="button"
      variant="outline"
      size="md"
      iconOnly
      onClick={toggle}
      aria-label="Toggle theme"
      aria-pressed={dark === true}
      title={dark === null ? "Toggle theme" : dark ? "Switch to Light mode" : "Switch to Dark mode"}
      className="h-10 w-10 rounded-xl"
    >
      {dark === null ? <SunMoon size={17} aria-hidden="true" /> : dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </Button>
  );
}
