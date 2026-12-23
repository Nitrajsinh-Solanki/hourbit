import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Transaction from "@/app/models/Transaction";
import Wallet from "@/app/models/Wallet";
import ExpenseHistoryDeletionOtp from "@/app/models/ExpenseHistoryDeletionOtp";
import { requireAuth } from "@/app/lib/authGuard";

// Keep destructive history clearing behind verified email authorization.

export async function POST() {
  let session: mongoose.ClientSession | undefined;
  try {
    const auth = await requireAuth();
    if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

    await connectDB();
    session = await mongoose.startSession();
    let deletedCount = 0;
    let verificationMissing = false;

    // Consume a recently verified email OTP atomically with the history deletion.
    await session.withTransaction(async () => {
      const now = new Date();
      const verification = await ExpenseHistoryDeletionOtp.findOneAndUpdate(
        {
          userId: auth.payload.userId,
          verifiedAt: { $gte: new Date(now.getTime() - 5 * 60_000) },
          expiresAt: { $gt: now },
          usedAt: null,
        },
        { $set: { usedAt: now } },
        { new: true, session }
      );

      if (!verification) {
        verificationMissing = true;
        return;
      }

      const deletion = await Transaction.deleteMany({ userId: auth.payload.userId }).session(session!);
      deletedCount = deletion.deletedCount || 0;
      await Wallet.updateOne(
        { userId: auth.payload.userId },
        { $set: { cashBalance: 0, onlineBalance: 0 } },
        { upsert: true, session }
      );
    });

    if (verificationMissing) {
      return NextResponse.json({ error: "Email verification is required. Request and verify a new code before deleting history." }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      message: "Expense history cleared and both wallet balances reset",
      deletedCount,
      wallet: { cashBalance: 0, onlineBalance: 0, totalBalance: 0 },
    });
  } catch (error) {
    console.error("Error clearing expense history:", error);
    return NextResponse.json({ error: "Could not clear expense history. No changes were applied." }, { status: 500 });
  } finally {
    if (session) await session.endSession();
  }
}
