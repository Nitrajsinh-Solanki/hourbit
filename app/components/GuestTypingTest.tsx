"use client";

import { useEffect, useMemo, useState } from "react";

const PASSAGE = "Clear writing and steady practice make everyday work easier. Focus on accuracy before speed, keep a comfortable posture, and take short breaks when your hands feel tired. A consistent routine helps you notice small improvements over time.";
const DURATIONS = [60, 180, 300];

export default function GuestTypingTest() {
  const [duration, setDuration] = useState(60);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [typed, setTyped] = useState("");
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);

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
    for (let i = 0; i < typed.length; i += 1) {
      if (typed[i] === PASSAGE[i]) correct += 1;
    }
    const elapsed = Math.max(1, duration - secondsLeft);
    const wpm = Math.round(correct / 5 / (elapsed / 60));
    const accuracy = typed.length ? Math.round((correct / typed.length) * 100) : 100;
    return { correct, errors: typed.length - correct, wpm, accuracy };
  }, [typed, duration, secondsLeft]);

  const reset = (nextDuration = duration) => {
    setDuration(nextDuration);
    setSecondsLeft(nextDuration);
    setTyped("");
    setStarted(false);
    setFinished(false);
  };

  const handleChange = (value: string) => {
    const next = value.slice(0, PASSAGE.length);
    setTyped(next);
    if (next.length > 0 && !started) setStarted(true);
    if (next.length === PASSAGE.length) {
      setStarted(false);
      setFinished(true);
    }
  };

  const timeLabel = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <section aria-labelledby="guest-typing-title" className="my-10 rounded-3xl border border-[#2a2a3d] bg-[#111118] p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#a78bfa]">Guest test · not saved</p>
          <h2 id="guest-typing-title" className="mt-2 text-2xl font-bold text-white">Test your typing speed</h2>
        </div>
        <p className="rounded-xl bg-[#17172a] px-4 py-2 font-mono text-2xl font-semibold text-[#22d3a0]" aria-live="polite">{timeLabel}</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" aria-label="Test duration">
        {DURATIONS.map((seconds) => (
          <button key={seconds} type="button" onClick={() => reset(seconds)} aria-pressed={duration === seconds} className={`rounded-full border px-4 py-2 text-sm transition ${duration === seconds ? "border-[#8b7cf6] bg-[#29234c] text-white" : "border-[#35344a] text-[#aaa8c0] hover:text-white"}`}>
            {seconds / 60} min
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-[#29283c] bg-[#09090e] p-4 text-sm leading-7 text-[#bcb9cf] sm:p-5">
        {PASSAGE}
      </div>

      <label className="mt-4 block text-sm text-[#c3c0d6]">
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
          className="mt-2 w-full resize-y rounded-xl border border-[#35344a] bg-[#09090e] p-4 text-base leading-7 text-white outline-none transition placeholder:text-[#68657c] focus:border-[#8b7cf6] focus:ring-2 focus:ring-[#8b7cf6]/20 disabled:opacity-60"
        />
      </label>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-[#17172a] p-3"><p className="text-xs text-[#8d8aa4]">WPM</p><p className="mt-1 text-2xl font-bold text-white">{stats.wpm}</p></div>
        <div className="rounded-xl bg-[#17172a] p-3"><p className="text-xs text-[#8d8aa4]">Accuracy</p><p className="mt-1 text-2xl font-bold text-[#22d3a0]">{stats.accuracy}%</p></div>
        <div className="rounded-xl bg-[#17172a] p-3"><p className="text-xs text-[#8d8aa4]">Errors</p><p className="mt-1 text-2xl font-bold text-[#fbbf24]">{stats.errors}</p></div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-5 text-[#85839b]">{finished ? "Test complete. Your result has not been saved." : started ? "Keep typing until the timer ends or you finish the passage." : "Choose a duration, then type the passage to start the timer."}</p>
        <button type="button" onClick={() => reset()} className="rounded-lg border border-[#3a3850] px-4 py-2 text-sm text-[#d4d0eb] transition hover:border-[#8b7cf6] hover:text-white">Restart test</button>
      </div>
    </section>
  );
}
