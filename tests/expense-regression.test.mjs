import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { APP_TIME_ZONE, addDaysToDateKey, dateKeyToUtcDate, getDateKeyInTimeZone, isValidDateKey } from "../app/lib/date-utils.mjs";
const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("category removal deletes only the authenticated user's category and preserves transaction history", async () => {
  const route = await read("app/api/expenses/categories/route.ts");
  const remove = route.slice(route.indexOf("export async function DELETE"));
  assert.match(remove, /requireAuth\(\)/);
  assert.match(remove, /ExpenseCategory\.deleteOne\(\{ userId, name \}\)\.collation/);
  assert.match(remove, /result\.deletedCount === 0/);
  assert.doesNotMatch(remove, /isHidden:\s*true/);
  assert.doesNotMatch(remove, /Transaction\.(delete|update|find)/);
});
test("expense categories are user-created only and legacy hidden categories return only when re-added", async () => {
  const route = await read("app/api/expenses/categories/route.ts");
  const get = route.slice(route.indexOf("export async function GET"), route.indexOf("export async function POST"));
  const post = route.slice(route.indexOf("export async function POST"), route.indexOf("export async function DELETE"));
  const model = await read("app/models/ExpenseCategory.ts");
  assert.doesNotMatch(route, /DEFAULT_CATEGORIES|visibleDefaults|defaultCategories/);
  assert.match(model, /isHidden:[\s\S]*default: false/);
  assert.match(get, /ExpenseCategory\.find\(\{[\s\S]*userId,[\s\S]*isHidden:\s*\{ \$ne: true \}/);
  assert.match(get, /categories\.map\(\(category\) => category\.name\)/);
  assert.match(post, /collation\(\{ locale: "en", strength: 2 \}\)/);
  assert.match(post, /existingCategory\.isHidden = false/);
  assert.match(post, /This category already exists/);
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
test("transaction date validation uses strict India date-only parsing and a 90-day window", async () => {
  const money = await read("app/api/expenses/add-money/route.ts");
  const expense = await read("app/api/expenses/add-expense/route.ts");
  for (const source of [money, expense]) {
    assert.ok(source.includes("isValidDateKey(date)"));
    assert.ok(source.includes("getDateKeyInTimeZone()"));
    assert.ok(source.includes("addDaysToDateKey(today, -90)"));
    assert.ok(source.includes("dateKeyToUtcDate(date)"));
    assert.ok(source.includes("Date must be a valid YYYY-MM-DD value"));
  }
  assert.ok(expense.includes("category, note, date"));

  assert.equal(APP_TIME_ZONE, "Asia/Kolkata");
  assert.equal(isValidDateKey("2024-02-29"), true);
  assert.equal(isValidDateKey("2023-02-29"), false);
  assert.equal(isValidDateKey("2024-2-09"), false);
  assert.equal(dateKeyToUtcDate("2024-02-29").toISOString(), "2024-02-29T00:00:00.000Z");
  assert.equal(addDaysToDateKey("2024-03-01", -1), "2024-02-29");
  assert.equal(getDateKeyInTimeZone(new Date("2024-01-01T18:30:00.000Z")), "2024-01-02");
});

test("editing an expense cannot assign a category that the user has not saved", async () => {
  const route = await read("app/api/expenses/transactions/[id]/route.ts");
  assert.match(route, /import ExpenseCategory from/);
  assert.match(route, /normalizedCategory !== transaction\.category/);
  assert.match(route, /ExpenseCategory\.findOne\(\{[\s\S]*userId,[\s\S]*name: normalizedCategory,[\s\S]*isHidden: \{ \$ne: true \}/);
  assert.match(route, /Choose a category from your saved categories or add it first/);
  assert.match(route, /if \(normalizedCategory !== undefined\) transaction\.category = normalizedCategory/);
});

test("history month filters use UTC half-open month boundaries", async () => {
  const route = await read("app/api/expenses/transactions/route.ts");
  assert.match(route, /Date\.UTC\(year, monthNum - 1, 1\)/);
  assert.match(route, /Date\.UTC\(year, monthNum, 1\)/);
  assert.match(route, /\$lt: endDate/);
});
test("transaction additions notify the mounted transaction history view", async () => {
  const page = await read("app/dashboard/expenses/page.tsx");
  assert.ok(page.split('new Event("expenses:changed")').length - 1 >= 4);
  assert.ok(page.includes('window.addEventListener("expenses:changed", refreshTransactions)'));
  assert.ok(page.includes('return () => window.removeEventListener("expenses:changed", refreshTransactions)'));
});
test("mobile footer is compact and content clears it", async () => {
  const source = await read("app/dashboard/layout.tsx");
  assert.match(source, /@media \(max-width: 1023px\)/);
  assert.match(source, /height: calc\(50px \+ env\(safe-area-inset-bottom, 0px\)\) !important/);
  assert.match(source, /padding-bottom: env\(safe-area-inset-bottom, 0px\)/);
  assert.match(source, /padding-bottom: calc\(72px \+ env\(safe-area-inset-bottom, 0px\)\) !important/);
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


test("wallet transfers are atomic, user-scoped, and stay out of income and expense totals", async () => {
  const model = await read("app/models/Transaction.ts");
  const transfer = await read("app/api/expenses/transfer/route.ts");
  const history = await read("app/api/expenses/transactions/route.ts");
  const analysis = await read("app/api/expenses/analysis/route.ts");
  assert.match(model, /"add_money", "expense", "transfer"/);
  assert.match(model, /toPaymentMethod/);
  assert.match(transfer, /requireAuth\(\)/);
  assert.match(transfer, /fromPaymentMethod/);
  assert.match(transfer, /toPaymentMethod/);
  assert.match(transfer, /fromPaymentMethod === toPaymentMethod/);
  assert.match(transfer, /withTransaction/);
  assert.match(transfer, /insufficientBalance/);
  assert.match(transfer, /type: "transfer"/);
  assert.match(history, /"add_money", "expense", "transfer"/);
  assert.match(analysis, /t\.type === "expense"/);
  assert.match(analysis, /t\.type === "add_money"/);
  assert.doesNotMatch(analysis, /t\.type === "transfer"/);
});

test("deleting a wallet transfer reverses both wallet buckets atomically", async () => {
  const single = await read("app/api/expenses/transactions/[id]/route.ts");
  const batch = await read("app/api/expenses/transactions/batch-delete/route.ts");
  assert.match(single, /transaction\.type === "transfer"/);
  assert.match(single, /nextCash \+= transaction\.amount/);
  assert.match(single, /nextOnline \+= transaction\.amount/);
  assert.match(single, /nextCash -= transaction\.amount/);
  assert.match(single, /nextOnline -= transaction\.amount/);
  assert.match(batch, /txn\.type === "transfer"/);
  assert.match(batch, /wallet\.cashBalance \+= txn\.amount/);
  assert.match(batch, /wallet\.onlineBalance \+= txn\.amount/);
  assert.match(batch, /wallet\.cashBalance -= txn\.amount/);
  assert.match(batch, /wallet\.onlineBalance -= txn\.amount/);
});


test("payment-method history filters include transfers touching either selected wallet", async () => {
  const history = await read("app/api/expenses/transactions/route.ts");
  assert.match(history, /type: "transfer", toPaymentMethod: paymentMethod/);
  assert.match(history, /query\.\$and/);
});


test("Expenses preserves its bespoke CSS reset while dialogs remain responsive", async () => {
  const page = await read("app/dashboard/expenses/page.tsx");
  const dialog = await read("app/components/ui/Dialog.tsx");
  const styles = await read("app/globals.css");

  // Keep the original Expenses visual reset; modal-specific styles provide
  // viewport containment without changing the page's internal spacing.
  assert.ok(page.includes(".exp-root * { box-sizing: border-box; margin: 0; padding: 0; }"));
  assert.ok(!page.includes(".exp-root *:not(dialog):not(dialog *)"));
  assert.match(page, /\.exp-modal\s*\{[^}]*max-height: calc\(100vh - 32px\)/s);
  assert.match(page, /\.exp-modal\s*\{[^}]*overflow-y: auto/s);
  assert.match(styles, /\.hb-dialog\s*\{[^}]*max-height:calc\(100dvh - 2rem\);[^}]*overflow-y:auto/s);
  assert.match(styles, /margin:auto 0 0;\s*width:100%;\s*max-width:none;\s*max-height:calc\(100vh/s);
  assert.match(dialog, /mt-5 flex flex-wrap justify-end gap-2/);
});


test("transaction history uses one exact date selector without a duplicate month selector", async () => {
  const route = await read("app/api/expenses/transactions/route.ts");
  const page = await read("app/dashboard/expenses/page.tsx");
  assert.match(route, /const date = searchParams\.get\("date"\)/);
  assert.match(route, /if \(date && isValidDateKey\(date\)\)/);
  assert.match(route, /dateKeyToUtcDate\(date\)/);
  assert.match(page, /aria-label="Filter by date" type="date"/);
  assert.match(page, /p\.set\("date", filterDate\)/);
  assert.doesNotMatch(page, /aria-label="Filter by month"/);
  assert.doesNotMatch(page, /filterMonth|p\.set\("month"/);
});
