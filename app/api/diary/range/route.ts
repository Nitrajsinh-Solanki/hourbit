// app/api/diary/range/route.ts

import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { DiaryEntry } from "@/app/models/DiaryEntry";
import { requireAuth } from "@/app/lib/authGuard";

async function getUserId(): Promise<string | null> {
  const auth = await requireAuth();
  return auth.ok ? auth.payload.userId : null;
}

function toMidnightUTC(dateStr: string): Date {
  return new Date(dateStr + "T00:00:00.000Z");
}

export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const startDate = searchParams.get("startDate");
  const endDate   = searchParams.get("endDate");

  if (!startDate || !endDate)
    return NextResponse.json({ error: "startDate and endDate required" }, { status: 400 });

  await connectDB();

  const entries = await DiaryEntry.find({
    userId,
    entryDate: {
      $gte: toMidnightUTC(startDate),
      $lte: toMidnightUTC(endDate),
    },
  })
    .select("entryDate content heading textColor mood editCount isLocked")
    .sort({ entryDate: 1 })
    .lean();

  return NextResponse.json({ entries });
}