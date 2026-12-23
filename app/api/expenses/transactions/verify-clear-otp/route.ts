import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { requireAuth } from "@/app/lib/authGuard";
import ExpenseHistoryDeletionOtp from "@/app/models/ExpenseHistoryDeletionOtp";
import { verifyOtp } from "@/app/lib/otp";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

    const body = await req.json().catch(() => null);
    const otp = typeof body?.otp === "string" ? body.otp.trim() : "";
    if (!/^\d{6}$/.test(otp)) return NextResponse.json({ error: "Enter the six-digit code." }, { status: 400 });

    await connectDB();
    const record = await ExpenseHistoryDeletionOtp.findOne({ userId: auth.payload.userId });
    if (!record || record.usedAt || record.verifiedAt) return NextResponse.json({ error: "Request a new verification code to continue." }, { status: 400 });
    if (record.expiresAt <= new Date()) return NextResponse.json({ error: "The code has expired. Request a new one." }, { status: 400 });
    if (record.attempts >= 5) return NextResponse.json({ error: "Too many incorrect attempts. Request a new code." }, { status: 429 });

    if (!verifyOtp(otp, record.codeHash)) {
      record.attempts += 1;
      await record.save();
      const remaining = Math.max(0, 5 - record.attempts);
      return NextResponse.json({ error: remaining ? `Incorrect code. ${remaining} attempt(s) remaining.` : "Too many incorrect attempts. Request a new code." }, { status: remaining ? 400 : 429 });
    }

    record.verifiedAt = new Date();
    await record.save();
    return NextResponse.json({ success: true, message: "Email verified. You can now permanently delete your expense history." });
  } catch (error) {
    console.error("Verify expense-history deletion OTP error:", error);
    return NextResponse.json({ error: "Could not verify the code. Please try again." }, { status: 500 });
  }
}
