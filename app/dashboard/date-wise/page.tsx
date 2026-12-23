// app/dashboard/date-wise/page.tsx
"use client";

import {
  useEffect, useMemo, useState, useCallback, useRef, useImperativeHandle, forwardRef,
} from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import {
  Clock, LogIn, LogOut, Coffee, Zap,
  Plus, Save, RefreshCw, CalendarDays,
  ChevronLeft, ChevronRight, UtensilsCrossed,
  X, CheckCircle2, PencilLine, FilePlus2,
  Palmtree, TrendingUp, Lock, AlertTriangle, Settings2, Eye,
  Trash2,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────
// RULES
// ─────────────────────────────────────────────────────────────────
const EDIT_WINDOW   = 30;
const ENTRY_WINDOW  = 90;
const DELETE_WINDOW = 90;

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
  entryTime:         string;
  exitTime:          string;
  notes:             string;
  breaksKey:         string;
  requiredWorkHours: number;
}

export interface CalendarHandle {
  refreshDots: () => void;
}

type DateMode =
  | "view-only"
  | "view-empty"
  | "one-time-add"
  | "editable-new"
  | "editable-existing";

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────
const pad2 = (n: number) => String(n).padStart(2, "0");
const uid  = () => Math.random().toString(36).slice(2, 9);

function breaksToKey(b: BreakEntry[]): string {
  return b.map(x => `${x.type}:${x.minutes}:${x.label}`).join("|");
}

const EMPTY_SNAPSHOT: SavedSnapshot = {
  entryTime: "", exitTime: "", notes: "", breaksKey: "", requiredWorkHours: 8.5,
};

function fmtDuration(mins: number): string {
  if (mins <= 0) return "—";
  const h = Math.floor(mins / 60), m = mins % 60;
  if (!h) return `${m}m`;
  if (!m) return `${h}h`;
  return `${h}h ${m}m`;
}

function fmtHLabel(h: number): string {
  const hrs = Math.floor(h), mins = Math.round((h - hrs) * 60);
  if (!mins) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function to12h(hhmm: string): string {
  if (!hhmm) return "—";
  const [h, m] = hhmm.split(":").map(Number);
  return `${pad2(h % 12 || 12)}:${pad2(m)} ${h >= 12 ? "PM" : "AM"}`;
}

function isoToHHMM(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

function addMinsToTime(hhmm: string, mins: number): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + m + mins;
  return `${pad2(Math.floor(t / 60) % 24)}:${pad2(t % 60)}`;
}

function toMins(hhmm: string): number {
  if (!hhmm) return 0;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function daysAgo(ymd: string): number {
  const today = localToday();
  const [ty, tm, td] = today.split("-").map(Number);
  const [fy, fm, fd] = ymd.split("-").map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

function prettyDate(ymd: string): string {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "long", day: "2-digit", month: "long", year: "numeric",
  });
}

function prettyDateShort(ymd: string): string {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric",
  });
}

function shortDate(ymd: string): string {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

// ─────────────────────────────────────────────────────────────────
// DELETE CONFIRM MODAL
// ─────────────────────────────────────────────────────────────────
function DeleteConfirmModal({
  date,
  onConfirm,
  onCancel,
  deleting,
}: {
  date:      string;
  onConfirm: () => void;
  onCancel:  () => void;
  deleting:  boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "color-mix(in srgb, var(--overlay) 70%, transparent)", backdropFilter: "blur(4px)" }}
    >
      <div
        className="rounded-3xl p-6 w-full"
        style={{
          maxWidth:   "380px",
          background: "var(--surface)",
          border:     "1px solid color-mix(in srgb, var(--danger-text) 35%, transparent)",
          boxShadow:  "0 0 60px color-mix(in srgb, var(--danger-text) 15%, transparent)",
        }}
      >
        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{ background: "color-mix(in srgb, var(--danger-text) 12%, transparent)" }}
          >
            <Trash2 size={24} style={{ color: "var(--danger-text)" }} />
          </div>
        </div>

        {/* Heading */}
        <p
          className="font-syne font-bold text-[17px] text-center mb-1"
          style={{ color: "var(--text)" }}
        >
          Delete This Entry?
        </p>
        <p
          className="font-mono text-[12px] text-center mb-2"
          style={{ color: "var(--text3)" }}
        >
          {prettyDate(date)}
        </p>

        {/* Warning */}
        <div
          className="rounded-xl px-4 py-3 mb-5"
          style={{ background: "color-mix(in srgb, var(--danger-text) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--danger-text) 22%, transparent)" }}
        >
          <p className="font-mono text-[11px] text-center" style={{ color: "var(--danger-text)" }}>
            This will permanently remove the work log for this day from the database.
            This action <strong>cannot be undone</strong>.
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            disabled={deleting}
            className="flex-1 py-2.5 rounded-xl font-mono text-[13px] cursor-pointer border-none transition-all"
            style={{
              background: "var(--surface2)",
              border:     "1px solid var(--border2)",
              color:      "var(--text2)",
              opacity:    deleting ? 0.5 : 1,
            }}
            onMouseEnter={e => { if (!deleting) (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border2)"; }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 py-2.5 rounded-xl font-mono font-medium text-[13px] text-on-primary border-none transition-all"
            style={{
              background: deleting ? "color-mix(in srgb, var(--danger-text) 50%, transparent)" : "var(--danger-text)",
              boxShadow:  deleting ? "none" : "0 0 18px color-mix(in srgb, var(--danger-text) 35%, transparent)",
              cursor:     deleting ? "not-allowed" : "pointer",
            }}
            onMouseEnter={e => { if (!deleting) (e.currentTarget as HTMLElement).style.transform = "translateY(-1px)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "none"; }}
          >
            {deleting
              ? <span className="flex items-center justify-center gap-2"><RefreshCw size={13} className="animate-spin" /> Deleting…</span>
              : "Yes, Delete Entry"
            }
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// CALENDAR
// ─────────────────────────────────────────────────────────────────
const CalendarPicker = forwardRef<CalendarHandle, {
  value:    string;
  onChange: (v: string) => void;
}>(function CalendarPicker({ value, onChange }, ref) {
  const today    = localToday();
  const [ty, tm] = today.split("-").map(Number);

  const [selY, selM, selD] = value.split("-").map(Number);
  const [viewY, setViewY]  = useState(selY);
  const [viewM, setViewM]  = useState(selM - 1);

  const [loggedDays,  setLoggedDays]  = useState<Set<number>>(new Set());
  const [holidayDays, setHolidayDays] = useState<Set<number>>(new Set());
  const [dotsLoading, setDotsLoading] = useState(false);

  const fetchDots = useCallback(async (year: number, month0: number) => {
    setDotsLoading(true);
    try {
      const [logsRes, holRes] = await Promise.all([
        fetch(`/api/work/logged-dates?year=${year}&month=${month0 + 1}`),
        fetch(`/api/work/holidays?year=${year}&month=${month0 + 1}`),
      ]);
      const [logsData, holData] = await Promise.all([logsRes.json(), holRes.json()]);
      if (logsData.success) setLoggedDays(new Set<number>(logsData.days));
      if (holData.success)  setHolidayDays(new Set<number>(holData.holidays.map((h: any) => h.day as number)));
    } catch { /* non-critical */ } finally {
      setDotsLoading(false);
    }
  }, []);

  useEffect(() => { fetchDots(viewY, viewM); }, [viewY, viewM, fetchDots]);

  useImperativeHandle(ref, () => ({
    refreshDots: () => fetchDots(viewY, viewM),
  }), [viewY, viewM, fetchDots]);

  const canGoNext = viewY < ty || (viewY === ty && viewM < tm - 1);

  function navMonth(delta: number) {
    let nm = viewM + delta, ny = viewY;
    if (nm < 0)  { nm = 11; ny--; }
    if (nm > 11) { nm = 0;  ny++; }
    if (ny > ty || (ny === ty && nm > tm - 1)) return;
    setViewM(nm); setViewY(ny);
  }

  const firstWeekday = new Date(viewY, viewM, 1).getDay();
  const daysInMonth  = new Date(viewY, viewM + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div
      className="rounded-2xl p-3 sm:p-5"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
    >
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-3 sm:mb-4">
        {[
          { color: "var(--success)", label: "Logged"  },
          { color: "var(--danger-text)", label: "Missing" },
          { color: "var(--warning-text)", label: "Holiday" },
          { color: "var(--border2)", label: "Weekend" },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
            <span className="font-mono text-[9px] sm:text-[10px]" style={{ color: "var(--text3)" }}>{label}</span>
          </div>
        ))}
        {dotsLoading && <RefreshCw size={10} className="animate-spin ml-auto" style={{ color: "var(--text3)" }} />}
      </div>

      {/* Month navigation */}
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <button
          onClick={() => navMonth(-1)}
          className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer border-none transition-all shrink-0"
          style={{ background: "var(--bg)", color: "var(--text2)" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--accent)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--text2)"; }}
        >
          <ChevronLeft size={15} />
        </button>
        <p className="font-syne font-bold text-[13px] sm:text-[15px] text-center" style={{ color: "var(--text)" }}>
          {MONTHS[viewM]} {viewY}
        </p>
        <button
          onClick={() => canGoNext && navMonth(1)}
          className="w-8 h-8 rounded-xl flex items-center justify-center border-none transition-all shrink-0"
          style={{
            background: "var(--bg)",
            color:   canGoNext ? "var(--text2)" : "var(--text4)",
            cursor:  canGoNext ? "pointer" : "not-allowed",
            opacity: canGoNext ? 1 : 0.4,
          }}
          onMouseEnter={e => { if (canGoNext) (e.currentTarget as HTMLElement).style.color = "var(--accent)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = canGoNext ? "var(--text2)" : "var(--text4)"; }}
        >
          <ChevronRight size={15} />
        </button>
      </div>

      {/* Day-of-week headers */}
      <div className="grid grid-cols-7 mb-1">
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
          <p key={d} className="text-center font-mono text-[9px] sm:text-[10px] py-1" style={{ color: "var(--text3)" }}>{d}</p>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, i) => {
          if (day === null) return <div key={`e${i}`} />;

          const ymd       = `${viewY}-${pad2(viewM + 1)}-${pad2(day)}`;
          const isToday   = ymd === today;
          const isSel     = selY === viewY && selM - 1 === viewM && selD === day;
          const isFuture  = ymd > today;
          const age       = daysAgo(ymd);
          const isHol     = !isFuture && holidayDays.has(day);
          const isLogged  = !isFuture && loggedDays.has(day) && !isHol;
          const dow       = new Date(viewY, viewM, day).getDay();
          const isWeekend = dow === 0 || dow === 6;
          const isMissing = !isFuture && !isToday && !isLogged && !isWeekend && !isHol;
          const isDeepPast = age > ENTRY_WINDOW && !isLogged;

          const dotColor = isHol     ? "var(--warning-text)"
                         : isLogged  ? "var(--success)"
                         : isMissing ? "var(--danger-text)"
                         : isWeekend ? "var(--border2)"
                         : "transparent";

          return (
            <button
              key={day}
              onClick={() => !isFuture && onChange(ymd)}
              disabled={isFuture}
              className="w-full flex flex-col items-center justify-center rounded-xl font-mono transition-all border-none gap-0.5"
              style={{
                minHeight:  "32px",
                fontSize:   "11px",
                cursor:     isFuture ? "not-allowed" : "pointer",
                opacity:    isFuture ? 0.22 : isDeepPast ? 0.35 : 1,
                background: isSel    ? (isHol ? "var(--warning-text)" : "var(--accent)")
                           : isToday ? "color-mix(in srgb, var(--primary) 12%, transparent)"
                           : isHol   ? "color-mix(in srgb, var(--warning-text) 10%, transparent)"
                           : "transparent",
                color:      isSel       ? "var(--on-primary)"
                           : isToday    ? "var(--accent)"
                           : isHol      ? "var(--warning-text)"
                           : isDeepPast ? "var(--text4)"
                           : "var(--text2)",
                border: isToday && !isSel ? "1px solid color-mix(in srgb, var(--primary) 35%, transparent)" : "1px solid transparent",
                fontWeight: isSel || isToday ? 700 : 400,
                padding: "3px 0",
              }}
              onMouseEnter={e => {
                if (!isFuture && !isSel)
                  (e.currentTarget as HTMLElement).style.background =
                    isHol ? "color-mix(in srgb, var(--warning-text) 18%, transparent)" : "color-mix(in srgb, var(--primary) 8%, transparent)";
              }}
              onMouseLeave={e => {
                if (!isSel)
                  (e.currentTarget as HTMLElement).style.background =
                    isToday ? "color-mix(in srgb, var(--primary) 12%, transparent)" : isHol ? "color-mix(in srgb, var(--warning-text) 10%, transparent)" : "transparent";
              }}
            >
              <span style={{ lineHeight: 1 }}>{day}</span>
              <span style={{
                display: "block", width: "3px", height: "3px", borderRadius: "50%",
                background: dotColor, flexShrink: 0, opacity: isSel ? 0.7 : 1,
              }} />
            </button>
          );
        })}
      </div>

      {/* Jump to today */}
      {value !== today && (
        <button
          onClick={() => {
            onChange(today);
            const [ty2, tm2] = today.split("-").map(Number);
            setViewY(ty2); setViewM(tm2 - 1);
          }}
          className="w-full mt-3 sm:mt-4 py-2 rounded-xl font-mono text-[11px] sm:text-[12px] cursor-pointer border-none transition-all"
          style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text2)" }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)";
            (e.currentTarget as HTMLElement).style.color       = "var(--accent)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
            (e.currentTarget as HTMLElement).style.color       = "var(--text2)";
          }}
        >
          Jump to Today
        </button>
      )}
    </div>
  );
});

// ─────────────────────────────────────────────────────────────────
// CLOCK PICKER
// ─────────────────────────────────────────────────────────────────
type ClockMode = "hour" | "minute";

function ClockPicker({ value, onChange, onClose }: {
  value: string; onChange: (v: string) => void; onClose: () => void;
}) {
  const parsed = value ? value.split(":").map(Number) : [9, 0];
  const [hour,   setHour]   = useState(parsed[0]);
  const [minute, setMinute] = useState(parsed[1]);
  const [mode,   setMode]   = useState<ClockMode>("hour");
  const [ampm,   setAmpm]   = useState<"AM" | "PM">(parsed[0] >= 12 ? "PM" : "AM");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);

  const d12 = hour % 12 === 0 ? 12 : hour % 12;

  function pickHour(h12: number) {
    let h24 = h12 % 12;
    if (ampm === "PM") h24 += 12;
    setHour(h24); setMode("minute");
  }
  function pickMinute(m: number) {
    setMinute(m); onChange(`${pad2(hour)}:${pad2(m)}`); onClose();
  }
  function toggleAP(ap: "AM" | "PM") {
    setAmpm(ap);
    if (ap === "AM" && hour >= 12) setHour(h => h - 12);
    if (ap === "PM" && hour < 12)  setHour(h => h + 12);
  }
  function clockPos(i: number, r = 38) {
    const a = ((i / 12) * 360 - 90) * (Math.PI / 180);
    return { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%` };
  }

  const hrs  = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const mins = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
  const handAngle = mode === "hour"
    ? ((d12 % 12) / 12) * 360 - 90
    : (minute / 60) * 360 - 90;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "color-mix(in srgb, var(--overlay) 65%, transparent)", backdropFilter: "blur(4px)" }}
    >
      <div
        ref={ref}
        className="rounded-3xl p-4 sm:p-6 w-full"
        style={{
          maxWidth: "300px",
          background: "var(--surface)",
          border: "1px solid var(--border2)",
          boxShadow: "0 0 60px color-mix(in srgb, var(--primary) 20%, transparent)",
        }}
      >
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest" style={{ color: "var(--text3)" }}>
            {mode === "hour" ? "Select hour" : "Select minute"}
          </span>
          <button onClick={onClose} className="bg-transparent border-none cursor-pointer p-0" style={{ color: "var(--text3)" }}>
            <X size={14} />
          </button>
        </div>

        <div className="flex items-center justify-center gap-3 mb-4 sm:mb-5">
          <div
            className="flex items-center rounded-2xl px-3 sm:px-4 py-2 gap-1.5"
            style={{ background: "var(--bg)", border: "1px solid var(--border2)" }}
          >
            <button
              onClick={() => setMode("hour")}
              className="font-syne font-bold text-[24px] sm:text-[28px] bg-transparent border-none cursor-pointer p-0"
              style={{ color: mode === "hour" ? "var(--accent)" : "var(--text2)" }}
            >{pad2(d12)}</button>
            <span className="font-syne font-bold text-[24px] sm:text-[28px]" style={{ color: "var(--text4)" }}>:</span>
            <button
              onClick={() => setMode("minute")}
              className="font-syne font-bold text-[24px] sm:text-[28px] bg-transparent border-none cursor-pointer p-0"
              style={{ color: mode === "minute" ? "var(--accent)" : "var(--text2)" }}
            >{pad2(minute)}</button>
          </div>
          <div className="flex flex-col gap-1">
            {(["AM", "PM"] as const).map(ap => (
              <button
                key={ap}
                onClick={() => toggleAP(ap)}
                className="font-mono text-[11px] sm:text-[12px] font-medium px-2 sm:px-3 py-1 rounded-lg cursor-pointer border-none"
                style={ampm === ap
                  ? { background: "var(--accent)", color: "var(--on-primary)" }
                  : { background: "transparent", border: "1px solid var(--border2)", color: "var(--text3)" }}
              >
                {ap}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mx-auto mb-4 sm:mb-5" style={{ width: "180px", height: "180px" }}>
          <div className="absolute inset-0 rounded-full" style={{ background: "var(--bg)", border: "2px solid var(--border2)" }} />
          <div
            className="absolute rounded-full"
            style={{
              width: "2px", height: "38%", left: "calc(50% - 1px)", top: "12%",
              transformOrigin: "bottom center",
              transform: `rotate(${handAngle + 90}deg)`,
              transition: "transform 0.2s ease",
              background: "color-mix(in srgb, var(--primary) 55%, transparent)",
            }}
          />
          <div
            className="absolute w-3 h-3 rounded-full"
            style={{ top: "calc(50% - 6px)", left: "calc(50% - 6px)", background: "var(--accent)" }}
          />
          {(mode === "hour" ? hrs : mins).map((num, i) => {
            const p = clockPos(i), sel = mode === "hour" ? d12 === num : minute === num;
            return (
              <button
                key={num}
                onClick={() => mode === "hour" ? pickHour(num) : pickMinute(num)}
                className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center font-mono text-[11px] font-medium cursor-pointer border-none transition-all"
                style={{
                  left: p.left, top: p.top,
                  background: sel ? "var(--accent)" : "transparent",
                  color:      sel ? "var(--on-primary)" : "var(--text2)",
                  boxShadow:  sel ? "0 0 12px color-mix(in srgb, var(--primary) 50%, transparent)" : "none",
                }}
              >
                {mode === "minute" ? pad2(num) : num}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          {mode === "minute" && (
            <button
              onClick={() => setMode("hour")}
              className="flex items-center gap-1 px-2 sm:px-3 py-2 rounded-xl font-mono text-[11px] sm:text-[12px] cursor-pointer"
              style={{ background: "var(--bg)", border: "1px solid var(--border2)", color: "var(--text2)" }}
            >
              <ChevronLeft size={13} /> Hours
            </button>
          )}
          <button
            onClick={() => { onChange(`${pad2(hour)}:${pad2(minute)}`); onClose(); }}
            className="flex-1 py-2.5 rounded-xl font-mono font-medium text-[12px] sm:text-[13px] text-on-primary cursor-pointer border-none transition-all"
            style={{ background: "var(--accent)", boxShadow: "0 0 18px color-mix(in srgb, var(--primary) 35%, transparent)" }}
          >
            Confirm {to12h(`${pad2(hour)}:${pad2(minute)}`)}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// TIME BUTTON
// ─────────────────────────────────────────────────────────────────
function TimeButton({ label, icon: Icon, value, accentColor, onClick, readOnly = false }: {
  label: string; icon: React.ElementType; value: string;
  accentColor: string; onClick: () => void; readOnly?: boolean;
}) {
  return (
    <button
      onClick={() => !readOnly && onClick()}
      className="w-full group flex flex-col gap-2 sm:gap-3 rounded-2xl p-3 sm:p-5 text-left transition-all border-none"
      style={{
        background: "var(--surface2)", border: "1px solid var(--border)",
        cursor: readOnly ? "default" : "pointer",
        opacity: readOnly && !value ? 0.5 : 1,
      }}
      onMouseEnter={e => { if (!readOnly) (e.currentTarget.style.borderColor = "var(--border2)"); }}
      onMouseLeave={e => { (e.currentTarget.style.borderColor = "var(--border)"); }}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest" style={{ color: "var(--text3)" }}>
          {label}
        </span>
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center" style={{ background: `${accentColor}18` }}>
          <Icon size={14} style={{ color: accentColor }} />
        </div>
      </div>
      {value ? (
        <div>
          <p className="font-syne font-extrabold text-[22px] sm:text-[30px] leading-none tracking-tight" style={{ color: "var(--text)" }}>
            {to12h(value).split(" ")[0]}
          </p>
          <p className="font-mono text-[11px] sm:text-[12px] mt-1 font-semibold" style={{ color: accentColor }}>
            {to12h(value).split(" ")[1]}
          </p>
        </div>
      ) : (
        <div>
          
          
        </div>
      )}
      {!readOnly && (
        <div
          className="h-px w-full opacity-0 group-hover:opacity-100 transition-opacity rounded-full"
          style={{ background: `linear-gradient(to right,transparent,${accentColor}60,transparent)` }}
        />
      )}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────
// REQUIRED HOURS EDITOR
// ─────────────────────────────────────────────────────────────────
function RequiredHoursEditor({
  value, defaultValue, hasOverride, onChange, onClear, readOnly = false,
}: {
  value: number; defaultValue: number; hasOverride: boolean;
  onChange: (h: number) => void; onClear: () => void; readOnly?: boolean;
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

  if (readOnly) {
    return (
      <div
        className="rounded-2xl p-3 sm:p-5 space-y-2"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-2">
          <Settings2 size={13} style={{ color: "var(--text3)" }} />
          <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest" style={{ color: "var(--text3)" }}>
            Required Hours
          </span>
        </div>
        <p className="font-syne font-extrabold text-[26px] sm:text-[30px] leading-none" style={{ color: "var(--text)" }}>
          {fmtHLabel(value)}
        </p>
        <p className="font-mono text-[10px] sm:text-[11px]" style={{ color: "var(--text4)" }}>
          {hasOverride ? `Custom for this day · Default is ${fmtHLabel(defaultValue)}` : "From profile default"}
        </p>
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl p-3 sm:p-5 space-y-3"
      style={{
        background: "var(--surface)",
        border: `1px solid ${hasOverride ? "color-mix(in srgb, var(--primary) 45%, transparent)" : "var(--border)"}`,
      }}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Settings2 size={13} style={{ color: hasOverride ? "var(--accent)" : "var(--text3)" }} />
          <span
            className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest"
            style={{ color: hasOverride ? "var(--accent)" : "var(--text3)" }}
          >
            Required Hours This Day
          </span>
          {hasOverride && (
            <span
              className="font-mono text-[9px] sm:text-[10px] px-2 py-0.5 rounded-md"
              style={{ background: "color-mix(in srgb, var(--primary) 15%, transparent)", color: "var(--accent)", border: "1px solid color-mix(in srgb, var(--primary) 30%, transparent)" }}
            >
              Custom
            </span>
          )}
        </div>
        {hasOverride && (
          <button
            onClick={onClear}
            className="font-mono text-[10px] sm:text-[11px] flex items-center gap-1 px-2 py-1 rounded-lg border-none cursor-pointer shrink-0"
            style={{ background: "color-mix(in srgb, var(--danger-text) 12%, transparent)", color: "var(--danger-text)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--danger-text) 25%, transparent)")}
            onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--danger-text) 12%, transparent)")}
          >
            <X size={10} /> Reset to {fmtHLabel(defaultValue)}
          </button>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {presets.map(p => (
              <button
                key={p}
                onClick={() => { onChange(p); setEditing(false); }}
                className="px-2 sm:px-2.5 py-1 rounded-lg font-mono text-[10px] sm:text-[11px] cursor-pointer border-none transition-all"
                style={Math.abs(value - p) < 0.01
                  ? { background: "var(--accent)", color: "var(--on-primary)" }
                  : { background: "var(--surface2)", border: "1px solid var(--border2)", color: "var(--text2)" }}
              >
                {fmtHLabel(p)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number" step="0.5" min="0.5" max="24" value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") commit(inputVal); if (e.key === "Escape") setEditing(false); }}
              className="w-20 sm:w-24 rounded-xl px-3 py-2 font-mono text-[12px] sm:text-[13px] focus:outline-none text-center"
              style={{ background: "var(--bg)", border: "1px solid var(--accent)", color: "var(--text)" }}
              autoFocus
            />
            <span className="font-mono text-[11px] sm:text-[12px]" style={{ color: "var(--text3)" }}>hours</span>
            <button
              onClick={() => commit(inputVal)}
              className="px-3 sm:px-4 py-2 rounded-xl text-on-primary font-mono text-[11px] sm:text-[12px] font-medium cursor-pointer border-none"
              style={{ background: "var(--accent)" }}
            >Set</button>
            <button onClick={() => setEditing(false)} className="bg-transparent border-none cursor-pointer p-0" style={{ color: "var(--text3)" }}>
              <X size={14} />
            </button>
          </div>
          <p className="font-mono text-[10px] sm:text-[11px]" style={{ color: "var(--text4)" }}>
            Only changes this date. Your profile default stays {fmtHLabel(defaultValue)}.
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <p className="font-syne font-extrabold text-[26px] sm:text-[32px] leading-none" style={{ color: "var(--text)" }}>
              {fmtHLabel(value)}
            </p>
            <p className="font-mono text-[10px] sm:text-[11px] mt-1" style={{ color: hasOverride ? "var(--accent)" : "var(--text4)" }}>
              {hasOverride ? `This date only · Default is ${fmtHLabel(defaultValue)}` : "From your profile default"}
            </p>
          </div>
          <button
            onClick={() => { setInputVal(String(value)); setEditing(true); }}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl font-mono text-[11px] sm:text-[12px] cursor-pointer border-none transition-all shrink-0"
            style={{ background: "color-mix(in srgb, var(--primary) 12%, transparent)", color: "var(--accent)", border: "1px solid color-mix(in srgb, var(--primary) 25%, transparent)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 22%, transparent)")}
            onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 12%, transparent)")}
          >
            <Settings2 size={12} /> Change
          </button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// BREAK CHIP
// ─────────────────────────────────────────────────────────────────
function BreakChip({ br, onRemove, readOnly = false }: {
  br: BreakEntry; onRemove: () => void; readOnly?: boolean;
}) {
  const c = {
    tea:    { bg: "color-mix(in srgb, var(--warning-text) 8%, transparent)", border: "color-mix(in srgb, var(--warning-text) 27%, transparent)", text: "var(--warning-text)" },
    lunch:  { bg: "color-mix(in srgb, var(--success) 8%, transparent)", border: "color-mix(in srgb, var(--success) 27%, transparent)", text: "var(--success)" },
    custom: { bg: "color-mix(in srgb, var(--primary) 8%, transparent)", border: "color-mix(in srgb, var(--primary) 27%, transparent)", text: "var(--primary)" },
  }[br.type];
  return (
    <div
      className="flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl"
      style={{ background: c.bg, border: `1px solid ${c.border}` }}
    >
      <span className="font-mono text-[11px] sm:text-[13px] font-medium" style={{ color: c.text }}>{br.label}</span>
      <span className="font-mono text-[11px] sm:text-[12px]" style={{ color: "var(--text3)" }}>·</span>
      <span className="font-mono text-[11px] sm:text-[12px]" style={{ color: "var(--text2)" }}>{br.minutes}m</span>
      {!readOnly && (
        <button
          onClick={onRemove}
          className="ml-1 bg-transparent border-none cursor-pointer p-0"
          style={{ color: "var(--text4)" }}
          onMouseEnter={e => (e.currentTarget.style.color = "var(--danger)")}
          onMouseLeave={e => (e.currentTarget.style.color = "var(--text4)")}
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// CARD HELPERS
// ─────────────────────────────────────────────────────────────────
function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl p-3 sm:p-5" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
      {children}
    </div>
  );
}
function CardHeader({ icon: Icon, iconColor, title, right }: {
  icon: React.ElementType; iconColor: string; title: string; right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 pb-3 mb-3 sm:mb-4 flex-wrap" style={{ borderBottom: "1px solid var(--border)" }}>
      <Icon size={14} style={{ color: iconColor }} />
      <h2 className="font-syne font-semibold text-[13px] sm:text-[14px]" style={{ color: "var(--text)" }}>{title}</h2>
      {right && <div className="ml-auto">{right}</div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// MODE BANNERS
// ─────────────────────────────────────────────────────────────────
function ViewOnlyBanner({ date }: { date: string }) {
  return (
    <div
      className="flex items-start gap-3 sm:gap-4 px-4 sm:px-5 py-3 sm:py-4 rounded-2xl"
      style={{ background: "color-mix(in srgb, var(--warning-text) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 28%, transparent)" }}
    >
      <div
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
        style={{ background: "color-mix(in srgb, var(--warning-text) 15%, transparent)" }}
      >
        <Lock size={16} style={{ color: "var(--warning-text)" }} />
      </div>
      <div className="min-w-0">
        <p className="font-syne font-semibold text-[13px] sm:text-[15px]" style={{ color: "var(--warning-text)" }}>
          Viewing Only — Editing Locked
        </p>
        <p className="font-mono text-[11px] sm:text-[12px] mt-1 break-words" style={{ color: "var(--text2)" }}>
          {prettyDate(date)} is more than {EDIT_WINDOW} days ago. This log is read-only.
        </p>
      </div>
    </div>
  );
}

function ViewEmptyBanner({ date }: { date: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 sm:gap-4 py-12 sm:py-16 rounded-2xl px-4"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
    >
      <div
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center"
        style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)" }}
      >
        <Eye size={22} style={{ color: "var(--accent)" }} />
      </div>
      <div className="text-center space-y-2">
        <p className="font-syne font-bold text-[15px] sm:text-[17px]" style={{ color: "var(--text)" }}>
          No log for this date
        </p>
        <p className="font-mono text-[11px] sm:text-[12px]" style={{ color: "var(--text3)" }}>
          {prettyDate(date)}
        </p>
        <p className="font-mono text-[11px] sm:text-[12px]" style={{ color: "var(--text3)" }}>
          This date is beyond {ENTRY_WINDOW} days — no new entries can be added.
          <br />You can still view logs for any past date that was logged.
        </p>
      </div>
    </div>
  );
}

function OneTimeWarningBanner({ date }: { date: string }) {
  return (
    <div
      className="flex items-start gap-3 sm:gap-4 px-4 sm:px-5 py-3 sm:py-4 rounded-2xl"
      style={{ background: "color-mix(in srgb, var(--warning-text) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 28%, transparent)" }}
    >
      <div
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
        style={{ background: "color-mix(in srgb, var(--warning-text) 15%, transparent)" }}
      >
        <AlertTriangle size={16} style={{ color: "var(--warning-text)" }} />
      </div>
      <div className="min-w-0">
        <p className="font-syne font-semibold text-[13px] sm:text-[15px]" style={{ color: "var(--warning-text)" }}>
          One-Time Entry — Cannot Be Edited Later
        </p>
        <p className="font-mono text-[11px] sm:text-[12px] mt-1 break-words" style={{ color: "var(--text2)" }}>
          {prettyDate(date)} is {daysAgo(date)} days ago (beyond the {EDIT_WINDOW}-day edit window).
          Once you save this log, <strong>it cannot be changed</strong>. Please double-check your data before saving.
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// HOLIDAY BANNER
// ─────────────────────────────────────────────────────────────────
function HolidayBanner({ date, notes }: { date: string; notes: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 sm:gap-5 py-12 sm:py-16 rounded-2xl px-4"
      style={{ background: "var(--surface)", border: "1px solid color-mix(in srgb, var(--warning-text) 30%, transparent)" }}
    >
      <div
        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center"
        style={{ background: "color-mix(in srgb, var(--warning-text) 12%, transparent)" }}
      >
        <Palmtree size={26} style={{ color: "var(--warning-text)" }} />
      </div>
      <div className="text-center space-y-2 w-full max-w-sm">
        <h2 className="font-syne font-bold text-[18px] sm:text-[20px]" style={{ color: "var(--warning-text)" }}>Holiday 🌴</h2>
        <p className="font-mono text-[12px] sm:text-[13px]" style={{ color: "var(--text2)" }}>{prettyDate(date)}</p>
        {notes && (
          <p
            className="font-mono text-[11px] sm:text-[12px] px-4 py-2 rounded-xl break-words"
            style={{ color: "var(--text2)", background: "color-mix(in srgb, var(--warning-text) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 18%, transparent)" }}
          >
            {notes}
          </p>
        )}
        <p className="font-mono text-[11px] sm:text-[12px]" style={{ color: "var(--text3)" }}>
          Work logging is disabled for this date.
        </p>
      </div>
      <Link
        href="/dashboard/holiday"
        className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl font-mono text-[12px] sm:text-[13px] font-medium no-underline"
        style={{ background: "color-mix(in srgb, var(--warning-text) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 30%, transparent)", color: "var(--warning-text)" }}
      >
        <Palmtree size={14} /> Manage Holidays
      </Link>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// LOG FORM
// ─────────────────────────────────────────────────────────────────
function LogForm({
  selectedDate, dateMode, hasExisting,
  entryTime, setEntryTime, exitTime, setExitTime,
  breaks, setBreaks, notes, setNotes,
  requiredWorkHours, requiredWorkHoursOverride, userDefaultHours,
  onRequiredChange, onRequiredClear,
  isDirty, everSaved, saving, onSave,
  canDelete, onDeleteRequest,
}: {
  selectedDate: string; dateMode: DateMode; hasExisting: boolean;
  entryTime: string; setEntryTime: (v: string) => void;
  exitTime:  string; setExitTime:  (v: string) => void;
  breaks:    BreakEntry[]; setBreaks: React.Dispatch<React.SetStateAction<BreakEntry[]>>;
  notes:     string; setNotes: (v: string) => void;
  requiredWorkHours: number; requiredWorkHoursOverride: number | null; userDefaultHours: number;
  onRequiredChange: (h: number) => void; onRequiredClear: () => void;
  isDirty: boolean; everSaved: boolean; saving: boolean; onSave: () => void;
  canDelete:       boolean;
  onDeleteRequest: () => void;
}) {
  const readOnly  = dateMode === "view-only";
  const isOneTime = dateMode === "one-time-add";

  const [activePicker, setActivePicker] = useState<"entry" | "exit" | null>(null);
  const [showCustom,   setShowCustom]   = useState(false);
  const [customMins,   setCustomMins]   = useState("10");
  const [customLabel,  setCustomLabel]  = useState("");

  const calc = useMemo(() => {
    const em = toMins(entryTime), xm = toMins(exitTime);
    const tb = breaks.reduce((a, b) => a + b.minutes, 0);
    const om = xm > em && em > 0 ? xm - em : 0;
    const pr = Math.max(0, om - tb);
    const rq = requiredWorkHours * 60;
    return {
      totalBreak: tb, officeMins: om, productive: pr,
      remaining: Math.max(0, rq - pr),
      pct:       rq > 0 ? (pr / rq) * 100 : 0,
      overtime:  Math.max(0, pr - rq),
    };
  }, [entryTime, exitTime, breaks, requiredWorkHours]);

  function addQuickBreak(type: "tea" | "lunch", label: string, mins: number) {
    if (readOnly) return;
    setBreaks(p => [...p, { id: uid(), label, minutes: mins, type }]);
  }
  function addCustomBreak() {
    if (readOnly) return;
    const mins = parseInt(customMins, 10);
    if (!mins || mins <= 0) { toast.error("Enter valid minutes"); return; }
    setBreaks(p => [...p, { id: uid(), label: customLabel.trim() || "Custom Break", minutes: mins, type: "custom" }]);
    setShowCustom(false); setCustomMins("10"); setCustomLabel("");
  }

  return (
    <>
      {activePicker && !readOnly && (
        <ClockPicker
          value={activePicker === "entry" ? (entryTime || "09:00") : (exitTime || "18:00")}
          onChange={v => { if (activePicker === "entry") setEntryTime(v); else setExitTime(v); }}
          onClose={() => setActivePicker(null)}
        />
      )}

      {/* Mode banners */}
      {readOnly  && <ViewOnlyBanner date={selectedDate} />}
      {isOneTime && <OneTimeWarningBanner date={selectedDate} />}

      {/* Work done */}
      {calc.pct >= 100 && exitTime && (
        <div
          className="flex items-center gap-3 px-4 sm:px-5 py-3 sm:py-4 rounded-2xl"
          style={{ background: "color-mix(in srgb, var(--success) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 25%, transparent)" }}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: "color-mix(in srgb, var(--success) 15%, transparent)" }}>
            <Zap size={14} style={{ color: "var(--green)" }} />
          </div>
          <p className="font-syne font-bold text-[15px] sm:text-[18px]" style={{ color: "var(--green)" }}>
            {fmtHLabel(requiredWorkHours)} productive hours completed ✓
          </p>
        </div>
      )}

      {/* Time entry */}
      <Card>
        <CardHeader
          icon={Clock} iconColor="var(--accent)" title="Work Hours"
          right={
            readOnly
              ? <div
                  className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg"
                  style={{ background: "color-mix(in srgb, var(--warning-text) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 25%, transparent)" }}
                >
                  <Lock size={10} style={{ color: "var(--warning-text)" }} />
                  <span className="font-mono text-[9px] sm:text-[10px]" style={{ color: "var(--warning-text)" }}>View only</span>
                </div>
              : <span className="font-mono text-[9px] sm:text-[10px]" style={{ color: "var(--text4)" }}>tap to change time</span>
          }
        />
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <TimeButton label="Entry Time" icon={LogIn}  value={entryTime} accentColor="var(--primary)"
            onClick={() => setActivePicker("entry")} readOnly={readOnly} />
          <TimeButton label="Exit Time"  icon={LogOut} value={exitTime}  accentColor="var(--success)"
            onClick={() => setActivePicker("exit")}  readOnly={readOnly} />
        </div>
      </Card>

      {/* Required hours */}
      <RequiredHoursEditor
        value={requiredWorkHours} defaultValue={userDefaultHours}
        hasOverride={requiredWorkHoursOverride !== null}
        onChange={onRequiredChange} onClear={onRequiredClear}
        readOnly={readOnly}
      />

      {/* Breaks */}
      <Card>
        <CardHeader
          icon={Coffee} iconColor="var(--amber)" title="Breaks"
          right={calc.totalBreak > 0
            ? <span
                className="font-mono text-[10px] sm:text-[11px] px-2 py-0.5 rounded-md"
                style={{ color: "var(--amber)", background: "color-mix(in srgb, var(--warning-text) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 25%, transparent)" }}
              >
                Total: {fmtDuration(calc.totalBreak)}
              </span>
            : undefined}
        />

        {!readOnly && (
          <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-3 sm:mb-4">
            <button
              onClick={() => addQuickBreak("tea", "Tea / Coffee", 15)}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-mono text-[11px] sm:text-[12px] hover:-translate-y-0.5 transition-all cursor-pointer"
              style={{ background: "color-mix(in srgb, var(--warning-text) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--warning-text) 28%, transparent)", color: "var(--amber)" }}
              onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--warning-text) 20%, transparent)")}
              onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--warning-text) 10%, transparent)")}
            >
              <Coffee size={12} /> Tea
              <span style={{ color: "var(--text3)", fontSize: "9px" }}>15m</span>
            </button>
            <button
              onClick={() => addQuickBreak("lunch", "Lunch Break", 30)}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-mono text-[11px] sm:text-[12px] hover:-translate-y-0.5 transition-all cursor-pointer"
              style={{ background: "color-mix(in srgb, var(--success) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 25%, transparent)", color: "var(--green)" }}
              onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--success) 20%, transparent)")}
              onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--success) 10%, transparent)")}
            >
              <UtensilsCrossed size={12} /> Lunch
              <span style={{ color: "var(--text3)", fontSize: "9px" }}>30m</span>
            </button>
            <button
              onClick={() => setShowCustom(!showCustom)}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-mono text-[11px] sm:text-[12px] hover:-translate-y-0.5 transition-all cursor-pointer"
              style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--primary) 25%, transparent)", color: "var(--accent2)" }}
              onMouseEnter={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 20%, transparent)")}
              onMouseLeave={e => (e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 10%, transparent)")}
            >
              <Plus size={12} /> Custom
            </button>
          </div>
        )}

        {showCustom && !readOnly && (
          <div
            className="flex flex-col gap-2 p-3 sm:p-4 rounded-xl mb-3 sm:mb-4"
            style={{ background: "var(--bg)", border: "1px solid color-mix(in srgb, var(--primary) 25%, transparent)" }}
          >
            <input
              placeholder="Label (e.g. Prayer Break)" value={customLabel}
              onChange={e => setCustomLabel(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addCustomBreak()}
              className="w-full rounded-xl px-3 py-2 font-mono text-[12px] sm:text-[13px] focus:outline-none"
              style={{ background: "var(--surface)", border: "1px solid var(--border2)", color: "var(--text)" }}
              onFocus={e => (e.currentTarget.style.borderColor = "var(--accent)")}
              onBlur={e  => (e.currentTarget.style.borderColor = "var(--border2)")}
            />
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="number" min="1" max="480" value={customMins}
                onChange={e => setCustomMins(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addCustomBreak()}
                className="w-20 rounded-xl px-3 py-2 font-mono text-[12px] sm:text-[13px] focus:outline-none text-center"
                style={{ background: "var(--surface)", border: "1px solid var(--border2)", color: "var(--text)" }}
                onFocus={e => (e.currentTarget.style.borderColor = "var(--accent)")}
                onBlur={e  => (e.currentTarget.style.borderColor = "var(--border2)")}
              />
              <span className="font-mono text-[11px] sm:text-[12px]" style={{ color: "var(--text3)" }}>min</span>
              <button
                onClick={addCustomBreak}
                className="px-3 sm:px-4 py-2 rounded-xl text-on-primary font-mono text-[11px] sm:text-[12px] font-medium cursor-pointer border-none"
                style={{ background: "var(--accent)" }}
              >Add</button>
              <button
                onClick={() => { setShowCustom(false); setCustomMins("10"); setCustomLabel(""); }}
                className="bg-transparent border-none cursor-pointer p-0"
                style={{ color: "var(--text3)" }}
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {breaks.length > 0 && (
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {breaks.map(br => (
              <BreakChip
                key={br.id} br={br}
                onRemove={() => !readOnly && setBreaks(p => p.filter(b => b.id !== br.id))}
                readOnly={readOnly}
              />
            ))}
          </div>
        )}
      </Card>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {[
          { label: "Office Time",  value: fmtDuration(calc.officeMins), color: "var(--text2)",  icon: CalendarDays, bg: "var(--surface2)"       },
          { label: "Break Time",   value: fmtDuration(calc.totalBreak), color: "var(--amber)",  icon: Coffee,       bg: "color-mix(in srgb, var(--warning-text) 12%, transparent)"  },
          { label: "Productive",   value: fmtDuration(calc.productive), color: "var(--accent)", icon: Zap,          bg: "color-mix(in srgb, var(--primary) 12%, transparent)" },
          {
            label: calc.pct >= 100 ? "Completed!" : "Remaining",
            value: calc.pct >= 100 ? "Done ✓" : fmtDuration(calc.remaining),
            color: calc.pct >= 100 ? "var(--green)" : "var(--warning-text)",
            icon:  calc.pct >= 100 ? Zap : Clock,
            bg:    calc.pct >= 100 ? "color-mix(in srgb, var(--success) 12%, transparent)" : "color-mix(in srgb, var(--warning-text) 14%, transparent)",
          },
        ].map(({ label, value, color, icon: Icon, bg }) => (
          <div
            key={label}
            className="rounded-2xl p-3 sm:p-4 flex flex-col gap-1.5 sm:gap-2"
            style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-widest leading-tight" style={{ color: "var(--text3)" }}>{label}</span>
              <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg flex items-center justify-center shrink-0" style={{ background: bg }}>
                <Icon size={11} style={{ color }} />
              </div>
            </div>
            <p className={`font-syne font-extrabold ${label === "Remaining" ? "text-[18px] sm:text-[22px]" : "text-[16px] sm:text-[20px]"} leading-none tabular-nums`} style={{ color }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Overtime */}
      {exitTime && calc.overtime > 0 && (
        <div
          className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 sm:py-4 rounded-2xl flex-wrap"
          style={{ background: "color-mix(in srgb, var(--success) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 25%, transparent)" }}
        >
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: "color-mix(in srgb, var(--success) 15%, transparent)" }}>
              <TrendingUp size={14} style={{ color: "var(--success)" }} />
            </div>
            <div>
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest" style={{ color: "var(--success)" }}>Overtime</p>
              <p className="font-syne font-bold text-[15px] sm:text-[18px]" style={{ color: "var(--text)" }}>
                Extra {fmtDuration(calc.overtime)} worked 🎉
              </p>
            </div>
          </div>
          <p className="font-syne font-extrabold text-[18px] sm:text-[22px]" style={{ color: "var(--success)" }}>
            +{fmtDuration(calc.overtime)}
          </p>
        </div>
      )}

      {exitTime && calc.pct < 100 && calc.productive > 0 && (
        <div
          className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 sm:py-4 rounded-2xl flex-wrap"
          style={{ background: "color-mix(in srgb, var(--danger-text) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--danger-text) 25%, transparent)" }}
        >
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: "color-mix(in srgb, var(--danger-text) 15%, transparent)" }}>
              <Clock size={14} style={{ color: "var(--danger-text)" }} />
            </div>
            <div>
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest" style={{ color: "var(--danger-text)" }}>Short of Target</p>
              <p className="font-syne font-bold text-[15px] sm:text-[18px]" style={{ color: "var(--text)" }}>
                {fmtDuration(calc.remaining)} below {fmtHLabel(requiredWorkHours)} target
              </p>
            </div>
          </div>
          <p className="font-syne font-extrabold text-[18px] sm:text-[22px]" style={{ color: "var(--danger-text)" }}>
            -{fmtDuration(calc.remaining)}
          </p>
        </div>
      )}

      {/* Progress bar */}
      {(entryTime || exitTime) && (
        <div
          className="rounded-2xl px-4 sm:px-5 py-3 sm:py-4 space-y-2"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-mono text-[10px] sm:text-[11px]" style={{ color: "var(--text3)" }}>
              Daily progress — {fmtHLabel(requiredWorkHours)} target
              {requiredWorkHoursOverride !== null && (
                <span style={{ color: "var(--accent)" }}> · custom</span>
              )}
            </span>
            <span className="font-mono text-[10px] sm:text-[11px] font-semibold" style={{ color: "var(--text2)" }}>
              {Math.min(100, Math.round(calc.pct))}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--border2)" }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width:      `${Math.min(100, calc.pct)}%`,
                background: calc.pct >= 100 ? "var(--success)" : calc.pct >= 60 ? "var(--primary)" : "var(--warning-text)",
              }}
            />
          </div>
        </div>
      )}

      {/* Notes */}
      <Card>
        <label className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest block mb-2 sm:mb-3" style={{ color: "var(--text3)" }}>
          Notes {readOnly ? "(read-only)" : "(optional)"}
        </label>
        <textarea
          rows={3} value={notes}
          onChange={e => !readOnly && setNotes(e.target.value)}
          placeholder={readOnly ? "No notes for this day." : "What did you work on this day?"}
          readOnly={readOnly}
          className="w-full rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 font-mono text-[12px] sm:text-[13px] resize-none focus:outline-none"
          style={{
            background: readOnly ? "var(--surface2)" : "var(--bg)",
            border: "1px solid var(--border2)",
            color: readOnly ? "var(--text3)" : "var(--text)",
            cursor: readOnly ? "default" : "text",
          }}
          onFocus={e => { if (!readOnly) e.currentTarget.style.borderColor = "var(--accent)"; }}
          onBlur={e  => (e.currentTarget.style.borderColor = "var(--border2)")}
        />
      </Card>

      {/* ── Save row + Delete button ─────────────────────────── */}
      <div className="flex items-center justify-between gap-2 sm:gap-3 flex-wrap">

        {/* Delete button — left side, only when canDelete is true */}
        {canDelete && (
          <button
            onClick={onDeleteRequest}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-[12px] sm:text-[13px] border-none transition-all cursor-pointer"
            style={{
              background: "color-mix(in srgb, var(--danger-text) 10%, transparent)",
              border:     "1px solid color-mix(in srgb, var(--danger-text) 28%, transparent)",
              color:      "var(--danger-text)",
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = "color-mix(in srgb, var(--danger-text) 20%, transparent)";
              (e.currentTarget as HTMLElement).style.borderColor = "color-mix(in srgb, var(--danger-text) 50%, transparent)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = "color-mix(in srgb, var(--danger-text) 10%, transparent)";
              (e.currentTarget as HTMLElement).style.borderColor = "color-mix(in srgb, var(--danger-text) 28%, transparent)";
            }}
          >
            <Trash2 size={13} /> Delete Entry
          </button>
        )}

        {/* Save controls — right side */}
        {!readOnly && (
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap ml-auto">
            {everSaved && !isDirty && (
              <div className="flex items-center gap-1.5">
                <CheckCircle2 size={13} style={{ color: "var(--green)" }} />
                <span className="font-mono text-[11px] sm:text-[12px]" style={{ color: "var(--text3)" }}>
                  {hasExisting ? "All changes saved" : "Log saved"}
                </span>
              </div>
            )}
            {isDirty && (
              <span className="font-mono text-[10px] sm:text-[11px]" style={{ color: "var(--amber)" }}>● Unsaved changes</span>
            )}
            <button
              onClick={onSave}
              disabled={saving || !isDirty}
              className="flex items-center gap-2 px-5 sm:px-8 py-3 sm:py-3.5 rounded-xl font-mono font-medium text-[12px] sm:text-[14px] border-none transition-all"
              style={{
                background: isDirty ? (isOneTime ? "var(--warning-text)" : "var(--accent)") : "var(--border2)",
                boxShadow:  isDirty ? `0 0 24px ${isOneTime ? "color-mix(in srgb, var(--danger-text) 35%, transparent)" : "color-mix(in srgb, var(--primary) 35%, transparent)"}` : "none",
                cursor:     isDirty ? "pointer" : "not-allowed",
                opacity:    isDirty ? 1 : 0.55,
                color:      isDirty ? "var(--on-primary)" : "var(--text3)",
              }}
              onMouseEnter={e => { if (isDirty) (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "none"; }}
            >
              {saving
                ? <><RefreshCw size={14} className="animate-spin" /> Saving...</>
                : hasExisting
                ? <><PencilLine size={14} /> Update Log</>
                : isOneTime
                ? <><Save size={14} /> Save (One-Time)</>
                : <><Save size={14} /> Save Log</>
              }
            </button>
          </div>
        )}

        {/* Delete-only row when read-only and can delete */}
        {readOnly && !canDelete && null}
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────
// MOBILE DATE HEADER
// ─────────────────────────────────────────────────────────────────
function MobileDateHeader({
  selectedDate, fetching, isHoliday, dateMode, hasExisting,
}: {
  selectedDate: string; fetching: boolean; isHoliday: boolean;
  dateMode: DateMode; hasExisting: boolean;
}) {
  const today = localToday();
  const age   = daysAgo(selectedDate);

  const badgeInfo = useMemo(() => {
    if (fetching)    return null;
    if (isHoliday)   return { icon: Palmtree,     color: "var(--warning-text)", bg: "color-mix(in srgb, var(--warning-text) 12%, transparent)",  border: "color-mix(in srgb, var(--warning-text) 25%, transparent)",  label: "Holiday"      };
    switch (dateMode) {
      case "view-only":         return { icon: Lock,          color: "var(--warning-text)",       bg: "color-mix(in srgb, var(--warning-text) 12%, transparent)",  border: "color-mix(in srgb, var(--warning-text) 25%, transparent)",  label: "View only"    };
      case "view-empty":        return { icon: Eye,           color: "var(--text3)",  bg: "var(--surface2)",        border: "var(--border)",           label: "No log"       };
      case "one-time-add":      return { icon: AlertTriangle, color: "var(--warning-text)",       bg: "color-mix(in srgb, var(--warning-text) 12%, transparent)",  border: "color-mix(in srgb, var(--warning-text) 25%, transparent)",  label: "One-time add" };
      case "editable-existing": return { icon: PencilLine,    color: "var(--accent)", bg: "color-mix(in srgb, var(--primary) 10%, transparent)", border: "color-mix(in srgb, var(--primary) 25%, transparent)", label: "Editing log"  };
      case "editable-new":      return { icon: FilePlus2,     color: "var(--green)",  bg: "color-mix(in srgb, var(--success) 10%, transparent)", border: "color-mix(in srgb, var(--success) 25%, transparent)",  label: "New entry"    };
    }
  }, [fetching, isHoliday, dateMode]);

  return (
    <div
      className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
    >
      <div className="min-w-0">
        <p className="font-syne font-bold text-[13px] leading-snug truncate" style={{ color: "var(--text)" }}>
          {prettyDateShort(selectedDate)}
        </p>
        {!fetching && !isHoliday && (
          <p className="font-mono text-[10px] mt-0.5" style={{ color: "var(--text3)" }}>
            {age <= 0 ? "Today — fully editable"
             : age <= EDIT_WINDOW ? `${age}d ago — editable`
             : age <= ENTRY_WINDOW && !hasExisting ? `${age}d ago — one-time add`
             : age > EDIT_WINDOW && hasExisting ? `${age}d ago — view only`
             : `${age}d ago — cannot add`}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
        {fetching
          ? <RefreshCw size={12} className="animate-spin" style={{ color: "var(--text3)" }} />
          : badgeInfo && (() => {
              const { icon: BadgeIcon, color, bg, border, label } = badgeInfo;
              return (
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                  style={{ background: bg, border: `1px solid ${border}` }}
                >
                  <BadgeIcon size={10} style={{ color }} />
                  <span className="font-mono text-[10px]" style={{ color }}>{label}</span>
                </div>
              );
            })()
        }
        {selectedDate === today && (
          <span
            className="font-mono text-[10px] px-2 py-0.5 rounded-full"
            style={{ background: "color-mix(in srgb, var(--primary) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--primary) 30%, transparent)", color: "var(--accent)" }}
          >
            Today
          </span>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────
export default function DateWisePage() {
  const today = localToday();

  const [selectedDate, setSelectedDate] = useState(today);
  const [entryTime,    setEntryTime]    = useState("");
  const [exitTime,     setExitTime]     = useState("");
  const [breaks,       setBreaks]       = useState<BreakEntry[]>([]);
  const [notes,        setNotes]        = useState("");
  const [saving,       setSaving]       = useState(false);
  const [fetching,     setFetching]     = useState(false);

  const [hasExisting,   setHasExisting]   = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<SavedSnapshot>(EMPTY_SNAPSHOT);
  const [everSaved,     setEverSaved]     = useState(false);

  const [requiredWorkHours,         setRequiredWorkHours]         = useState(8.5);
  const [requiredWorkHoursOverride, setRequiredWorkHoursOverride] = useState<number | null>(null);
  const [userDefaultHours,          setUserDefaultHours]          = useState(8.5);

  const [isHoliday,    setIsHoliday]    = useState(false);
  const [holidayNotes, setHolidayNotes] = useState("");

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting,        setDeleting]        = useState(false);

  // Mobile calendar drawer state
  const [calOpen, setCalOpen] = useState(false);

  const calRef = useRef<CalendarHandle>(null);

  const age = daysAgo(selectedDate);

  const dateMode: DateMode = useMemo(() => {
    if (isHoliday) return "view-only";
    const a = daysAgo(selectedDate);
    if (hasExisting) {
      return a <= EDIT_WINDOW ? "editable-existing" : "view-only";
    } else {
      if (a > ENTRY_WINDOW) return "view-empty";
      if (a > EDIT_WINDOW)  return "one-time-add";
      return "editable-new";
    }
  }, [selectedDate, hasExisting, isHoliday]);

  // Show delete button when: there is an existing entry, it is not a holiday,
  // and the date is within the last DELETE_WINDOW days (not future).
  const canDelete = useMemo(() => {
    if (!hasExisting) return false;
    if (isHoliday)    return false;          // holidays use the holiday management page
    const a = daysAgo(selectedDate);
    return a >= 0 && a <= DELETE_WINDOW;
  }, [hasExisting, isHoliday, selectedDate]);

  const isDirty = useMemo(() => {
    if (dateMode === "view-only" || dateMode === "view-empty") return false;
    if (!everSaved) return !!(entryTime || exitTime || breaks.length || notes.trim() ||
      Math.abs(requiredWorkHours - userDefaultHours) > 0.01);
    return (
      entryTime           !== savedSnapshot.entryTime           ||
      exitTime            !== savedSnapshot.exitTime            ||
      notes.trim()        !== savedSnapshot.notes               ||
      breaksToKey(breaks) !== savedSnapshot.breaksKey           ||
      Math.abs(requiredWorkHours - savedSnapshot.requiredWorkHours) > 0.01
    );
  }, [dateMode, entryTime, exitTime, breaks, notes, savedSnapshot, everSaved, requiredWorkHours, userDefaultHours]);

  function onRequiredChange(h: number) {
    setRequiredWorkHours(h);
    setRequiredWorkHoursOverride(h);
  }
  function onRequiredClear() {
    setRequiredWorkHours(userDefaultHours);
    setRequiredWorkHoursOverride(null);
  }

  const fetchLog = useCallback(async (date: string) => {
    setFetching(true);
    setEntryTime(""); setExitTime(""); setBreaks([]); setNotes("");
    setSavedSnapshot(EMPTY_SNAPSHOT); setEverSaved(false); setHasExisting(false);
    setIsHoliday(false); setHolidayNotes(""); setRequiredWorkHoursOverride(null);

    try {
      const [logRes, userRes] = await Promise.all([
        fetch(`/api/work/date?date=${date}`),
        fetch("/api/work/today"),
      ]);
      const [logData, userData] = await Promise.all([logRes.json(), userRes.json()]);

      const defHours: number = userData?.defaults?.requiredWorkHours ?? 8.5;
      setUserDefaultHours(defHours);
      setRequiredWorkHours(defHours);

      if (logData.success && logData.data) {
        const d = logData.data;
        if (d.isHoliday) {
          setIsHoliday(true); setHolidayNotes(d.notes || ""); setHasExisting(true); return;
        }

        const effectiveH: number     = d.requiredWorkHours ?? defHours;
        const overrideH: number|null = d.requiredWorkHoursOverride ?? null;
        setRequiredWorkHours(effectiveH);
        setRequiredWorkHoursOverride(overrideH);

        const loadedEntry  = isoToHHMM(d.entryTime);
        const loadedExit   = isoToHHMM(d.exitTime);
        const loadedNotes  = d.notes || "";
        const loadedBreaks: BreakEntry[] = (d.breaks || []).map((b: any) => ({
          id:      uid(),
          label:   b.label || (b.type === "tea" ? "Tea Break" : b.type === "lunch" ? "Lunch Break" : "Custom Break"),
          minutes: Math.round(b.duration / 60),
          type:    b.type || "custom",
        }));

        setEntryTime(loadedEntry); setExitTime(loadedExit);
        setNotes(loadedNotes);    setBreaks(loadedBreaks);
        setSavedSnapshot({
          entryTime: loadedEntry, exitTime: loadedExit,
          notes: loadedNotes.trim(), breaksKey: breaksToKey(loadedBreaks),
          requiredWorkHours: effectiveH,
        });
        setHasExisting(true); setEverSaved(true);
      }
    } catch {
      toast.error("Failed to fetch log for this date");
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => { fetchLog(selectedDate); }, [selectedDate, fetchLog]);

  // Close calendar drawer when a date is selected on mobile
  function handleDateChange(date: string) {
    setSelectedDate(date);
    setCalOpen(false);
  }

  const handleSave = async () => {
    if (!entryTime) { toast.error("Entry time is required"); return; }
    if (!isDirty)   return;

    setSaving(true);
    try {
      let cursor = entryTime;
      const apiBreaks = breaks.map(b => {
        const start = cursor, end = addMinsToTime(start, b.minutes);
        cursor = end;
        return { start, end, type: b.type, label: b.label };
      });
      const res  = await fetch("/api/work/save-date", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          date: selectedDate, entryTime,
          exitTime: exitTime || null, breaks: apiBreaks, notes,
          requiredWorkHours: requiredWorkHoursOverride,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(hasExisting ? "Log updated ✓" : "Log saved! 🎉");
        const savedH = data.data?.requiredWorkHours ?? requiredWorkHours;
        setSavedSnapshot({ entryTime, exitTime, notes: notes.trim(), breaksKey: breaksToKey(breaks), requiredWorkHours: savedH });
        setEverSaved(true); setHasExisting(true);
        calRef.current?.refreshDots();
      } else {
        toast.error(data.message || "Save failed");
      }
    } catch {
      toast.error("Network error — try again");
    } finally {
      setSaving(false);
    }
  };

  // ── Delete handler ───────────────────────────────────────────
  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      const res  = await fetch(`/api/work/date?date=${selectedDate}`, { method: "DELETE" });
      const data = await res.json();

      if (data.success) {
        toast.success("Entry deleted successfully");
        setShowDeleteModal(false);
        // Reset all form state to reflect the now-empty date
        setEntryTime(""); setExitTime(""); setBreaks([]); setNotes("");
        setSavedSnapshot(EMPTY_SNAPSHOT); setEverSaved(false); setHasExisting(false);
        setRequiredWorkHoursOverride(null); setRequiredWorkHours(userDefaultHours);
        // Refresh calendar dots so the green dot disappears
        calRef.current?.refreshDots();
      } else {
        toast.error(data.message || "Delete failed");
        setShowDeleteModal(false);
      }
    } catch {
      toast.error("Network error — try again");
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  const statusBadge = useMemo(() => {
    if (fetching)    return null;
    if (isHoliday)   return { icon: Palmtree,     color: "var(--warning-text)",        bg: "color-mix(in srgb, var(--warning-text) 12%, transparent)",    border: "color-mix(in srgb, var(--warning-text) 25%, transparent)",    label: "Holiday"             };
    switch (dateMode) {
      case "view-only":         return { icon: Lock,          color: "var(--warning-text)",        bg: "color-mix(in srgb, var(--warning-text) 12%, transparent)",    border: "color-mix(in srgb, var(--warning-text) 25%, transparent)",    label: "View only"           };
      case "view-empty":        return { icon: Eye,           color: "var(--text3)",   bg: "var(--surface2)",          border: "var(--border)",            label: "No log"              };
      case "one-time-add":      return { icon: AlertTriangle, color: "var(--warning-text)",        bg: "color-mix(in srgb, var(--warning-text) 12%, transparent)",    border: "color-mix(in srgb, var(--warning-text) 25%, transparent)",    label: "One-time add"        };
      case "editable-existing": return { icon: PencilLine,    color: "var(--accent)",  bg: "color-mix(in srgb, var(--primary) 10%, transparent)",   border: "color-mix(in srgb, var(--primary) 25%, transparent)",   label: "Editing log"         };
      case "editable-new":      return { icon: FilePlus2,     color: "var(--green)",   bg: "color-mix(in srgb, var(--success) 10%, transparent)",    border: "color-mix(in srgb, var(--success) 25%, transparent)",    label: "New entry"           };
    }
  }, [fetching, isHoliday, dateMode]);

  return (
    <div className="max-w-6xl mx-auto pb-6 px-3 sm:px-0">

      {/* Delete confirm modal */}
      {showDeleteModal && (
        <DeleteConfirmModal
          date={selectedDate}
          onConfirm={handleDeleteConfirm}
          onCancel={() => !deleting && setShowDeleteModal(false)}
          deleting={deleting}
        />
      )}

      {/* PAGE HEADER */}
      <div className="mb-4 sm:mb-5">
        <h1 className="font-syne font-extrabold text-[18px] sm:text-[22px] tracking-tight" style={{ color: "var(--text)" }}>
          Date-Wise Log
        </h1>
        <p className="font-mono text-[11px] sm:text-[12px] mt-0.5" style={{ color: "var(--text3)" }}>
          View any date · Add within {ENTRY_WINDOW} days · Edit within {EDIT_WINDOW} days
        </p>
      </div>

      {/* ── MOBILE: Toggle calendar button ─────────────────────── */}
      <div className="lg:hidden mb-3">
        <button
          onClick={() => setCalOpen(v => !v)}
          className="w-full flex items-center justify-between px-4 py-3 rounded-2xl font-mono text-[12px] cursor-pointer border-none transition-all"
          style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text2)" }}
        >
          <div className="flex items-center gap-2">
            <CalendarDays size={14} style={{ color: "var(--accent)" }} />
            <span>{calOpen ? "Close calendar" : "Open calendar"}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-syne font-bold text-[12px]" style={{ color: "var(--text)" }}>
              {shortDate(selectedDate)}
            </span>
            <ChevronRight
              size={14}
              style={{
                color: "var(--text3)",
                transform: calOpen ? "rotate(90deg)" : "none",
                transition: "transform 0.2s ease",
              }}
            />
          </div>
        </button>

        {/* Mobile calendar drawer */}
        {calOpen && (
          <div className="mt-2">
            <CalendarPicker ref={calRef} value={selectedDate} onChange={handleDateChange} />
          </div>
        )}
      </div>

      {/* ── MOBILE: Current date info bar ──────────────────────── */}
      <div className="lg:hidden mb-3">
        <MobileDateHeader
          selectedDate={selectedDate}
          fetching={fetching}
          isHoliday={isHoliday}
          dateMode={dateMode}
          hasExisting={hasExisting}
        />
      </div>

      {/* ── MAIN LAYOUT ────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-5 items-start">

        {/* LEFT — sticky sidebar (desktop only) */}
        <div className="hidden lg:flex w-[300px] shrink-0 flex-col gap-3 sticky top-5">

          <CalendarPicker ref={calRef} value={selectedDate} onChange={setSelectedDate} />

          {/* Selected date info */}
          <div
            className="rounded-2xl px-4 py-3 space-y-2"
            style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
          >
            <p className="font-mono text-[10px] uppercase tracking-widest" style={{ color: "var(--text3)" }}>Selected</p>
            <p className="font-syne font-bold text-[14px] leading-snug" style={{ color: "var(--text)" }}>
              {prettyDate(selectedDate)}
            </p>
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              {fetching ? (
                <div className="flex items-center gap-1.5">
                  <RefreshCw size={11} className="animate-spin" style={{ color: "var(--text3)" }} />
                  <span className="font-mono text-[11px]" style={{ color: "var(--text3)" }}>Loading…</span>
                </div>
              ) : statusBadge ? (() => {
                const { icon: BadgeIcon, color, bg, border, label } = statusBadge;
                return (
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                    style={{ background: bg, border: `1px solid ${border}` }}
                  >
                    <BadgeIcon size={10} style={{ color }} />
                    <span className="font-mono text-[10px]" style={{ color }}>{label}</span>
                  </div>
                );
              })() : null}
              {selectedDate === today && (
                <span
                  className="font-mono text-[10px] px-2 py-0.5 rounded-full"
                  style={{ background: "color-mix(in srgb, var(--primary) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--primary) 30%, transparent)", color: "var(--accent)" }}
                >
                  Today
                </span>
              )}
            </div>
          </div>

          {/* Access rules card */}
          <div
            className="rounded-2xl px-4 py-3 space-y-2"
            style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
          >
            <p className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: "var(--text3)" }}>Access Rules</p>
            {[
              { label: "View any date",              detail: "All history",              icon: Eye,          color: "var(--text3)"  },
              { label: `Add new entry`,              detail: `Within ${ENTRY_WINDOW} days`, icon: FilePlus2,    color: "var(--green)"  },
              { label: `30–${ENTRY_WINDOW} days ago`,detail: "One-time only",            icon: AlertTriangle,color: "var(--warning-text)"       },
              { label: `Edit existing`,              detail: `Within ${EDIT_WINDOW} days`,  icon: PencilLine,   color: "var(--accent)" },
              { label: `Delete entry`,               detail: `Within ${DELETE_WINDOW} days`, icon: Trash2,      color: "var(--danger-text)"       },
            ].map(({ label, detail, icon: RuleIcon, color }) => (
              <div key={label} className="flex items-center gap-2">
                <RuleIcon size={11} style={{ color }} />
                <div className="flex flex-1 items-center justify-between">
                  <span className="font-mono text-[11px]" style={{ color: "var(--text2)" }}>{label}</span>
                  <span className="font-mono text-[10px]" style={{ color: "var(--text4)" }}>{detail}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Current date status */}
          {!fetching && !isHoliday && (
            <div
              className="rounded-2xl px-4 py-3"
              style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <p className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: "var(--text3)" }}>
                This date
              </p>
              <div className="space-y-1">
                {age <= 0 && (
                  <p className="font-mono text-[11px]" style={{ color: "var(--green)" }}>Today — fully editable</p>
                )}
                {age > 0 && age <= EDIT_WINDOW && (
                  <p className="font-mono text-[11px]" style={{ color: "var(--green)" }}>
                    {age} day{age > 1 ? "s" : ""} ago — fully editable
                  </p>
                )}
                {age > EDIT_WINDOW && age <= ENTRY_WINDOW && !hasExisting && (
                  <p className="font-mono text-[11px]" style={{ color: "var(--warning-text)" }}>
                    {age} days ago — one-time add only
                  </p>
                )}
                {age > EDIT_WINDOW && hasExisting && (
                  <p className="font-mono text-[11px]" style={{ color: "var(--warning-text)" }}>
                    {age} days ago — view only
                  </p>
                )}
                {age > ENTRY_WINDOW && !hasExisting && (
                  <p className="font-mono text-[11px]" style={{ color: "var(--text4)" }}>
                    {age} days ago — cannot add
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Refresh */}
          <button
            onClick={() => fetchLog(selectedDate)} disabled={fetching}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-mono text-[12px] cursor-pointer transition-all border-none"
            style={{ background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text2)" }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.borderColor = "color-mix(in srgb, var(--primary) 40%, transparent)";
              (e.currentTarget as HTMLElement).style.color       = "var(--text)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
              (e.currentTarget as HTMLElement).style.color       = "var(--text2)";
            }}
          >
            <RefreshCw size={12} className={fetching ? "animate-spin" : ""} />
            {fetching ? "Loading..." : "Refresh"}
          </button>
        </div>

        {/* RIGHT — form panel */}
        <div className="flex-1 min-w-0 space-y-3 sm:space-y-5 w-full">

          {/* Mobile refresh button */}
          <div className="lg:hidden">
            <button
              onClick={() => fetchLog(selectedDate)} disabled={fetching}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-mono text-[12px] cursor-pointer transition-all border-none"
              style={{ background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text2)" }}
            >
              <RefreshCw size={12} className={fetching ? "animate-spin" : ""} />
              {fetching ? "Loading..." : "Refresh log"}
            </button>
          </div>

          {fetching && (
            <div
              className="flex items-center justify-center py-16 sm:py-24 rounded-2xl"
              style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <div className="flex flex-col items-center gap-4">
                <div
                  className="w-8 h-8 rounded-full border-2 animate-spin"
                  style={{ borderColor: "var(--accent)", borderTopColor: "transparent" }}
                />
                <p className="font-mono text-[12px] sm:text-[13px]" style={{ color: "var(--text3)" }}>
                  Fetching log for {shortDate(selectedDate)}…
                </p>
              </div>
            </div>
          )}

          {!fetching && isHoliday && <HolidayBanner date={selectedDate} notes={holidayNotes} />}

          {!fetching && !isHoliday && dateMode === "view-empty" && (
            <ViewEmptyBanner date={selectedDate} />
          )}

          {!fetching && !isHoliday && dateMode !== "view-empty" && (
            <LogForm
              selectedDate={selectedDate}
              dateMode={dateMode}
              hasExisting={hasExisting}
              entryTime={entryTime}   setEntryTime={setEntryTime}
              exitTime={exitTime}     setExitTime={setExitTime}
              breaks={breaks}         setBreaks={setBreaks}
              notes={notes}           setNotes={setNotes}
              requiredWorkHours={requiredWorkHours}
              requiredWorkHoursOverride={requiredWorkHoursOverride}
              userDefaultHours={userDefaultHours}
              onRequiredChange={onRequiredChange}
              onRequiredClear={onRequiredClear}
              isDirty={isDirty}
              everSaved={everSaved}
              saving={saving}
              onSave={handleSave}
              canDelete={canDelete}
              onDeleteRequest={() => setShowDeleteModal(true)}
            />
          )}
        </div>
      </div>
    </div>
  );
}