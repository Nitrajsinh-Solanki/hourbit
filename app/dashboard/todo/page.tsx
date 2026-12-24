"use client";
// app/dashboard/todo/page.tsx
// COMPLETE VERSION WITH TOMORROW'S TASKS FEATURE

import { useEffect, useState, useRef, useCallback } from "react";
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Pencil,
  CheckCheck,
  History,
  ListTodo,
  X,
  Check,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { buildTodoDeleteUrl } from "@/app/lib/todo-utils.mjs";
import { addDaysToDateKey, formatDateKey, formatDateInTimeZone, formatTimeInTimeZone, getDateKeyInTimeZone } from "@/app/lib/date-utils.mjs";
import { DestructiveDialog } from "@/app/components/ui/Dialog";

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_TASKS = 20;
const MAX_CHAR  = 150;

// ─── Types ────────────────────────────────────────────────────────────────────

interface Task {
  id:          string;
  text:        string;
  category:    "personal" | "work";
  completed:   boolean;
  createdAt:   string;
  completedAt: string | null;
}

interface HistoryDay {
  date:       string;
  tasks:      Task[];
  totalTasks: number;
  completed:  number;
}

// ─── Motivational Messages ────────────────────────────────────────────────────

const ALL_DONE_MESSAGES = [
  "hey {name}, today was handled properly. keep building this rhythm.",
  "solid work, {name}. consistency like this compounds fast.",
  "well done, {name}. one more day that actually counted.",
  "clean execution, {name}. no wasted effort today.",
  "you followed through today, {name}. that matters more than motivation.",
  "good work, {name}. discipline showed up today.",
  "everything done, {name}. that's a strong standard.",
  "another completed day, {name}. this is how progress looks.",
  "you did what you said you would, {name}. respect.",
  "steady progress, {name}. keep stacking days like this.",
  "today moved forward because you did, {name}.",
  "great finish, {name}. keep protecting this focus.",
  "this is how results are built, {name}. one day at a time.",
  "nothing flashy, just real progress. good work, {name}.",
  "you stayed consistent today, {name}. that's rare.",
  "this is what discipline feels like, {name}.",
  "another solid day, {name}. don't break the chain.",
  "today wasn't wasted. that's already a win, {name}.",
  "good execution, {name}. clean and focused.",
  "you showed up properly today, {name}. keep that standard.",
  "all done, {name}. this level of efficiency is slightly suspicious.",
  "everything finished, {name}. even procrastination gave up.",
  "task list cleared, {name}. didn't expect that honestly.",
  "well well, {name}. look at you being consistent.",
  "you actually finished everything, {name}. rare moment.",
  "0 tasks left, {name}. chaos avoided today.",
  "hey {name}, aaj ka kaam proper complete hua. keep going.",
  "aaj ka din waste nahi gaya, {name}. that's solid.",
  "kaam finish ho gaya, {name}. good control today.",
  "aaj ka output strong tha, {name}. continue this.",
  "you did the work today, {name}. that's what changes everything.",
  "motivation comes and goes. today you relied on discipline, {name}.",
  "this is how self-respect is built, {name}.",
  "you chose action over comfort today, {name}.",
  "progress isn't loud. today proved that, {name}.",
];

function getMotivationalToast(name: string): string {
  const msg = ALL_DONE_MESSAGES[Math.floor(Math.random() * ALL_DONE_MESSAGES.length)];
  return msg.replace("{name}", name.split(" ")[0] || name);
}

// ─── Date helpers ─────────────────────────────────────────────────────────────

function todayISO(): string {
  return getDateKeyInTimeZone();
}

function tomorrowISO(fromDate = todayISO()): string {
  return addDaysToDateKey(fromDate, 1);
}

function fmtDate(iso: string): string {
  return formatDateKey(iso, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

function isYesterday(iso: string, today = todayISO()): boolean {
  return iso === addDaysToDateKey(today, -1);
}

function useIndiaToday(): string {
  const [today, setToday] = useState(() => todayISO());
  useEffect(() => {
    const syncToday = () => {
      const next = todayISO();
      setToday((current) => current === next ? current : next);
    };
    const interval = window.setInterval(syncToday, 5_000);
    window.addEventListener("focus", syncToday);
    document.addEventListener("visibilitychange", syncToday);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", syncToday);
      document.removeEventListener("visibilitychange", syncToday);
    };
  }, []);
  return today;
}

// ─── Motivational Toast Component ─────────────────────────────────────────────

function MotivationalToast({ message, onDone }: { message: string; onDone: () => void }) {
  const [visible, setVisible]   = useState(true);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p <= 0) {
          clearInterval(interval);
          setVisible(false);
          setTimeout(() => onDone(), 0);
          return 0;
        }
        return p - 1;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [onDone]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-6 right-4 z-[999] w-[calc(100vw-2rem)] max-w-sm"
      style={{ filter: "drop-shadow(0 8px 40px color-mix(in srgb, var(--primary) 40%, transparent))" }}
    >
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background:     "linear-gradient(135deg, color-mix(in srgb, var(--primary) 97%, transparent) 0%, color-mix(in srgb, var(--muted) 97%, transparent) 100%)",
          border:         "1px solid color-mix(in srgb, var(--primary) 45%, transparent)",
          backdropFilter: "blur(20px)",
        }}
      >
        <div className="px-4 pt-4 pb-2 flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
            style={{
              background: "linear-gradient(135deg, color-mix(in srgb, var(--primary) 35%, transparent), color-mix(in srgb, var(--success) 35%, transparent))",
              border:     "1px solid color-mix(in srgb, var(--primary) 30%, transparent)",
            }}
          >
            <Sparkles size={18} style={{ color: "var(--primary)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p
              className="text-[10px] font-bold uppercase tracking-widest mb-1"
              style={{ color: "var(--success)" }}
            >
              🎉 All Done!
            </p>
            <p className="text-[13px] font-medium leading-snug" style={{ color: "var(--foreground)" }}>
              {message}
            </p>
          </div>
          <button
            onClick={() => { setVisible(false); onDone(); }}
            className="border-none bg-transparent cursor-pointer p-1 rounded-lg"
            style={{ color: "var(--muted)" }}
          >
            <X size={13} />
          </button>
        </div>
        <div className="mx-4 mb-4 mt-2 rounded-full overflow-hidden" style={{ height: 3, background: "color-mix(in srgb, var(--surface) 8%, transparent)" }}>
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width:      `${progress}%`,
              background: "linear-gradient(90deg, var(--primary), var(--success))",
            }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Task Item ────────────────────────────────────────────────────────────────

function TaskItem({
  task,
  onToggle,
  onDelete,
  onEdit,
  readOnly,
}: {
  task:     Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
  onEdit:   (id: string, text: string) => Promise<void>;
  readOnly?: boolean;
}) {
  const [editing, setEditing]   = useState(false);
  const [draft, setDraft]       = useState(task.text);
  const [saving, setSaving]     = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const inputRef                = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    if (!editing) setDraft(task.text);
  }, [task.text, editing]);

  const handleSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed) { setDraft(task.text); setEditing(false); return; }
    if (trimmed === task.text) { setEditing(false); return; }
    if (trimmed.length > MAX_CHAR) { toast.error(`Max ${MAX_CHAR} characters`); return; }
    setSaving(true);
    try {
      await onEdit(task.id, trimmed);
      setEditing(false);
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => setConfirmDeleteOpen(true);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(task.id);
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
    <div
      className="group flex items-start gap-3 rounded-xl px-4 py-3 transition-all duration-200"
      style={{
        background: `color-mix(in srgb, ${(task.category ?? "personal") === "work" ? "var(--primary)" : "var(--primary)"} 12%, var(--surface))`,
        border: `1px solid color-mix(in srgb, ${(task.category ?? "personal") === "work" ? "var(--primary)" : "var(--primary)"} ${task.completed ? "28%" : "20%"}, var(--border-strong))`,
        opacity: deleting ? 0.5 : 1,
      }}
    >
      {!readOnly ? (
        <button
          onClick={() => !editing && onToggle(task.id)}
          className="shrink-0 w-10 h-10 -ml-1 rounded-xl flex items-center justify-center border-none bg-transparent cursor-pointer transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
          aria-pressed={task.completed}
          title={task.completed ? "Mark as not done" : "Mark as done"}
        >
          {task.completed
            ? <CheckCircle2 size={20} style={{ color: "var(--success)" }} />
            : <Circle size={20} style={{ color: "var(--muted)" }} />}
        </button>
      ) : (
        <span className="shrink-0 mt-0.5">
          {task.completed
            ? <CheckCircle2 size={18} style={{ color: "var(--success)" }} />
            : <Circle size={18} style={{ color: "var(--muted)" }} />}
        </span>
      )}

      <div className="flex-1 min-w-0">
        {editing ? (
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter")  handleSave();
                if (e.key === "Escape") { setDraft(task.text); setEditing(false); }
              }}
              maxLength={MAX_CHAR}
              className="flex-1 rounded-lg px-3 py-1.5 text-sm outline-none transition-all min-w-0"
              style={{
                background: "var(--soft)",
                border:     "1px solid color-mix(in srgb, var(--primary) 50%, transparent)",
                color:      "var(--foreground)",
                boxShadow:  "0 0 0 3px color-mix(in srgb, var(--primary) 10%, transparent)",
              }}
            />
            <span className="text-[11px] shrink-0" style={{ color: "var(--muted)" }}>
              {draft.length}/{MAX_CHAR}
            </span>
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-7 h-7 rounded-lg flex items-center justify-center border-none cursor-pointer shrink-0 disabled:opacity-50"
              style={{ background: "color-mix(in srgb, var(--success) 15%, transparent)", color: "var(--success)" }}
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={13} />}
            </button>
            <button
              onClick={() => { setDraft(task.text); setEditing(false); }}
              className="w-7 h-7 rounded-lg flex items-center justify-center border-none cursor-pointer shrink-0"
              style={{ background: "var(--soft)", color: "var(--muted)" }}
            >
              <X size={13} />
            </button>
          </div>
        ) : (
          <>
            <p
              className="text-[14px] leading-relaxed break-words transition-all duration-200"
              style={{
                color:          task.completed ? "var(--muted)" : "var(--foreground)",
                textDecoration: task.completed ? "line-through" : "none",
                fontStyle:      task.completed ? "italic" : "normal",
              }}
            >
              {task.text}
            </p>
            <span className="inline-flex mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md" style={{ color: (task.category ?? "personal") === "work" ? "color-mix(in srgb, var(--primary) 85%, var(--foreground))" : "color-mix(in srgb, var(--primary) 85%, var(--foreground))", background: `color-mix(in srgb, ${(task.category ?? "personal") === "work" ? "var(--primary)" : "var(--primary)"} 18%, var(--surface))`, border: `1px solid color-mix(in srgb, ${(task.category ?? "personal") === "work" ? "var(--primary)" : "var(--primary)"} 24%, var(--border-strong))` }}>
              {(task.category ?? "personal") === "work" ? "Work" : "Personal"}
            </span>
          </>
        )}

        {task.completedAt && task.completed && (
          <p className="text-[11px] mt-0.5" style={{ color: "var(--success)" }}>
            ✓ Completed at {formatTimeInTimeZone(task.completedAt, { hour: "2-digit", minute: "2-digit", hourCycle: "h12" })}
          </p>
        )}
      </div>

      {!readOnly && !editing && (
        <div className="flex items-center gap-1 shrink-0 opacity-100 transition-opacity duration-150">
          {!task.completed && (
            <button
              onClick={() => { setDraft(task.text); setEditing(true); }}
              className="w-9 h-9 rounded-lg flex items-center justify-center border-none cursor-pointer transition-all hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`Edit task: ${task.text}`}
              style={{ background: "transparent", color: "var(--muted)" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = "color-mix(in srgb, var(--primary) 12%, transparent)";
                (e.currentTarget as HTMLElement).style.color = "var(--primary)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = "transparent";
                (e.currentTarget as HTMLElement).style.color = "var(--muted)";
              }}
              title="Edit"
            >
              <Pencil size={14} />
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="w-9 h-9 rounded-lg flex items-center justify-center border-none cursor-pointer transition-all disabled:opacity-40 hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Delete task: ${task.text}`}
            style={{ background: "transparent", color: "var(--muted)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = "color-mix(in srgb, var(--danger-text) 12%, transparent)";
              (e.currentTarget as HTMLElement).style.color = "var(--danger-text)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "transparent";
              (e.currentTarget as HTMLElement).style.color = "var(--muted)";
            }}
            title="Delete"
          >
            {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={14} />}
          </button>
        </div>
      )}
    </div>
    <DestructiveDialog
      open={confirmDeleteOpen}
      title="Delete this task?"
      description={`“${task.text}” will be permanently deleted. This action cannot be undone.`}
      confirmLabel="Delete"
      keepLabel="Cancel"
      onClose={() => { if (!deleting) setConfirmDeleteOpen(false); }}
      onConfirm={() => void confirmDelete()}
      loading={deleting}
    />
    </>
  );
}

// ─── History Day Card ─────────────────────────────────────────────────────────

function HistoryDayCard({ day, today }: { day: HistoryDay; today: string }) {
  const [expanded, setExpanded] = useState(false);
  const pct    = day.totalTasks > 0 ? Math.round((day.completed / day.totalTasks) * 100) : 0;
  const color  = pct === 100 ? "var(--success)" : pct >= 50 ? "var(--warning-text)" : "var(--danger-text)";
  const isYest = isYesterday(day.date, today);

  return (
    <div
      className="rounded-2xl overflow-hidden transition-all duration-200"
      style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
    >
      <button
        onClick={() => setExpanded((p) => !p)}
        aria-expanded={expanded}
        aria-label={`${expanded ? "Collapse" : "View"} tasks for ${fmtDate(day.date)}`}
        className="w-full flex items-center gap-4 px-4 sm:px-5 py-4 border-none bg-transparent cursor-pointer text-left hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-[14px] font-semibold" style={{ color: "var(--foreground)" }}>
              {fmtDate(day.date)}
            </p>
            {isYest && (
              <span
                className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full"
                style={{ background: "color-mix(in srgb, var(--primary) 12%, transparent)", color: "var(--primary)", border: "1px solid color-mix(in srgb, var(--primary) 20%, transparent)" }}
              >
                Yesterday
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1.5 flex-wrap sm:flex-nowrap">
            <div className="flex-1 max-w-[160px] h-1.5 rounded-full overflow-hidden" style={{ background: "var(--soft)" }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}99)` }}
              />
            </div>
            <p className="text-[12px] font-mono shrink-0" style={{ color }}>
              {day.completed}/{day.totalTasks} done · {pct}%
            </p>
          </div>
        </div>
        <div style={{ color: "var(--muted)", flexShrink: 0 }}>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 flex flex-col gap-2" style={{ borderTop: "1px solid var(--border)" }}>
          <div className="pt-3 flex flex-col gap-2">
            {day.tasks.length === 0 ? (
              <p className="text-[13px] text-center py-4" style={{ color: "var(--muted)" }}>
                No tasks recorded this day.
              </p>
            ) : (
              day.tasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  readOnly
                  onToggle={() => {}}
                  onDelete={async () => {}}
                  onEdit={async () => {}}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Today Tab ────────────────────────────────────────────────────────────────

function TodayTab({ userName }: { userName: string }) {
  const today = useIndiaToday();
  const [tasks, setTasks]       = useState<Task[]>([]);
  const [loading, setLoading]   = useState(true);
  const [inputVal, setInputVal] = useState("");
  const [category, setCategory] = useState<"personal" | "work">("personal");
  const [adding, setAdding]     = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastShownToday, setToastShownToday] = useState(false);

  const inputRef     = useRef<HTMLInputElement>(null);
  const toastFiredRef = useRef(false);

  const fetchTasks = useCallback(async () => {
    try {
      const res  = await fetch(`/api/todo?date=${today}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
        setToastShownToday(data.allCompletedToastShown);
      }
    } catch {
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    setLoading(true);
    setToastShownToday(false);
    setToastMsg(null);
    toastFiredRef.current = false;
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    if (tasks.length === 0 || toastShownToday || toastFiredRef.current) return;
    const allDone = tasks.every((t) => t.completed);
    if (!allDone) return;

    toastFiredRef.current = true;
    const msg = getMotivationalToast(userName || "Legend");
    setToastMsg(msg);

    fetch("/api/todo", {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ action: "toast-shown", date: today }),
    })
      .then((r) => r.json())
      .then((data) => { if (data.success) setToastShownToday(true); })
      .catch(() => {});
  }, [tasks, toastShownToday, userName, today]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const allDone        = tasks.length > 0 && completedCount === tasks.length;
  const progress       = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
  const progressColor  = allDone ? "var(--success)" : progress >= 50 ? "var(--warning-text)" : "var(--primary)";

  const handleAdd = async () => {
    const text = inputVal.trim();
    if (!text) return;
    if (text.length > MAX_CHAR)    { toast.error(`Max ${MAX_CHAR} characters`); return; }
    if (tasks.length >= MAX_TASKS) { toast.error(`Max ${MAX_TASKS} tasks per day`); return; }

    setAdding(true);
    try {
      const res  = await fetch("/api/todo", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ text, category, date: today }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
        setInputVal("");
        inputRef.current?.focus();
      } else {
        toast.error(data.message || "Failed to add task");
      }
    } catch {
      toast.error("Failed to add task");
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null }
          : t
      )
    );
    try {
      const res  = await fetch("/api/todo", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ action: "toggle", taskId, date: today }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
        setToastShownToday(data.allCompletedToastShown);
      } else {
        fetchTasks();
      }
    } catch {
      toast.error("Failed to update task");
      fetchTasks();
    }
  };

  const handleDelete = async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      const res = await fetch(buildTodoDeleteUrl(taskId, today), { method: "DELETE" });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || "Failed to delete task");
        fetchTasks();
      }
      if (data.success && data.tasks) {
        setTasks(data.tasks);
      }
    } catch {
      toast.error("Failed to delete task");
      fetchTasks();
    }
  };

  const handleEdit = async (taskId: string, text: string): Promise<void> => {
    try {
      const res  = await fetch("/api/todo", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ action: "edit", taskId, text, date: today }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
      } else {
        toast.error(data.message || "Failed to update task");
        throw new Error(data.message);
      }
    } catch (e) {
      toast.error("Failed to update task");
      throw e;
    }
  };

  const handleMarkAll = async () => {
    if (allDone) return;
    setTasks((prev) =>
      prev.map((t) => ({ ...t, completed: true, completedAt: t.completedAt || new Date().toISOString() }))
    );
    try {
      const res  = await fetch("/api/todo", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ action: "mark-all", date: today }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
        setToastShownToday(data.allCompletedToastShown);
      } else {
        fetchTasks();
      }
    } catch {
      toast.error("Failed to mark all");
      fetchTasks();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin" style={{ color: "var(--primary)" }} />
      </div>
    );
  }

  const incompleteTasks = tasks.filter((t) => !t.completed);
  const completedTasks  = tasks.filter((t) => t.completed);

  return (
    <div className="flex flex-col gap-4 w-full">

      {toastMsg && (
        <MotivationalToast message={toastMsg} onDone={() => setToastMsg(null)} />
      )}

      <div
        className="rounded-xl px-3.5 sm:px-4 py-2.5 w-full"
        style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
      >
        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap" >
          <p className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>
            {allDone
              ? "🎉 All done for today!"
              : tasks.length === 0
              ? "No tasks yet — add your first task"
              : "Today's progress"}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg"
              style={{ background: "var(--soft)", color: "var(--muted)", border: "1px solid var(--border-strong)" }}
            >
              {tasks.length} total
            </span>
            <span
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg"
              style={{ background: "color-mix(in srgb, var(--success) 8%, transparent)", color: "var(--success)", border: "1px solid color-mix(in srgb, var(--success) 15%, transparent)" }}
            >
              {completedCount} done
            </span>
            <span
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg"
              style={{
                background: tasks.length - completedCount > 0 ? "color-mix(in srgb, var(--warning-text) 8%, transparent)" : "color-mix(in srgb, var(--success) 8%, transparent)",
                color:      tasks.length - completedCount > 0 ? "var(--warning-text)" : "var(--success)",
                border:     tasks.length - completedCount > 0 ? "1px solid color-mix(in srgb, var(--warning-text) 15%, transparent)" : "1px solid color-mix(in srgb, var(--success) 15%, transparent)",
              }}
            >
              {tasks.length - completedCount} left
            </span>
            <p className="font-mono font-bold text-[13px]" style={{ color: progressColor }}>
              {progress}%
            </p>
          </div>
        </div>

        <div className="rounded-full overflow-hidden" style={{ height: 5, background: "var(--soft)" }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width:      `${progress}%`,
              background: `linear-gradient(90deg, ${progressColor}, ${progressColor}99)`,
              minWidth:   progress > 0 ? 12 : 0,
            }}
          />
        </div>
      </div>

      <div
        className="rounded-2xl p-4 sm:p-5 w-full"
        style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Plus size={13} style={{ color: "var(--primary)" }} />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>Add a task</p>
            <div role="group" aria-label="Task category" className="flex items-center gap-1 mt-2">
              {(["personal", "work"] as const).map((value) => (
                <button key={value} type="button" onClick={() => setCategory(value)} aria-pressed={category === value}
                  className="px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors"
                  style={{ color: category === value ? "var(--primary)" : "var(--muted)", background: category === value ? "color-mix(in srgb, var(--primary) 10%, transparent)" : "transparent", borderColor: category === value ? "color-mix(in srgb, var(--primary) 30%, transparent)" : "var(--border-strong)" }}>
                  {value === "personal" ? "Personal" : "Work"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 w-full">
          <div className="relative flex-1 min-w-0">
            <input
              ref={inputRef}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value.slice(0, MAX_CHAR))}
              onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
              placeholder="e.g. Finish the report"
              aria-label="Task to add for today"
              autoComplete="off"
              enterKeyHint="done"
              disabled={tasks.length >= MAX_TASKS || adding}
              className="w-full rounded-xl px-4 py-3 text-[14px] outline-none transition-all disabled:opacity-50"
              style={{
                background:   "var(--soft)",
                border:       "1px solid var(--border-strong)",
                color:        "var(--foreground)",
                paddingRight: "4rem",
                boxSizing:    "border-box",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "color-mix(in srgb, var(--primary) 50%, transparent)";
                e.currentTarget.style.boxShadow   = "0 0 0 3px color-mix(in srgb, var(--primary) 8%, transparent)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "var(--border-strong)";
                e.currentTarget.style.boxShadow   = "none";
              }}
            />
          </div>

          <button
            onClick={handleAdd}
            disabled={adding || !inputVal.trim() || tasks.length >= MAX_TASKS}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-3 rounded-xl text-[13px] font-semibold border-none cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
            style={{
              background: "var(--primary)",
              color:      "var(--on-primary)",
              boxShadow:  "0 0 20px color-mix(in srgb, var(--primary) 25%, transparent)",
              minWidth:   "80px",
              justifyContent: "center",
            }}
          >
            {adding ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            <span>Add task</span>
          </button>
        </div>

        {tasks.length >= MAX_TASKS && (
          <div className="flex items-center gap-2 mt-2">
            <AlertCircle size={13} style={{ color: "var(--danger-text)" }} />
            <p className="text-[12px]" style={{ color: "var(--danger-text)" }}>
              Daily limit of {MAX_TASKS} tasks reached.
            </p>
          </div>
        )}
      </div>

      <div
        className="rounded-2xl overflow-hidden w-full"
        style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
      >
        <div
          className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap"
          style={{ borderBottom: "1px solid var(--border-strong)" }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ListTodo size={15} style={{ color: "var(--primary)" }} />
            <p className="text-[13px] font-semibold truncate" style={{ color: "var(--foreground)" }}>
              Today&apos;s Tasks
            </p>
            <span
              className="text-[11px] font-mono px-2 py-0.5 rounded-full shrink-0"
              style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}
            >
              {fmtDate(today).split(",")[0]}
            </span>
          </div>

          {tasks.length > 0 && !allDone && (
            <button
              onClick={handleMarkAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold border-none cursor-pointer transition-all shrink-0"
              style={{
                background: "color-mix(in srgb, var(--success) 10%, transparent)",
                color:      "var(--success)",
                border:     "1px solid color-mix(in srgb, var(--success) 22%, transparent)",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "color-mix(in srgb, var(--success) 20%, transparent)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "color-mix(in srgb, var(--success) 10%, transparent)"; }}
            >
              <CheckCheck size={13} />
              Mark All Done
            </button>
          )}
        </div>

        <div className="p-3 sm:p-4 flex flex-col gap-2.5">
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: "var(--soft)" }}
              >
                <ListTodo size={24} style={{ color: "var(--muted)" }} />
              </div>
              <p className="text-[14px] font-medium" style={{ color: "var(--muted)" }}>No tasks yet</p>
              <p className="text-[12px] text-center max-w-xs" style={{ color: "var(--muted)" }}>
                Add up to {MAX_TASKS} tasks to plan your day.
              </p>
            </div>
          ) : (
            <>
              {incompleteTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                />
              ))}

              {incompleteTasks.length > 0 && completedTasks.length > 0 && (
                <div className="flex items-center gap-3 my-1">
                  <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
                  <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                    Completed
                  </span>
                  <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
                </div>
              )}

              {completedTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                />
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Tomorrow Tab ─────────────────────────────────────────────────────────────

function TomorrowTab({ userName }: { userName: string }) {
  const today = useIndiaToday();
  const tomorrow = tomorrowISO(today);
  const [tasks, setTasks]       = useState<Task[]>([]);
  const [loading, setLoading]   = useState(true);
  const [inputVal, setInputVal] = useState("");
  const [category, setCategory] = useState<"personal" | "work">("personal");
  const [adding, setAdding]     = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const fetchTasks = useCallback(async () => {
    try {
            const res  = await fetch(`/api/todo?date=${tomorrow}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
      }
    } catch {
      toast.error("Failed to load tomorrow's tasks");
    } finally {
      setLoading(false);
    }
  }, [tomorrow]);

  useEffect(() => {
    setLoading(true);
    fetchTasks();
  }, [fetchTasks]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const progress       = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const handleAdd = async () => {
    const text = inputVal.trim();
    if (!text) return;
    if (text.length > MAX_CHAR)    { toast.error(`Max ${MAX_CHAR} characters`); return; }
    if (tasks.length >= MAX_TASKS) { toast.error(`Max ${MAX_TASKS} tasks per day`); return; }

    setAdding(true);
    try {
            const res  = await fetch("/api/todo", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ text, category, date: tomorrow }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
        setInputVal("");
        inputRef.current?.focus();
      } else {
        toast.error(data.message || "Failed to add task");
      }
    } catch {
      toast.error("Failed to add task");
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (taskId: string) => {
        setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null }
          : t
      )
    );
    try {
      const res  = await fetch("/api/todo", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ action: "toggle", taskId, date: tomorrow }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
      } else {
        fetchTasks();
      }
    } catch {
      toast.error("Failed to update task");
      fetchTasks();
    }
  };

  const handleDelete = async (taskId: string) => {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      const res = await fetch(buildTodoDeleteUrl(taskId, tomorrow), { method: "DELETE" });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || "Failed to delete task");
        fetchTasks();
      }
      if (data.success && data.tasks) {
        setTasks(data.tasks);
      }
    } catch {
      toast.error("Failed to delete task");
      fetchTasks();
    }
  };

  const handleEdit = async (taskId: string, text: string): Promise<void> => {
        try {
      const res  = await fetch("/api/todo", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ action: "edit", taskId, text, date: tomorrow }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
      } else {
        toast.error(data.message || "Failed to update task");
        throw new Error(data.message);
      }
    } catch (e) {
      toast.error("Failed to update task");
      throw e;
    }
  };

  const handleMarkAll = async () => {
        const allDone = tasks.length > 0 && tasks.every((t) => t.completed);
    if (allDone) return;
    
    setTasks((prev) =>
      prev.map((t) => ({ ...t, completed: true, completedAt: t.completedAt || new Date().toISOString() }))
    );
    try {
      const res  = await fetch("/api/todo", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ action: "mark-all", date: tomorrow }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
      } else {
        fetchTasks();
      }
    } catch {
      toast.error("Failed to mark all");
      fetchTasks();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin" style={{ color: "var(--primary)" }} />
      </div>
    );
  }

  const incompleteTasks = tasks.filter((t) => !t.completed);
  const completedTasks  = tasks.filter((t) => t.completed);
  const allDone = tasks.length > 0 && completedCount === tasks.length;
  const progressColor  = allDone ? "var(--success)" : progress >= 50 ? "var(--warning-text)" : "var(--primary)";

  return (
    <div className="flex flex-col gap-4 w-full">

      <div
        className="rounded-2xl px-4 sm:px-5 py-4 w-full"
        style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
      >
        <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
          <p className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>
            {allDone
              ? "🎯 All tomorrow's tasks planned!"
              : tasks.length === 0
              ? "No tasks planned for tomorrow yet"
              : "Tomorrow's planning progress"}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg"
              style={{ background: "var(--soft)", color: "var(--muted)", border: "1px solid var(--border-strong)" }}
            >
              {tasks.length} total
            </span>
            <span
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg"
              style={{ background: "color-mix(in srgb, var(--success) 8%, transparent)", color: "var(--success)", border: "1px solid color-mix(in srgb, var(--success) 15%, transparent)" }}
            >
              {completedCount} done
            </span>
            <span
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg"
              style={{
                background: tasks.length - completedCount > 0 ? "color-mix(in srgb, var(--warning-text) 8%, transparent)" : "color-mix(in srgb, var(--success) 8%, transparent)",
                color:      tasks.length - completedCount > 0 ? "var(--warning-text)" : "var(--success)",
                border:     tasks.length - completedCount > 0 ? "1px solid color-mix(in srgb, var(--warning-text) 15%, transparent)" : "1px solid color-mix(in srgb, var(--success) 15%, transparent)",
              }}
            >
              {tasks.length - completedCount} pending
            </span>
            <p className="font-mono font-bold text-[13px]" style={{ color: progressColor }}>
              {progress}%
            </p>
          </div>
        </div>

        <div className="rounded-full overflow-hidden" style={{ height: 7, background: "var(--soft)" }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width:      `${progress}%`,
              background: `linear-gradient(90deg, ${progressColor}, ${progressColor}99)`,
              minWidth:   progress > 0 ? 12 : 0,
            }}
          />
        </div>
      </div>

      <div
        className="rounded-2xl p-4 sm:p-5 w-full"
        style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Plus size={13} style={{ color: "var(--primary)" }} />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>Plan for tomorrow</p>
            <div role="group" aria-label="Task category" className="flex items-center gap-1 mt-2">
              {(["personal", "work"] as const).map((value) => (
                <button key={value} type="button" onClick={() => setCategory(value)} aria-pressed={category === value}
                  className="px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors"
                  style={{ color: category === value ? "var(--primary)" : "var(--muted)", background: category === value ? "color-mix(in srgb, var(--primary) 10%, transparent)" : "transparent", borderColor: category === value ? "color-mix(in srgb, var(--primary) 30%, transparent)" : "var(--border-strong)" }}>
                  {value === "personal" ? "Personal" : "Work"}
                </button>
              ))}
            </div>
          </div>
          <span
            className="ml-auto text-[11px] font-mono"
            aria-live="polite"
            style={{ color: tasks.length >= MAX_TASKS ? "var(--danger-text)" : "var(--muted)" }}
          >
            {tasks.length} of {MAX_TASKS}
          </span>
        </div>

        <div className="flex gap-2 w-full">
          <div className="relative flex-1 min-w-0">
            <input
              ref={inputRef}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value.slice(0, MAX_CHAR))}
              onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
              placeholder="e.g. Prepare for your meeting"
              aria-label="Task to add for tomorrow"
              autoComplete="off"
              enterKeyHint="done"
              disabled={tasks.length >= MAX_TASKS || adding}
              className="w-full rounded-xl px-4 py-3 text-[14px] outline-none transition-all disabled:opacity-50"
              style={{
                background:   "var(--soft)",
                border:       "1px solid var(--border-strong)",
                color:        "var(--foreground)",
                paddingRight: "4rem",
                boxSizing:    "border-box",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "color-mix(in srgb, var(--primary) 50%, transparent)";
                e.currentTarget.style.boxShadow   = "0 0 0 3px color-mix(in srgb, var(--primary) 8%, transparent)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "var(--border-strong)";
                e.currentTarget.style.boxShadow   = "none";
              }}
            />
          </div>

          <button
            onClick={handleAdd}
            disabled={adding || !inputVal.trim() || tasks.length >= MAX_TASKS}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-3 rounded-xl text-[13px] font-semibold border-none cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
            style={{
              background: "var(--primary)",
              color:      "var(--on-primary)",
              boxShadow:  "0 0 20px color-mix(in srgb, var(--primary) 25%, transparent)",
              minWidth:   "80px",
              justifyContent: "center",
            }}
          >
            {adding ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            <span>Add task</span>
          </button>
        </div>

        {tasks.length >= MAX_TASKS && (
          <div className="flex items-center gap-2 mt-2">
            <AlertCircle size={13} style={{ color: "var(--danger-text)" }} />
            <p className="text-[12px]" style={{ color: "var(--danger-text)" }}>
              Daily limit of {MAX_TASKS} tasks reached.
            </p>
          </div>
        )}
      </div>

      <div
        className="rounded-2xl overflow-hidden w-full"
        style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
      >
        <div
          className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap"
          style={{ borderBottom: "1px solid var(--border-strong)" }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays size={15} style={{ color: "var(--primary)" }} />
            <p className="text-[13px] font-semibold truncate" style={{ color: "var(--foreground)" }}>
              Tomorrow&apos;s Tasks
            </p>
            <span
              className="text-[11px] font-mono px-2 py-0.5 rounded-full shrink-0"
              style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}
            >
              {fmtDate(tomorrow).split(",")[0]}
            </span>
          </div>

          {tasks.length > 0 && !allDone && (
            <button
              onClick={handleMarkAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold border-none cursor-pointer transition-all shrink-0"
              style={{
                background: "color-mix(in srgb, var(--success) 10%, transparent)",
                color:      "var(--success)",
                border:     "1px solid color-mix(in srgb, var(--success) 22%, transparent)",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "color-mix(in srgb, var(--success) 20%, transparent)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "color-mix(in srgb, var(--success) 10%, transparent)"; }}
            >
              <CheckCheck size={13} />
              Mark All Done
            </button>
          )}
        </div>

        <div className="p-3 sm:p-4 flex flex-col gap-2.5">
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: "var(--soft)" }}
              >
                <CalendarDays size={24} style={{ color: "var(--muted)" }} />
              </div>
              <p className="text-[14px] font-medium" style={{ color: "var(--muted)" }}>No tasks planned yet</p>
              <p className="text-[12px] text-center max-w-xs" style={{ color: "var(--muted)" }}>
                Plan up to {MAX_TASKS} tasks for tomorrow to get a head start.
              </p>
            </div>
          ) : (
            <>
              {incompleteTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                />
              ))}

              {incompleteTasks.length > 0 && completedTasks.length > 0 && (
                <div className="flex items-center gap-3 my-1">
                  <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
                  <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                    Completed
                  </span>
                  <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
                </div>
              )}

              {completedTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                />
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── History Tab ──────────────────────────────────────────────────────────────

function HistoryTab() {
  const today = useIndiaToday();
  const [history, setHistory] = useState<HistoryDay[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res  = await fetch("/api/todo/history?limit=30", { cache: "no-store" });
        const data = await res.json();
        if (data.success) setHistory(data.history);
      } catch {
        toast.error("Failed to load history");
      } finally {
        setLoading(false);
      }
    })();
  }, [today]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin" style={{ color: "var(--primary)" }} />
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: "var(--soft)" }}>
          <CalendarDays size={28} style={{ color: "var(--muted)" }} />
        </div>
        <p className="text-[15px] font-semibold" style={{ color: "var(--muted)" }}>No history yet</p>
        <p className="text-[13px] text-center max-w-sm" style={{ color: "var(--muted)" }}>
          Your completed day&apos;s task history will appear here.
        </p>
      </div>
    );
  }

  const totalDays      = history.length;
  const perfectDays    = history.filter((d) => d.totalTasks > 0 && d.completed === d.totalTasks).length;
  const totalCompleted = history.reduce((acc, d) => acc + d.completed, 0);
  const totalTasksAll  = history.reduce((acc, d) => acc + d.totalTasks, 0);
  const overallPct     = totalTasksAll > 0 ? Math.round((totalCompleted / totalTasksAll) * 100) : 0;

  return (
    <div className="flex flex-col gap-5 w-full">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Days Tracked", value: totalDays,        color: "var(--primary)" },
          { label: "Perfect Days", value: perfectDays,      color: "var(--success)" },
          { label: "Tasks Done",   value: totalCompleted,   color: "var(--warning-text)" },
          { label: "Completion %", value: `${overallPct}%`, color: overallPct >= 70 ? "var(--success)" : overallPct >= 40 ? "var(--warning-text)" : "var(--danger-text)" },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="rounded-2xl p-4 text-center"
            style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
          >
            <p className="font-mono font-bold text-[20px]" style={{ color }}>{value}</p>
            <p className="text-[11px] uppercase tracking-wider mt-1" style={{ color: "var(--muted)" }}>{label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 w-full">
        {history.map((day) => (
          <HistoryDayCard key={day.date} day={day} today={today} />
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TodoPage() {
  const [tab, setTab]           = useState<"today" | "tomorrow" | "history">("today");
  const [userName, setUserName] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => { if (d.success) setUserName(d.user.fullName || d.user.email || ""); })
      .catch(() => {});
  }, []);

  const TABS = [
    { key: "today",    label: "Today's Tasks",    icon: ListTodo     },
    { key: "tomorrow", label: "Tomorrow's Tasks", icon: CalendarDays },
    { key: "history",  label: "History",          icon: History      },
  ] as const;

  return (
    <div className="flex flex-col gap-4 w-full px-0">

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: "linear-gradient(135deg, color-mix(in srgb, var(--primary) 20%, transparent), color-mix(in srgb, var(--success) 15%, transparent))",
              border:     "1px solid color-mix(in srgb, var(--primary) 25%, transparent)",
            }}
          >
            <ListTodo size={16} style={{ color: "var(--primary)" }} />
          </div>
          <div>
            <h1 className="text-[18px] font-bold leading-tight" style={{ color: "var(--foreground)" }}>
              To-Do List
            </h1>
            <p className="text-[11px]" style={{ color: "var(--muted)" }}>
              {formatDateInTimeZone(new Date(), { weekday: "long", day: "numeric", month: "short" })}
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="To-do list sections"
          className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-2xl w-full sm:w-auto"
          style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}
        >
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-pressed={tab === key}
              className="flex items-center justify-center gap-1.5 px-1.5 sm:px-3.5 py-2.5 rounded-xl text-[11px] sm:text-[12px] font-semibold border-none cursor-pointer transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{
                background: tab === key ? "var(--primary)" : "transparent",
                color:      tab === key ? "var(--on-primary)" : "var(--muted)",
                boxShadow:  tab === key ? "0 2px 12px color-mix(in srgb, var(--primary) 25%, transparent)" : "none",
              }}
            >
              <Icon size={13} />
              <span className="sm:hidden">{key === "today" ? "Today" : key === "tomorrow" ? "Tomorrow" : "History"}</span>
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div id={`todo-panel-${tab}`} className="w-full">
        {tab === "today"    && <TodayTab userName={userName} />}
        {tab === "tomorrow" && <TomorrowTab userName={userName} />}
        {tab === "history"  && <HistoryTab />}
      </div>
    </div>
  );
}