"use client";

import { useMemo, useState } from "react";

const QUESTIONS = [
  { question: "Which planet is the largest in our solar system?", options: ["Earth", "Jupiter", "Mars", "Venus"], answer: 1, explanation: "Jupiter is the largest planet in the solar system." },
  { question: "What is the chemical symbol for gold?", options: ["Ag", "Gd", "Au", "Go"], answer: 2, explanation: "Gold's chemical symbol is Au, from the Latin word aurum." },
  { question: "Which language is primarily used to structure web pages?", options: ["HTML", "SQL", "Bash", "Swift"], answer: 0, explanation: "HTML describes the structure and content of web pages." },
  { question: "How many sides does a hexagon have?", options: ["Five", "Six", "Seven", "Eight"], answer: 1, explanation: "A hexagon is a six-sided polygon." },
  { question: "Which gas do plants absorb during photosynthesis?", options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], answer: 2, explanation: "Plants absorb carbon dioxide and use light energy during photosynthesis." },
];

export default function GuestQuiz() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const score = useMemo(() => QUESTIONS.reduce((total, item, index) => total + (answers[index] === item.answer ? 1 : 0), 0), [answers]);

  const restart = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <section aria-labelledby="sample-quiz-title" className="my-10 rounded-3xl border border-[#2a2a3d] bg-[#111118] p-5 sm:p-8">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#a78bfa]">Five-question sample · no account</p>
      <h2 id="sample-quiz-title" className="mt-2 text-2xl font-bold text-white">Try a sample brain quiz</h2>
      <p className="mt-2 text-sm leading-6 text-[#aaa8c0]">Choose one answer for each question, then check your score. This practice quiz runs in your browser and does not award XP or save results.</p>
      <div className="mt-6 space-y-5">
        {QUESTIONS.map((item, index) => (
          <fieldset key={item.question} className="rounded-2xl border border-[#29283c] bg-[#09090e] p-4 sm:p-5">
            <legend className="px-1 text-sm font-semibold leading-6 text-[#e8e8f0]">{index + 1}. {item.question}</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {item.options.map((option, optionIndex) => {
                const selected = answers[index] === optionIndex;
                const correct = item.answer === optionIndex;
                const resultClass = submitted && correct ? "border-[#22d3a0] bg-[#153329] text-[#d8fff1]" : submitted && selected ? "border-[#f87171] bg-[#351c24] text-[#ffe0e3]" : selected ? "border-[#8b7cf6] bg-[#252044] text-white" : "border-[#343247] text-[#aaa8c0] hover:border-[#77719c] hover:text-white";
                return (
                  <button key={option} type="button" disabled={submitted} aria-pressed={selected} onClick={() => setAnswers((prev) => ({ ...prev, [index]: optionIndex }))} className={`rounded-xl border px-4 py-3 text-left text-sm transition ${resultClass}`}>
                    {option}
                  </button>
                );
              })}
            </div>
            {submitted && <p className="mt-3 text-xs leading-5 text-[#aaa8c0]">{item.explanation}</p>}
          </fieldset>
        ))}
      </div>
      {submitted ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#17172a] p-5" aria-live="polite">
          <div><p className="text-sm text-[#aaa8c0]">Your sample score</p><p className="mt-1 text-3xl font-bold text-[#22d3a0]">{score} / {QUESTIONS.length}</p></div>
          <button type="button" onClick={restart} className="rounded-xl border border-[#4a4568] px-4 py-2 text-sm text-white transition hover:border-[#8b7cf6]">Try again</button>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#85839b]">{Object.keys(answers).length} of {QUESTIONS.length} answered</p>
          <button type="button" disabled={Object.keys(answers).length !== QUESTIONS.length} onClick={() => setSubmitted(true)} className="rounded-xl bg-[#7868ef] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#897cf4] disabled:cursor-not-allowed disabled:opacity-40">Check my answers</button>
        </div>
      )}
    </section>
  );
}
