"use client";

import { useCallback, useSyncExternalStore } from "react";
import { Moon, Sun, SunMoon } from "lucide-react";
import Button from "./ui/Button";

type ThemeSnapshot = boolean | null;

const listeners = new Set<() => void>();

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => listeners.delete(onStoreChange);
}

function getSnapshot(): ThemeSnapshot {
  return document.documentElement.classList.contains("dark");
}

function getServerSnapshot(): ThemeSnapshot {
  return null;
}

function notifyThemeSubscribers() {
  for (const listener of listeners) listener();
}

export function useHourbitTheme() {
  const dark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem("hourbit-theme", nextDark ? "dark" : "light");
    } catch {
      // The current page theme still changes when storage is unavailable.
    }
    notifyThemeSubscribers();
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
