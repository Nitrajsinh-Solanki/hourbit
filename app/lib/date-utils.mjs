export const APP_TIME_ZONE = "Asia/Kolkata";

const DAY_MS = 86_400_000;

export function isValidDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function getDateKeyInTimeZone(value = new Date(), timeZone = APP_TIME_ZONE) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new RangeError("Invalid date value");

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type)?.value;

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function getTimeKeyInTimeZone(value = new Date(), timeZone = APP_TIME_ZONE) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new RangeError("Invalid date value");

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = parts.find((item) => item.type === "hour")?.value;
  const minute = parts.find((item) => item.type === "minute")?.value;

  return `${hour}:${minute}`;
}

export function getDateKeyParts(value) {
  if (!isValidDateKey(value)) throw new RangeError("Invalid date key");
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}

export function dateTimeKeyToUTCDate(dateKey, timeKey, timeZone = APP_TIME_ZONE) {
  if (!isValidDateKey(dateKey) || typeof timeKey !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(timeKey)) {
    throw new RangeError("Invalid date or time key");
  }
  const { year, month, day } = getDateKeyParts(dateKey);
  const [hour, minute] = timeKey.split(":").map(Number);
  const targetAsUTC = dateKeyToUTCDate(dateKey).getTime() + hour * 60 * 60_000 + minute * 60_000;
  let candidate = targetAsUTC;
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date(candidate));
    const part = (type) => Number(parts.find((item) => item.type === type)?.value);
    const representedAsUTC = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
    candidate += targetAsUTC - representedAsUTC;
  }
  return new Date(candidate);
}
export function dateKeyToUTCDate(value) {
  const { year, month, day } = getDateKeyParts(value);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

export function addDaysToDateKey(value, days) {
  if (!Number.isInteger(days)) throw new TypeError("Day offset must be an integer");
  const date = dateKeyToUTCDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function differenceInDateKeys(later, earlier) {
  const laterTime = dateKeyToUTCDate(later).getTime();
  const earlierTime = dateKeyToUTCDate(earlier).getTime();
  return Math.round((laterTime - earlierTime) / DAY_MS);
}

export function formatDateKey(value, locale = "en-IN", options = {}) {
  return dateKeyToUTCDate(value).toLocaleDateString(locale, {
    ...options,
    timeZone: "UTC",
  });
}
