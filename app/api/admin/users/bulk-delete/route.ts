// app/api/admin/users/bulk-delete/route.ts
// DELETE multiple users from the database at once.
// Also cleans up related data: WorkLog, DiaryEntry, Transaction, Wallet, TypingResult, etc.

import { NextRequest, NextResponse } from "next/server";
import { connectDB }   from "@/app/lib/mongodb";
import User            from "@/app/models/User";

import { DiaryEntry }  from "@/app/models/DiaryEntry";
import { Transaction } from "@/app/models/Transaction";
import { Wallet }      from "@/app/models/Wallet";
import { requireAdmin } from "@/app/lib/authGuard";
import mongoose        from "mongoose";
import WorkLog from "@/app/models/WorkLog";
import Todo from "@/app/models/Todo";
import { TypingResult, TypingStats, TypingCustomTimer } from "@/app/models/TypingModels";
import { UserLevelProgress, UserLevelSession, QuizAttemptResult } from "@/app/models/brain";
import { UserXp } from "@/app/models/brain/UserXp";

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }
  const admin = auth.payload;

  let userIds: string[];
  try {
    const body = await req.json();
    userIds = body.userIds;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 });
  }

  if (!Array.isArray(userIds) || userIds.length === 0) {
    return NextResponse.json({ success: false, message: "userIds array is required" }, { status: 400 });
  }
  if (userIds.length > 100) {
    return NextResponse.json({ success: false, message: "Cannot delete more than 100 users at once" }, { status: 400 });
  }

  // Validate all IDs are valid ObjectIds
  const validIds = userIds.filter(id => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) {
    return NextResponse.json({ success: false, message: "No valid user IDs provided" }, { status: 400 });
  }

  await connectDB();

  // Prevent deleting admin accounts
  const usersToDelete = await User.find({
    _id: { $in: validIds },
    role: { $ne: "admin" },
  }).select("_id").lean();

  const safeIds = usersToDelete.map((u: any) => u._id);

  if (safeIds.length === 0) {
    return NextResponse.json({ success: false, message: "No eligible users to delete (admins are protected)" }, { status: 400 });
  }

  // Also prevent admin from deleting themselves
  const filteredIds = safeIds.filter(
    (id: any) => String(id) !== admin.userId
  );

  if (filteredIds.length === 0) {
    return NextResponse.json({ success: false, message: "Cannot delete your own admin account" }, { status: 400 });
  }

  // Delete the user and every dependent record in one transaction. Do not
  // swallow cleanup errors: a partial cascade would leave private orphan data.
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await WorkLog.deleteMany({ userId: { $in: filteredIds } }, { session });
      await DiaryEntry.deleteMany({ userId: { $in: filteredIds } }, { session });
      await Transaction.deleteMany({ userId: { $in: filteredIds } }, { session });
      await Wallet.deleteMany({ userId: { $in: filteredIds } }, { session });
      await TypingResult.deleteMany({ userId: { $in: filteredIds } }, { session });
      await TypingStats.deleteMany({ userId: { $in: filteredIds } }, { session });
      await TypingCustomTimer.deleteMany({ userId: { $in: filteredIds } }, { session });
      await Todo.deleteMany({ userId: { $in: filteredIds } }, { session });
      await UserXp.deleteMany({ userId: { $in: filteredIds } }, { session });
      await QuizAttemptResult.deleteMany({ userId: { $in: filteredIds } }, { session });
      await UserLevelProgress.deleteMany({ userId: { $in: filteredIds } }, { session });
      await UserLevelSession.deleteMany({ userId: { $in: filteredIds } }, { session });
      await User.deleteMany({ _id: { $in: filteredIds } }, { session });
    });
  } finally {
    await session.endSession();
  }

  return NextResponse.json({
    success: true,
    message: `Successfully deleted ${filteredIds.length} user(s) and all their associated data.`,
    deletedCount: filteredIds.length,
  });
}