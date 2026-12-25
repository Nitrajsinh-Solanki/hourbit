// app/api/expenses/add-expense/route.ts
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Wallet from "@/app/models/Wallet";
import ExpenseCategory from "@/app/models/ExpenseCategory";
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
    const { amount, paymentMethod, category, note, date } = body;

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

    if (typeof category !== "string" || !category.trim() || category.trim().length > 50) {
      return NextResponse.json(
        { error: "A valid category is required" },
        { status: 400 }
      );
    }
    const normalizedCategory = category.trim();

    const parsedDate = parseTransactionDate(date);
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

    const savedCategory = await ExpenseCategory.findOne({
      userId,
      name: normalizedCategory,
      isHidden: { $ne: true },
    }).collation({ locale: "en", strength: 2 });

    if (!savedCategory) {
      return NextResponse.json(
        { error: "Choose a category from your saved categories or add it first" },
        { status: 400 }
      );
    }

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
          category: savedCategory.name,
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