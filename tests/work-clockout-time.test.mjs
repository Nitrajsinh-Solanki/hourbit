import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  dateTimeInTimeZoneToUtc,
  formatTimeKeyInTimeZone,
} from "../app/lib/date-utils.mjs";

test("clock-out time keys stay zero-padded 24-hour HH:mm in Asia/Kolkata", () => {
  const cases = [
    ["2026-12-28T00:07:00+05:30", "00:07"],
    ["2026-12-28T04:05:00+05:30", "04:05"],
    ["2026-12-28T12:00:00+05:30", "12:00"],
    ["2026-12-28T16:45:00+05:30", "16:45"],
    ["2026-12-28T23:59:00+05:30", "23:59"],
  ];

  for (const [timestamp, expected] of cases) {
    const timeKey = formatTimeKeyInTimeZone(new Date(timestamp));
    assert.equal(timeKey, expected);
    assert.match(timeKey, /^(?:[01]\d|2[0-3]):[0-5]\d$/);
    assert.doesNotThrow(() => dateTimeInTimeZoneToUtc("2026-12-28", timeKey));
  }
});

test("clock-out confirmation displays AM/PM but stores a canonical 24-hour time key", () => {
  const source = readFileSync(join(process.cwd(), "app/dashboard/today/page.tsx"), "utf8");

  assert.match(source, /function nowHHMM\(\): string \{\s*return formatTimeKeyInTimeZone\(\);\s*\}/);
  assert.match(source, /to12h\(nowHHMM\(\)\)/);
  assert.match(source, /function confirmClockOutNow\(\) \{\s*const t = nowHHMM\(\);\s*setExitTime\(t\);/);
});
