import { createHash, randomBytes } from "node:crypto";

/** Proof that the browser holding this token completed password-reset OTP verification. */
export const RESET_TOKEN_COOKIE = "pwreset";
export const RESET_TOKEN_TTL_SECONDS = 15 * 60;

export const RESET_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/api/auth/reset-password",
};

export function createResetToken(): string {
  return randomBytes(32).toString("hex");
}

/** Store only a one-way digest in MongoDB; never persist the bearer token itself. */
export function hashResetToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
