import { createHmac, timingSafeEqual } from "node:crypto";

function otpSecret(): string {
  const secret = process.env.OTP_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error("OTP_SECRET or JWT_SECRET must be configured");
  return secret;
}

/** Store a keyed digest so a database read cannot reveal active six-digit OTPs. */
export function hashOtp(otp: string): string {
  return createHmac("sha256", otpSecret()).update(otp, "utf8").digest("hex");
}

/**
 * Supports legacy plaintext OTPs during rollout. New OTPs are HMAC digests;
 * comparisons use constant-time equality for both formats.
 */
export function verifyOtp(otp: string, stored: string): boolean {
  if (!stored) return false;
  const expected = /^[a-f0-9]{64}$/i.test(stored)
    ? Buffer.from(stored, "hex")
    : Buffer.from(stored, "utf8");
  const actual = /^[a-f0-9]{64}$/i.test(stored)
    ? Buffer.from(hashOtp(otp), "hex")
    : Buffer.from(otp, "utf8");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
