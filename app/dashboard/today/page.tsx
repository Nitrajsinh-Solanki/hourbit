// app/dashboard/today/page.tsx
"use client";

import {
  useEffect, useMemo, useState, useCallback, useRef,
} from "react";
import toast from "react-hot-toast";
import {
  Clock, LogIn, LogOut, Coffee, Zap, Timer,
  Plus, Save, RefreshCw, CalendarDays,
  ChevronLeft, UtensilsCrossed, X, CheckCircle2,
  Palmtree, Building2, TrendingUp, Settings2,
} from "lucide-react";
import Link from "next/link";
import { useDiaryReminder } from "@/app/hooks/useDiaryReminder";
import Button from "@/app/components/ui/Button";
import { ConfirmDialog, Dialog } from "@/app/components/ui/Dialog";

// ─────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────
const STORAGE_KEY        = "hourbit_today_draft";
const DEFAULT_WORK_HOURS = 8.5;

// ─────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────
interface BreakEntry {
  id:      string;
  label:   string;
  minutes: number;
  type:    "tea" | "lunch" | "custom";
}

interface SavedSnapshot {
  entryTime:                 string;
  exitTime:                  string;
  notes:                     string;
  breaksKey:                 string;
  requiredWorkHours:         number;
  includeWeeklyOvertime:     boolean;
  weeklyOvertimeUsedMinutes: number;
}

interface DraftState {
  entryTime:         string;
  entryAmpm:         "AM" | "PM";
  exitTime:          string;
  exitAmpm:          "AM" | "PM";
  breaks:            BreakEntry[];
  notes:             string;
  requiredWorkHours: number;
  savedAt:           string;
}

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────
const pad2 = (n: number) => String(n).padStart(2, "0");
const uid  = () => Math.random().toString(36).slice(2, 9);

function breaksToKey(breaks: BreakEntry[]): string {
  return breaks.map(b => `${b.type}:${b.minutes}:${b.label}`).join("|");
}

const EMPTY_SNAPSHOT: SavedSnapshot = {
  entryTime: "", exitTime: "", notes: "", breaksKey: "",
  requiredWorkHours: DEFAULT_WORK_HOURS,
  includeWeeklyOvertime: false,
  weeklyOvertimeUsedMinutes: 0,
};

function fmtDuration(mins: number): string {
  if (mins <= 0) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function fmtSecs(totalSecs: number): string {
  if (totalSecs <= 0) return "00:00:00";
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

function to12h(hhmm: string): string {
  if (!hhmm) return "—";
  const [h, m] = hhmm.split(":").map(Number);
  const ap = h >= 12 ? "PM" : "AM";
  return `${pad2(h % 12 || 12)}:${pad2(m)} ${ap}`;
}

// THE FIX: use UTC getters — the API stores times as UTC so "08:40" UTC = what user typed
function isoToHHMM(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

function nowHHMM(): string {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function todayLabel(): string {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "2-digit", month: "long", year: "numeric",
  });
}

function todayDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addMinsToTime(hhmm: string, mins: number): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const total = h * 60 + m + mins;
  return `${pad2(Math.floor(total / 60) % 24)}:${pad2(total % 60)}`;
}

function toMins(hhmm: string): number {
  if (!hhmm) return -1; // -1 = not set
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function to24h(h12: number, minute: number, ampm: "AM" | "PM"): string {
  let h24 = h12 % 12;
  if (ampm === "PM") h24 += 12;
  return `${pad2(h24)}:${pad2(minute)}`;
}

function fmtHoursLabel(h: number): string {
  const hrs  = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

// ─────────────────────────────────────────────────────────────────
// DRAFT PERSISTENCE  (sessionStorage, keyed to today's date)
// ─────────────────────────────────────────────────────────────────
function loadDraft(): DraftState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const draft: DraftState = JSON.parse(raw);
    if (draft.savedAt !== todayDateStr()) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return draft;
  } catch { return null; }
}

function saveDraft(state: Omit<DraftState, "savedAt">) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, savedAt: todayDateStr() }));
  } catch { /* ignore */ }
}

function clearDraft() {
  try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

// ─────────────────────────────────────────────────────────────────
// THEME STYLE INJECTION
// ─────────────────────────────────────────────────────────────────
const themeStyles = `
  :root {
    --bg: var(--background); --surface2: var(--soft);
    --border2: var(--border-strong); --text: var(--foreground);
    --text2: var(--foreground); --text3: var(--muted); --text4: var(--muted);
    --accent: var(--primary); --accent2: var(--soft-foreground);
    --green: var(--success); --amber: var(--warning-text); --danger: var(--danger-text);
  }
`;

function ThemeStyleInjector() {
  useEffect(() => {
    if (document.getElementById("hourbit-theme-vars")) return;
    const style = document.createElement("style");
    style.id = "hourbit-theme-vars";
    style.textContent = themeStyles;
    document.head.appendChild(style);
    return () => { document.getElementById("hourbit-theme-vars")?.remove(); };
  }, []);
  return null;
}

// ─────────────────────────────────────────────────────────────────
// CLOCK PICKER
// ─────────────────────────────────────────────────────────────────
type ClockMode = "hour" | "minute";

function ClockPicker({
  value, defaultAmpm, onChange, onClose,
}: {
  value: string; defaultAmpm: "AM" | "PM";
  onChange: (val: string, ampm: "AM" | "PM") => void;
  onClose: () => void;
}) {
  const parsed    = value ? value.split(":").map(Number) : [defaultAmpm === "AM" ? 9 : 18, 0];
  const initAmpm: "AM" | "PM" = value ? (parsed[0] >= 12 ? "PM" : "AM") : defaultAmpm;

  const [hour,   setHour]   = useState(parsed[0]);
  const [minute, setMinute] = useState(parsed[1]);
  const [mode,   setMode]   = useState<ClockMode>("hour");
  const [ampm,   setAmpm]   = useState<"AM" | "PM">(initAmpm);
  const clockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (clockRef.current && !clockRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [onClose]);

  const display12h = hour % 12 === 0 ? 12 : hour % 12;

  function confirmTime() {
    onChange(to24h(display12h, minute, ampm), ampm);
    onClose();
  }

  function pickHour(h12: number) {
    let h24 = h12 % 12;
    if (ampm === "PM") h24 += 12;
    setHour(h24);
    setMode("minute");
  }

  function pickMinute(m: number) {
    setMinute(m);
    onChange(to24h(display12h, m, ampm), ampm);
    onClose();
  }

  function toggleAmPm(ap: "AM" | "PM") {
    setAmpm(ap);
    if (ap === "AM" && hour >= 12) setHour(h => h - 12);
    if (ap === "PM" && hour < 12)  setHour(h => h + 12);
  }

  function clockPos(i: number, r = 38) {
    const angle = ((i / 12) * 360 - 90) * (Math.PI / 180);
    return { left: `${50 + r * Math.cos(angle)}%`, top: `${50 + r * Math.sin(angle)}%` };
  }

  const hours   = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const minutes = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
  const handAngle = mode === "hour"
    ? ((display12h % 12) / 12) * 360 - 90
    : (minute / 60) * 360 - 90;

  return (
    <Dialog
      open={true}
      title={mode === "hour" ? "Select hour" : "Select minute"}
      onClose={onClose}
      className="!p-0 w-[340px] max-w-[calc(100%-2rem)]"
    >
      <div ref={clockRef} className="relative p-6">
        <div className="flex items-center justify-center gap-3 mb-5">
          <div className="flex items-center rounded-2xl px-4 py-2 gap-1.5"
            style={{ background: "var(--background)", border: "1px solid var(--border-strong)" }}>
            <button onClick={() => setMode("hour")}
              className="font-syne font-bold text-[28px] bg-transparent border-none cursor-pointer p-0"
              style={{ color: mode === "hour" ? "var(--primary)" : "var(--foreground)" }}>
              {pad2(display12h)}
            </button>
            <span className="font-syne font-bold text-[28px]" style={{ color: "var(--muted)" }}>:</span>
            <button onClick={() => setMode("minute")}
              className="font-syne font-bold text-[28px] bg-transparent border-none cursor-pointer p-0"
              style={{ color: mode === "minute" ? "var(--primary)" : "var(--foreground)" }}>
              {pad2(minute)}
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {(["AM", "PM"] as const).map(ap => (
              <button key={ap} onClick={() => toggleAmPm(ap)}
                className="font-mono text-[12px] font-medium px-3 py-1 rounded-lg cursor-pointer border-none transition-all"
                style={ampm === ap
                  ? { background: "var(--primary)", color: "var(--on-primary)" }
                  : { background: "transparent", border: "1px solid var(--border-strong)", color: "var(--muted)" }}>
                {ap}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mx-auto mb-5" style={{ width: "200px", height: "200px" }}>
          <div className="absolute inset-0 rounded-full"
            style={{ background: "var(--background)", border: "2px solid var(--border-strong)" }} />
          <div className="absolute rounded-full"
            style={{
              width: "2px", height: "38%", left: "calc(50% - 1px)", top: "12%",
              transformOrigin: "bottom center",
              transform: `rotate(${handAngle + 90}deg)`,
              transition: "transform 0.2s ease",
              background: "color-mix(in srgb, var(--primary) 55%, transparent)",
            }} />
          <div className="absolute w-3 h-3 rounded-full"
            style={{ top: "calc(50% - 6px)", left: "calc(50% - 6px)", background: "var(--primary)" }} />

          {(mode === "hour" ? hours : minutes).map((num, i) => {
            const pos = clockPos(i);
            const isSelected = mode === "hour" ? display12h === num : minute === num;
            return (
              <button key={num}
                onClick={() => mode === "hour" ? pickHour(num) : pickMinute(num)}
                className="absolute w-9 h-9 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center font-mono text-[12px] font-medium transition-all cursor-pointer border-none"
                style={{
                  left: pos.left, top: pos.top,
                  background: isSelected ? "var(--primary)" : "transparent",
                  color:      isSelected ? "var(--on-primary)" : "var(--foreground)",
                  boxShadow:  isSelected ? "0 0 12px color-mix(in srgb, var(--primary) 50%, transparent)" : "none",
                }}>
                {mode === "minute" ? pad2(num) : num}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {mode === "minute" && (
            <button onClick={() => setMode("hour")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-mono text-[12px] cursor-pointer"
              style={{ background: "var(--background)", border: "1px solid var(--border-strong)", color: "var(--foreground)" }}>
              <ChevronLeft size={13} /> Hours
            </button>
          )}
          <button onClick={confirmTime}
            className="flex-1 py-2.5 rounded-xl font-mono font-medium text-[13px] text-on-primary cursor-pointer border-none"
            style={{ background: "var(--primary)", boxShadow: "0 0 18px color-mix(in srgb, var(--primary) 35%, transparent)" }}>
            Confirm {to12h(to24h(display12h, minute, ampm))}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────────
// TIME BUTTON
// ─────────────────────────────────────────────────────────────────
function TimeButton({
  label, icon: Icon, value, accentColor, onClick, onClear,
}: {
  label: string; icon: React.ElementType; value: string;
  accentColor: string; onClick: () => void; onClear: () => void;
}) {
  return (
    <div className="relative w-full">
      <button onClick={onClick}
        className="w-full group flex flex-col gap-3 rounded-2xl p-5 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
        style={{ background: "var(--soft)", border: "1px solid var(--border)" }}
        onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-strong)")}
        onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}>

        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            {label}
          </span>
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: `${accentColor}20` }}>
            <Icon size={15} style={{ color: accentColor }} />
          </div>
        </div>

        {value ? (
          <div>
            <p className="font-syne font-extrabold text-[30px] leading-none tracking-tight"
              style={{ color: "var(--foreground)" }}>
              {to12h(value).split(" ")[0]}
            </p>
            <p className="font-mono text-[12px] mt-1 font-semibold" style={{ color: accentColor }}>
              {to12h(value).split(" ")[1]}
            </p>
          </div>
        ) : (
          <div>
            
            
          </div>
        )}

        <div className="h-px w-full opacity-0 group-hover:opacity-100 transition-opacity rounded-full"
          style={{ background: `linear-gradient(to right, transparent, ${accentColor}60, transparent)` }} />
      </button>

      {value && (
        <button
          onClick={e => { e.stopPropagation(); onClear(); }}
          className="absolute flex items-center gap-1 px-2 py-1 rounded-lg border-none cursor-pointer transition-all"
          style={{
            bottom: "10px", right: "10px",
            background: "color-mix(in srgb, var(--danger-text) 13%, transparent)", color: "var(--danger-text)",
            fontSize: "10px", fontFamily: "monospace",
          }}
          onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--danger-text) 28%, transparent)")}
          onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--danger-text) 13%, transparent)")}>
          <X size={10} /> Clear
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// REQUIRED HOURS EDITOR  — per-day override, today only
// ─────────────────────────────────────────────────────────────────
function RequiredHoursEditor({
  value, defaultValue, hasOverride, onChange, onClear,
}: {
  value:        number;
  defaultValue: number;
  hasOverride:  boolean;
  onChange:     (h: number) => void;
  onClear:      () => void;
}) {
  const [editing,  setEditing]  = useState(false);
  const [inputVal, setInputVal] = useState(String(value));

  const presets = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

  function commit(raw: string) {
    const parsed = parseFloat(raw);
    if (!isNaN(parsed) && parsed > 0 && parsed <= 24) {
      onChange(Math.round(parsed * 2) / 2);
      setEditing(false);
    }
  }

  return (
    <div className="rounded-2xl p-5 space-y-3"
      style={{
        background: "var(--surface)",
        border: `1px solid ${hasOverride ? "color-mix(in srgb, var(--primary) 45%, transparent)" : "var(--border)"}`,
      }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings2 size={13} style={{ color: hasOverride ? "var(--primary)" : "var(--muted)" }} />
          <span className="font-mono text-[11px] uppercase tracking-widest"
            style={{ color: hasOverride ? "var(--primary)" : "var(--muted)" }}>
            Required Hours Today
          </span>
          {hasOverride && (
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md"
              style={{
                background: "color-mix(in srgb, var(--primary) 15%, transparent)",
                color: "var(--primary)",
                border: "1px solid color-mix(in srgb, var(--primary) 30%, transparent)",
              }}>
              Custom
            </span>
          )}
        </div>

        {hasOverride && (
          <button onClick={onClear}
            className="font-mono text-[11px] flex items-center gap-1 px-2 py-1 rounded-lg border-none cursor-pointer"
            style={{ background: "color-mix(in srgb, var(--danger-text) 12%, transparent)", color: "var(--danger-text)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--danger-text) 25%, transparent)")}
            onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--danger-text) 12%, transparent)")}>
            <X size={10} /> Reset to {fmtHoursLabel(defaultValue)}
          </button>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {presets.map(p => (
              <button key={p} onClick={() => { onChange(p); setEditing(false); }}
                className="px-2.5 py-1 rounded-lg font-mono text-[11px] cursor-pointer border-none transition-all"
                style={Math.abs(value - p) < 0.01
                  ? { background: "var(--primary)", color: "var(--on-primary)" }
                  : { background: "var(--soft)", border: "1px solid var(--border-strong)", color: "var(--foreground)" }}>
                {fmtHoursLabel(p)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number" step="0.5" min="0.5" max="24"
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") commit(inputVal);
                if (e.key === "Escape") setEditing(false);
              }}
              className="w-24 rounded-xl px-3 py-2 font-mono text-[13px] focus:outline-none text-center"
              style={{ background: "var(--background)", border: "1px solid var(--primary)", color: "var(--foreground)" }}
              autoFocus
            />
            <span className="font-mono text-[12px]" style={{ color: "var(--muted)" }}>hours</span>
            <button onClick={() => commit(inputVal)}
              className="px-4 py-2 rounded-xl text-on-primary font-mono text-[12px] font-medium cursor-pointer border-none"
              style={{ background: "var(--primary)" }}>
              Set
            </button>
            <button onClick={() => setEditing(false)}
              className="bg-transparent border-none cursor-pointer p-0" style={{ color: "var(--muted)" }}>
              <X size={14} />
            </button>
          </div>
          <p className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>
            Only changes today. Your profile default stays {fmtHoursLabel(defaultValue)}.
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div>
            <p className="font-syne font-extrabold text-[32px] leading-none" style={{ color: "var(--foreground)" }}>
              {fmtHoursLabel(value)}
            </p>
            {!hasOverride && (
              <p className="font-mono text-[11px] mt-1" style={{ color: "var(--muted)" }}>
                From your profile default
              </p>
            )}
            {hasOverride && (
              <p className="font-mono text-[11px] mt-1" style={{ color: "var(--primary)" }}>
                Today only · Default is {fmtHoursLabel(defaultValue)}
              </p>
            )}
          </div>
          <button onClick={() => { setInputVal(String(value)); setEditing(true); }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl font-mono text-[12px] cursor-pointer border-none transition-all"
            style={{
              background: "color-mix(in srgb, var(--primary) 12%, transparent)",
              color: "var(--primary)",
              border: "1px solid color-mix(in srgb, var(--primary) 25%, transparent)",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 22%, transparent)")}
            onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 12%, transparent)")}>
            <Settings2 size={12} /> Change
          </button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// LIVE TIMER  — ticks every second, subtracts break time
// ─────────────────────────────────────────────────────────────────
function LiveTimer({
  entryHHMM, breakMinutes, requiredHours,
}: {
  entryHHMM: string; breakMinutes: number; requiredHours: number;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    function tick() {
      if (!entryHHMM) { setElapsed(0); return; }
      const [h, m] = entryHHMM.split(":").map(Number);
      const now    = new Date();
      const entryMs = new Date(
        now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0
      ).getTime();
      const diffSecs = Math.max(0, Math.floor((Date.now() - entryMs) / 1000));
      setElapsed(Math.max(0, diffSecs - breakMinutes * 60));
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [entryHHMM, breakMinutes]);

  const targetSecs = requiredHours * 3600;
  const pct        = Math.min(100, (elapsed / targetSecs) * 100);
  const remainSecs = Math.max(0, targetSecs - elapsed);
  const rawColor   = pct >= 100 ? "var(--success)" : pct >= 70 ? "var(--primary)" : pct >= 40 ? "var(--primary)" : "var(--warning-text)";

  return (
    <div className="rounded-2xl p-5 space-y-3"
      style={{ background: "var(--soft)", border: "1px solid var(--border-strong)" }}>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: "var(--success)" }} />
        <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: "var(--muted)" }}>
          Live productive time
        </span>
      </div>

      <p className="font-syne font-extrabold text-[36px] tracking-tight leading-none" style={{ color: rawColor }}>
        {fmtSecs(elapsed)}
      </p>

      <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border-strong)" }}>
        <div className="h-full rounded-full transition-all duration-1000"
          style={{ width: `${pct}%`, background: rawColor }} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>
          {Math.round(pct)}% of {fmtHoursLabel(requiredHours)} target
        </p>
        {pct < 100 ? (
          <div
            className="flex flex-col items-start rounded-xl px-4 py-3 sm:items-end"
            style={{ background: "color-mix(in srgb, var(--warning-text) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 32%, transparent)" }}
            aria-label={`${fmtSecs(remainSecs)} remaining to reach your work-hours target`}
          >
            <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: "var(--warning-text)" }}>
              Time left
            </span>
            <span className="mt-1 font-syne font-extrabold text-[24px] leading-none tabular-nums" style={{ color: "var(--warning-text)" }}>
              {fmtSecs(remainSecs)}
            </span>
          </div>
        ) : (
          <p className="font-mono text-[11px] font-semibold" style={{ color: "var(--success)" }}>
            Target reached ✓
          </p>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// BREAK CHIP
// ─────────────────────────────────────────────────────────────────
function BreakChip({ br, onRemove }: { br: BreakEntry; onRemove: () => void }) {
  const colors = {
    tea:    { bg: "color-mix(in srgb, var(--warning-text) 9%, transparent)", border: "color-mix(in srgb, var(--warning-text) 31%, transparent)", text: "var(--warning-text)" },
    lunch:  { bg: "color-mix(in srgb, var(--success) 9%, transparent)", border: "color-mix(in srgb, var(--success) 31%, transparent)", text: "var(--success)" },
    custom: { bg: "color-mix(in srgb, var(--primary) 9%, transparent)", border: "color-mix(in srgb, var(--primary) 31%, transparent)", text: "var(--primary)" },
  };
  const c = colors[br.type];
  return (
    <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl"
      style={{ background: c.bg, border: `1px solid ${c.border}` }}>
      <span className="font-mono text-[13px] font-semibold" style={{ color: c.text }}>{br.label}</span>
      <span className="font-mono text-[12px]" style={{ color: "var(--muted)" }}>·</span>
      <span className="font-mono text-[12px] font-medium" style={{ color: "var(--foreground)" }}>{br.minutes}m</span>
      <button onClick={onRemove}
        className="ml-1 bg-transparent border-none cursor-pointer p-0"
        style={{ color: "var(--muted)" }}
        onMouseEnter={e => (e.currentTarget.style.color = "var(--danger)")}
        onMouseLeave={e => (e.currentTarget.style.color = "var(--muted)")}>
        <X size={13} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// CARD HELPERS
// ─────────────────────────────────────────────────────────────────
function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl p-5 ${className}`}
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
      {children}
    </div>
  );
}

function CardHeader({ icon: Icon, iconColor, title, right }: {
  icon: React.ElementType; iconColor: string; title: string; right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 pb-3 mb-4" style={{ borderBottom: "1px solid var(--border)" }}>
      <Icon size={14} style={{ color: iconColor }} />
      <h2 className="font-syne font-semibold text-[14px]" style={{ color: "var(--foreground)" }}>{title}</h2>
      {right && <div className="ml-auto">{right}</div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// HOLIDAY BANNER
// ─────────────────────────────────────────────────────────────────
function HolidayBanner({ notes }: { notes: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-16 rounded-2xl"
      style={{ background: "var(--surface)", border: "1px solid color-mix(in srgb, var(--warning-text) 35%, transparent)" }}>
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
        style={{ background: "color-mix(in srgb, var(--warning-text) 15%, transparent)" }}>
        <Palmtree size={28} style={{ color: "var(--warning-text)" }} />
      </div>
      <div className="text-center space-y-2 px-6">
        <h2 className="font-syne font-bold text-[20px]" style={{ color: "var(--warning-text)" }}>
          Today is a Holiday 🌴
        </h2>
        {notes && <p className="font-mono text-[13px]" style={{ color: "var(--foreground)" }}>{notes}</p>}
        <p className="font-mono text-[12px]" style={{ color: "var(--muted)" }}>
          Work logging is disabled for holidays.<br />
          This day is excluded from all weekly &amp; monthly averages.
        </p>
      </div>
      <Link href="/dashboard/holiday"
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-mono text-[13px] font-medium no-underline"
        style={{
          background: "color-mix(in srgb, var(--warning-text) 12%, transparent)",
          border: "1px solid color-mix(in srgb, var(--warning-text) 35%, transparent)",
          color: "var(--warning-text)",
        }}>
        <Palmtree size={14} /> Manage Holidays
      </Link>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// MAIN PAGE COMPONENT
// ─────────────────────────────────────────────────────────────────
export default function TodayTrackPage() {

  // ── Core state ───────────────────────────────────────────────
  const [entryTime,    setEntryTimeRaw]  = useState("");
  const [entryAmpm,    setEntryAmpm]     = useState<"AM" | "PM">("AM");
  const [exitTime,     setExitTimeRaw]   = useState("");
  const [exitAmpm,     setExitAmpm]      = useState<"AM" | "PM">("PM");
  const [breaks,       setBreaks]        = useState<BreakEntry[]>([]);
  const [notes,        setNotes]         = useState("");
  const [saving,       setSaving]        = useState(false);
  const [showClockOutConfirm, setShowClockOutConfirm] = useState(false);
  const [loading,      setLoading]       = useState(true);
  const [activePicker, setActivePicker]  = useState<"entry" | "exit" | null>(null);

  // Per-day required hours
  const [requiredWorkHours,         setRequiredWorkHours]         = useState<number>(DEFAULT_WORK_HOURS);
  const [requiredWorkHoursOverride, setRequiredWorkHoursOverride] = useState<number | null>(null);
  const [userDefaultHours,          setUserDefaultHours]          = useState<number>(DEFAULT_WORK_HOURS);
  const [includeWeeklyOvertime,     setIncludeWeeklyOvertime]     = useState(false);
  const [weeklyOvertimeEarnedMinutes, setWeeklyOvertimeEarnedMinutes] = useState(0);
  const [weeklyOvertimeUsedBeforeTodayMinutes, setWeeklyOvertimeUsedBeforeTodayMinutes] = useState(0);
  const [weeklyOvertimeUsedMinutes, setWeeklyOvertimeUsedMinutes] = useState(0);

  const weeklyOvertimeAvailableMinutes = Math.max(
    0, weeklyOvertimeEarnedMinutes - weeklyOvertimeUsedBeforeTodayMinutes
  );
  const weeklyOvertimeAppliedMinutes = includeWeeklyOvertime
    ? Math.min(weeklyOvertimeUsedMinutes, Math.round(requiredWorkHours * 60))
    : 0;

  function toggleWeeklyOvertime(enabled: boolean) {
    setIncludeWeeklyOvertime(enabled);
    setWeeklyOvertimeUsedMinutes(
      enabled ? Math.min(weeklyOvertimeAvailableMinutes, Math.round(requiredWorkHours * 60)) : 0
    );
  }

  // Custom break UI
  const [showCustom,  setShowCustom]  = useState(false);
  const [customMins,  setCustomMins]  = useState<string>("10");
  const [customLabel, setCustomLabel] = useState("");

  // Holiday
  const [isHoliday,    setIsHoliday]    = useState(false);
  const [holidayNotes, setHolidayNotes] = useState("");

  // Dirty tracking
  const [savedSnapshot, setSavedSnapshot] = useState<SavedSnapshot>({ ...EMPTY_SNAPSHOT });
  const [everSaved,     setEverSaved]     = useState(false);
  const { triggerDiaryReminder } = useDiaryReminder();

  // Live now-minutes — ticks every minute so stats update when no exit set
  const [nowMins, setNowMins] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });
  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date();
      setNowMins(d.getHours() * 60 + d.getMinutes());
    }, 30000); // every 30s is fine for display
    return () => clearInterval(id);
  }, []);

  // ── Draft ref (synced on every state change) ──────────────────
  const draftRef = useRef<Omit<DraftState, "savedAt">>({
    entryTime: "", entryAmpm: "AM", exitTime: "", exitAmpm: "PM",
    breaks: [], notes: "", requiredWorkHours: DEFAULT_WORK_HOURS,
  });

  // ── Draft-aware setters ───────────────────────────────────────
  function setEntryTime(v: string) {
    setEntryTimeRaw(v);
    draftRef.current.entryTime = v;
    saveDraft(draftRef.current);
  }
  function setExitTime(v: string) {
    setExitTimeRaw(v);
    draftRef.current.exitTime = v;
    saveDraft(draftRef.current);
  }
  function setEntryAmpmAndSave(ap: "AM" | "PM") {
    setEntryAmpm(ap);
    draftRef.current.entryAmpm = ap;
    saveDraft(draftRef.current);
  }
  function setExitAmpmAndSave(ap: "AM" | "PM") {
    setExitAmpm(ap);
    draftRef.current.exitAmpm = ap;
    saveDraft(draftRef.current);
  }
  function setBreaksAndSave(b: BreakEntry[] | ((p: BreakEntry[]) => BreakEntry[])) {
    setBreaks(prev => {
      const next = typeof b === "function" ? b(prev) : b;
      draftRef.current.breaks = next;
      saveDraft(draftRef.current);
      return next;
    });
  }
  function setNotesAndSave(v: string) {
    setNotes(v);
    draftRef.current.notes = v;
    saveDraft(draftRef.current);
  }
  function setRequiredHoursAndSave(h: number) {
    setRequiredWorkHours(h);
    setRequiredWorkHoursOverride(h);
    draftRef.current.requiredWorkHours = h;
    saveDraft(draftRef.current);
  }
  function clearRequiredHoursOverride() {
    setRequiredWorkHours(userDefaultHours);
    setRequiredWorkHoursOverride(null);
    draftRef.current.requiredWorkHours = userDefaultHours;
    saveDraft(draftRef.current);
  }

  // ── Dirty flag ───────────────────────────────────────────────
  const isDirty = useMemo(() => {
    if (!everSaved) {
      return !!(entryTime || exitTime || breaks.length || notes.trim() ||
        Math.abs(requiredWorkHours - userDefaultHours) > 0.01 ||
      includeWeeklyOvertime || weeklyOvertimeUsedMinutes > 0);
    }
    return (
      entryTime           !== savedSnapshot.entryTime          ||
      exitTime            !== savedSnapshot.exitTime           ||
      notes.trim()        !== savedSnapshot.notes              ||
      breaksToKey(breaks) !== savedSnapshot.breaksKey          ||
      Math.abs(requiredWorkHours - savedSnapshot.requiredWorkHours) > 0.01 ||
      includeWeeklyOvertime !== savedSnapshot.includeWeeklyOvertime ||
      weeklyOvertimeUsedMinutes !== savedSnapshot.weeklyOvertimeUsedMinutes
    );
  }, [entryTime, exitTime, breaks, notes, savedSnapshot, everSaved, requiredWorkHours, userDefaultHours, includeWeeklyOvertime, weeklyOvertimeUsedMinutes]);

  // ── CALCULATIONS FIX ─────────────────────────────────────────
  // When no exit time is set but we have an entry, use current time (nowMins)
  // so the stats update live. This fixes: Productive=— and Daily progress=0%
  const calc = useMemo(() => {
    const entryMins = toMins(entryTime);  // returns -1 if empty
    const totalBreak = breaks.reduce((a, b) => a + b.minutes, 0);

    if (entryMins < 0) {
      // No entry time at all — everything is zero
      const required = Math.max(0, requiredWorkHours * 60 - weeklyOvertimeAppliedMinutes);
      return {
        totalBreak, officeMins: 0, productive: 0,
        remaining: required, pct: 0, overtime: 0, predictedLeave: "",
        isLive: false,
      };
    }

    // Determine the effective exit for calculation purposes:
    // If user has typed an exit, use it. Otherwise use "now" for live display.
    const exitMins = exitTime ? toMins(exitTime) : nowMins;
    const isLive   = !exitTime; // true = using current time as exit

    // officeMins = wall-clock time from entry to effective exit
    const officeMins = exitMins > entryMins ? exitMins - entryMins : 0;
    // productive = office time minus break time (can't go negative)
    const productive = Math.max(0, officeMins - totalBreak);

    // Weekly overtime reduces today's target, but daily overtime remains measured
    // against the original required hours so the same minutes are never earned twice.
    const baseRequired = requiredWorkHours * 60;
    const required = Math.max(0, baseRequired - weeklyOvertimeAppliedMinutes);
    const remaining = Math.max(0, required - productive);
    const pct = required > 0 ? Math.min(100, (productive / required) * 100) : 0;
    const overtime = Math.max(0, productive - baseRequired);

    const predictedLeave = isLive && entryMins >= 0
      ? addMinsToTime(entryTime, required + totalBreak)
      : "";

    return { totalBreak, officeMins, productive, remaining, pct, overtime, predictedLeave, isLive };
  }, [entryTime, exitTime, breaks, requiredWorkHours, nowMins, weeklyOvertimeAppliedMinutes]);

  // ── Apply draft helper ────────────────────────────────────────
  function applyDraft(draft: DraftState, serverDefault: number) {
    setEntryTimeRaw(draft.entryTime);
    setEntryAmpm(draft.entryAmpm);
    setExitTimeRaw(draft.exitTime);
    setExitAmpm(draft.exitAmpm);
    setNotes(draft.notes);
    setBreaks(draft.breaks);
    const draftHours = draft.requiredWorkHours ?? serverDefault;
    setRequiredWorkHours(draftHours);
    setRequiredWorkHoursOverride(Math.abs(draftHours - serverDefault) > 0.01 ? draftHours : null);
    draftRef.current = {
      entryTime: draft.entryTime, entryAmpm: draft.entryAmpm,
      exitTime:  draft.exitTime,  exitAmpm:  draft.exitAmpm,
      breaks:    draft.breaks,    notes:     draft.notes,
      requiredWorkHours: draftHours,
    };
  }

  // ── Load today's log ─────────────────────────────────────────
  const loadTodayLog = useCallback(async () => {
    setLoading(true);
    try {
      const [res, overtimeRes] = await Promise.all([
        fetch("/api/work/today"),
        fetch("/api/work/overtime-week"),
      ]);
      const data = await res.json();
      const overtimeData = await overtimeRes.json();
      setWeeklyOvertimeEarnedMinutes(
        overtimeData.success ? Number(overtimeData.data?.earnedMinutes ?? 0) : 0
      );
      setWeeklyOvertimeUsedBeforeTodayMinutes(
        overtimeData.success ? Number(overtimeData.data?.usedBeforeTodayMinutes ?? 0) : 0
      );

      if (!data.success) {
        setIncludeWeeklyOvertime(false);
        setWeeklyOvertimeUsedMinutes(0);
        setIsHoliday(false);
        const draft = loadDraft();
        if (draft) applyDraft(draft, DEFAULT_WORK_HOURS);
        setSavedSnapshot({ ...EMPTY_SNAPSHOT });
        setEverSaved(false);
        return;
      }

      const serverDefault: number = data.defaults?.requiredWorkHours ?? DEFAULT_WORK_HOURS;
      setUserDefaultHours(serverDefault);

      const d = data.data;

      if (!d) {
        setIncludeWeeklyOvertime(false);
        setWeeklyOvertimeUsedMinutes(0);
        setIsHoliday(false);
        const draft = loadDraft();
        if (draft) {
          applyDraft(draft, serverDefault);
        } else {
          setRequiredWorkHours(serverDefault);
          setRequiredWorkHoursOverride(null);
          draftRef.current.requiredWorkHours = serverDefault;
        }
        setSavedSnapshot({ ...EMPTY_SNAPSHOT, requiredWorkHours: serverDefault });
        setEverSaved(false);
        return;
      }

      if (d.isHoliday) {
        setIsHoliday(true);
        setHolidayNotes(d.notes || "");
        clearDraft();
        return;
      }

      setIsHoliday(false);
      setIncludeWeeklyOvertime(!!d.includeWeeklyOvertime);
      setWeeklyOvertimeUsedMinutes(Number(d.weeklyOvertimeUsedMinutes ?? 0));

      const effectiveHours: number     = d.requiredWorkHours ?? serverDefault;
      const overrideVal: number | null = d.requiredWorkHoursOverride ?? null;

      const loadedEntry = isoToHHMM(d.entryTime);
      const loadedExit  = isoToHHMM(d.exitTime);
      const loadedNotes = d.notes || "";
      const loadedBreaks: BreakEntry[] = (d.breaks || []).map((b: { duration: number; type?: string; label?: string }) => ({
        id:      uid(),
        label:   b.label || (b.type === "tea" ? "Tea Break" : b.type === "lunch" ? "Lunch Break" : "Custom Break"),
        minutes: Math.round(b.duration / 60),
        type:    b.type || "custom",
      }));

      const loadedEntryAmpm: "AM" | "PM" = loadedEntry ? (parseInt(loadedEntry.split(":")[0]) >= 12 ? "PM" : "AM") : "AM";
      const loadedExitAmpm:  "AM" | "PM" = loadedExit  ? (parseInt(loadedExit.split(":")[0])  >= 12 ? "PM" : "AM") : "PM";

      const draft = loadDraft();
      const hasDraftChanges = draft && (
        draft.entryTime !== loadedEntry ||
        draft.exitTime  !== loadedExit  ||
        draft.notes     !== loadedNotes.trim() ||
        breaksToKey(draft.breaks) !== breaksToKey(loadedBreaks) ||
        Math.abs((draft.requiredWorkHours ?? serverDefault) - effectiveHours) > 0.01
      );

      if (hasDraftChanges && draft) {
        applyDraft(draft, serverDefault);
      } else {
        setEntryTimeRaw(loadedEntry);
        setEntryAmpm(loadedEntryAmpm);
        setExitTimeRaw(loadedExit);
        setExitAmpm(loadedExitAmpm);
        setNotes(loadedNotes);
        setBreaks(loadedBreaks);
        setRequiredWorkHours(effectiveHours);
        setRequiredWorkHoursOverride(overrideVal);
        draftRef.current = {
          entryTime: loadedEntry, entryAmpm: loadedEntryAmpm,
          exitTime:  loadedExit,  exitAmpm:  loadedExitAmpm,
          breaks:    loadedBreaks, notes:    loadedNotes,
          requiredWorkHours: effectiveHours,
        };
      }

      setSavedSnapshot({
        entryTime: loadedEntry, exitTime: loadedExit,
        notes:     loadedNotes.trim(), breaksKey: breaksToKey(loadedBreaks),
        requiredWorkHours: effectiveHours,
        includeWeeklyOvertime: !!d.includeWeeklyOvertime,
        weeklyOvertimeUsedMinutes: Number(d.weeklyOvertimeUsedMinutes ?? 0),
      });
      setEverSaved(true);

    } catch { /* silently ignore */ }
    finally  { setLoading(false); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadTodayLog(); }, [loadTodayLog]);

  // ── Break helpers ────────────────────────────────────────────
  function addQuickBreak(type: "tea" | "lunch", label: string, mins: number) {
    setBreaksAndSave(p => [...p, { id: uid(), label, minutes: mins, type }]);
  }

  function addCustomBreak() {
    const mins = parseInt(customMins, 10);
    if (!mins || mins <= 0) { toast.error("Enter a valid number of minutes"); return; }
    const label = customLabel.trim() || "Custom Break";
    setBreaksAndSave(p => [...p, { id: uid(), label, minutes: mins, type: "custom" }]);
    setShowCustom(false);
    setCustomMins("10");
    setCustomLabel("");
  }

  function confirmClockOutNow() {
    const t = nowHHMM();
    setExitTime(t);
    setExitAmpmAndSave(parseInt(t.split(":")[0]) >= 12 ? "PM" : "AM");
    setShowClockOutConfirm(false);
  }

  const canSave = Boolean(entryTime) && isDirty && !saving;

  // ── Save ─────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!entryTime) { toast.error("Entry time is required"); return; }
    if (!isDirty)   return;

    setSaving(true);
    try {
      let cursor = entryTime;
      const apiBreaks = breaks.map(b => {
        const start = cursor;
        const end   = addMinsToTime(start, b.minutes);
        cursor = end;
        return { start, end, type: b.type, label: b.label };
      });

      const res = await fetch("/api/work/save", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          entryTime,
          exitTime: exitTime || null,
          breaks:   apiBreaks,
          notes,
          requiredWorkHours: requiredWorkHoursOverride,
          includeWeeklyOvertime,
          weeklyOvertimeUsedMinutes: includeWeeklyOvertime ? weeklyOvertimeAppliedMinutes : 0,
        }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success("Work log saved! 🎉");
    const today = new Date().toISOString().split("T")[0]; // "YYYY-MM-DD"
    await triggerDiaryReminder(entryTime, exitTime, today);
        const savedHours: number = data.data?.requiredWorkHours ?? requiredWorkHours;
        setSavedSnapshot({
          entryTime, exitTime,
          notes:     notes.trim(),
          breaksKey: breaksToKey(breaks),
          requiredWorkHours: savedHours,
          includeWeeklyOvertime,
          weeklyOvertimeUsedMinutes: includeWeeklyOvertime ? weeklyOvertimeAppliedMinutes : 0,
        });
        setWeeklyOvertimeUsedMinutes(includeWeeklyOvertime ? weeklyOvertimeAppliedMinutes : 0);
        setEverSaved(true);
        clearDraft();
      } else {
        toast.error(data.message || "Save failed");
      }
    } catch {
      toast.error("Network error — try again");
    } finally {
      setSaving(false);
    }
  };

  // ── Loading skeleton ─────────────────────────────────────────
  if (loading) {
    return (
      <>
        <ThemeStyleInjector />
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-4">
            <div className="w-8 h-8 rounded-full border-2 animate-spin"
              style={{ borderColor: "var(--primary)", borderTopColor: "transparent" }} />
            <p className="font-mono text-[13px]" style={{ color: "var(--muted)" }}>
              Loading today&apos;s log...
            </p>
          </div>
        </div>
      </>
    );
  }

  // ── Render ───────────────────────────────────────────────────
  return (
    <>
      <ThemeStyleInjector />

      {activePicker && (
        <ClockPicker
          value={activePicker === "entry" ? entryTime : exitTime}
          defaultAmpm={activePicker === "entry" ? "AM" : "PM"}
          onChange={(val, ap) => {
            if (activePicker === "entry") { setEntryTime(val); setEntryAmpmAndSave(ap); }
            else                          { setExitTime(val);  setExitAmpmAndSave(ap); }
          }}
          onClose={() => setActivePicker(null)}
        />
      )}

      <div className="w-full pb-6 space-y-5">

        {/* ── HEADER ──────────────────────────────────────── */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-syne font-extrabold text-[22px] tracking-tight" style={{ color: "var(--foreground)" }}>
              Today&apos;s Work Log
            </h1>
            <p className="font-mono text-[12px] mt-0.5 flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
              <CalendarDays size={11} /> {todayLabel()}
            </p>
          </div>
          <button onClick={loadTodayLog}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-mono text-[11px] cursor-pointer"
            style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--foreground)" }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.borderColor = "color-mix(in srgb, var(--primary) 40%, transparent)";
              (e.currentTarget as HTMLElement).style.color = "var(--foreground)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
              (e.currentTarget as HTMLElement).style.color = "var(--foreground)";
            }}>
            <RefreshCw size={12} /> Refresh
          </button>
        </div>

        {/* ── HOLIDAY ─────────────────────────────────────── */}
        {isHoliday && <HolidayBanner notes={holidayNotes} />}

        {/* ── NORMAL WORK LOG ─────────────────────────────── */}
        {!isHoliday && (
          <>
            {/* Weekly overtime toggle */}
            <div className="flex flex-col gap-3 rounded-2xl px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--foreground)" }}>
                  Include overtime
                </p>
                <p className="mt-1 font-mono text-[11px]" style={{ color: "var(--muted)" }}>
                  Earned this week: <span style={{ color: "var(--success)", fontWeight: 700 }}>{fmtDuration(weeklyOvertimeEarnedMinutes)}</span>
                  {" · "}Available to use: <span style={{ color: "var(--foreground)", fontWeight: 700 }}>{fmtDuration(weeklyOvertimeAvailableMinutes)}</span>
                </p>
              </div>
              <button type="button" role="switch" aria-checked={includeWeeklyOvertime}
                onClick={() => toggleWeeklyOvertime(!includeWeeklyOvertime)}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 font-mono text-[12px] font-semibold transition-all"
                style={{
                  background: includeWeeklyOvertime ? "color-mix(in srgb, var(--success) 14%, transparent)" : "var(--soft)",
                  border: `1px solid ${includeWeeklyOvertime ? "color-mix(in srgb, var(--success) 45%, transparent)" : "var(--border-strong)"}`,
                  color: includeWeeklyOvertime ? "var(--success)" : "var(--muted)",
                }}>
                <span className="relative inline-flex h-5 w-9 items-center rounded-full"
                  style={{ background: includeWeeklyOvertime ? "var(--success)" : "var(--border-strong)" }}>
                  <span className="inline-block h-4 w-4 rounded-full bg-surface transition-transform"
                    style={{ transform: includeWeeklyOvertime ? "translateX(18px)" : "translateX(2px)" }} />
                </span>
                {includeWeeklyOvertime ? "ON" : "OFF"}
              </button>
            </div>

            {/* Predicted leave banner */}
            {calc.predictedLeave && (
              <div
                className="flex flex-col gap-4 rounded-2xl px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                style={{ background: "color-mix(in srgb, var(--primary) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--primary) 28%, transparent)" }}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: "color-mix(in srgb, var(--primary) 15%, transparent)" }}>
                    <Clock size={15} style={{ color: "var(--primary)" }} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] uppercase tracking-widest" style={{ color: "var(--primary)" }}>
                      Predicted Leave
                    </p>
                    <p className="font-syne text-[17px] font-bold leading-snug sm:text-[18px]" style={{ color: "var(--foreground)" }}>
                      You can leave at {to12h(calc.predictedLeave)} 🎉
                    </p>
                  </div>
                </div>
                <div
                  className="flex w-full shrink-0 flex-col items-start rounded-xl px-4 py-3 sm:w-auto sm:items-end"
                  style={{ background: "color-mix(in srgb, var(--warning-text) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 35%, transparent)" }}
                  aria-label={`${fmtDuration(calc.remaining)} remaining until your predicted leave time`}
                >
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest" style={{ color: "var(--warning-text)" }}>
                    Time left
                  </span>
                  <span className="mt-1 font-syne text-[24px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[28px]" style={{ color: "var(--warning-text)" }}>
                    {fmtDuration(calc.remaining)}
                  </span>
                </div>
              </div>
            )}

            {/* Work done banner */}
            {calc.pct >= 100 && exitTime && (
              <div className="flex items-center gap-3 px-5 py-4 rounded-2xl"
                style={{ background: "color-mix(in srgb, var(--success) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 28%, transparent)" }}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: "color-mix(in srgb, var(--success) 15%, transparent)" }}>
                  <Zap size={15} style={{ color: "var(--success)" }} />
                </div>
                <p className="font-syne font-bold text-[18px]" style={{ color: "var(--success)" }}>
                  Work done! Full {fmtHoursLabel(requiredWorkHours)} completed ✓
                </p>
              </div>
            )}

            {/* ── TWO-COLUMN GRID ─────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">

              {/* ════ LEFT COLUMN ════ */}
              <div className="space-y-5">

                {/* TIME ENTRY */}
                <Card>
                  <CardHeader
                    icon={Clock} iconColor="var(--primary)" title="Work Hours"
                    right={
                      <span className="font-mono text-[10px]" style={{ color: "var(--muted)" }}>
                        tap card to change time
                      </span>
                    }
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <TimeButton
                      label="Entry Time" icon={LogIn} value={entryTime} accentColor="var(--primary)"
                      onClick={() => setActivePicker("entry")}
                      onClear={() => { setEntryTime(""); setEntryAmpmAndSave("AM"); }}
                    />
                    <TimeButton
                      label="Exit Time" icon={LogOut} value={exitTime} accentColor="var(--success)"
                      onClick={() => setActivePicker("exit")}
                      onClear={() => { setExitTime(""); setExitAmpmAndSave("PM"); }}
                    />
                  </div>

                  {!entryTime && (
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      fullWidth
                      onClick={() => {
                        const t = nowHHMM();
                        setEntryTime(t);
                        setEntryAmpmAndSave(parseInt(t.split(":")[0]) >= 12 ? "PM" : "AM");
                      }}
                      className="mt-3 h-auto rounded-xl py-2.5 font-mono text-[12px]"
                    >
                      ⚡ Clock in now — {to12h(nowHHMM())}
                    </Button>
                  )}
                  {entryTime && !exitTime && (
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      fullWidth
                      onClick={() => setShowClockOutConfirm(true)}
                      className="mt-3 h-auto rounded-xl py-2.5 font-mono text-[12px]"
                    >
                      ⚡ Clock out now — {to12h(nowHHMM())}
                    </Button>
                  )}
                </Card>

                {/* REQUIRED HOURS EDITOR */}
                <RequiredHoursEditor
                  value={requiredWorkHours}
                  defaultValue={userDefaultHours}
                  hasOverride={requiredWorkHoursOverride !== null}
                  onChange={setRequiredHoursAndSave}
                  onClear={clearRequiredHoursOverride}
                />

                {/* BREAKS */}
                <Card>
                  <CardHeader
                    icon={Coffee} iconColor="var(--warning-text)" title="Breaks"
                    right={
                      calc.totalBreak > 0 ? (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md font-medium"
                          style={{ color: "var(--warning-text)", background: "color-mix(in srgb, var(--warning-text) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 30%, transparent)" }}>
                          Total: {fmtDuration(calc.totalBreak)}
                        </span>
                      ) : undefined
                    }
                  />

                  <div className="flex flex-wrap gap-2 mb-4">
                    <button onClick={() => addQuickBreak("tea", "Tea / Coffee", 15)}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-[12px] font-medium hover:-translate-y-0.5 transition-all cursor-pointer"
                      style={{ background: "color-mix(in srgb, var(--warning-text) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 30%, transparent)", color: "var(--warning-text)" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--warning-text) 20%, transparent)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--warning-text) 10%, transparent)")}>
                      <Coffee size={13} /> Tea / Coffee
                      <span style={{ color: "var(--muted)", fontSize: "10px" }}>15m</span>
                    </button>
                    <button onClick={() => addQuickBreak("lunch", "Lunch Break", 30)}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-[12px] font-medium hover:-translate-y-0.5 transition-all cursor-pointer"
                      style={{ background: "color-mix(in srgb, var(--success) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 28%, transparent)", color: "var(--success)" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--success) 20%, transparent)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--success) 10%, transparent)")}>
                      <UtensilsCrossed size={13} /> Lunch Break
                      <span style={{ color: "var(--muted)", fontSize: "10px" }}>30m</span>
                    </button>
                    <button onClick={() => setShowCustom(!showCustom)}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-[12px] font-medium hover:-translate-y-0.5 transition-all cursor-pointer"
                      style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--primary) 28%, transparent)", color: "var(--soft-foreground)" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 20%, transparent)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 10%, transparent)")}>
                      <Plus size={13} /> Custom
                    </button>
                  </div>

                  {showCustom && (
                    <div className="flex flex-col sm:flex-row gap-2 p-4 rounded-xl mb-4"
                      style={{ background: "var(--background)", border: "1px solid color-mix(in srgb, var(--primary) 25%, transparent)" }}>
                      <input
                        placeholder="Label (e.g. Prayer Break)"
                        value={customLabel}
                        onChange={e => setCustomLabel(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && addCustomBreak()}
                        className="flex-1 rounded-xl px-3 py-2 font-mono text-[13px] focus:outline-none"
                        style={{ background: "var(--surface)", border: "1px solid var(--border-strong)", color: "var(--foreground)" }}
                        onFocus={e => (e.currentTarget.style.borderColor = "var(--soft-foreground)")}
                        onBlur={e  => (e.currentTarget.style.borderColor = "var(--border-strong)")} />
                      <div className="flex items-center gap-2">
                        <input
                          type="number" min="1" max="480"
                          value={customMins}
                          onChange={e => setCustomMins(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && addCustomBreak()}
                          className="w-20 rounded-xl px-3 py-2 font-mono text-[13px] focus:outline-none text-center"
                          style={{ background: "var(--surface)", border: "1px solid var(--border-strong)", color: "var(--foreground)" }}
                          onFocus={e => (e.currentTarget.style.borderColor = "var(--soft-foreground)")}
                          onBlur={e  => (e.currentTarget.style.borderColor = "var(--border-strong)")} />
                        <span className="font-mono text-[12px]" style={{ color: "var(--muted)" }}>min</span>
                        <button onClick={addCustomBreak}
                          className="px-4 py-2 rounded-xl text-on-primary font-mono text-[12px] font-medium cursor-pointer border-none"
                          style={{ background: "var(--soft-foreground)" }}>
                          Add
                        </button>
                        <button onClick={() => { setShowCustom(false); setCustomMins("10"); setCustomLabel(""); }}
                          className="bg-transparent border-none cursor-pointer p-0" style={{ color: "var(--muted)" }}>
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  )}

                  {breaks.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {breaks.map(br => (
                        <BreakChip key={br.id} br={br}
                          onRemove={() => setBreaksAndSave(p => p.filter(b => b.id !== br.id))} />
                      ))}
                    </div>
                  )}
                </Card>

                {/* NOTES */}
                <Card>
                  <label className="font-mono text-[11px] uppercase tracking-widest block mb-3"
                    style={{ color: "var(--muted)" }}>
                    Notes (optional)
                  </label>
                  <textarea
                    rows={4} value={notes}
                    onChange={e => setNotesAndSave(e.target.value)}
                    placeholder="What did you work on today?"
                    className="w-full rounded-xl px-4 py-3 font-mono text-[13px] resize-none focus:outline-none"
                    style={{ background: "var(--background)", border: "1px solid var(--border-strong)", color: "var(--foreground)" }}
                    onFocus={e => (e.currentTarget.style.borderColor = "var(--primary)")}
                    onBlur={e  => (e.currentTarget.style.borderColor = "var(--border-strong)")} />
                </Card>

              </div>{/* end LEFT COLUMN */}

              {/* ════ RIGHT COLUMN ════ */}
              <div className="space-y-5">

                {/* LIVE TIMER — only shown when clocked in without exit */}
                {entryTime && !exitTime && (
                  <LiveTimer
                    entryHHMM={entryTime}
                    breakMinutes={calc.totalBreak}
                    requiredHours={Math.max(0, requiredWorkHours - weeklyOvertimeAppliedMinutes / 60)}
                  />
                )}

                {/* SUMMARY STAT CARDS */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      label: "Productive",
                      value: entryTime ? fmtDuration(calc.productive) + (calc.isLive ? " ↑" : "") : "—",
                      color: entryTime ? "var(--primary)"  : "var(--muted)",
                      icon:  Zap, bg: "color-mix(in srgb, var(--primary) 14%, transparent)",
                    },
                    {
                      label: "Total in Company",
                      value: entryTime ? fmtDuration(calc.officeMins) + (calc.isLive ? " ↑" : "") : "—",
                      color: entryTime ? "var(--foreground)"   : "var(--muted)",
                      icon:  Building2, bg: "var(--soft)",
                    },
                    {
                      label: "Break Time",
                      value: fmtDuration(calc.totalBreak),
                      color: calc.totalBreak > 0 ? "var(--warning-text)" : "var(--muted)",
                      icon:  Coffee, bg: "color-mix(in srgb, var(--warning-text) 14%, transparent)",
                    },
                    {
                      label: calc.pct >= 100 ? "Completed!" : "Remaining",
                      value: !entryTime ? fmtDuration(calc.remaining) : calc.pct >= 100 ? "Done ✓" : fmtDuration(calc.remaining),
                      color: calc.pct >= 100 ? "var(--success)" : "var(--warning-text)",
                      icon:  calc.pct >= 100 ? CheckCircle2 : Timer,
                      bg:    calc.pct >= 100 ? "color-mix(in srgb, var(--success) 14%, transparent)" : "color-mix(in srgb, var(--warning-text) 14%, transparent)",
                    },
                    {
                      label: "Overtime",
                      value: calc.overtime > 0 ? `+${fmtDuration(calc.overtime)}` : "—",
                      color: calc.overtime > 0 ? "var(--success)" : "var(--muted)",
                      icon:  TrendingUp,
                      bg:    calc.overtime > 0 ? "color-mix(in srgb, var(--success) 14%, transparent)" : "var(--soft)",
                    },
                  ].map(({ label, value, color, icon: Icon, bg }) => (
                    <div key={label} className="rounded-2xl p-4 flex flex-col gap-2"
                      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                          {label}
                        </span>
                        <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: bg }}>
                          <Icon size={12} style={{ color }} />
                        </div>
                      </div>
                      <p className={`font-syne font-extrabold ${label === "Remaining" ? "text-[22px] sm:text-[24px]" : "text-[20px]"} leading-none tabular-nums`} style={{ color }}>{value}</p>
                    </div>
                  ))}
                </div>

                {/* DAILY PROGRESS BAR */}
                {entryTime && (
                  <div className="rounded-2xl px-5 py-4 space-y-3"
                    style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>
                        Daily progress {calc.isLive && <span style={{ color: "var(--success)" }}>● live</span>}
                      </span>
                      <span className="font-mono text-[11px] font-semibold" style={{ color: "var(--foreground)" }}>
                        {Math.min(100, Math.round(calc.pct))}%
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--border-strong)" }}>
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{
                          width:      `${Math.min(100, calc.pct)}%`,
                          background: calc.pct >= 100 ? "var(--success)" : calc.pct >= 60 ? "var(--primary)" : "var(--warning-text)",
                        }} />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>Productive</span>
                        <span className="font-mono text-[11px]" style={{ color: "var(--foreground)" }}>
                          {fmtDuration(calc.productive)} / {fmtHoursLabel(Math.max(0, requiredWorkHours - weeklyOvertimeAppliedMinutes / 60))}
                        </span>
                      </div>
                      {calc.remaining > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[12px] sm:text-[13px]" style={{ color: "var(--muted)" }}>Still needed</span>
                          <span className="font-syne text-[15px] font-extrabold tabular-nums sm:text-[16px]" style={{ color: "var(--warning-text)" }}>
                            {fmtDuration(calc.remaining)}
                          </span>
                        </div>
                      )}
                      {calc.overtime > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>Overtime</span>
                          <span className="font-mono text-[11px] font-semibold" style={{ color: "var(--success)" }}>
                            +{fmtDuration(calc.overtime)}
                          </span>
                        </div>
                      )}
                    </div>

                    {calc.officeMins > 0 && (
                      <p className="font-mono text-[11px] pt-2"
                        style={{ color: "var(--muted)", borderTop: "1px solid var(--border)" }}>
                        <Building2 size={10} className="inline mr-1" style={{ verticalAlign: "middle" }} />
                        In company: <span style={{ color: "var(--foreground)" }}>{fmtDuration(calc.officeMins)}</span>
                        {calc.totalBreak > 0 && (
                          <span> (incl. {fmtDuration(calc.totalBreak)} break)</span>
                        )}
                        {calc.isLive && (
                          <span style={{ color: "var(--muted)" }}> · updates live</span>
                        )}
                      </p>
                    )}

                    <p className="font-mono text-[10px]" style={{ color: "var(--muted)" }}>
                      Target: {fmtHoursLabel(Math.max(0, requiredWorkHours - weeklyOvertimeAppliedMinutes / 60))}
                      {weeklyOvertimeAppliedMinutes > 0 && (
                        <span style={{ color: "var(--success)" }}> · {fmtDuration(weeklyOvertimeAppliedMinutes)} weekly overtime applied</span>
                      )}
                      {requiredWorkHoursOverride !== null && (
                        <span style={{ color: "var(--primary)" }}> · today only override</span>
                      )}
                    </p>
                  </div>
                )}

                {/* SAVE BUTTON */}
                <div className="flex items-center justify-end gap-3 flex-wrap">
                  {everSaved && !isDirty && (
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 size={14} style={{ color: "var(--success)" }} />
                      <span className="font-mono text-[12px]" style={{ color: "var(--muted)" }}>All changes saved</span>
                    </div>
                  )}
                  {isDirty && !everSaved && (
                    <span className="font-mono text-[11px] font-medium" style={{ color: "var(--warning-text)" }}>
                      ● Unsaved draft
                    </span>
                  )}
                  {isDirty && everSaved && (
                    <span className="font-mono text-[11px] font-medium" style={{ color: "var(--warning-text)" }}>
                      ● Unsaved changes
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!canSave}
                    title={!entryTime ? "Clock in before saving your log" : !isDirty ? "There are no changes to save" : undefined}
                    className="flex items-center gap-2.5 px-8 py-3.5 rounded-xl font-mono font-medium text-[14px] transition-all border"
                    style={{
                      background: canSave ? "var(--primary)" : "var(--surface)",
                      borderColor: canSave ? "transparent" : "var(--border-strong)",
                      boxShadow: canSave ? "0 0 24px color-mix(in srgb, var(--primary) 35%, transparent)" : "none",
                      cursor: canSave ? "pointer" : "not-allowed",
                      opacity: 1,
                      color: canSave ? "var(--on-primary)" : "var(--muted)",
                    }}
                    onMouseEnter={e => { if (canSave) (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "none"; }}>
                    {saving
                      ? <><RefreshCw size={15} className="animate-spin" /> Saving...</>
                      : !entryTime
                        ? "Clock in to enable saving"
                        : !isDirty
                          ? "No changes to save"
                          : <><Save size={15} /> Save Today&apos;s Log</>
                    }
                  </button>
                </div>

              </div>{/* end RIGHT COLUMN */}
            </div>{/* end TWO-COLUMN GRID */}
          </>
        )}
      </div>
      <ConfirmDialog
        open={showClockOutConfirm}
        title="Clock out now?"
        description={`Record your exit time as ${to12h(nowHHMM())}? You can still edit your log before saving.`}
        confirmLabel="Clock out"
        cancelLabel="Cancel"
        onConfirm={confirmClockOutNow}
        onClose={() => setShowClockOutConfirm(false)}
      />
    </>
  );
}