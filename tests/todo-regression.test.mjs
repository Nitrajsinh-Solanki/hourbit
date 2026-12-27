import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildTodoDeleteUrl, isValidTodoDate, resolveTodoDate } from "../app/lib/todo-utils.mjs";
import { addDaysToDateKey, dateKeyToUtcDate, dateTimeInTimeZoneToUtc, getDateKeyInTimeZone, getMonthKeyInTimeZone } from "../app/lib/date-utils.mjs";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("accepts real ISO calendar dates, including leap days", () => {
  assert.equal(isValidTodoDate("2024-02-29"), true);
  assert.equal(isValidTodoDate("2026-12-23"), true);
});

test("rejects malformed and impossible calendar dates", () => {
  for (const value of [
    "", "2026-2-03", "2026-13-01", "2026-00-10",
    "2026-04-31", "2026-02-29", "2026-12-23T00:00:00Z", 20261223, null,
  ]) {
    assert.equal(isValidTodoDate(value), false, `expected invalid date: ${String(value)}`);
  }
});

test("uses the API fallback only when a date is omitted or empty", () => {
  assert.equal(resolveTodoDate(null, "2026-12-23"), "2026-12-23");
  assert.equal(resolveTodoDate("", "2026-12-23"), "2026-12-23");
  assert.equal(resolveTodoDate("2026-12-22", "2026-12-23"), "2026-12-22");
  assert.equal(resolveTodoDate("tomorrow", "2026-12-23"), null);
});

test("today deletion explicitly targets the same India date used by task queries", () => {
  const url = new URL(buildTodoDeleteUrl("task id/1", "2026-12-25"), "https://hourbit.test");
  assert.equal(url.pathname, "/api/todo");
  assert.equal(url.searchParams.get("taskId"), "task id/1");
  assert.equal(url.searchParams.get("date"), "2026-12-25");
});

test("tomorrow deletion explicitly targets the planned date and safely encodes task ids", () => {
  const url = new URL(buildTodoDeleteUrl("task id/1", "2026-12-24"), "https://hourbit.test");
  assert.equal(url.searchParams.get("taskId"), "task id/1");
  assert.equal(url.searchParams.get("date"), "2026-12-24");
});

test("today and tomorrow UI handlers use the matching date contract", async () => {
  const page = await read("app/dashboard/todo/page.tsx");
  const todayStart = page.indexOf("function TodayTab");
  const tomorrowStart = page.indexOf("function TomorrowTab");
  assert.ok(todayStart >= 0 && tomorrowStart > todayStart);

  const todaySection = page.slice(todayStart, tomorrowStart);
  const tomorrowSection = page.slice(tomorrowStart);
  assert.ok(todaySection.includes("buildTodoDeleteUrl(taskId, today)"));
  assert.ok(!todaySection.includes("buildTodoDeleteUrl(taskId)"));
  assert.match(tomorrowSection, /buildTodoDeleteUrl\(taskId,\s*tomorrow\)/);
});

test("task row waits for deletion before clearing its in-flight state", async () => {
  const page = await read("app/dashboard/todo/page.tsx");
  assert.match(page, /onDelete: \(id: string\) => Promise<void>/);
  assert.match(page, /await onDelete\(task\.id\)/);
  assert.match(page, /disabled=\{deleting\}/);
});

test("DELETE is atomic and scoped to owner, date, and the requested task id", async () => {
  const route = await read("app/api/todo/route.ts");
  const deleteRoute = route.slice(route.indexOf("export async function DELETE"));
  assert.match(deleteRoute, /userId: user\.userId,\s*date,\s*"tasks\.id": taskId/);
  assert.match(deleteRoute, /\$pull: \{ tasks: \{ id: taskId \} \}/);
  assert.match(deleteRoute, /message: "Task not found"/);
  assert.doesNotMatch(deleteRoute, /message: "Todo not found"/);
});

test("all CRUD date inputs are strictly validated before database access", async () => {
  const route = await read("app/api/todo/route.ts");
  assert.equal(route.split("resolveTodoDate(").length - 1, 4);
  assert.equal(route.split("Invalid date. Use YYYY-MM-DD.").length - 1, 4);

  for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
    const start = route.indexOf(`export async function ${method}`);
    const next = route.indexOf("export async function ", start + 1);
    const section = route.slice(start, next === -1 ? undefined : next);
    const validationIndex = section.indexOf("resolveTodoDate(");
    const databaseIndex = section.indexOf("await connectDB()");
    assert.ok(validationIndex >= 0, `${method} must resolve its requested date`);
    assert.ok(databaseIndex >= 0, `${method} must connect to the database`);
    assert.ok(validationIndex < databaseIndex, `${method} must reject invalid dates before connecting`);
  }
});

test("POST and PATCH reject malformed bodies and PATCH actions", async () => {
  const route = await read("app/api/todo/route.ts");
  assert.equal((route.match(/Array\.isArray\(body\)/g) || []).length, 2);
  assert.match(route, /typeof body\.text === "string"/);
  assert.match(route, /\["toggle", "edit", "mark-all", "toast-shown"\]\.includes\(action\)/);
  assert.match(route, /message: "taskId required"/);
});

test("history limit input is finite, integral, and bounded", async () => {
  const route = await read("app/api/todo/history/route.ts");
  assert.match(route, /Number\.isFinite\(requestedLimit\)/);
  assert.match(route, /Math\.trunc\(requestedLimit\)/);
  assert.match(route, /Math\.min\(90, Math\.max\(1/);
});


test("Indian calendar date changes at midnight Asia/Kolkata, not midnight UTC", () => {
  assert.equal(getDateKeyInTimeZone(new Date("2026-12-24T18:29:59.999Z")), "2026-12-24");
  assert.equal(getDateKeyInTimeZone(new Date("2026-12-24T18:30:00.000Z")), "2026-12-25");
  assert.equal(getDateKeyInTimeZone(new Date("2026-12-25T00:00:00.000Z")), "2026-12-25");
});

test("date keys use UTC-midnight storage anchors and calendar arithmetic", () => {
  assert.equal(addDaysToDateKey("2024-02-28", 1), "2024-02-29");
  assert.equal(addDaysToDateKey("2024-03-01", -1), "2024-02-29");
  assert.equal(dateKeyToUtcDate("2026-12-25").toISOString(), "2026-12-25T00:00:00.000Z");
  assert.equal(dateTimeInTimeZoneToUtc("2026-12-25", "00:00").toISOString(), "2026-12-24T18:30:00.000Z");
  assert.equal(getMonthKeyInTimeZone(new Date("2026-12-31T19:00:00.000Z")), "2027-01");
});

test("to-do page queries the explicit India date and refreshes on rollover", async () => {
  const page = await read("app/dashboard/todo/page.tsx");
  assert.match(page, /useIndiaToday/);
  assert.ok(page.includes("`/api/todo?date=${today}`"));
  assert.ok(page.includes("window.setInterval(syncToday, 5_000)"));
  assert.doesNotMatch(page, /JSON.stringify\(\{ action: "mark-all", date: today \}\)/);
  assert.doesNotMatch(page, /Mark All Done|Today\'s progress/);
});

test("personal and work task cards use distinct semantic theme colors", async () => {
  const page = await read("app/dashboard/todo/page.tsx");
  assert.match(page, /const categoryColor = \(task\.category \?\? "personal"\) === "work" \? "var\(--success\)" : "var\(--primary\)"/);
  assert.match(page, /background: `color-mix\(in srgb, \$\{categoryColor\} 14%, var\(--surface\)\)`/);
  assert.match(page, /color: `color-mix\(in srgb, \$\{categoryColor\} 88%, var\(--foreground\)\)`/);
  const styles = await read("app/globals.css");
  assert.match(styles, /\.dark\s*\{[\s\S]*?--success:/);
  assert.match(styles, /\.dark\s*\{[\s\S]*?--primary:/);
});
