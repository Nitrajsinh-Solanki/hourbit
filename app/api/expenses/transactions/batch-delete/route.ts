// app/api/expenses/transactions/batch-delete/route.ts
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Transaction from "@/app/models/Transaction";
import Wallet from "@/app/models/Wallet";
import { requireAuth } from "@/app/lib/authGuard";

export async function POST(request: Request) {
  let session: mongoose.ClientSession | undefined;
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const userId = authResult.payload.userId;
    const body = await request.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "No transaction IDs provided" }, { status: 400 });
    }
    if (ids.length > 100) {
      return NextResponse.json({ error: "Cannot delete more than 100 transactions at once" }, { status: 400 });
    }
    if (!ids.every((id: unknown) => typeof id === "string" && mongoose.Types.ObjectId.isValid(id))) {
      return NextResponse.json({ error: "Every transaction ID must be valid" }, { status: 400 });
    }
    const uniqueIds = [...new Set(ids)];

    await connectDB();
    session = await mongoose.startSession();
    let deletedCount = 0;
    let insufficientBalance = false;
    let missingWallet = false;
    let invalidTransaction = false;
    let walletResult: { cashBalance: number; onlineBalance: number; totalBalance: number } | null = null;

    await session.withTransaction(async () => {
      const transactions = await Transaction.find({ _id: { $in: uniqueIds }, userId }).session(session!);
      if (transactions.length === 0) return;

      const wallet = await Wallet.findOne({ userId }).session(session!);
      if (!wallet) {
        missingWallet = true;
        return;
      }
      if (wallet) {
        for (const txn of transactions) {
          if (
            !["add_money", "expense", "transfer"].includes(txn.type) ||
            !["cash", "online"].includes(txn.paymentMethod) ||
            (txn.type === "transfer" && (!txn.toPaymentMethod || !["cash", "online"].includes(txn.toPaymentMethod) || txn.toPaymentMethod === txn.paymentMethod)) ||
            !Number.isFinite(txn.amount) ||
            txn.amount <= 0
          ) {
            invalidTransaction = true;
            return;
          }
          if (txn.type === "add_money") {
            if (txn.paymentMethod === "cash") wallet.cashBalance -= txn.amount;
            else wallet.onlineBalance -= txn.amount;
          } else if (txn.type === "expense" && txn.paymentMethod === "cash") {
            wallet.cashBalance += txn.amount;
          } else if (txn.type === "expense") {
            wallet.onlineBalance += txn.amount;
          } else {
            if (txn.paymentMethod === "cash") wallet.cashBalance += txn.amount;
            else wallet.onlineBalance += txn.amount;
            if (txn.toPaymentMethod === "cash") wallet.cashBalance -= txn.amount;
            else wallet.onlineBalance -= txn.amount;
          }
        }
        if (wallet.cashBalance < 0 || wallet.onlineBalance < 0) {
          insufficientBalance = true;
          return;
        }
        await wallet.save({ session });
        walletResult = {
          cashBalance: wallet.cashBalance,
          onlineBalance: wallet.onlineBalance,
          totalBalance: wallet.cashBalance + wallet.onlineBalance,
        };
      }

      if (insufficientBalance || missingWallet || invalidTransaction) return;

      const deletion = await Transaction.deleteMany({ _id: { $in: uniqueIds }, userId }).session(session!);
      deletedCount = deletion.deletedCount || 0;
    });

    if (invalidTransaction) {
      return NextResponse.json({ error: "A selected transaction has invalid stored values; no transactions were deleted." }, { status: 409 });
    }

    if (missingWallet) {
      return NextResponse.json({ error: "Wallet not found; no transactions were deleted." }, { status: 404 });
    }

    if (insufficientBalance) {
      return NextResponse.json(
        { error: "Some added funds have already been spent; the selected transactions cannot be deleted." },
        { status: 409 }
      );
    }

    if (deletedCount === 0) {
      return NextResponse.json({ error: "No matching transactions found" }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      message: deletedCount + " transaction" + (deletedCount > 1 ? "s" : "") + " deleted",
      deletedCount,
      wallet: walletResult,
    });
  } catch (error) {
    console.error("Batch delete error:", error);
    return NextResponse.json({ error: "Failed to delete transactions" }, { status: 500 });
  } finally {
    if (session) await session.endSession();
  }
}
