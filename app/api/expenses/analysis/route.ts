// app/api/expenses/analysis/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Transaction from "@/app/models/Transaction";
import { requireAuth } from "@/app/lib/authGuard";
import { getDateKeyInTimeZone, getMonthKeyInTimeZone } from "@/app/lib/date-utils.mjs";
import { buildExpenseDigest, buildExpenseDigestSignature } from "@/app/lib/expense-insights.mjs";

export async function GET(request: Request) {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }

    const userId = authResult.payload.userId;
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month");

    await connectDB();

    let startDate: Date;
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const [year, monthNum] = month.split("-").map(Number);
      if (monthNum >= 1 && monthNum <= 12) {
        startDate = new Date(Date.UTC(year, monthNum - 1, 1));
      } else {
        const [year, monthNum] = getMonthKeyInTimeZone().split("-").map(Number);
        startDate = new Date(Date.UTC(year, monthNum - 1, 1));
      }
    } else {
      const [year, monthNum] = getMonthKeyInTimeZone().split("-").map(Number);
      startDate = new Date(Date.UTC(year, monthNum - 1, 1));
    }
    const endDate = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() + 1, 1));

    const transactions = await Transaction.find({
      userId,
      date: { $gte: startDate, $lt: endDate },
    })
      .select("type amount paymentMethod category date -_id")
      .lean();

    const expenses = transactions.filter((t) => t.type === "expense");
    const moneyAdded = transactions.filter((t) => t.type === "add_money");
    const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0);
    const totalAdded = moneyAdded.reduce((sum, t) => sum + t.amount, 0);
    const cashSpent = expenses.filter((t) => t.paymentMethod === "cash").reduce((sum, t) => sum + t.amount, 0);
    const onlineSpent = expenses.filter((t) => t.paymentMethod === "online").reduce((sum, t) => sum + t.amount, 0);

    const categoryBreakdown: { [key: string]: number } = {};
    expenses.forEach((t) => {
      const category = t.category || "Uncategorized";
      categoryBreakdown[category] = (categoryBreakdown[category] || 0) + t.amount;
    });
    const sortedCategories = Object.entries(categoryBreakdown)
      .sort(([, a], [, b]) => b - a)
      .map(([category, amount]) => ({ category, amount }));
    const biggestCategory = sortedCategories[0]?.category || "None";

    const dailySpending: { [key: string]: number } = {};
    expenses.forEach((t) => {
      const day = new Date(t.date).getUTCDate();
      dailySpending[day] = (dailySpending[day] || 0) + t.amount;
    });
    const highestSpendingDay = Object.entries(dailySpending)
      .sort(([, a], [, b]) => b - a)
      .map(([day]) => parseInt(day))[0];

    const daysInMonth = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() + 1, 0)).getUTCDate();
    const averageDailySpend = totalSpent / daysInMonth;
    const prevMonthStart = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() - 1, 1));
    const previousRows = await Transaction.find({
      userId,
      type: "expense",
      date: { $gte: prevMonthStart, $lt: startDate },
    })
      .select("type amount paymentMethod category date -_id")
      .lean();
    const prevMonthTotal = previousRows.reduce((sum, t) => sum + t.amount, 0);
    const insightsMonth = `${startDate.getUTCFullYear()}-${String(startDate.getUTCMonth() + 1).padStart(2, "0")}`;
    const insightsSignature = buildExpenseDigestSignature(buildExpenseDigest({
      month: insightsMonth,
      todayKey: getDateKeyInTimeZone(),
      current: transactions,
      previous: previousRows,
    }));

    const insights: string[] = [];
    if (biggestCategory !== "None") insights.push(`You spent most on ${biggestCategory} this month.`);
    if (onlineSpent > cashSpent) insights.push("Online spending is higher than cash spending.");
    else if (cashSpent > onlineSpent) insights.push("Cash spending is higher than online spending.");
    if (highestSpendingDay) insights.push(`Your highest spending day was ${highestSpendingDay}th.`);
    if (prevMonthTotal > 0) {
      if (totalSpent > prevMonthTotal) {
        insights.push(`You spent ${(((totalSpent - prevMonthTotal) / prevMonthTotal) * 100).toFixed(1)}% more this month than last month.`);
      } else if (totalSpent < prevMonthTotal) {
        insights.push(`You spent ${(((prevMonthTotal - totalSpent) / prevMonthTotal) * 100).toFixed(1)}% less this month than last month.`);
      }
    }
    if (expenses.length === 0) insights.push("No expenses recorded this month yet.");

    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() - i, 1));
      const monthEnd = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1));
      const monthExpenses = await Transaction.find({
        userId,
        type: "expense",
        date: { $gte: monthStart, $lt: monthEnd },
      }).lean();
      monthlyTrend.push({
        month: monthStart.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),
        amount: monthExpenses.reduce((sum, t) => sum + t.amount, 0),
      });
    }

    return NextResponse.json({
      success: true,
      summary: { totalSpent, totalAdded, biggestCategory, cashSpent, onlineSpent, averageDailySpend, expenseCount: expenses.length },
      categoryBreakdown: sortedCategories,
      paymentMethodBreakdown: [
        { method: "Cash", amount: cashSpent },
        { method: "Online", amount: onlineSpent },
      ],
      monthlyTrend,
      insights,
      insightsSignature,
    });
  } catch (error: any) {
    console.error("Error fetching analysis:", error);
    return NextResponse.json({ error: "Failed to fetch analysis data" }, { status: 500 });
  }
}
