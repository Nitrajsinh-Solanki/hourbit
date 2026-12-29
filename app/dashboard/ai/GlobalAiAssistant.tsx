"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Mic,
  Minus,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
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
const VOICE_AUTO_SEND_DELAY_MS = 2000;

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

export default function GlobalAiAssistant({
  onMinimize,
  onClose,
  onToggleExpand,
  isExpanded,
  isOpen,
}: {
  onMinimize: () => void;
  onClose: () => void;
  onToggleExpand: () => void;
  isExpanded: boolean;
  isOpen: boolean;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceInputSupported, setVoiceInputSupported] = useState<boolean | null>(null);
  const [voiceOutputSupported, setVoiceOutputSupported] = useState<boolean | null>(null);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [voiceSendPending, setVoiceSendPending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sendingRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voiceBaseRef = useRef("");
  const finalTranscriptRef = useRef("");
  const interimTranscriptRef = useRef("");
  const suppressVoiceCommitRef = useRef(false);
  const voiceRecognitionErrorRef = useRef(false);
  const voiceSendTimeoutRef = useRef<number | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);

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

  useEffect(() => {
    if (isOpen) return;

    // The global panel remains mounted while hidden. Stop media capture and
    // speech playback when it is closed or minimized, but keep the chat draft.
    suppressVoiceCommitRef.current = true;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      try {
        recognition.abort();
      } catch {
        // Ignore an already-ended recognition session.
      }
    }
    if (voiceSendTimeoutRef.current !== null) {
      window.clearTimeout(voiceSendTimeoutRef.current);
      voiceSendTimeoutRef.current = null;
    }
    setIsListening(false);
    setVoiceSendPending(false);
    speechRef.current = null;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeakingIndex(null);
  }, [isOpen]);

  function cancelVoiceAutoSend() {
    if (voiceSendTimeoutRef.current !== null) {
      window.clearTimeout(voiceSendTimeoutRef.current);
      voiceSendTimeoutRef.current = null;
    }
    setVoiceSendPending(false);
  }

  function stopVoiceInput(commitTranscript = true) {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setIsListening(false);
      if (!commitTranscript) cancelVoiceAutoSend();
      return;
    }

    suppressVoiceCommitRef.current = !commitTranscript;
    if (!commitTranscript) cancelVoiceAutoSend();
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

    cancelVoiceAutoSend();
    voiceRecognitionErrorRef.current = false;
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
      if (!suppressVoiceCommitRef.current && event.error !== "aborted") {
        voiceRecognitionErrorRef.current = true;
        setError(recognitionErrorMessage(event.error));
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setIsListening(false);

      if (!suppressVoiceCommitRef.current && !voiceRecognitionErrorRef.current) {
        const spokenText = [finalTranscriptRef.current, interimTranscriptRef.current]
          .filter(Boolean)
          .join(" ")
          .trim();
        if (spokenText) {
          const voiceDraft = mergeTranscript(voiceBaseRef.current, spokenText).slice(0, MAX_MESSAGE_LENGTH);
          setInput(voiceDraft);

          if (voiceDraft.trim()) {
            setVoiceSendPending(true);
            voiceSendTimeoutRef.current = window.setTimeout(() => {
              voiceSendTimeoutRef.current = null;
              setVoiceSendPending(false);
              void sendMessage(undefined, voiceDraft);
            }, VOICE_AUTO_SEND_DELAY_MS);
          }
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

  async function sendMessage(event?: FormEvent, messageOverride?: string) {
    event?.preventDefault();
    const text = (messageOverride ?? input).trim();
    if (!text || loading || sendingRef.current) return;

    cancelVoiceAutoSend();
    stopVoiceInput(false);
    stopSpeaking();
    sendingRef.current = true;
    const nextMessages: ChatMessage[] = [...messagesRef.current, { role: "user", content: text }];
    messagesRef.current = nextMessages;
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
      const completedMessages: ChatMessage[] = [...messagesRef.current, { role: "assistant", content: answer }];
      messagesRef.current = completedMessages;
      setMessages(completedMessages);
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
    messagesRef.current = [];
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
      if (voiceSendTimeoutRef.current !== null) {
        window.clearTimeout(voiceSendTimeoutRef.current);
        voiceSendTimeoutRef.current = null;
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return (
    <section
      className="flex h-full min-h-0 w-full flex-col"
      style={{ height: "100%" }}
    >
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <Sparkles size={18} aria-hidden="true" style={{ color: "var(--primary)" }} />
          <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base" style={{ color: "var(--foreground)" }}>
            Hourbit AI
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? "Exit full view" : "Expand Hourbit AI"}
            title={isExpanded ? "Exit full view" : "Expand"}
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full border-0 bg-transparent transition-colors hover:bg-soft"
            style={{ color: "var(--muted)" }}
          >
            {isExpanded ? <Minimize2 size={17} aria-hidden="true" /> : <Maximize2 size={17} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize Hourbit AI"
            title="Minimize"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full border-0 bg-transparent transition-colors hover:bg-soft"
            style={{ color: "var(--muted)" }}
          >
            <Minus size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Hourbit AI"
            title="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-0 bg-transparent transition-colors hover:bg-soft"
            style={{ color: "var(--muted)" }}
          >
            <X size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={startNewChat}
            disabled={messages.length === 0 || loading}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border-0 bg-transparent px-2 text-xs sm:text-sm font-medium transition-colors hover:bg-soft disabled:cursor-not-allowed disabled:opacity-40"
            style={{ color: "var(--foreground)" }}
          >
            <RotateCcw size={14} aria-hidden="true" />
            New chat
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          role="log"
          aria-label="Conversation"
          aria-live="polite"
          aria-relevant="additions"
          className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 py-5 sm:gap-7 sm:px-6 sm:py-6 lg:px-8"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {messages.length === 0 ? (
            <div className="mx-auto my-auto flex w-full max-w-3xl flex-col items-center justify-center gap-3 px-2 py-10 text-center">
              <Sparkles size={28} aria-hidden="true" style={{ color: "var(--primary)" }} />
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl" style={{ color: "var(--foreground)" }}>
                What can I help you with?
              </h2>
              <p className="max-w-md text-sm leading-6" style={{ color: "var(--muted)" }}>
                Ask a question, explore an idea, or get help with your Hourbit data.
              </p>
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={index} className="mx-auto w-full max-w-3xl">
                {message.role === "user" ? (
                  <div className="flex justify-end">
                    <div
                      className="max-w-[90%] whitespace-pre-wrap break-words rounded-3xl px-4 py-3 text-sm leading-6 sm:max-w-[80%]"
                      style={{
                        background: "var(--soft)",
                        color: "var(--foreground)",
                        borderBottomRightRadius: 7,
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
                        className="inline-flex min-h-8 items-center gap-2 rounded-lg border-0 bg-transparent px-3 py-1.5 text-xs font-medium transition-colors hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50"
                        style={{ color: "var(--muted)" }}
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
            <div className="mx-auto flex w-full max-w-3xl items-center gap-2.5 py-1 text-sm" style={{ color: "var(--muted)" }}>
              <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
              Thinking…
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mx-auto w-full max-w-3xl rounded-xl px-3 py-2.5 text-sm"
              style={{
                background: "color-mix(in srgb, var(--danger) 9%, transparent)",
                color: "var(--danger-text)",
              }}
            >
              {error}
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(event) => void sendMessage(event)}
          className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-3 pt-2 sm:px-6 sm:pb-4"
          style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}
        >
          <div
            className="flex items-end gap-2 rounded-3xl p-2 sm:gap-3 sm:p-3"
            style={{ background: "var(--surface)", boxShadow: "var(--shadow-sm)" }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              maxLength={MAX_MESSAGE_LENGTH}
              value={input}
              onChange={(event) => {
                cancelVoiceAutoSend();
                setInput(event.target.value);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Message Hourbit AI…"
              aria-label="Message Hourbit AI"
              disabled={loading}
              className="max-h-40 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto rounded-xl bg-transparent px-2 py-2.5 text-sm leading-6 outline-none focus-visible:bg-soft focus-visible:outline-none focus-visible:ring-0 disabled:opacity-60"
              style={{ color: "var(--foreground)", fontSize: "16px" }}
            />
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={loading}
              aria-label={isListening ? "Finish voice input" : "Start voice input"}
              aria-pressed={isListening}
              title={isListening ? "Finish voice input" : voiceInputSupported === false ? "Voice input is unavailable in this browser" : "Speak your message"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                background: isListening ? "var(--danger-soft)" : "var(--soft)",
                color: isListening ? "var(--danger-text)" : "var(--muted)",
              }}
            >
              {isListening ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-0 transition-colors disabled:cursor-not-allowed disabled:opacity-40"
              style={{ background: "var(--primary)", color: "var(--on-primary)" }}
            >
              {loading ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <ArrowUp size={19} aria-hidden="true" />}
            </button>
          </div>

          {isListening ? (
            <div role="status" aria-live="polite" className="mt-2 flex items-center gap-2 px-2 text-xs" style={{ color: "var(--danger-text)" }}>
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full" style={{ background: "var(--danger)" }} />
              <span>Listening… pause when you finish and it will send automatically.</span>
              <button type="button" onClick={() => stopVoiceInput(true)} className="ml-auto shrink-0 border-0 bg-transparent p-1 font-semibold" style={{ color: "var(--danger-text)" }}>
                Finish
              </button>
            </div>
          ) : voiceSendPending ? (
            <div role="status" aria-live="polite" className="mt-2 flex items-center gap-2 px-2 text-xs" style={{ color: "var(--muted)" }}>
              <span>Sending your voice message automatically…</span>
              <button type="button" onClick={cancelVoiceAutoSend} className="ml-auto shrink-0 border-0 bg-transparent p-1 font-semibold" style={{ color: "var(--primary)" }}>
                Cancel
              </button>
            </div>
          ) : null}

          <div className="mt-1 flex items-center justify-end gap-2 px-2">
            <span className="text-[10px]" style={{ color: "var(--muted)" }}>{input.length}/{MAX_MESSAGE_LENGTH}</span>
          </div>
        </form>
      </div>
    </section>
  );
}
