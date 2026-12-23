import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { connectDB } from "@/app/lib/mongodb";
import { requireAuth } from "@/app/lib/authGuard";
import User from "@/app/models/User";
import ExpenseHistoryDeletionOtp from "@/app/models/ExpenseHistoryDeletionOtp";
import { hashOtp } from "@/app/lib/otp";
import { sendExpenseHistoryDeletionOTPEmail } from "@/app/lib/mailer";

export async function POST() {
  try {
    const auth = await requireAuth();
    if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

    await connectDB();
    const user = await User.findById(auth.payload.userId).select("email fullName");
    if (!user?.email) return NextResponse.json({ error: "Account email address not found." }, { status: 404 });

    const existing = await ExpenseHistoryDeletionOtp.findOne({ userId: user._id });
    const now = new Date();
    if (existing && now.getTime() - existing.issuedAt.getTime() < 60_000) {
      const wait = Math.ceil((60_000 - (now.getTime() - existing.issuedAt.getTime())) / 1000);
      return NextResponse.json({ error: `Please wait ${wait} seconds before requesting another code.` }, { status: 429, headers: { "Retry-After": String(wait) } });
    }

    const otp = randomInt(100000, 1000000).toString();
    await sendExpenseHistoryDeletionOTPEmail(user.email, otp);
    await ExpenseHistoryDeletionOtp.findOneAndUpdate(
      { userId: user._id },
      { $set: { codeHash: hashOtp(otp), expiresAt: new Date(now.getTime() + 10 * 60_000), issuedAt: now, attempts: 0, verifiedAt: null, usedAt: null } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json({ success: true, message: "A verification code was sent to your account email. It expires in 10 minutes." });
  } catch (error) {
    console.error("Request expense-history deletion OTP error:", error);
    return NextResponse.json({ error: "Could not send the verification code. Please try again." }, { status: 500 });
  }
}
