import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { connectDB } from "@/app/lib/mongodb";
import WorkLog from "@/app/models/WorkLog";
import User from "@/app/models/User";

const TIME_ZONE = "Asia/Kolkata";

function istDateParts(value: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(value);
  return {
    year: Number(parts.find(p => p.type === "year")?.value),
    month: Number(parts.find(p => p.type === "month")?.value),
    day: Number(parts.find(p => p.type === "day")?.value),
  };
}

function dateKey(p: { year: number; month: number; day: number }) {
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
    await connectDB();

    const today = istDateParts(new Date());
    const todayKey = dateKey(today);
    const todayUtc = new Date(Date.UTC(today.year, today.month - 1, today.day));
    const dayOfWeek = todayUtc.getUTCDay();
    const monday = new Date(todayUtc);
    monday.setUTCDate(monday.getUTCDate() - ((dayOfWeek + 6) % 7));
    const mondayKey = dateKey({ year: monday.getUTCFullYear(), month: monday.getUTCMonth() + 1, day: monday.getUTCDate() });

    // WorkLog dates are stored at UTC midnight; the wider window safely covers
    // the IST week edges, then exact IST date keys select the intended records.
    const from = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate(), -6));
    const to = new Date(Date.UTC(today.year, today.month - 1, today.day, 18));

    const [logs, user] = await Promise.all([
      WorkLog.find({ userId: decoded.userId, date: { $gte: from, $lt: to } }).lean(),
      User.findById(decoded.userId).select("defaultWorkHours").lean(),
    ]);
    const defaultHours = Number((user as any)?.defaultWorkHours ?? 8.5);
    let earnedMinutes = 0;
    let usedBeforeTodayMinutes = 0;

    for (const raw of logs as any[]) {
      const key = dateKey(istDateParts(new Date(raw.date)));
      if (key < mondayKey || key >= todayKey || raw.isHoliday || !raw.entryTime || !raw.exitTime) continue;
      const requiredHours = Number(raw.requiredWorkHoursOverride ?? raw.requiredWorkHours ?? defaultHours);
      const productiveMinutes = Number(raw.productiveTime ?? 0) / 60;
      earnedMinutes += Math.max(0, productiveMinutes - requiredHours * 60);
      usedBeforeTodayMinutes += Math.max(0, Number(raw.weeklyOvertimeUsedMinutes ?? 0));
    }

    return NextResponse.json({
      success: true,
      data: {
        weekStart: mondayKey,
        earnedMinutes: Math.round(earnedMinutes),
        usedBeforeTodayMinutes: Math.round(usedBeforeTodayMinutes),
      },
    });
  } catch (error: any) {
    console.error("WEEKLY OVERTIME ERROR:", error);
    if (error.name === "JsonWebTokenError") {
      return NextResponse.json({ success: false, message: "Invalid token" }, { status: 401 });
    }
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
