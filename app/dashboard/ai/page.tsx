"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { ArrowUp, LoaderCircle, RotateCcw, Sparkles } from "lucide-react";
import Button from "@/app/components/ui/Button";
import MarkdownMessage from "@/app/components/ai/MarkdownMessage";

type ChatMessage = { role: "user" | "assistant"; content: string };

export default function HourbitAIPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 160) + "px";
  }, [input]);

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (!text || loading || sendingRef.current) return;

    sendingRef.current = true;
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-12) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || typeof data.answer !== "string") {
        throw new Error(data?.error || "Unable to get an answer. Please try again.");
      }
      const answer = data.truncated
        ? data.answer + "\n\nThe response may be incomplete. Ask me to continue."
        : data.answer;
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      sendingRef.current = false;
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function startNewChat() {
    if (loading) return;
    setMessages([]);
    setInput("");
    setError("");
    inputRef.current?.focus();
  }

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-4 sm:gap-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: "color-mix(in srgb, var(--primary) 12%, var(--surface))",
              border: "1px solid color-mix(in srgb, var(--primary) 24%, var(--border))",
              color: "var(--primary)",
            }}
          >
            <Sparkles size={19} aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight sm:text-xl" style={{ color: "var(--foreground)" }}>Hourbit AI</h1>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={startNewChat}
          disabled={messages.length === 0 || loading}
          className="rounded-xl"
          style={{ color: "var(--foreground)", border: "1px solid var(--border)", background: "var(--surface)" }}
        >
          <RotateCcw size={14} aria-hidden="true" />
          New chat
        </Button>
      </header>

      <div
        className="flex h-[min(68dvh,760px)] min-h-[440px] flex-col overflow-hidden rounded-2xl"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
      >
        <div
          role="log"
          aria-label="Conversation"
          aria-live="polite"
          aria-relevant="additions"
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 sm:gap-6 sm:p-6"
        >
          {messages.length === 0 ? (
            <div className="my-auto flex w-full flex-col items-center justify-center gap-3 px-2 py-10 text-center">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{ color: "var(--primary)", background: "var(--soft)" }}
              >
                <Sparkles size={24} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl" style={{ color: "var(--foreground)" }}>
                What can I help you with?
              </h2>
              <p className="max-w-md text-sm leading-6" style={{ color: "var(--muted)" }}>
                Ask a question, explore an idea, or get help with your Hourbit data.
              </p>
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={index} className="w-full">
                {message.role === "user" ? (
                  <div className="flex justify-end">
                    <div
                      className="max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[80%]"
                      style={{
                        background: "var(--primary)",
                        color: "var(--on-primary)",
                        borderBottomRightRadius: 6,
                      }}
                    >
                      {message.content}
                    </div>
                  </div>
                ) : (
                  <div className="min-w-0 w-full py-1">
                    <MarkdownMessage content={message.content} />
                  </div>
                )}
              </div>
            ))
          )}

          {loading ? (
            <div className="flex items-center gap-2.5 py-1 text-sm" style={{ color: "var(--muted)" }}>
              <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
              Thinking…
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="rounded-xl px-3 py-2.5 text-sm"
              style={{
                background: "color-mix(in srgb, var(--danger) 9%, transparent)",
                color: "var(--danger-text)",
                border: "1px solid color-mix(in srgb, var(--danger) 20%, transparent)",
              }}
            >
              {error}
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={(event) => void sendMessage(event)} className="shrink-0 border-t p-3 sm:p-4" style={{ borderColor: "var(--border)" }}>
          <div
            className="flex items-end gap-2 rounded-2xl p-2 transition-colors"
            style={{ background: "var(--background)", border: "1px solid var(--border-strong)" }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              maxLength={2000}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Hourbit AI…"
              aria-label="Message Hourbit AI"
              disabled={loading}
              className="max-h-40 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2 py-2.5 text-sm leading-6 outline-none disabled:opacity-60"
              style={{ color: "var(--foreground)" }}
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              iconOnly
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="h-10 w-10 shrink-0 rounded-xl"
              style={{ background: "var(--primary)", color: "var(--on-primary)" }}
            >
              {loading ? <LoaderCircle size={17} className="animate-spin" /> : <ArrowUp size={19} />}
            </Button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 px-1">
            <span className="text-[10px]" style={{ color: "var(--muted)" }}>Enter to send · Shift + Enter for a new line</span>
            <span className="hidden text-[10px] sm:inline" style={{ color: "var(--muted)" }}>{input.length}/2000</span>
          </div>
        </form>
      </div>

      <p className="px-1 text-center text-[10px] leading-5" style={{ color: "var(--muted)" }}>
        Relevant account data may be sent to Groq for account-specific answers. AI responses can be inaccurate.
      </p>
    </section>
  );
}
