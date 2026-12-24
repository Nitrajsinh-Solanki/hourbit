// app/api/expenses/add-money/route.ts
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
    const { amount, paymentMethod, note, date } = body;

    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400 }
      );
    }

    if (!paymentMethod || !["cash", "online"].includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Invalid payment method" },
        { status: 400 }
      );
    }

    const parsedDate = parseTransactionDate(date);
    if (!parsedDate) {
      return NextResponse.json({ error: "Date must be a valid YYYY-MM-DD value" }, { status: 400 });
    }
    if ("error" in parsedDate) {
      return NextResponse.json(
        { error: parsedDate.error === "FUTURE" ? "Cannot add money for future dates" : "Cannot add money for dates older than 90 days" },
        { status: 400 }
      );
    }
    const transactionDate = parsedDate.date;

    await connectDB();

    let wallet: any = null;
    let transaction: any = null;
    let session: mongoose.ClientSession | undefined;
    try {
      session = await mongoose.startSession();
      await session.withTransaction(async () => {
        wallet = await Wallet.findOneAndUpdate(
          { userId },
          { $setOnInsert: { cashBalance: 0, onlineBalance: 0 } },
          { new: true, upsert: true, setDefaultsOnInsert: true, session }
        );
        if (paymentMethod === "cash") wallet.cashBalance += amount;
        else wallet.onlineBalance += amount;
        await wallet.save({ session });

        const created = await Transaction.create([{
          userId,
          type: "add_money",
          amount,
          paymentMethod,
          note: note || "",
          date: transactionDate,
        }], { session });
        transaction = created[0];
      });
    } finally {
      if (session) await session.endSession();
    }

    return NextResponse.json({
      success: true,
      message: "Money added successfully",
      transaction,
      wallet: {
        cashBalance: wallet.cashBalance,
        onlineBalance: wallet.onlineBalance,
        totalBalance: wallet.cashBalance + wallet.onlineBalance,
      },
    });
  } catch (error: any) {
    console.error("Error adding money:", error);
    return NextResponse.json(
      { error: "Failed to add money" },
      { status: 500 }
    );
  }
}