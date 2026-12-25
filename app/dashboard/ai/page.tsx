"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  LoaderCircle,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import Button from "@/app/components/ui/Button";
import MarkdownMessage from "@/app/components/ai/MarkdownMessage";

type ChatMessage = { role: "user" | "assistant"; content: string };

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: { transcript: string };
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionErrorLike = { error: string };

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

const MAX_MESSAGE_LENGTH = 2000;
const MAX_SPEECH_LENGTH = 4500;

function mergeTranscript(base: string, transcript: string) {
  const left = base.trimEnd();
  const right = transcript.trim();
  if (!right) return left;
  return left ? left + " " + right : right;
}

function toSpeechText(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```/g, " Code block omitted. ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, "")
    .replace(/^\s*\|?[-:\s|]+\|?\s*$/gm, "")
    .replace(/\|/g, ", ")
    .replace(/[*_~]/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_SPEECH_LENGTH);
}

function recognitionErrorMessage(code: string) {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was denied. Allow microphone access for Hourbit in your browser or device settings, then try again.";
    case "audio-capture":
      return "No microphone is available. Check your device microphone and try again.";
    case "network":
      return "Your browser could not reach its speech-recognition service. Check your connection or type your message instead.";
    case "no-speech":
      return "No speech was detected. Tap the microphone and try speaking again.";
    case "language-not-supported":
      return "Your browser does not support speech recognition for the current device language. You can still type your message.";
    default:
      return "Voice input stopped unexpectedly. Please try again or type your message.";
  }
}

export default function HourbitAIPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceInputSupported, setVoiceInputSupported] = useState<boolean | null>(null);
  const [voiceOutputSupported, setVoiceOutputSupported] = useState<boolean | null>(null);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [mobilePanelHeight, setMobilePanelHeight] = useState<number | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sendingRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voiceBaseRef = useRef("");
  const finalTranscriptRef = useRef("");
  const interimTranscriptRef = useRef("");
  const suppressVoiceCommitRef = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 160) + "px";
  }, [input]);

  useEffect(() => {
    const speechWindow = window as SpeechWindow;
    setVoiceInputSupported(Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition));
    setVoiceOutputSupported(
      typeof window.speechSynthesis !== "undefined" &&
      typeof SpeechSynthesisUtterance !== "undefined"
    );
  }, []);

  // Keep the chat composer inside the visible mobile viewport when the
  // on-screen keyboard opens or the browser chrome changes size.
  useEffect(() => {
    const updateMobileHeight = () => {
      if (window.innerWidth >= 640) {
        setMobilePanelHeight(null);
        return;
      }
      const visibleHeight = window.visualViewport?.height ?? window.innerHeight;
      setMobilePanelHeight(Math.max(120, Math.min(760, visibleHeight - 244)));
    };

    updateMobileHeight();
    window.addEventListener("resize", updateMobileHeight);
    window.visualViewport?.addEventListener("resize", updateMobileHeight);
    window.visualViewport?.addEventListener("scroll", updateMobileHeight);

    return () => {
      window.removeEventListener("resize", updateMobileHeight);
      window.visualViewport?.removeEventListener("resize", updateMobileHeight);
      window.visualViewport?.removeEventListener("scroll", updateMobileHeight);
    };
  }, []);

  function stopVoiceInput(commitTranscript = true) {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setIsListening(false);
      return;
    }

    suppressVoiceCommitRef.current = !commitTranscript;
    setIsListening(false);
    try {
      recognition.stop();
    } catch {
      try {
        recognition.abort();
      } catch {
        // The browser may already have ended the recognition session.
      }
      recognitionRef.current = null;
    }
  }

  function stopSpeaking() {
    speechRef.current = null;
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingIndex(null);
  }

  function toggleVoiceInput() {
    if (isListening) {
      stopVoiceInput(true);
      return;
    }
    if (loading) return;

    const speechWindow = window as SpeechWindow;
    const SpeechRecognitionConstructor =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (!window.isSecureContext) {
      setError("Voice input requires a secure HTTPS connection. Open Hourbit using its secure website address.");
      return;
    }
    if (!SpeechRecognitionConstructor) {
      setError("Voice typing is not supported by this browser. Try the latest Safari on iPhone or Chrome on Android, or continue typing.");
      return;
    }

    stopSpeaking();
    setError("");
    voiceBaseRef.current = input;
    finalTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    suppressVoiceCommitRef.current = false;

    const recognition = new SpeechRecognitionConstructor();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      if (recognitionRef.current === recognition) setIsListening(true);
    };

    recognition.onresult = (event) => {
      if (suppressVoiceCommitRef.current) return;
      let finalText = finalTranscriptRef.current;
      let interimText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript ?? "";
        if (result?.isFinal) finalText += transcript;
        else interimText += transcript;
      }

      finalTranscriptRef.current = finalText;
      interimTranscriptRef.current = interimText;

      const draft = mergeTranscript(voiceBaseRef.current, finalText + " " + interimText);
      setInput(draft.slice(0, MAX_MESSAGE_LENGTH));
      if (draft.length > MAX_MESSAGE_LENGTH) {
        setError("Your message reached the 2,000 character limit. You can edit the text before sending.");
      }
    };

    recognition.onerror = (event) => {
      if (!suppressVoiceCommitRef.current && event.error !== "aborted") setError(recognitionErrorMessage(event.error));
      setIsListening(false);
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setIsListening(false);

      if (!suppressVoiceCommitRef.current) {
        const spokenText = [finalTranscriptRef.current, interimTranscriptRef.current]
          .filter(Boolean)
          .join(" ")
          .trim();
        if (spokenText) {
          setInput(mergeTranscript(voiceBaseRef.current, spokenText).slice(0, MAX_MESSAGE_LENGTH));
        }
      }
      suppressVoiceCommitRef.current = false;
    };

    recognitionRef.current = recognition;
    try {
      // start() is called directly from the microphone button gesture so
      // browsers can request microphone permission in the expected context.
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setError("The microphone could not start. Check browser microphone permissions and try again.");
    }
  }

  function speakMessage(content: string, index: number) {
    const text = toSpeechText(content);
    if (!text) {
      setError("There is no readable text in this response.");
      return;
    }
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") {
      setError("Spoken replies are not supported by this browser. You can still read the response on screen.");
      return;
    }
    if (speechRef.current && speakingIndex === index) {
      stopSpeaking();
      return;
    }

    stopVoiceInput(false);
    stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);
    const language = navigator.language || "en-US";
    utterance.lang = language;
    utterance.rate = 1;
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((voice) => voice.lang.toLowerCase() === language.toLowerCase()) ||
      voices.find((voice) => voice.lang.toLowerCase().startsWith(language.split("-")[0].toLowerCase()));
    if (preferredVoice) utterance.voice = preferredVoice;

    utterance.onend = () => {
      if (speechRef.current === utterance) {
        speechRef.current = null;
        setSpeakingIndex(null);
      }
    };
    utterance.onerror = (event) => {
      if (speechRef.current !== utterance) return;
      speechRef.current = null;
      setSpeakingIndex(null);
      if (event.error !== "canceled" && event.error !== "interrupted") {
        setError("The device could not play this spoken reply. Try again or check your device audio settings.");
      }
    };

    speechRef.current = utterance;
    setSpeakingIndex(index);
    // This is deliberately started from the user's tap; mobile browsers
    // commonly block speech playback that is not tied to a user gesture.
    window.speechSynthesis.speak(utterance);
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (!text || loading || sendingRef.current) return;

    stopVoiceInput(false);
    stopSpeaking();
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
      // Do not reopen the mobile keyboard automatically after each answer.
      if (window.matchMedia("(min-width: 640px)").matches) inputRef.current?.focus();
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
    stopVoiceInput(false);
    stopSpeaking();
    setMessages([]);
    setInput("");
    setError("");
    inputRef.current?.focus();
  }

  useEffect(() => {
    return () => {
      suppressVoiceCommitRef.current = true;
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        try {
          recognition.abort();
        } catch {
          // Ignore an already-ended browser recognition session.
        }
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl" style={{ color: "var(--foreground)" }}>Hourbit AI</h1>
            <p className="text-[10px] leading-4" style={{ color: "var(--muted)" }}>Ask by typing or speaking</p>
          </div>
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
        className="flex h-[min(68dvh,760px)] min-h-0 flex-col overflow-hidden rounded-2xl sm:min-h-[440px]"
        style={{
          height: mobilePanelHeight ? mobilePanelHeight + "px" : undefined,
          background: "var(--surface)",
          border: "1px solid var(--border)",
        }}
      >
        <div
          role="log"
          aria-label="Conversation"
          aria-live="polite"
          aria-relevant="additions"
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-4 sm:gap-6 sm:p-6"
          style={{ WebkitOverflowScrolling: "touch" }}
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
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => speakMessage(message.content, index)}
                        disabled={voiceOutputSupported === false}
                        aria-label={speakingIndex === index ? "Stop reading response aloud" : "Read response aloud"}
                        title={voiceOutputSupported === false ? "Spoken replies are not supported in this browser" : speakingIndex === index ? "Stop reading" : "Read response aloud"}
                        className="inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                        style={{
                          borderColor: "var(--border)",
                          background: "var(--surface)",
                          color: "var(--muted)",
                        }}
                      >
                        {speakingIndex === index ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                        {speakingIndex === index ? "Stop reading" : "Read aloud"}
                      </button>
                    </div>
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

        <form onSubmit={(event) => void sendMessage(event)} className="shrink-0 border-t p-3 sm:p-4" style={{ borderColor: "var(--border)", paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}>
          <div
            className="flex items-end gap-2 rounded-2xl p-2 transition-colors"
            style={{ background: "var(--background)", border: "1px solid var(--border-strong)" }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              maxLength={MAX_MESSAGE_LENGTH}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Hourbit AI…"
              aria-label="Message Hourbit AI"
              disabled={loading}
              className="max-h-40 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2 py-2.5 text-sm leading-6 outline-none disabled:opacity-60"
              style={{ color: "var(--foreground)", fontSize: "16px" }}
            />
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={loading}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
              aria-pressed={isListening}
              title={isListening ? "Stop voice input" : voiceInputSupported === false ? "Voice input is unavailable in this browser" : "Speak your message"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                borderColor: isListening ? "var(--danger)" : "var(--border)",
                background: isListening ? "var(--danger-soft)" : "var(--surface)",
                color: isListening ? "var(--danger-text)" : "var(--muted)",
              }}
            >
              {isListening ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
            </button>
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

          {isListening ? (
            <div role="status" aria-live="polite" className="mt-2 flex items-center gap-2 px-1 text-xs" style={{ color: "var(--danger-text)" }}>
              <span className="h-2 w-2 animate-pulse rounded-full" style={{ background: "var(--danger)" }} />
              Listening… speak now. Your words will appear above and can be edited before sending.
              <button type="button" onClick={() => stopVoiceInput(true)} className="ml-auto shrink-0 border-0 bg-transparent p-1 font-semibold" style={{ color: "var(--danger-text)" }}>
                Stop
              </button>
            </div>
          ) : voiceInputSupported === false ? (
            <p className="mt-2 px-1 text-[10px] leading-4" style={{ color: "var(--muted)" }}>
              Voice typing is unavailable in this browser. Try the latest Safari on iPhone or Chrome on Android, or continue typing.
            </p>
          ) : (
            <p className="mt-2 px-1 text-[10px] leading-4" style={{ color: "var(--muted)" }}>
              Tap the microphone to dictate. Review the transcription, then send it when ready.
            </p>
          )}
          <div className="mt-1 flex items-center justify-between gap-2 px-1">
            <span className="text-[10px]" style={{ color: "var(--muted)" }}>Enter to send · Shift + Enter for a new line</span>
            <span className="text-[10px]" style={{ color: "var(--muted)" }}>{input.length}/{MAX_MESSAGE_LENGTH}</span>
          </div>
        </form>
      </div>

      <p className="px-1 text-center text-[10px] leading-5" style={{ color: "var(--muted)" }}>
        Relevant account data may be sent to Groq for account-specific answers. AI responses can be inaccurate. Voice transcription uses your browser’s speech service; some browsers may process audio online. Spoken replies use your device’s speech engine.
      </p>
    </section>
  );
}
