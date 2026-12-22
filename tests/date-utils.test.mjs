import assert from "node:assert/strict";
import test from "node:test";

import {
  APP_TIME_ZONE,
  addDaysToDateKey,
  dateKeyToUTCDate,
  dateTimeKeyToUTCDate,
  differenceInDateKeys,
  formatDateKey,
  getDateKeyInTimeZone,
  getDateKeyParts,
  getTimeKeyInTimeZone,
  isValidDateKey,
} from "../app/lib/date-utils.mjs";

test("uses the app's explicit calendar timezone", () => {
  assert.equal(APP_TIME_ZONE, "Asia/Kolkata");
  assert.equal(getDateKeyInTimeZone(new Date("2026-12-22T20:00:00.000Z")), "2026-12-23");
});

test("keeps the date stable until the Asia/Kolkata midnight boundary", () => {
  assert.equal(getDateKeyInTimeZone(new Date("2026-12-23T18:29:59.999Z")), "2026-12-23");
  assert.equal(getDateKeyInTimeZone(new Date("2026-12-23T18:30:00.000Z")), "2026-12-24");
  assert.equal(getTimeKeyInTimeZone(new Date("2026-12-23T18:29:00.000Z")), "23:59");
  assert.equal(getTimeKeyInTimeZone(new Date("2026-12-23T18:30:00.000Z")), "00:00");
});

test("validates real Gregorian date keys, including leap days", () => {
  assert.equal(isValidDateKey("2024-02-29"), true);
  assert.equal(isValidDateKey("2026-12-23"), true);
  for (const value of ["2025-02-29", "2026-02-31", "2026-13-01", "2026-1-01", "", null, 123]) {
    assert.equal(isValidDateKey(value), false, `expected invalid date key: ${String(value)}`);
  }
});

test("converts India wall-clock times to instants without host timezone dependence", () => {
  assert.equal(dateTimeKeyToUTCDate("2026-12-23", "09:00").toISOString(), "2026-12-23T03:30:00.000Z");
  assert.equal(dateTimeKeyToUTCDate("2026-12-23", "23:59").toISOString(), "2026-12-23T18:29:00.000Z");
  assert.throws(() => dateTimeKeyToUTCDate("2026-12-23", "24:00"), RangeError);
});
test("converts date keys to UTC midnight without local-time interpretation", () => {
  assert.equal(dateKeyToUTCDate("2026-12-23").toISOString(), "2026-12-23T00:00:00.000Z");
  assert.equal(dateKeyToUTCDate("0001-01-01").toISOString(), "0001-01-01T00:00:00.000Z");
  assert.deepEqual(getDateKeyParts("2024-02-29"), { year: 2024, month: 2, day: 29 });
});

test("adds calendar days across month, year, and leap-day boundaries", () => {
  assert.equal(addDaysToDateKey("2024-02-28", 1), "2024-02-29");
  assert.equal(addDaysToDateKey("2024-02-29", 1), "2024-03-01");
  assert.equal(addDaysToDateKey("2026-12-31", 1), "2027-01-01");
  assert.equal(addDaysToDateKey("2027-01-01", -1), "2026-12-31");
});

test("calculates whole calendar-day differences independent of server timezone", () => {
  assert.equal(differenceInDateKeys("2024-03-01", "2024-02-28"), 2);
  assert.equal(differenceInDateKeys("2026-12-23", "2026-12-22"), 1);
  assert.equal(differenceInDateKeys("2026-12-22", "2026-12-23"), -1);
});

test("formats a date key without shifting it into the runtime timezone", () => {
  assert.equal(
    formatDateKey("2026-12-23", "en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }),
    "2026-12-23"
  );
});
