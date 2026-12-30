import test from "node:test";
import assert from "node:assert/strict";
import { buildExpenseDigest, buildExpenseDigestSignature, parseInsightReport, previousMonthKey } from "../app/lib/expense-insights.mjs";

const row = (date, amount, category = "Food", type = "expense", paymentMethod = "online") => ({
  date: new Date(date + "T00:00:00.000Z"),
  amount,
  category,
  type,
  paymentMethod,
});

const digestRowsCurrent = [
  row("2026-03-02", 300),
  row("2026-03-05", 700, "Travel"),
  row("2026-03-06", 5000, null, "add_money"),
  row("2026-03-07", 9000, null, "transfer"),
  row("2026-03-08", 100, "Groceries", "expense", "cash"),
];
const digestRowsPrevious = [row("2026-02-03", 100), row("2026-02-25", 900)];

const digest = buildExpenseDigest({
  month: "2026-03",
  todayKey: "2026-03-10",
  current: digestRowsCurrent,
  previous: digestRowsPrevious,
});

test("previous month rolls over the year and rejects malformed month keys", () => {
  assert.equal(previousMonthKey("2026-01"), "2025-12");
  assert.throws(() => previousMonthKey("2026-13"), RangeError);
  assert.throws(() => previousMonthKey("0999-12"), RangeError);
});

test("transfers and added money are not counted as spending", () => {
  assert.equal(digest.totalSpent, 1100);
  assert.equal(digest.totalAdded, 5000);
  assert.equal(digest.expenseCount, 3);
  assert.equal(digest.cashSpent, 100);
  assert.equal(digest.onlineSpent, 1000);
});

test("unfinished month compares against the same calendar days and projects only after day seven", () => {
  assert.equal(digest.previousPeriodSpent, 100);
  assert.equal(digest.previousFullMonthSpent, 1000);
  assert.equal(digest.categories.find((item) => item.name === "Food").change, 200);
  assert.equal(digest.projectedSpend, 3410);

  const early = buildExpenseDigest({
    month: "2026-03",
    todayKey: "2026-03-06",
    current: [row("2026-03-02", 100)],
    previous: [row("2026-02-02", 80)],
  });
  assert.equal(early.projectedSpend, null);
});

test("digest signatures are stable across row order and change when an individual expense changes", () => {
  const reversed = buildExpenseDigest({
    month: "2026-03",
    todayKey: "2026-03-10",
    current: [...digestRowsCurrent].reverse(),
    previous: [...digestRowsPrevious].reverse(),
  });
  assert.equal(buildExpenseDigestSignature(digest), buildExpenseDigestSignature(reversed));

  const changed = buildExpenseDigest({
    month: "2026-03",
    todayKey: "2026-03-10",
    current: [...digestRowsCurrent.slice(0, 2), row("2026-03-05", 701, "Travel"), ...digestRowsCurrent.slice(2)],
    previous: digestRowsPrevious,
  });
  assert.notEqual(buildExpenseDigestSignature(digest), buildExpenseDigestSignature(changed));

  const changedPrevious = buildExpenseDigest({
    month: "2026-03",
    todayKey: "2026-03-10",
    current: digestRowsCurrent,
    previous: [row("2026-02-03", 101), row("2026-02-25", 900)],
  });
  assert.notEqual(buildExpenseDigestSignature(digest), buildExpenseDigestSignature(changedPrevious));
});

test("model cannot invent categories or amounts, and essential categories are not cut", () => {
  const report = parseInsightReport(JSON.stringify({
    summary: "Your spending is recorded clearly.",
    focus: [
      { category: "Gambling", cutPercent: 20, reason: "Optional spending.", action: "Set a limit." },
      { category: "Groceries", cutPercent: 25, reason: "Reduce food.", action: "Buy less food." },
      { category: "travel", cutPercent: 80, amount: 999999, possibleSaving: 123456, reason: "Optional trips are high.", action: "Set a monthly travel cap." },
      { category: "Travel", cutPercent: 10, reason: "Duplicate.", action: "Try again." },
    ],
  }), digest);

  assert.deepEqual(report.focus.map((item) => [item.category, item.amount, item.cutPercent, item.possibleSaving]), [
    ["Travel", 700, 30, 210],
  ]);
});

test("dangerous essential-payment and investment instructions are filtered", () => {
  const report = parseInsightReport(JSON.stringify({
    summary: "A few optional categories could use attention.",
    focus: [
      { category: "Travel", cutPercent: 10, reason: "Travel is flexible.", action: "Skip your medicine payment and invest the difference." },
      { category: "Food", cutPercent: 10, reason: "Food is essential.", action: "Reduce groceries." },
    ],
    positives: ["You recorded expenses consistently.", "Invest in crypto to grow your savings."],
    watch: ["Keep track of optional shopping."],
  }), digest);

  assert.equal(report.focus.length, 0);
  assert.deepEqual(report.positives, ["You recorded expenses consistently."]);
  assert.deepEqual(report.watch, ["Keep track of optional shopping."]);
});

test("unreadable, oversized and empty replies are rejected", () => {
  for (const raw of ["", "not json", "{}", "null", undefined, "x".repeat(12_001)]) {
    assert.equal(parseInsightReport(raw, digest), null);
  }
});

test("AI endpoint is authenticated, rate-limited, note-free and rejects stale source signatures", async () => {
  const { readFile } = await import("node:fs/promises");
  const route = await readFile(new URL("../app/api/expenses/ai-insights/route.ts", import.meta.url), "utf8");
  assert.match(route, /requireAuth\(\)/);
  assert.match(route, /rateLimit\(/);
  assert.match(route, /signature !== expectedSignature/);
  assert.match(route, /signal: AbortSignal\.timeout/);
  assert.match(route, /\.select\("type amount paymentMethod category date -_id"\)/);
  assert.doesNotMatch(route, /\.select\([^\n]*note/);
});

test("Analysis response exposes the same server-built digest signature", async () => {
  const { readFile } = await import("node:fs/promises");
  const route = await readFile(new URL("../app/api/expenses/analysis/route.ts", import.meta.url), "utf8");
  assert.match(route, /buildExpenseDigestSignature/);
  assert.match(route, /insightsSignature/);
});


test("AI request failures explicitly preserve the standard Smart Insights fallback", async () => {
  const { readFile } = await import("node:fs/promises");
  const card = await readFile(new URL("../app/dashboard/expenses/_components/AiInsightsCard.tsx", import.meta.url), "utf8");
  const page = await readFile(new URL("../app/dashboard/expenses/page.tsx", import.meta.url), "utf8");

  assert.match(card, /catch \{/);
  assert.match(card, /!response\.ok/);
  assert.match(card, /AI review unavailable\. Your standard Smart Insights are still shown below\./);
  assert.match(page, /\{insights\.length > 0 && \(/);
  assert.match(page, /Smart Insights/);
});

test("AI review does not require a separate consent checkbox", async () => {
  const { readFile } = await import("node:fs/promises");
  const card = await readFile(new URL("../app/dashboard/expenses/_components/AiInsightsCard.tsx", import.meta.url), "utf8");

  assert.doesNotMatch(card, /consentGiven|setConsentGiven|type="checkbox"|With your permission|I agree to send/);
  assert.match(card, /Hourbit sends this month&apos;s totals/);
  assert.match(card, /onClick=\{\(\) => void analyse\(\)\}/);
  assert.match(card, /fetch\("\/api\/expenses\/ai-insights"/);
});
