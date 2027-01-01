import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const API_ROOT = fileURLToPath(new URL("../app/api/", import.meta.url));
const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

async function collectRouteFiles(directory = API_ROOT) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      found.push(...await collectRouteFiles(fullPath));
    } else if (entry.isFile() && entry.name === "route.ts") {
      found.push(relative(API_ROOT, fullPath).split("\\").join("/"));
    }
  }
  return found.sort();
}

const routeFiles = await collectRouteFiles();
const protectedNamespaces = ["ai", "diary", "expenses", "quiz", "todo", "typing", "work"];
const protectedRoutes = routeFiles.filter((path) =>
  protectedNamespaces.some((namespace) => path.startsWith(namespace + "/"))
);
const adminRoutes = routeFiles.filter((path) => path.startsWith("admin/"));

test("every personal-data API route has an explicit authentication guard", async () => {
  assert.ok(protectedRoutes.length >= 40, "the protected API inventory should include the current feature surface");

  for (const path of protectedRoutes) {
    const source = await read("app/api/" + path);
    assert.match(source, /\brequireAuth\s*\(/, path + " must call requireAuth");
    assert.match(source, /\buserId\b/, path + " must carry an authenticated user identifier");
    assert.match(source, /export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)/, path + " must expose an HTTP handler");
  }
});

test("every admin API route checks the current admin role", async () => {
  assert.ok(adminRoutes.length >= 15, "the admin API inventory should include the current admin surface");

  for (const path of adminRoutes) {
    const source = await read("app/api/" + path);
    assert.match(source, /\brequireAdmin\s*\(/, path + " must check admin authorization");
  }
});

test("account-only authentication endpoints reject requests without a session", async () => {
  for (const path of [
    "app/api/auth/me/route.ts",
    "app/api/auth/profile/route.ts",
    "app/api/auth/profile/sessions/route.ts",
    "app/api/auth/change-password/route.ts",
  ]) {
    assert.match(await read(path), /\b(?:requireAuth|requireSharedAuth)\s*\(/, path);
  }
});

test("shared auth guard enforces token version, account state, device bans, and live roles", async () => {
  const source = await read("app/lib/authGuard.ts");

  assert.match(source, /cookies\(\)/);
  assert.match(source, /jwt\.verify\(token, process\.env\.JWT_SECRET/);
  assert.match(source, /User\.findById\(decoded\.userId\)/);
  assert.match(source, /tokenVersion/);
  assert.match(source, /user\.status === "banned"/);
  assert.match(source, /user\.status === "suspended"/);
  assert.match(source, /user\.blockedUntil/);
  assert.match(source, /device\?\.isBanned/);
  assert.match(source, /role: user\.role/);
  assert.match(source, /result\.payload\.role !== "admin"/);
});

test("login and registration keep their layered abuse protections", async () => {
  const login = await read("app/api/auth/login/route.ts");
  const register = await read("app/api/auth/register/route.ts");

  assert.match(login, /limitLogin\(/);
  assert.match(login, /loginAttempts|isBlocked/);
  assert.match(register, /limitRegister\(/);
  assert.match(register, /website/);
  assert.match(register, /randomInt\(/);
});

test("OTP and password recovery endpoints retain rate limits and brute-force controls", async () => {
  const expectedCalls = [
    ["app/api/auth/forgot-password/route.ts", /limitForgotPassword\(/],
    ["app/api/auth/reset-password/route.ts", /limitResetPassword\(/],
    ["app/api/auth/send-otp/route.ts", /limitSendOtp\(/],
    ["app/api/auth/verify-otp/route.ts", /isOtpBlocked\(/],
    ["app/api/auth/verify-otp/route.ts", /recordOtpFailure\(/],
    ["app/api/auth/verify-reset-otp/route.ts", /isOtpBlocked\(/],
    ["app/api/auth/verify-reset-otp/route.ts", /recordOtpFailure\(/],
  ];

  for (const [path, pattern] of expectedCalls) {
    assert.match(await read(path), pattern, path + " must retain " + pattern);
  }
});

test("expense and task mutation guards retain user and date scoping", async () => {
  const transactions = await read("app/api/expenses/transactions/[id]/route.ts");
  const batchDelete = await read("app/api/expenses/transactions/batch-delete/route.ts");
  const todo = await read("app/api/todo/route.ts");
  const workDate = await read("app/api/work/date/route.ts");

  assert.match(transactions, /requireAuth\(\)/);
  assert.match(transactions, /userId/);
  assert.match(batchDelete, /requireAuth\(\)/);
  assert.match(batchDelete, /userId/);
  assert.match(todo, /userId:\s*user\.userId/);
  assert.match(todo, /"tasks\.id":\s*taskId/);
  assert.match(workDate, /requireAuth\(\)/);
  assert.match(workDate, /decoded\.userId/);
});
