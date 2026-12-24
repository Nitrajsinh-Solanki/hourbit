export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_MESSAGES = 12;

export function normalizeChatMessages(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MESSAGES) {
    return { ok: false, error: `Send between 1 and ${MAX_MESSAGES} messages.` };
  }

  const messages = [];
  for (const item of value) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
      return { ok: false, error: "Each message must have a valid role and text content." };
    }
    const content = item.content.trim();
    if (!content || content.length > MAX_MESSAGE_LENGTH) {
      return { ok: false, error: `Messages must contain 1 to ${MAX_MESSAGE_LENGTH} characters.` };
    }
    messages.push({ role: item.role, content });
  }

  if (messages[messages.length - 1].role !== "user") {
    return { ok: false, error: "The latest message must be from the user." };
  }
  return { ok: true, messages };
}

export function asksAboutDiary(value) {
  if (typeof value !== "string") return false;
  return /\b(diary|journal|reflection|mood|entry|entries)\b/i.test(value)
    || /\bwhat did i (?:write|record|note)\b/i.test(value)
    || /\bmy (?:diary|journal|entries|notes)\b/i.test(value);
}

export function safeDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function clampText(value, max = 240) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").slice(0, max);
}
