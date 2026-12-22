// app/api/expenses/add-expense/route.ts
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Wallet from "@/app/models/Wallet";
import Transaction from "@/app/models/Transaction";
import { requireAuth } from "@/app/lib/authGuard";

function parseTransactionDate(date: unknown, timezoneOffsetMinutes: unknown) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;

  const offset = Number.isInteger(timezoneOffsetMinutes) && Math.abs(Number(timezoneOffsetMinutes)) <= 840
    ? Number(timezoneOffsetMinutes)
    : 0;
  const localToday = new Date(Date.now() - offset * 60_000).toISOString().slice(0, 10);
  const oldestAllowed = new Date(Date.parse(localToday + "T00:00:00.000Z") - 90 * 86_400_000)
    .toISOString().slice(0, 10);
  if (date > localToday) return { error: "FUTURE" as const };
  if (date < oldestAllowed) return { error: "TOO_OLD" as const };
  return { date: new Date(date + "T00:00:00.000Z") };
}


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
    const { amount, paymentMethod, category, note, date, timezoneOffsetMinutes } = body;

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

    if (!category) {
      return NextResponse.json(
        { error: "Category is required" },
        { status: 400 }
      );
    }

    const parsedDate = parseTransactionDate(date, timezoneOffsetMinutes);
    if (!parsedDate) {
      return NextResponse.json({ error: "Date must be a valid YYYY-MM-DD value" }, { status: 400 });
    }
    if ("error" in parsedDate) {
      return NextResponse.json(
        { error: parsedDate.error === "FUTURE" ? "Cannot add expense for future dates" : "Cannot add expense for dates older than 90 days" },
        { status: 400 }
      );
    }
    const transactionDate = parsedDate.date;

    await connectDB();

    let wallet: any = null;
    let transaction: any = null;
    let insufficientBalance: number | undefined;
    let session: mongoose.ClientSession | undefined;
    try {
      session = await mongoose.startSession();
      await session.withTransaction(async () => {
        insufficientBalance = undefined;
        wallet = await Wallet.findOneAndUpdate(
          { userId },
          { $setOnInsert: { cashBalance: 0, onlineBalance: 0 } },
          { new: true, upsert: true, setDefaultsOnInsert: true, session }
        );
        const currentBalance = paymentMethod === "cash" ? wallet.cashBalance : wallet.onlineBalance;
        if (currentBalance < amount) {
          insufficientBalance = currentBalance;
          return;
        }

        if (paymentMethod === "cash") wallet.cashBalance -= amount;
        else wallet.onlineBalance -= amount;
        await wallet.save({ session });

        const created = await Transaction.create([{
          userId,
          type: "expense",
          amount,
          paymentMethod,
          category,
          note: note || "",
          date: transactionDate,
        }], { session });
        transaction = created[0];
      });
    } finally {
      if (session) await session.endSession();
    }

    if (insufficientBalance !== undefined) {
      return NextResponse.json(
        { error: `Insufficient ${paymentMethod} balance. Available: ₹${insufficientBalance}` },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Expense added successfully",
      transaction,
      wallet: {
        cashBalance: wallet.cashBalance,
        onlineBalance: wallet.onlineBalance,
        totalBalance: wallet.cashBalance + wallet.onlineBalance,
      },
    });
  } catch (error: any) {
    console.error("Error adding expense:", error);
    return NextResponse.json(
      { error: "Failed to add expense" },
      { status: 500 }
    );
  }
}