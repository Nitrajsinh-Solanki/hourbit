// app/api/expenses/transactions/clear-history/route.ts
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Transaction from "@/app/models/Transaction";
import Wallet from "@/app/models/Wallet";
import { requireAuth } from "@/app/lib/authGuard";

export async function POST() {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.message }, { status: authResult.status });
  }

  const userId = authResult.payload.userId;
  let session: mongoose.ClientSession | null = null;

  try {
    await connectDB();
    session = await mongoose.startSession();
    let deletedCount = 0;

    await session.withTransaction(async () => {
      const deletion = await Transaction.deleteMany({ userId }).session(session!);
      deletedCount = deletion.deletedCount || 0;

      await Wallet.updateOne(
        { userId },
        { $set: { cashBalance: 0, onlineBalance: 0 } },
        { upsert: true, session }
      );
    });

    return NextResponse.json({
      success: true,
      message: "Expense history cleared and both wallet balances reset",
      deletedCount,
      wallet: { cashBalance: 0, onlineBalance: 0, totalBalance: 0 },
    });
  } catch (error) {
    console.error("Error clearing expense history:", error);
    return NextResponse.json(
      { error: "Could not clear expense history. No changes were applied." },
      { status: 500 }
    );
  } finally {
    if (session) await session.endSession();
  }
}
