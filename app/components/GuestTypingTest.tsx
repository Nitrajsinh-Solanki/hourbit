"use client";

import { useEffect, useMemo, useState } from "react";

const PASSAGES = [
  "Clear writing and steady practice make everyday work easier. Focus on accuracy before speed, keep a comfortable posture, and take short breaks when your hands feel tired. A consistent routine helps you notice small improvements over time. When you practise, choose a quiet moment, read the passage once, and begin at a pace that feels controlled. Your goal is not to race through every sentence. It is to build a rhythm that lets your fingers move confidently while your eyes stay a little ahead of the words. After each round, look at both your speed and accuracy. If mistakes increase, slow down slightly and repeat the exercise. Small improvements are easier to maintain when you practise regularly and give yourself time to rest.",
  "Planning a busy day starts with deciding which tasks matter most. Write down the next action, estimate how much attention it needs, and leave room for unexpected work. A clear list can reduce the effort spent remembering every small detail. It also makes progress easier to see when a task is finished. Try to keep each task specific: instead of writing a broad goal, describe the first useful step you can take. At the end of the day, review what moved forward and decide what should happen next. A plan is a guide, not a promise that every hour will go exactly as expected. Adjust it when new information arrives and keep the most important work visible.",
  "Good habits are built through small actions repeated over time. A short walk, a few minutes of reading, or a simple review of the day can create a useful routine without taking over your schedule. The best habit is one that fits the time and energy you actually have. Start with a manageable goal, connect it to something you already do, and make the first step easy to begin. Notice what helps you continue and what makes the routine difficult. When a day does not go as planned, return to the habit when you can instead of treating one missed session as failure. Consistency grows from realistic choices, patience, and a willingness to adjust.",
  "Technology helps people organise information, communicate with teams, and learn new skills. It is most useful when it solves a clear problem without adding unnecessary complexity. Before choosing a tool, think about the task you need to complete, the information you want to keep, and how you will find that information later. A simple system that you understand is often more helpful than a complicated setup that is difficult to maintain. Keep important records accurate, protect private information, and review settings when the way you work changes. The goal is to make technology support your decisions, not replace careful thinking or personal judgement.",
  "Learning a new skill takes practice, feedback, and enough time to understand mistakes. Begin by identifying the part that feels unfamiliar, then work on it in short sessions. When something goes wrong, pause and find the reason before repeating the same action. A useful note about what you learned can make the next session more focused. Progress is not always steady; some days feel easier than others, especially when a task becomes more challenging. Compare your work over several sessions rather than judging yourself by one result. With patience and a clear goal, repeated practice can turn an unfamiliar activity into something you can do with confidence."
];

const DURATIONS = [60, 180, 300];

function chooseNextPassage(currentIndex: number) {
  if (PASSAGES.length < 2) return 0;
  const offset = 1 + Math.floor(Math.random() * (PASSAGES.length - 1));
  return (currentIndex + offset) % PASSAGES.length;
}

export default function GuestTypingTest() {
  const [duration, setDuration] = useState(60);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [passageIndex, setPassageIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [started, setStarted] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [copied, setCopied] = useState(false);

  const passage = PASSAGES[passageIndex];

  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, finished]);

  useEffect(() => {
    if (started && secondsLeft === 0) {
      setStarted(false);
      setFinished(true);
    }
  }, [started, secondsLeft]);

  const stats = useMemo(() => {
    let correct = 0;
    for (let index = 0; index < typed.length; index += 1) {
      if (typed[index] === passage[index]) correct += 1;
    }
    const elapsedSeconds = startedAt === null
      ? 0
      : Math.max(1, Math.min(duration, (Date.now() - startedAt) / 1000));
    const wpm = elapsedSeconds > 0
      ? Math.round(correct / 5 / (elapsedSeconds / 60))
      : 0;
    const accuracy = typed.length ? Math.round((correct / typed.length) * 100) : 100;
    return { correct, errors: typed.length - correct, wpm, accuracy };
  }, [typed, passage, duration, startedAt, secondsLeft]);

  const reset = (nextDuration = duration) => {
    setPassageIndex((current) => chooseNextPassage(current));
    setDuration(nextDuration);
    setSecondsLeft(nextDuration);
    setTyped("");
    setStarted(false);
    setStartedAt(null);
    setFinished(false);
    setCopied(false);
  };

  const handleChange = (value: string) => {
    const next = value.slice(0, passage.length);
    setTyped(next);

    if (next.length > 0 && !started && startedAt === null) {
      setStartedAt(Date.now());
      setStarted(true);
    }

    if (next.length === passage.length) {
      setStarted(false);
      setFinished(true);
    }
  };

  const copyResult = async () => {
    const result = `I typed ${stats.wpm} WPM with ${stats.accuracy}% accuracy on Hour Bit's free typing speed test.`;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const timeLabel = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <section aria-labelledby="guest-typing-title" className="my-10 rounded-3xl border border-[var(--surface)] bg-[var(--surface)] p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--primary)]">Guest test · not saved</p>
          <h2 id="guest-typing-title" className="mt-2 text-2xl font-bold text-foreground">Test your typing speed</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">Passage {passageIndex + 1} of {PASSAGES.length}</p>
        </div>
        <p className="rounded-xl bg-[var(--surface)] px-4 py-2 font-mono text-2xl font-semibold text-[var(--success)]" aria-live="polite">{timeLabel}</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Test duration">
        {DURATIONS.map((seconds) => (
          <button key={seconds} type="button" onClick={() => reset(seconds)} aria-pressed={duration === seconds} className={`rounded-full border px-4 py-2 text-sm transition ${duration === seconds ? "border-[var(--primary)] bg-[var(--soft)] text-soft-foreground" : "border-[var(--border-strong)] text-[var(--muted)] hover:text-foreground"}`}>
            {seconds / 60} min
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-[var(--surface)] bg-[var(--background)] p-4 text-sm leading-7 text-[var(--foreground)] sm:p-5">
        {passage}
      </div>

      <label className="mt-4 block text-sm text-[var(--foreground)]">
        Type the passage above
        <textarea
          value={typed}
          onChange={(event) => handleChange(event.target.value)}
          disabled={finished}
          rows={5}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          placeholder="The timer starts when you begin typing…"
          className="mt-2 w-full resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-4 text-base leading-7 text-foreground outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 disabled:opacity-60"
        />
      </label>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-[var(--surface)] p-3"><p className="text-xs text-[var(--muted)]">WPM</p><p className="mt-1 text-2xl font-bold text-foreground">{stats.wpm}</p></div>
        <div className="rounded-xl bg-[var(--surface)] p-3"><p className="text-xs text-[var(--muted)]">Accuracy</p><p className="mt-1 text-2xl font-bold text-[var(--success)]">{stats.accuracy}%</p></div>
        <div className="rounded-xl bg-[var(--surface)] p-3"><p className="text-xs text-[var(--muted)]">Errors</p><p className="mt-1 text-2xl font-bold text-[var(--warning-text)]">{stats.errors}</p></div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-5 text-[var(--muted)]" aria-live="polite">
          {finished ? "Test complete. Your result has not been saved." : started ? "Keep typing until the timer ends or you finish the passage." : "Choose a duration, then type the passage to start the timer."}
        </p>
        <div className="flex flex-wrap gap-2">
          {finished && <button type="button" onClick={copyResult} className="rounded-lg border border-[var(--border-strong)] px-4 py-2 text-sm text-[var(--foreground)] transition hover:border-[var(--primary)] hover:text-foreground">{copied ? "Copied result" : "Copy my WPM"}</button>}
          <button type="button" onClick={() => reset()} className="rounded-lg border border-[var(--border-strong)] px-4 py-2 text-sm text-[var(--foreground)] transition hover:border-[var(--primary)] hover:text-foreground">New passage</button>
        </div>
      </div>
    </section>
  );
}
