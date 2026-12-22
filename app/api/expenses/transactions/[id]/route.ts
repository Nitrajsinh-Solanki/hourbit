// app/api/expenses/transactions/[id]/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Transaction from "@/app/models/Transaction";
import Wallet from "@/app/models/Wallet";
import { requireAuth } from "@/app/lib/authGuard";
import { addDaysToDateKey, dateKeyToUTCDate, getDateKeyInTimeZone, isValidDateKey } from "@/app/lib/date-utils.mjs";

// ─── GET: fetch single transaction ────────────────────────────────────────────
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const { id } = await params;
    const userId = authResult.payload.userId;
    await connectDB();

    const transaction = await Transaction.findOne({ _id: id, userId }).lean();
    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, transaction });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch transaction" }, { status: 500 });
  }
}

// ─── PATCH: edit a transaction (no rate limit) ────────────────────────────────
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const { id }   = await params;
    const userId   = authResult.payload.userId;
    const body     = await request.json();
    const { amount, paymentMethod, category, note, date, timezoneOffsetMinutes } = body;

    await connectDB();

    const transaction = await Transaction.findOne({ _id: id, userId });
    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    const wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    // Reverse old wallet effect
    if (transaction.type === "add_money") {
      if (transaction.paymentMethod === "cash") wallet.cashBalance -= transaction.amount;
      else wallet.onlineBalance -= transaction.amount;
    } else {
      if (transaction.paymentMethod === "cash") wallet.cashBalance += transaction.amount;
      else wallet.onlineBalance += transaction.amount;
    }

    const newAmount = amount !== undefined ? parseFloat(amount) : transaction.amount;
    const newMethod = paymentMethod || transaction.paymentMethod;
    let newDate = transaction.date;
    if (date !== undefined) {
      if (!isValidDateKey(date)) {
        return NextResponse.json({ error: "Date must be a valid YYYY-MM-DD value" }, { status: 400 });
      }
      const hasClientOffset = Number.isInteger(timezoneOffsetMinutes) && Math.abs(Number(timezoneOffsetMinutes)) <= 840;
      const localToday = hasClientOffset
        ? new Date(Date.now() - Number(timezoneOffsetMinutes) * 60_000).toISOString().slice(0, 10)
        : getDateKeyInTimeZone(new Date());
      const oldestAllowed = addDaysToDateKey(localToday, -90);
      if (date > localToday) {
        return NextResponse.json({ error: "Cannot set future date" }, { status: 400 });
      }
      if (date < oldestAllowed) {
        return NextResponse.json({ error: "Date cannot be older than 90 days" }, { status: 400 });
      }
      newDate = dateKeyToUTCDate(date);
    }

    if (newAmount <= 0) {
      return NextResponse.json({ error: "Amount must be positive" }, { status: 400 });
    }


    // Apply new wallet effect
    if (transaction.type === "add_money") {
      if (newMethod === "cash") wallet.cashBalance += newAmount;
      else wallet.onlineBalance += newAmount;
    } else {
      const available = newMethod === "cash" ? wallet.cashBalance : wallet.onlineBalance;
      if (available < newAmount) {
        return NextResponse.json(
          { error: `Insufficient ${newMethod} balance. Available: ₹${available}` },
          { status: 400 }
        );
      }
      if (newMethod === "cash") wallet.cashBalance -= newAmount;
      else wallet.onlineBalance -= newAmount;
    }

    transaction.amount       = newAmount;
    transaction.paymentMethod = newMethod;
    if (category !== undefined) transaction.category = category;
    if (note     !== undefined) transaction.note     = note;
    transaction.date         = newDate;

    await Promise.all([wallet.save(), transaction.save()]);

    return NextResponse.json({
      success: true,
      message: "Transaction updated",
      transaction,
      wallet: {
        cashBalance:   wallet.cashBalance,
        onlineBalance: wallet.onlineBalance,
        totalBalance:  wallet.cashBalance + wallet.onlineBalance,
      },
    });
  } catch (error: any) {
    console.error("Error editing transaction:", error);
    return NextResponse.json({ error: "Failed to update transaction" }, { status: 500 });
  }
}

// ─── PUT: alias for PATCH ─────────────────────────────────────────────────────
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return PATCH(request, context);
}

// ─── DELETE: delete a transaction (no rate limit) ─────────────────────────────
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const { id } = await params;
    const userId = authResult.payload.userId;

    await connectDB();

    const transaction = await Transaction.findOne({ _id: id, userId });
    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    const wallet = await Wallet.findOne({ userId });
    if (wallet) {
      if (transaction.type === "add_money") {
        if (transaction.paymentMethod === "cash") wallet.cashBalance -= transaction.amount;
        else wallet.onlineBalance -= transaction.amount;
      } else {
        if (transaction.paymentMethod === "cash") wallet.cashBalance += transaction.amount;
        else wallet.onlineBalance += transaction.amount;
      }
      wallet.cashBalance   = Math.max(0, wallet.cashBalance);
      wallet.onlineBalance = Math.max(0, wallet.onlineBalance);
      await wallet.save();
    }

    await transaction.deleteOne();

    return NextResponse.json({
      success: true,
      message: "Transaction deleted",
      wallet: wallet
        ? {
            cashBalance:   wallet.cashBalance,
            onlineBalance: wallet.onlineBalance,
            totalBalance:  wallet.cashBalance + wallet.onlineBalance,
          }
        : null,
    });
  } catch (error) {
    console.error("Error deleting transaction:", error);
    return NextResponse.json({ error: "Failed to delete transaction" }, { status: 500 });
  }
}