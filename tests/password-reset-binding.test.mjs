import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("OTP verification issues an HttpOnly one-time token and persists only its hash", async () => {
  const route = await read("app/api/auth/verify-reset-otp/route.ts");
  const helper = await read("app/lib/reset-token.ts");

  assert.match(route, /user\.resetTokenHash\s*=\s*hashResetToken\(resetToken\)/);
  assert.match(route, /response\.cookies\.set\(RESET_TOKEN_COOKIE, resetToken/);
  assert.match(helper, /randomBytes\(32\)/);
  assert.match(helper, /createHash\("sha256"\)/);
  assert.match(helper, /httpOnly: true/);
  assert.match(helper, /sameSite: "strict"/);
  assert.match(helper, /path: "\/api\/auth\/reset-password"/);
});

test("password reset binds to the cookie and consumes its proof atomically", async () => {
  const route = await read("app/api/auth/reset-password/route.ts");

  assert.match(route, /req\.cookies\.get\(RESET_TOKEN_COOKIE\)/);
  assert.match(route, /user\.resetTokenHash !== resetTokenHash/);
  assert.match(route, /updateOne\([\s\S]*resetOtpVerified: true,\s*resetTokenHash,/);
  assert.match(route, /\$unset:[\s\S]*resetTokenHash: 1/);
  assert.match(route, /response\.cookies\.set\(RESET_TOKEN_COOKIE, ""/);
});

test("a new OTP invalidates any earlier browser-bound reset token", async () => {
  assert.match(await read("app/models/User.ts"), /resetTokenHash:\s*\{/);
  assert.match(await read("app/api/auth/forgot-password/route.ts"), /user\.resetTokenHash\s*=\s*null/);
});

test("reset-token cookie is secure in production and usable on local HTTP", async () => {
  const helper = await read("app/lib/reset-token.ts");
  assert.match(helper, /secure: process\.env\.NODE_ENV === "production"/);
  assert.match(helper, /RESET_TOKEN_TTL_SECONDS = 15 \* 60/);
});
