import test from "node:test";
import assert from "node:assert/strict";
import {
  addDaysToDateKey,
  dateKeyToUtcDate,
  dateTimeInTimeZoneToUtc,
  formatTimeKeyInTimeZone,
  getDateKeyInTimeZone,
  getMinutesOfDayInTimeZone,
  getMonthKeyInTimeZone,
  isValidDateKey,
} from "../app/lib/date-utils.mjs";
import { buildExpenseDigest } from "../app/lib/expense-insights.mjs";

const expense = (date, amount, category = "Food", type = "expense", paymentMethod = "online") => ({
  date: new Date(date + "T00:00:00.000Z"),
  amount,
  category,
  type,
  paymentMethod,
});

test("date keys validate leap years, month lengths, and strict zero-padded input", () => {
  assert.equal(isValidDateKey("2000-02-29"), true);
  assert.equal(isValidDateKey("1900-02-29"), false);
  assert.equal(isValidDateKey("2024-02-29"), true);
  assert.equal(isValidDateKey("2023-02-29"), false);
  assert.equal(isValidDateKey("2024-04-31"), false);

  for (const invalid of ["2024-2-09", "2024-02-9", "2024/02/09", "2024-02-09T00:00:00Z", "", 20240209, null, undefined]) {
    assert.equal(isValidDateKey(invalid), false, "reject " + String(invalid));
  }
});

test("calendar arithmetic crosses month, year, and leap-day boundaries without local-time drift", () => {
  assert.equal(addDaysToDateKey("2024-02-28", 1), "2024-02-29");
  assert.equal(addDaysToDateKey("2024-02-29", 1), "2024-03-01");
  assert.equal(addDaysToDateKey("2024-03-01", -1), "2024-02-29");
  assert.equal(addDaysToDateKey("2026-12-31", 1), "2027-01-01");
  assert.equal(addDaysToDateKey("2027-01-01", -1), "2026-12-31");
  assert.equal(dateKeyToUtcDate("2024-02-29").toISOString(), "2024-02-29T00:00:00.000Z");

  assert.throws(() => addDaysToDateKey("2024-02-29", 1.5), RangeError);
  assert.throws(() => addDaysToDateKey("2024-02-30", 1), RangeError);
});

test("Asia/Kolkata day and month keys change at the correct UTC instant", () => {
  assert.equal(getDateKeyInTimeZone(new Date("2026-12-31T18:29:59.999Z")), "2026-12-31");
  assert.equal(getDateKeyInTimeZone(new Date("2026-12-31T18:30:00.000Z")), "2027-01-01");
  assert.equal(getMonthKeyInTimeZone(new Date("2026-12-31T18:30:00.000Z")), "2027-01");
  assert.equal(getDateKeyInTimeZone(new Date("2024-01-01T05:00:00.000Z"), "America/New_York"), "2024-01-01");
  assert.equal(getDateKeyInTimeZone(new Date("2024-01-01T03:00:00.000Z"), "America/New_York"), "2023-12-31");
  assert.throws(() => getDateKeyInTimeZone("not-a-date"), RangeError);
});

test("wall-clock conversions round-trip midnight, noon, and the final minute of the India day", () => {
  for (const time of ["00:00", "00:01", "11:59", "12:00", "12:01", "23:59"]) {
    const instant = dateTimeInTimeZoneToUtc("2024-02-29", time);
    assert.equal(formatTimeKeyInTimeZone(instant), time);
  }

  assert.equal(getMinutesOfDayInTimeZone(dateTimeInTimeZoneToUtc("2024-02-29", "00:00")), 0);
  assert.equal(getMinutesOfDayInTimeZone(dateTimeInTimeZoneToUtc("2024-02-29", "23:59")), 1439);
});

test("wall-clock conversion rejects impossible dates and non-canonical times", () => {
  for (const [date, time] of [
    ["2024-02-30", "12:00"],
    ["2024-02-29", "24:00"],
    ["2024-02-29", "12:60"],
    ["2024-02-29", "7:05"],
    ["2024-02-29", "12:5"],
    ["2024-02-29", "12:00Z"],
    ["2024-02-29", null],
  ]) {
    assert.throws(() => dateTimeInTimeZoneToUtc(date, time), RangeError);
  }
});

test("expense digest ignores invalid, non-positive, and unsupported transaction rows", () => {
  const digest = buildExpenseDigest({
    month: "2024-02",
    todayKey: "2024-02-29",
    current: [
      expense("2024-02-01", 125),
      expense("2024-02-02", -10),
      expense("2024-02-03", 0),
      { ...expense("2024-02-04", 50), amount: Infinity },
      { ...expense("2024-02-05", 20), amount: "not-a-number" },
      { ...expense("2024-02-06", 500, "Transfer", "transfer") },
      { ...expense("invalid", 80) },
    ],
    previous: [],
  });

  assert.equal(digest.totalSpent, 125);
  assert.equal(digest.expenseCount, 1);
  assert.equal(digest.cashSpent, 0);
  assert.equal(digest.onlineSpent, 125);
});

test("expense totals round to paise and unrecognized payment methods are not misclassified", () => {
  const digest = buildExpenseDigest({
    month: "2024-02",
    todayKey: "2024-02-29",
    current: [
      expense("2024-02-01", 0.1, "Snacks", "expense", "cash"),
      expense("2024-02-02", 0.2, "Snacks", "expense", "online"),
      expense("2024-02-03", 4.555, "Snacks", "expense", "bank"),
    ],
    previous: [],
  });

  assert.equal(digest.totalSpent, 4.86);
  assert.equal(digest.cashSpent, 0.1);
  assert.equal(digest.onlineSpent, 0.2);
  assert.equal(digest.categories[0].amount, 4.86);
});

test("expense digest caps category and largest-expense output deterministically", () => {
  const rows = Array.from({ length: 18 }, (_, index) =>
    expense("2024-01-" + String(index + 1).padStart(2, "0"), index + 1, "Category " + index)
  );
  const digest = buildExpenseDigest({
    month: "2024-01",
    todayKey: "2024-02-01",
    current: rows,
    previous: [],
  });

  assert.equal(digest.categories.length, 15);
  assert.equal(digest.categories[0].name, "Category 17");
  assert.equal(digest.largestExpenses.length, 5);
  assert.deepEqual(digest.largestExpenses.map((item) => item.amount), [18, 17, 16, 15, 14]);
  assert.equal(digest.projectedSpend, null);
});

test("completed-month digests compare the entire previous month and never project future spending", () => {
  const digest = buildExpenseDigest({
    month: "2024-02",
    todayKey: "2024-03-01",
    current: [expense("2024-02-01", 100)],
    previous: [expense("2024-01-01", 40), expense("2024-01-31", 60)],
  });

  assert.equal(digest.isCurrentMonth, false);
  assert.equal(digest.previousPeriodSpent, 100);
  assert.equal(digest.previousFullMonthSpent, 100);
  assert.equal(digest.projectedSpend, null);
});

test("expense digest rejects impossible month-day combinations", () => {
  assert.throws(() => buildExpenseDigest({
    month: "2024-02",
    todayKey: "2024-02-30",
    current: [],
    previous: [],
  }), RangeError);
  assert.throws(() => buildExpenseDigest({
    month: "2024-2",
    todayKey: "2024-02-10",
    current: [],
    previous: [],
  }), RangeError);
});
