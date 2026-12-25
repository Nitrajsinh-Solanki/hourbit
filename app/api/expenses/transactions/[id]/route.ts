// app/api/expenses/transactions/[id]/route.ts
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/app/lib/mongodb";
import Transaction from "@/app/models/Transaction";
import Wallet from "@/app/models/Wallet";
import ExpenseCategory from "@/app/models/ExpenseCategory";
import { requireAuth } from "@/app/lib/authGuard";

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

// ─── PATCH: edit a transaction atomically ────────────────────────────────────
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.message }, { status: authResult.status });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid transaction ID" }, { status: 400 });
  }

  const userId = authResult.payload.userId;
  const { amount, paymentMethod, category, note, date } = body ?? {};
  if (amount !== undefined && (
    (typeof amount !== "number" && typeof amount !== "string") ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0
  )) {
    return NextResponse.json({ error: "Amount must be a valid positive number" }, { status: 400 });
  }
  if (paymentMethod !== undefined && !["cash", "online"].includes(paymentMethod)) {
    return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
  }
  if (category !== undefined && (
    typeof category !== "string" ||
    !category.trim() ||
    category.trim().length > 50
  )) {
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }
  const normalizedCategory = typeof category === "string" ? category.trim() : undefined;
  if (note !== undefined && (typeof note !== "string" || note.length > 1000)) {
    return NextResponse.json({ error: "Invalid note" }, { status: 400 });
  }
  if (date !== undefined && (typeof date !== "string" || !Number.isFinite(Date.parse(date)))) {
    return NextResponse.json({ error: "Invalid transaction date" }, { status: 400 });
  }

  await connectDB();
  const session = await mongoose.startSession();
  let response: { status: number; body: any } = {
    status: 500,
    body: { error: "Failed to update transaction" },
  };

  try {
    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({ _id: id, userId }).session(session);
      if (!transaction) {
        response = { status: 404, body: { error: "Transaction not found" } };
        return;
      }

      if (transaction.type === "transfer") {
        response = { status: 409, body: { error: "Transfers cannot be edited. Delete this transfer and create a new one." } };
        return;
      }

      // New category selections must come from this user's saved category list.
      // Keep an existing historical label when the transaction itself is edited.
      if (normalizedCategory !== undefined && normalizedCategory !== transaction.category) {
        const savedCategory = await ExpenseCategory.findOne({
          userId,
          name: normalizedCategory,
          isHidden: { $ne: true },
        }).collation({ locale: "en", strength: 2 }).session(session);

        if (!savedCategory) {
          response = { status: 400, body: { error: "Choose a category from your saved categories or add it first" } };
          return;
        }
      }

      const wallet = await Wallet.findOne({ userId }).session(session);
      if (!wallet) {
        response = { status: 404, body: { error: "Wallet not found" } };
        return;
      }

      const newAmount = amount !== undefined ? Number(amount) : transaction.amount;
      const newMethod = paymentMethod ?? transaction.paymentMethod;
      const requestedDate = date !== undefined ? new Date(date) : transaction.date;
      if (!Number.isFinite(newAmount) || newAmount <= 0 || !["cash", "online"].includes(newMethod)) {
        response = { status: 400, body: { error: "Invalid amount or payment method" } };
        return;
      }
      if (!Number.isFinite(requestedDate.getTime())) {
        response = { status: 400, body: { error: "Invalid transaction date" } };
        return;
      }

      // Transaction dates are calendar dates, not instants. Compare date keys
      // in the app's business timezone so a UTC server cannot shift the day.
      const newDateKey = requestedDate.toISOString().slice(0, 10);
      const todayKey = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
      }).format(new Date());
      const oldest = new Date(todayKey + "T00:00:00.000Z");
      oldest.setUTCDate(oldest.getUTCDate() - 90);
      const oldestKey = oldest.toISOString().slice(0, 10);
      if (newDateKey > todayKey) {
        response = { status: 400, body: { error: "Cannot set future date" } };
        return;
      }
      if (newDateKey < oldestKey) {
        response = { status: 400, body: { error: "Date cannot be older than 90 days" } };
        return;
      }
      const newDate = new Date(newDateKey + "T00:00:00.000Z");

      // Calculate the net change per wallet bucket before writing anything.
      let nextCash = wallet.cashBalance;
      let nextOnline = wallet.onlineBalance;
      if (transaction.type === "add_money") {
        if (transaction.paymentMethod === "cash") nextCash -= transaction.amount;
        else nextOnline -= transaction.amount;
        if (newMethod === "cash") nextCash += newAmount;
        else nextOnline += newAmount;
      } else if (transaction.type === "expense") {
        if (transaction.paymentMethod === "cash") nextCash += transaction.amount;
        else nextOnline += transaction.amount;
        if (newMethod === "cash") nextCash -= newAmount;
        else nextOnline -= newAmount;
      } else {
        response = { status: 409, body: { error: "Unsupported transaction type" } };
        return;
      }

      if (nextCash < 0 || nextOnline < 0) {
        response = {
          status: 400,
          body: { error: "Insufficient balance for this change" },
        };
        return;
      }

      wallet.cashBalance = nextCash;
      wallet.onlineBalance = nextOnline;
      transaction.amount = newAmount;
      transaction.paymentMethod = newMethod;
      if (normalizedCategory !== undefined) transaction.category = normalizedCategory;
      if (note !== undefined) transaction.note = note;
      transaction.date = newDate;

      await wallet.save({ session });
      await transaction.save({ session });
      response = {
        status: 200,
        body: {
          success: true,
          message: "Transaction updated",
          transaction,
          wallet: {
            cashBalance: wallet.cashBalance,
            onlineBalance: wallet.onlineBalance,
            totalBalance: wallet.cashBalance + wallet.onlineBalance,
          },
        },
      };
    });
  } catch (error) {
    console.error("Error editing transaction:", error);
  } finally {
    await session.endSession();
  }

  return NextResponse.json(response.body, { status: response.status });
}

// ─── PUT: alias for PATCH ─────────────────────────────────────────────────────
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return PATCH(request, context);
}

// ─── DELETE: delete a transaction atomically ─────────────────────────────────
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.message }, { status: authResult.status });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid transaction ID" }, { status: 400 });
  }

  await connectDB();
  const userId = authResult.payload.userId;
  const session = await mongoose.startSession();
  let response: { status: number; body: any } = {
    status: 500,
    body: { error: "Failed to delete transaction" },
  };

  try {
    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({ _id: id, userId }).session(session);
      if (!transaction) {
        response = { status: 404, body: { error: "Transaction not found" } };
        return;
      }

      const wallet = await Wallet.findOne({ userId }).session(session);
      if (!wallet) {
        response = { status: 404, body: { error: "Wallet not found" } };
        return;
      }

      let nextCash = wallet.cashBalance;
      let nextOnline = wallet.onlineBalance;
      if (transaction.type === "add_money") {
        if (transaction.paymentMethod === "cash") nextCash -= transaction.amount;
        else if (transaction.paymentMethod === "online") nextOnline -= transaction.amount;
        else {
          response = { status: 409, body: { error: "Unsupported payment method" } };
          return;
        }
      } else if (transaction.type === "expense") {
        if (transaction.paymentMethod === "cash") nextCash += transaction.amount;
        else if (transaction.paymentMethod === "online") nextOnline += transaction.amount;
        else {
          response = { status: 409, body: { error: "Unsupported payment method" } };
          return;
        }
      } else if (transaction.type === "transfer") {
        const destination = transaction.toPaymentMethod;
        if (!["cash", "online"].includes(transaction.paymentMethod) || !destination || !["cash", "online"].includes(destination) || destination === transaction.paymentMethod) {
          response = { status: 409, body: { error: "Transfer has invalid wallet details" } };
          return;
        }
        if (transaction.paymentMethod === "cash") nextCash += transaction.amount;
        else nextOnline += transaction.amount;
        if (destination === "cash") nextCash -= transaction.amount;
        else nextOnline -= transaction.amount;
      } else {
        response = { status: 409, body: { error: "Unsupported transaction type" } };
        return;
      }

      if (nextCash < 0 || nextOnline < 0) {
        response = {
          status: 409,
          body: { error: "This transaction cannot be deleted because its funds have already been spent." },
        };
        return;
      }

      wallet.cashBalance = nextCash;
      wallet.onlineBalance = nextOnline;
      await wallet.save({ session });
      await transaction.deleteOne({ session });

      response = {
        status: 200,
        body: {
          success: true,
          message: "Transaction deleted",
          wallet: {
            cashBalance: wallet.cashBalance,
            onlineBalance: wallet.onlineBalance,
            totalBalance: wallet.cashBalance + wallet.onlineBalance,
          },
        },
      };
    });
  } catch (error) {
    console.error("Error deleting transaction:", error);
  } finally {
    await session.endSession();
  }

  return NextResponse.json(response.body, { status: response.status });
}
