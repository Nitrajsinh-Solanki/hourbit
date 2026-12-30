// app/api/auth/reset-password/route.ts
//
// CRITICAL BUG FIXED + HARDENED
// ─────────────────────────────────────────────────────────────────────────────
// THE ORIGINAL CRITICAL BUG:
//   The old code accepted { email, password } and changed the password
//   IMMEDIATELY — no OTP check whatsoever. Any attacker who knew your email
//   could call this endpoint and change your password in one request.
//
// THE FIX:
//   We now check `user.resetOtpVerified === true` and that
//   `user.resetOtpVerifiedAt` is within the last 15 minutes.
//   These fields are ONLY set by /verify-reset-otp after a valid OTP check.
//   They live in MongoDB — no client can forge them.
//
// ADDITIONAL DEFENSES:
//   1. Rate limit by device — 5 attempts / device / hour
//   2. Rate limit by IP     — 5 attempts / IP / hour
//   3. Password length validation
//   4. Re-check: OTP fields are cleared after successful reset (one-time use)
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB }        from "@/app/lib/mongodb";
import User                 from "@/app/models/User";
import { limitResetPassword } from "@/app/lib/rateLimiter";
import {
  RESET_TOKEN_COOKIE,
  RESET_TOKEN_COOKIE_OPTIONS,
  hashResetToken,
} from "@/app/lib/reset-token";

// How long the verified state is valid after verify-reset-otp (in ms)
const VERIFIED_STATE_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

export async function POST(req: NextRequest) {
  try {

    // ── 1. RATE LIMIT ─────────────────────────────────────────────────────────
    const limit = await limitResetPassword(req);
    if (limit.blocked) {
      return NextResponse.json(
        { success: false, message: limit.message },
        {
          status: 429,
          headers: { "Retry-After": String(limit.resetIn) },
        }
      );
    }

    // ── 2. Parse body ─────────────────────────────────────────────────────────
    let email: string, password: string;
    try {
      const body = await req.json();
      email    = typeof body.email    === "string" ? body.email.trim().toLowerCase() : "";
      password = typeof body.password === "string" ? body.password                  : "";
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 }
      );
    }

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email and new password are required." },
        { status: 400 }
      );
    }

    // ── 3. Password strength check ────────────────────────────────────────────
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { success: false, message: "Password must be 8–128 characters." },
        { status: 400 }
      );
    }

    // ── 4. DB lookup ──────────────────────────────────────────────────────────
    // The cookie is scoped to this endpoint and is issued only after successful OTP verification.
    const resetToken = req.cookies.get(RESET_TOKEN_COOKIE)?.value;
    if (!resetToken) {
      return NextResponse.json(
        { success: false, message: "Reset session missing or expired. Please restart the password reset flow." },
        { status: 403 }
      );
    }
    const resetTokenHash = hashResetToken(resetToken);

    await connectDB();

    const user = await User.findOne({ email }).select(
      "password otp otpExpiry resetOtpVerified resetOtpVerifiedAt resetTokenHash status"
    );

    if (!user) {
      // Generic response — don't reveal if email exists
      return NextResponse.json(
        { success: false, message: "Invalid request. Please restart the password reset flow." },
        { status: 400 }
      );
    }

    if (user.status === "banned") {
      return NextResponse.json(
        { success: false, message: "This account is not accessible." },
        { status: 403 }
      );
    }

    // ── 5. CRITICAL SECURITY CHECK ────────────────────────────────────────────
    // This is the fix for the original critical bug.
    // We verify that:
    //   a) The OTP was actually verified server-side (resetOtpVerified === true)
    //   b) That verification happened within the last 15 minutes
    //      (prevents replay of old verified states)
    //
    // An attacker calling this endpoint directly (without going through
    // /verify-reset-otp) will NEVER have these fields set to valid values.

    // Bind the reset proof to the browser that completed OTP verification.
    if (!user.resetTokenHash || user.resetTokenHash !== resetTokenHash) {
      return NextResponse.json(
        { success: false, message: "Reset session is invalid. Please restart the password reset flow." },
        { status: 403 }
      );
    }

    if (!user.resetOtpVerified) {
      return NextResponse.json(
        {
          success: false,
          message: "OTP verification required. Please verify your OTP before resetting the password.",
        },
        { status: 403 }
      );
    }

    if (!user.resetOtpVerifiedAt) {
      return NextResponse.json(
        {
          success: false,
          message: "OTP verification state is invalid. Please restart the reset flow.",
        },
        { status: 403 }
      );
    }

    const verifiedAge = Date.now() - user.resetOtpVerifiedAt.getTime();
    if (verifiedAge > VERIFIED_STATE_EXPIRY_MS) {
      // Clear the stale verification state
      user.resetOtpVerified   = false;
      user.resetOtpVerifiedAt = null;
      user.otp                = null;
      user.otpExpiry          = null;
      user.resetTokenHash      = null;
      await user.save();

      return NextResponse.json(
        {
          success: false,
          message: "OTP verification has expired. Please restart the password reset flow.",
        },
        { status: 403 }
      );
    }

    // ── 6. Atomically consume the verified OTP proof and change password ────
    // A conditional update makes the proof one-time even when two reset
    // requests race. findOneAndUpdate bypasses the User pre-save hook, so
    // hash explicitly before writing.
    const now = new Date();
    const passwordHash = await bcrypt.hash(password, 10);
    const consumed = await User.updateOne(
      {
        _id: user._id,
        otp: user.otp,
        otpExpiry: { $gt: now },
        resetOtpVerified: true,
        resetTokenHash,
        resetOtpVerifiedAt: {
          $gte: new Date(now.getTime() - VERIFIED_STATE_EXPIRY_MS),
          $lte: now,
        },
        status: { $ne: "banned" },
      },
      {
        $set: {
          password: passwordHash,
          isBlocked: false,
          loginAttempts: 0,
        },
        $unset: {
          otp: 1,
          otpExpiry: 1,
          resetOtpVerified: 1,
          resetOtpVerifiedAt: 1,
          resetTokenHash: 1,
          blockedUntil: 1,
        },
        $inc: { tokenVersion: 1 },
      }
    );

    if (consumed.modifiedCount !== 1) {
      return NextResponse.json(
        { success: false, message: "OTP verification expired or already used. Please restart the reset flow." },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: "Password reset successfully. You can now log in with your new password.",
    });
    response.cookies.set(RESET_TOKEN_COOKIE, "", {
      ...RESET_TOKEN_COOKIE_OPTIONS,
      maxAge: 0,
    });
    return response;

  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Server error. Please try again." },
      { status: 500 }
    );
  }
}