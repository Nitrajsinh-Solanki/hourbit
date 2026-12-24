// app/api/work/today/route.ts

import { NextResponse } from "next/server";
import { requireAuth } from "@/app/lib/authGuard";
import { connectDB }    from "@/app/lib/mongodb";
import WorkLog          from "@/app/models/WorkLog";
import User             from "@/app/models/User";
import { dateKeyToUtcDate, getDateKeyInTimeZone } from "@/app/lib/date-utils.mjs";

/** Return the UTC-midnight DB anchor for today's India calendar date. */
function todayMidnightUTC(): Date {
  return dateKeyToUtcDate(getDateKeyInTimeZone());
}

// ── GET /api/work/today ────────────────────────────────────────
// Returns today's work log. Includes effective requiredWorkHours:
//   log.requiredWorkHoursOverride (per-day) if set, else user.defaultWorkHours
export async function GET() {
  try {
    const auth = await requireAuth();
    if (!auth.ok) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }
    const decoded = auth.payload;

    await connectDB();

    // Fetch user defaults + today's log in parallel
    const [log, user] = await Promise.all([
      WorkLog.findOne({
        userId: decoded.userId,
        date:   todayMidnightUTC(),
      }).lean(),
      User.findById(decoded.userId).select("defaultWorkHours").lean(),
    ]);

    const userDefaultHours: number = (user as any)?.defaultWorkHours ?? 8.5;

    // No log yet — return null + profile defaults so the UI knows the target
    if (!log) {
      return NextResponse.json({
        success:  true,
        data:     null,
        defaults: { requiredWorkHours: userDefaultHours },
      });
    }

    const l = log as any;

    // Effective hours: per-day override wins over profile default
    const effectiveRequiredHours: number =
      l.requiredWorkHoursOverride != null
        ? l.requiredWorkHoursOverride
        : userDefaultHours;

    return NextResponse.json({
      success: true,
      data: {
        entryTime:  l.entryTime ? (l.entryTime as Date).toISOString() : null,
        exitTime:   l.exitTime  ? (l.exitTime  as Date).toISOString() : null,
        breaks: (l.breaks as any[]).map((b) => ({
          start:    (b.start as Date).toISOString(),
          end:      (b.end   as Date).toISOString(),
          duration: b.duration,
          type:     b.type,
          label:    b.label ?? "",
        })),
        totalBreakTime:    l.totalBreakTime,
        totalOfficeTime:   l.totalOfficeTime,
        productiveTime:    l.productiveTime,
        notes:             l.notes,
        isHoliday:         l.isHoliday,

        // Per-day override value (null = not set, UI shows "using profile default")
        requiredWorkHoursOverride: l.requiredWorkHoursOverride ?? null,
        // Effective value the UI uses for all calculations
        requiredWorkHours:         effectiveRequiredHours,
        includeWeeklyOvertime:     l.includeWeeklyOvertime ?? false,
        weeklyOvertimeUsedMinutes:  l.weeklyOvertimeUsedMinutes ?? 0,
      },
      // Profile default always returned so UI can show "reset to X"
      defaults: { requiredWorkHours: userDefaultHours },
    });

  } catch (error: any) {
    console.error("GET TODAY LOG ERROR:", error);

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