import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("category removal is authenticated, user-scoped, and preserves transaction history", async () => {
  const route = await read("app/api/expenses/categories/route.ts");
  assert.match(route, /export async function DELETE/);
  assert.match(route, /requireAuth\(\)/);
  assert.match(route, /ExpenseCategory\.deleteOne\(\{ userId, name \}\)/);
  assert.match(route, /isHidden: true/);
  assert.doesNotMatch(route, /Transaction\.(delete|update|find)/);
});
test("default category visibility is persisted per user", async () => {
  const model = await read("app/models/ExpenseCategory.ts");
  const route = await read("app/api/expenses/categories/route.ts");
  assert.match(model, /isHidden:[\s\S]*default: false/);
  assert.match(route, /savedCategories\.filter\(\(category\) => category\.isHidden\)/);
  assert.match(route, /hiddenDefaults\.has\(name\.toLowerCase\(\)\)/);
});
test("clear history requires auth and atomically scopes deletion and resets both balances", async () => {
  const route = await read("app/api/expenses/transactions/clear-history/route.ts");
  assert.match(route, /requireAuth\(\)/);
  assert.match(route, /withTransaction/);
  assert.match(route, /Transaction\.deleteMany\(\{ userId: auth\.payload\.userId \}\)/);
  assert.match(route, /cashBalance: 0, onlineBalance: 0/);
  assert.match(route, /Wallet\.updateOne\(\s*\{ userId: auth\.payload\.userId \}/);
  assert.match(route, /verifiedAt: \{ \$gte:/);
  assert.match(route, /usedAt: null/);
  assert.match(route, /\{ \$set: \{ usedAt: now \} \}/);
});
test("transaction date validation uses strict date-only parsing and client timezone offset", async () => {
  const money = await read("app/api/expenses/add-money/route.ts");
  const expense = await read("app/api/expenses/add-expense/route.ts");
  for (const source of [money, expense]) {
    assert.ok(source.includes("/^\\d{4}-\\d{2}-\\d{2}$/"));
    assert.match(source, /timezoneOffsetMinutes/);
    assert.match(source, /Date\.UTC\(/);
    assert.match(source, /T00:00:00\.000Z/);
  }
  assert.match(expense, /category, note, date, timezoneOffsetMinutes/);
});
test("history month filters use UTC half-open month boundaries", async () => {
  const route = await read("app/api/expenses/transactions/route.ts");
  assert.match(route, /Date\.UTC\(year, monthNum - 1, 1\)/);
  assert.match(route, /Date\.UTC\(year, monthNum, 1\)/);
  assert.match(route, /\$lt: endDate/);
});
test("transaction additions notify the mounted transaction history view", async () => {
  const page = await read("app/dashboard/expenses/page.tsx");
  assert.equal(page.split('new Event("expenses:changed")').length - 1, 3);
  assert.ok(page.includes('window.addEventListener("expenses:changed", refreshTransactions)'));
  assert.ok(page.includes('return () => window.removeEventListener("expenses:changed", refreshTransactions)'));
});
test("mobile footer is compact and content clears it", async () => {
  const source = await read("app/dashboard/layout.tsx");
  assert.match(source, /@media \(max-width: 1023px\)/);
  assert.match(source, /height: 50px !important/);
  assert.match(source, /padding-bottom: 72px !important/);
});

test("analysis, daily buckets and trend calculations share UTC date-only boundaries", async () => {
  const route = await read("app/api/expenses/analysis/route.ts");
  assert.match(route, /Date\.UTC\(year, monthNum - 1, 1\)/);
  assert.match(route, /date: \{ \$gte: startDate, \$lt: endDate \}/);
  assert.match(route, /getUTCDate\(\)/);
  assert.match(route, /timeZone: "UTC"/);
});

test("wallet and transaction mutations use one database transaction", async () => {
  const money = await read("app/api/expenses/add-money/route.ts");
  const expense = await read("app/api/expenses/add-expense/route.ts");
  const batchDelete = await read("app/api/expenses/transactions/batch-delete/route.ts");
  for (const source of [money, expense, batchDelete]) {
    assert.match(source, /startSession\(\)/);
    assert.match(source, /withTransaction/);
    assert.match(source, /endSession\(\)/);
  }
  assert.match(money, /Transaction\.create\(\[\{/);
  assert.match(expense, /Transaction\.create\(\[\{/);
  assert.match(batchDelete, /Transaction\.deleteMany\(\{ _id: \{ \$in: uniqueIds \}, userId \}\)/);
});

test("expense history OTP accepts only six numeric digits", async () => {
  const page = await read("app/dashboard/expenses/page.tsx");
  assert.ok(page.includes('replace(/\\D/g, "").slice(0, 6)'));
  assert.ok(page.includes('!/^\\d{6}$/.test(clearHistoryOtp)'));
  assert.match(page, /height: 48/);
  assert.match(page, /pattern="\[0-9\]\{6\}"/);
});

test("mobile dialogs stay within the viewport and remain scrollable", async () => {
  const styles = await read("app/globals.css");
  const dialog = await read("app/components/ui/Dialog.tsx");
  assert.match(styles, /max-height:calc\(100dvh - 2rem\)/);
  assert.match(styles, /overflow-y:auto/);
  assert.match(styles, /width:calc\(100% - 1\.5rem\)/);
  assert.match(dialog, /flex flex-wrap justify-end gap-2/);
});

test("daily work-log save button keeps readable disabled styling and explains its state", async () => {
  const page = await read("app/dashboard/today/page.tsx");
  assert.match(page, /const canSave = Boolean\(entryTime\) && isDirty && !saving/);
  assert.match(page, /disabled=\{!canSave\}/);
  assert.ok(page.includes('background: canSave ? "var(--primary)" : "var(--surface)"'));
  assert.ok(page.includes('color: canSave ? "var(--on-primary)" : "var(--muted)"'));
  assert.ok(page.includes("Clock in to enable saving"));
  assert.ok(page.includes("No changes to save"));
});

test("expense page reset preserves shared dialog spacing and controls", async () => {
  const page = await read("app/dashboard/expenses/page.tsx");
  const dialog = await read("app/components/ui/Dialog.tsx");
  assert.ok(page.includes(".exp-root *:not(dialog):not(dialog *)"));
  assert.ok(!page.includes(".exp-root * { box-sizing: border-box; margin: 0; padding: 0; }"));
  assert.ok(page.includes("<Dialog"));
  assert.ok(page.includes('title="Delete all expense history?"'));
  assert.ok(dialog.includes('className={"hb-dialog'));
  assert.ok(dialog.includes("p-5 text-foreground"));
  assert.match(dialog, /className="mt-5 flex flex-wrap justify-end gap-2"/);
});
