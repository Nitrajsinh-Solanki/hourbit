// app/api/work/holidays/route.ts

import { NextResponse } from "next/server";
import { requireAuth } from "@/app/lib/authGuard";
import { connectDB }    from "@/app/lib/mongodb";
import WorkLog          from "@/app/models/WorkLog";

// GET /api/work/holidays?year=2025&month=3   (month is 1-indexed)
// Returns { success: true, holidays: [{ day: 5, date: "2025-03-05", reason: "Holi" }, ...] }
export async function GET(req: Request) {
  try {
    const auth = await requireAuth();
    if (!auth.ok) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }
    const decoded = auth.payload;

    const { searchParams } = new URL(req.url);
    const year  = parseInt(searchParams.get("year")  ?? "");
    const month = parseInt(searchParams.get("month") ?? ""); // 1-indexed

    if (!year || !month || month < 1 || month > 12) {
      return NextResponse.json(
        { success: false, message: "Provide valid year and month (1-12)" },
        { status: 400 }
      );
    }

    const from = new Date(Date.UTC(year, month - 1, 1));
    const to   = new Date(Date.UTC(year, month,     1));

    await connectDB();

    const logs = await WorkLog.find({
      userId:    decoded.userId,
      date:      { $gte: from, $lt: to },
      isHoliday: true,
    }).select("date notes").lean();

    const holidays = logs.map((l) => ({
      day:    (l.date as Date).getUTCDate(),
      date:   (l.date as Date).toISOString().split("T")[0],
      reason: l.notes || "",
    }));

    return NextResponse.json({ success: true, holidays });

  } catch (error: any) {
    console.error("GET HOLIDAYS ERROR:", error);
    if (error.name === "JsonWebTokenError") {
      return NextResponse.json(
        { success: false, message: "Invalid token" },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}