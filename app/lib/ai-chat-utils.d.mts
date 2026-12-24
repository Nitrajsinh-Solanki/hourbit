export type ChatMessage = { role: "user" | "assistant"; content: string };
export function normalizeChatMessages(value: unknown):
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; error: string };
export function asksAboutDiary(value: unknown): boolean;
export function safeDate(value: Date | string | number): string | null;
export function clampText(value: unknown, max?: number): string;
export const MAX_MESSAGE_LENGTH: number;
export const MAX_MESSAGES: number;
