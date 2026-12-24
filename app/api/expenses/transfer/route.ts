// app/api/expenses/transfer/route.ts
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Wallet from "@/app/models/Wallet";
import Transaction from "@/app/models/Transaction";
import { requireAuth } from "@/app/lib/authGuard";
import { addDaysToDateKey, dateKeyToUtcDate, getDateKeyInTimeZone, isValidDateKey } from "@/app/lib/date-utils.mjs";

function parseTransactionDate(date: unknown) {
  if (!isValidDateKey(date)) return null;
  const today = getDateKeyInTimeZone();
  const oldestAllowed = addDaysToDateKey(today, -90);
  if (date > today) return { error: "FUTURE" as const };
  if (date < oldestAllowed) return { error: "TOO_OLD" as const };
  return { date: dateKeyToUtcDate(date) };}

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json(
        { error: authResult.message },
        { status: authResult.status }
      );
    }

    const userId = authResult.payload.userId;
    const body = await request.json();
    const {
      amount,
      fromPaymentMethod,
      toPaymentMethod,
      note,
      date,
    } = body;

    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400 }
      );
    }
    if (!["cash", "online"].includes(fromPaymentMethod) ||
        !["cash", "online"].includes(toPaymentMethod) ||
        fromPaymentMethod === toPaymentMethod) {
      return NextResponse.json(
        { error: "Choose two different valid wallets" },
        { status: 400 }
      );
    }
    if (note !== undefined && (typeof note !== "string" || note.length > 500)) {
      return NextResponse.json(
        { error: "Note must be 500 characters or fewer" },
        { status: 400 }
      );
    }

    const parsedDate = parseTransactionDate(date);
    if (!parsedDate) {
      return NextResponse.json(
        { error: "Date must be a valid YYYY-MM-DD value" },
        { status: 400 }
      );
    }
    if ("error" in parsedDate) {
      return NextResponse.json(
        {
          error: parsedDate.error === "FUTURE"
            ? "Cannot transfer money for future dates"
            : "Cannot transfer money for dates older than 90 days",
        },
        { status: 400 }
      );
    }

    await connectDB();

    let wallet: any = null;
    let transaction: any = null;
    let insufficientBalance: number | undefined;
    let session: mongoose.ClientSession | undefined;
    try {
      session = await mongoose.startSession();
      await session.withTransaction(async () => {
        wallet = await Wallet.findOneAndUpdate(
          { userId },
          { $setOnInsert: { cashBalance: 0, onlineBalance: 0 } },
          { new: true, upsert: true, setDefaultsOnInsert: true, session }
        );

        const sourceBalance = fromPaymentMethod === "cash"
          ? wallet.cashBalance
          : wallet.onlineBalance;
        if (sourceBalance < amount) {
          insufficientBalance = sourceBalance;
          return;
        }

        if (fromPaymentMethod === "cash") wallet.cashBalance -= amount;
        else wallet.onlineBalance -= amount;

        if (toPaymentMethod === "cash") wallet.cashBalance += amount;
        else wallet.onlineBalance += amount;

        await wallet.save({ session });

        const created = await Transaction.create([{
          userId,
          type: "transfer",
          amount,
          paymentMethod: fromPaymentMethod,
          toPaymentMethod,
          note: note || "",
          date: parsedDate.date,
        }], { session });
        transaction = created[0];
      });
    } finally {
      if (session) await session.endSession();
    }

    if (insufficientBalance !== undefined) {
      return NextResponse.json(
        {
          error: `Insufficient ${fromPaymentMethod} balance. Available: ₹${insufficientBalance}`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Money transferred successfully",
      transaction,
      wallet: {
        cashBalance: wallet.cashBalance,
        onlineBalance: wallet.onlineBalance,
        totalBalance: wallet.cashBalance + wallet.onlineBalance,
      },
    });
  } catch (error) {
    console.error("Error transferring money:", error);
    return NextResponse.json(
      { error: "Failed to transfer money" },
      { status: 500 }
    );
  }
}
