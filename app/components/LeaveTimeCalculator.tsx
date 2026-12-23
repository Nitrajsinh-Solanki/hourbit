"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Alert } from "./ui/Alert";
import Button from "./ui/Button";
import Card from "./ui/Card";
import { Input } from "./ui/Input";

const DEFAULTS = { start: "09:30", breaks: "60", target: "8.5" };
function toMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}
type Calculation = { time: string; dayLabel: string; breakMinutes: number; productiveMinutes: number; totalMinutes: number; completed: boolean; crossesMidnight: boolean; };

export default function LeaveTimeCalculator() {
  const [start, setStart] = useState(DEFAULTS.start);
  const [breaks, setBreaks] = useState(DEFAULTS.breaks);
  const [target, setTarget] = useState(DEFAULTS.target);
  const [calculation, setCalculation] = useState<Calculation | null>(null);
  const [error, setError] = useState("");

  function reset() {
    setStart(DEFAULTS.start); setBreaks(DEFAULTS.breaks); setTarget(DEFAULTS.target);
    setCalculation(null); setError("");
  }
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setCalculation(null);
    const startMinutes = toMinutes(start);
    const breakMinutes = breaks.trim() === "" ? NaN : Number(breaks);
    const productiveHours = target.trim() === "" ? NaN : Number(target);
    if (startMinutes === null) { setError("Enter a valid clock-in time, such as 09:30."); return; }
    if (!Number.isFinite(breakMinutes) || breakMinutes < 0 || breakMinutes > 1440) { setError("Enter break time from 0 to 1,440 minutes."); return; }
    if (!Number.isFinite(productiveHours) || productiveHours <= 0 || productiveHours > 24) { setError("Enter a productive-hours target greater than 0 and no more than 24."); return; }
    const productiveMinutes = Math.round(productiveHours * 60);
    const totalMinutes = productiveMinutes + Math.round(breakMinutes);
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const finish = new Date(startOfDay.getTime());
    finish.setMinutes(startMinutes + totalMinutes);
    const nextDay = new Date(finish.getFullYear(), finish.getMonth(), finish.getDate());
    const dayDifference = Math.round((nextDay.getTime() - startOfDay.getTime()) / 86400000);
    setCalculation({
      time: finish.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
      dayLabel: dayDifference === 0 ? "Today" : dayDifference === 1 ? "Tomorrow" : dayDifference + " days later",
      breakMinutes: Math.round(breakMinutes), productiveMinutes, totalMinutes,
      completed: finish.getTime() <= Date.now(), crossesMidnight: dayDifference > 0,
    });
  }

  return (
    <div className="mx-auto my-8 w-full max-w-[720px] space-y-4">
      <Card>
        <div className="mb-5">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.1em] text-primary">Free online calculator</p>
          <h2 className="text-[22px] font-semibold leading-[30px]">When can I leave work?</h2>
          <p className="mt-1 text-[13px] leading-5 text-muted">Enter your start time, excluded breaks and your productive-hours target.</p>
        </div>
        <form onSubmit={calculate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Clock-in time" type="time" value={start} onChange={(event) => setStart(event.target.value)} required />
            <Input label="Break taken (minutes)" type="number" min="0" max="1440" step="5" inputMode="numeric" value={breaks} onChange={(event) => setBreaks(event.target.value)} required />
            <Input label="Required hours" type="number" min="0.25" max="24" step="0.25" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} required />
          </div>
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <div className="flex flex-wrap gap-2"><Button type="submit">Calculate leave time</Button><Button type="button" variant="outline" onClick={reset}>Reset</Button></div>
        </form>
      </Card>
      {calculation ? (
        <Card aria-live="polite" aria-atomic="true" className="space-y-4">
          <div className="rounded-[10px] bg-soft p-5 text-center">
            <p className="text-xs font-medium text-muted">You can leave at</p>
            <p className="mt-1 font-mono text-[44px] font-semibold leading-[52px] tracking-[-0.04em] text-soft-foreground tabular-nums sm:text-[56px] sm:leading-[64px]">{calculation.time}</p>
            <p className="mt-1 text-[13px] text-muted">{calculation.dayLabel}</p>
          </div>
          {calculation.completed ? <Alert variant="success">You&apos;ve completed your hours.</Alert> : calculation.crossesMidnight ? <Alert variant="warning">This shift finishes on the next day.</Alert> : null}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[10px] bg-soft p-3"><p className="text-xs text-muted">Productive hours</p><p className="mt-1 font-mono text-xl font-semibold tabular-nums">{Math.floor(calculation.productiveMinutes / 60)}h {calculation.productiveMinutes % 60}m</p></div>
            <div className="rounded-[10px] bg-soft p-3"><p className="text-xs text-muted">Break time</p><p className="mt-1 font-mono text-xl font-semibold tabular-nums">{Math.floor(calculation.breakMinutes / 60)}h {calculation.breakMinutes % 60}m</p></div>
            <div className="rounded-[10px] bg-soft p-3"><p className="text-xs text-muted">Time at work</p><p className="mt-1 font-mono text-xl font-semibold tabular-nums">{Math.floor(calculation.totalMinutes / 60)}h {calculation.totalMinutes % 60}m</p></div>
          </div>
          <div><div className="mb-2 flex justify-between text-xs text-muted"><span>Planned workday</span><span>100%</span></div><div className="h-2 overflow-hidden rounded-full bg-soft"><div className="h-full w-full rounded-full bg-success" /></div></div>
        </Card>
      ) : null}
      <Card className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div><p className="text-sm font-medium">Track this automatically</p><p className="mt-1 text-[13px] text-muted">Keep work sessions, breaks and attendance history together.</p></div>
        <Link href="/auth/register" className="inline-flex min-h-[38px] items-center justify-center rounded-[10px] border-[1.5px] border-border-strong bg-surface px-4 text-sm font-medium text-foreground no-underline hover:border-primary hover:bg-soft">Create free account</Link>
      </Card>
      <p className="text-xs leading-5 text-muted">This estimate assumes excluded break minutes are added on top of productive hours. Workplace rules for paid breaks, overtime and shifts may differ.</p>
    </div>
  );
}
