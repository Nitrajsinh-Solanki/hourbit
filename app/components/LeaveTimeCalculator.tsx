"use client";

import { useMemo, useState } from "react";

const DEFAULTS = { start: "09:30", breaks: "60", target: "8.5" };

function toMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function formatTime(totalMinutes: number) {
  const dayOffset = Math.floor(totalMinutes / 1440);
  const inDay = ((totalMinutes % 1440) + 1440) % 1440;
  const hour = Math.floor(inDay / 60);
  const minute = inDay % 60;
  const hour12 = hour % 12 || 12;
  const suffix = hour >= 12 ? "PM" : "AM";
  const dayLabel = dayOffset === 0 ? "same day" : dayOffset === 1 ? "next day" : `${dayOffset} days later`;
  return { time: `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`, dayLabel };
}

export default function LeaveTimeCalculator() {
  const [start, setStart] = useState(DEFAULTS.start);
  const [breaks, setBreaks] = useState(DEFAULTS.breaks);
  const [target, setTarget] = useState(DEFAULTS.target);

  const result = useMemo(() => {
    const startMinutes = toMinutes(start);
    const breakMinutes = breaks.trim() === "" ? NaN : Number(breaks);
    const productiveHours = target.trim() === "" ? NaN : Number(target);
    if (startMinutes === null) return { error: "Enter a valid clock-in time.", time: null };
    if (!Number.isFinite(breakMinutes) || breakMinutes < 0 || breakMinutes > 1440) {
      return { error: "Break time must be between 0 and 1,440 minutes.", time: null };
    }
    if (!Number.isFinite(productiveHours) || productiveHours <= 0 || productiveHours > 24) {
      return { error: "Productive hours must be more than 0 and no more than 24.", time: null };
    }
    const totalMinutes = startMinutes + Math.round(breakMinutes) + Math.round(productiveHours * 60);
    return { error: null, time: formatTime(totalMinutes) };
  }, [start, breaks, target]);

  const reset = () => {
    setStart(DEFAULTS.start);
    setBreaks(DEFAULTS.breaks);
    setTarget(DEFAULTS.target);
  };

  return (
    <section aria-labelledby="calculator-title" className="my-10 rounded-3xl border border-border bg-surface p-5 shadow-lg sm:p-8">
      <div className="mb-6">
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-primary">Instant calculation</p>
        <h2 id="calculator-title" className="text-2xl font-bold text-foreground">When can I leave work?</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Enter your start time, total breaks and the productive hours you need to complete.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-2 text-sm text-foreground">
          Clock-in time
          <input type="time" value={start} onChange={(event) => setStart(event.target.value)} className="min-h-12 rounded-xl border border-border-strong bg-background px-3 text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring" />
        </label>
        <label className="flex flex-col gap-2 text-sm text-foreground">
          Total breaks (minutes)
          <input type="number" min="0" max="1440" step="5" inputMode="numeric" value={breaks} onChange={(event) => setBreaks(event.target.value)} className="min-h-12 rounded-xl border border-border-strong bg-background px-3 text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring" />
        </label>
        <label className="flex flex-col gap-2 text-sm text-foreground">
          Productive-hours target
          <input type="number" min="0.25" max="24" step="0.25" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} className="min-h-12 rounded-xl border border-border-strong bg-background px-3 text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring" />
        </label>
      </div>
      <div className="mt-6 rounded-2xl border border-border bg-surface p-5" aria-live="polite" aria-atomic="true">
        {result.error ? <p className="text-sm text-warning-text">{result.error}</p> : result.time ? (
          <>
            <p className="text-sm text-muted">Your estimated finish time</p>
            <p className="mt-1 text-4xl font-bold tracking-tight text-success sm:text-5xl">{result.time.time}</p>
            <p className="mt-2 text-sm text-muted">{result.time.dayLabel} · based on the values above</p>
          </>
        ) : null}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-xs leading-5 text-muted">Assumes break minutes are outside your productive-hours target. Your employer&apos;s paid-break, overtime and shift policies may differ.</p>
        <button type="button" onClick={reset} className="rounded-lg border border-border-strong px-4 py-2 text-sm text-foreground transition hover:border-primary hover:text-foreground">Reset</button>
      </div>
    </section>
  );
}
