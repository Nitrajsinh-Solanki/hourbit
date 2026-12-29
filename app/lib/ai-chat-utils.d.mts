export type ChatMessage = { role: "user" | "assistant"; content: string };
export type ChatDataDomain = "work" | "expenses" | "wallet" | "tasks" | "typing" | "quiz" | "diary";

export function normalizeChatMessages(value: unknown):
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; error: string };
export function getChatDataIntents(messages: ChatMessage[]): ChatDataDomain[];
export function getRequestedDateKey(messages: ChatMessage[], todayDateKey: string): string | null;
export function buildAiSystemPrompt(dataDomains?: ChatDataDomain[]): string;
export function asksAboutDiary(value: unknown): boolean;
export function safeDate(value: Date | string | number): string | null;
export function clampText(value: unknown, max?: number): string;
export const MAX_MESSAGE_LENGTH: number;
export const MAX_ASSISTANT_MESSAGE_LENGTH: number;
export const MAX_MESSAGES: number;
