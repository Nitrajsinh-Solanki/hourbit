/** Hourbit day keys follow Asia/Kolkata. Date-only database values are UTC-midnight anchors; event timestamps remain UTC instants. */
export const APP_TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET_MINUTES = 330;
function toDate(value) { const date = value instanceof Date ? value : new Date(value); if (!Number.isFinite(date.getTime())) throw new RangeError("Invalid date value"); return date; }
function dateParts(value, timeZone = APP_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, calendar: "iso8601", numberingSystem: "latn", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(toDate(value));
  return Object.fromEntries(parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
}
export function isValidDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function getDateKeyInTimeZone(value = new Date(), timeZone = APP_TIME_ZONE) { const p = dateParts(value, timeZone); return p.year + "-" + p.month + "-" + p.day; }
export function getMonthKeyInTimeZone(value = new Date(), timeZone = APP_TIME_ZONE) { const p = dateParts(value, timeZone); return p.year + "-" + p.month; }
export function dateKeyToUtcDate(dateKey) { if (!isValidDateKey(dateKey)) throw new RangeError("Invalid calendar date key"); return new Date(dateKey + "T00:00:00.000Z"); }
export function addDaysToDateKey(dateKey, days) { if (!isValidDateKey(dateKey) || !Number.isInteger(days)) throw new RangeError("A valid YYYY-MM-DD date and integer day offset are required"); const date = dateKeyToUtcDate(dateKey); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); }
export function formatDateKey(dateKey, options = {}, locale = "en-IN") { return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(dateKeyToUtcDate(dateKey)); }
export function formatDateInTimeZone(value = new Date(), options = {}, locale = "en-IN", timeZone = APP_TIME_ZONE) { return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(toDate(value)); }
export function formatTimeInTimeZone(value = new Date(), options = { hour: "2-digit", minute: "2-digit", hourCycle: "h12" }, locale = "en-IN", timeZone = APP_TIME_ZONE) { return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(toDate(value)); }
export function getMinutesOfDayInTimeZone(value = new Date(), timeZone = APP_TIME_ZONE) { const p = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(toDate(value)); const h = Number(p.find((x) => x.type === "hour")?.value ?? 0); const m = Number(p.find((x) => x.type === "minute")?.value ?? 0); return h * 60 + m; }
/** Return a canonical 24-hour HH:mm wall-clock key for an instant in a timezone. */
export function formatTimeKeyInTimeZone(value = new Date(), timeZone = APP_TIME_ZONE) { const totalMinutes = getMinutesOfDayInTimeZone(value, timeZone); const hour = Math.floor(totalMinutes / 60); const minute = totalMinutes % 60; return String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0"); }
/** Convert an India wall-clock date/time into a UTC instant. */
export function dateTimeInTimeZoneToUtc(dateKey, time) {
  if (!isValidDateKey(dateKey) || typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new RangeError("A valid date key and HH:MM time are required");
  const [y, m, d] = dateKey.split("-").map(Number); const [h, min] = time.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, h, min) - IST_OFFSET_MINUTES * 60_000);
}
