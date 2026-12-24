"use client";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, UserRound, LoaderCircle, RotateCcw, ShieldCheck } from "lucide-react";
import Button from "@/app/components/ui/Button";

type ChatMessage = { role: "user" | "assistant"; content: string };
const STARTERS = ["How many hours did I work in the last 30 days?","Summarize my expenses from the last 90 days.","How many of my tasks are still incomplete?","How has my typing speed changed?","How am I doing in Brain Quiz?","What is my current wallet balance?"];

export default function HourbitAIPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  async function sendMessage(event?: FormEvent, starter?: string) {
    event?.preventDefault();
    const text = (starter ?? input).trim();
    if (!text || loading) return;
    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(next); setInput(""); setError(""); setLoading(true);
    try {
      const response = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next.slice(-12) }) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Unable to get an answer.");
      setMessages((current) => [...current, { role: "assistant", content: data.answer }]);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong. Please try again."); }
    finally { setLoading(false); inputRef.current?.focus(); }
  }
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); }
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-4 sm:gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--primary) 22%, transparent), color-mix(in srgb, var(--success) 16%, transparent))", border: "1px solid color-mix(in srgb, var(--primary) 28%, transparent)" }}><Sparkles size={20} style={{ color: "var(--primary)" }} /></div>
          <div className="min-w-0"><h1 className="text-lg font-bold text-foreground sm:text-xl">Hourbit AI</h1></div>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => { setMessages([]); setError(""); setInput(""); }} disabled={messages.length === 0 || loading} className="rounded-xl" style={{ color: "var(--foreground)", background: "var(--surface)", border: "1px solid var(--border-strong)" }}><RotateCcw size={13} aria-hidden="true" /> New chat</Button>
      </header>

      <div className="flex min-h-[58vh] flex-col overflow-hidden rounded-2xl sm:min-h-[620px]" style={{ background: "var(--surface)", border: "1px solid var(--border-strong)" }}>
        <div className="flex items-center gap-2 border-b px-4 py-3 sm:px-5" style={{ borderColor: "var(--border-strong)" }}><span className="h-2 w-2 rounded-full" style={{ background: "var(--success)" }} /><span className="text-xs font-semibold text-foreground">Connected to your Hourbit workspace</span><span className="ml-auto text-[10px]" style={{ color: "var(--muted)" }}>AI assistant</span></div>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-3 sm:gap-5 sm:p-5">
          {messages.length === 0 ? (
            <div className="mx-auto my-auto flex w-full max-w-2xl flex-col items-center py-8 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: "var(--soft)", color: "var(--primary)" }}><Bot size={28} /></div>
              <h2 className="text-lg font-bold text-foreground sm:text-xl">What would you like to know?</h2>
              
              <div className="mt-6 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                {STARTERS.map((starter) => <Button key={starter} type="button" variant="outline" size="sm" onClick={() => void sendMessage(undefined, starter)} className="h-auto rounded-xl p-3 text-left text-xs font-medium sm:text-sm" style={{ background: "var(--soft)", border: "1px solid var(--border-strong)", color: "var(--foreground)" }}><span className="mb-1 block" style={{ color: "var(--primary)" }}><Sparkles size={13} aria-hidden="true" /></span>{starter}</Button>)}
              </div>
            </div>
          ) : messages.map((message, index) => (
            <div key={index} className={`flex w-full gap-2.5 sm:gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              {message.role === "assistant" && <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: "color-mix(in srgb, var(--primary) 14%, transparent)", color: "var(--primary)" }}><Bot size={16} /></div>}
              <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-3 text-sm leading-6 sm:max-w-[78%] sm:px-4" style={message.role === "user" ? { background: "var(--primary)", color: "var(--on-primary)", borderBottomRightRadius: 6 } : { background: "var(--soft)", color: "var(--foreground)", border: "1px solid var(--border)", borderBottomLeftRadius: 6 }}>{message.content}</div>
              {message.role === "user" && <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: "var(--soft)", color: "var(--muted)" }}><UserRound size={16} /></div>}
            </div>
          ))}
          {loading && <div className="flex items-center gap-3 text-xs" style={{ color: "var(--muted)" }}><div className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: "color-mix(in srgb, var(--primary) 14%, transparent)", color: "var(--primary)" }}><Bot size={16} /></div><LoaderCircle size={15} className="animate-spin" /> Hourbit AI is thinking…</div>}
          {error && <div role="alert" className="rounded-xl px-3 py-2 text-xs" style={{ background: "color-mix(in srgb, var(--danger) 9%, transparent)", color: "var(--danger-text)", border: "1px solid color-mix(in srgb, var(--danger) 20%, transparent)" }}>{error}</div>}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={(event) => void sendMessage(event)} className="border-t p-3 sm:p-4" style={{ borderColor: "var(--border-strong)" }}>
          <div className="flex items-end gap-2 rounded-2xl p-2" style={{ background: "var(--soft)", border: "1px solid var(--border-strong)" }}>
            <textarea ref={inputRef} rows={1} maxLength={2000} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder="Ask Hourbit AI anything…" aria-label="Message Hourbit AI" disabled={loading} className="max-h-32 min-h-10 min-w-0 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-foreground outline-none disabled:opacity-60" />
            <Button type="submit" variant="primary" size="md" iconOnly disabled={!input.trim() || loading} aria-label="Send message" className="h-10 w-10 shrink-0 rounded-xl" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>{loading ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}</Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1"><span className="text-[10px]" style={{ color: "var(--muted)" }}>Enter to send · Shift + Enter for a new line</span><span className="inline-flex items-center gap-1 text-[10px]" style={{ color: "var(--muted)" }}><ShieldCheck size={12} /> Your account data stays scoped to your login</span></div>
        </form>
      </div>
      <p className="px-1 text-center text-[10px] leading-5" style={{ color: "var(--muted)" }}>AI responses can be inaccurate. Avoid relying on them for financial or other high-stakes decisions. Relevant information is sent to Groq to generate your answer. The AI endpoint allows 60 requests per IP per hour.</p>
    </section>
  );
}
