// app/api/diary/meta/route.ts

import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import { DiaryEntry } from "@/app/models/DiaryEntry";
import { requireAuth } from "@/app/lib/authGuard";

async function getUserId(): Promise<string | null> {
  const auth = await requireAuth();
  return auth.ok ? auth.payload.userId : null;
}

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  const entries = await DiaryEntry.find({ userId })
    .select("entryDate")
    .sort({ entryDate: 1 })
    .lean();

  const dates = entries.map((e) => {
    const d = new Date(e.entryDate);
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
  });

  return NextResponse.json({ totalPages: dates.length, dates });
}