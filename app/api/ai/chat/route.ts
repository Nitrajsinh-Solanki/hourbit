import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAuth } from "@/app/lib/authGuard";
import { connectDB } from "@/app/lib/mongodb";
import WorkLog from "@/app/models/WorkLog";
import Transaction from "@/app/models/Transaction";
import Wallet from "@/app/models/Wallet";
import User from "@/app/models/User";
import Todo from "@/app/models/Todo";
import { DiaryEntry } from "@/app/models/DiaryEntry";
import { TypingResult, TypingStats } from "@/app/models/TypingModels";
import { Category, Subcategory, Level, UserLevelProgress } from "@/app/models/brain";
import QuizAttemptResult from "@/app/models/brain/QuizAttemptResult";
import { UserXp } from "@/app/models/brain/UserXp";
import { addDaysToDateKey, dateKeyToUtcDate, getDateKeyInTimeZone } from "@/app/lib/date-utils.mjs";
import {
  buildAiSystemPrompt,
  clampText,
  getChatDataIntents,
  getRequestedDateKey,
  normalizeChatMessages,
  safeDate,
} from "@/app/lib/ai-chat-utils.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const LOOKBACK_DAYS = 90;
const RATE_LIMIT = 60;
const WINDOW_MS = 60 * 60 * 1000;
const RATE_COLLECTION = "ai_ip_rate_limits";
const globalForRateLimit = globalThis as typeof globalThis & {
  aiRateLimitIndexPromise?: Promise<string>;
};

function jsonError(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ success: false, error: message }, { status, headers });
}

function getClientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  const ip = request.headers.get("x-real-ip")?.trim() || forwarded;
  return ip && ip.length <= 128 ? ip : null;
}

async function enforceIpRateLimit(request: NextRequest) {
  const ip = getClientIp(request);
  if (!ip) return { allowed: false as const, retryAfter: 60, unavailable: true };

  const db = mongoose.connection.db;
  if (!db) return { allowed: false as const, retryAfter: 60, unavailable: true };

  const now = Date.now();
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS;
  const windowEnd = windowStart + WINDOW_MS;
  const ipHash = createHash("sha256").update(ip).digest("hex");
  const bucketId = ipHash + ":" + windowStart;
  const collection = db.collection<{ _id: string; count: number; expiresAt: Date }>(RATE_COLLECTION);

  globalForRateLimit.aiRateLimitIndexPromise ??= collection.createIndex(
    { expiresAt: 1 },
    { expireAfterSeconds: 0, name: "ai_rate_limit_ttl" }
  );

  try {
    await globalForRateLimit.aiRateLimitIndexPromise;
    let record;
    try {
      record = await collection.findOneAndUpdate(
        { _id: bucketId },
        {
          $inc: { count: 1 },
          $setOnInsert: { expiresAt: new Date(windowEnd + WINDOW_MS) },
        },
        { upsert: true, returnDocument: "after" }
      );
    } catch (error) {
      if ((error as { code?: number })?.code !== 11000) throw error;
      record = await collection.findOneAndUpdate(
        { _id: bucketId },
        { $inc: { count: 1 } },
        { returnDocument: "after" }
      );
    }

    const count = record?.count ?? 0;
    if (count > RATE_LIMIT) {
      return { allowed: false as const, retryAfter: Math.max(1, Math.ceil((windowEnd - now) / 1000)), unavailable: false };
    }
    return { allowed: true as const, remaining: RATE_LIMIT - count };
  } catch (error) {
    console.error("Hourbit AI rate limiter failed:", error instanceof Error ? error.message : "unknown");
    return { allowed: false as const, retryAfter: 60, unavailable: true };
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return jsonError(auth.message, auth.status);

  await connectDB();
  const rate = await enforceIpRateLimit(request);
  if (!rate.allowed) {
    if (rate.unavailable) {
      return jsonError("Rate limiting is temporarily unavailable. Please try again shortly.", 503);
    }
    return jsonError("Hourly AI request limit reached. Try again when the current hour window resets.", 429, {
      "Retry-After": String(rate.retryAfter),
      "X-RateLimit-Limit": String(RATE_LIMIT),
      "X-RateLimit-Remaining": "0",
    });
  }

  if (!process.env.GROQ_API_KEY) {
    return jsonError("AI is not configured yet. Add GROQ_API_KEY to the server environment.", 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const validation = normalizeChatMessages((body as { messages?: unknown })?.messages);
  if (!validation.ok) return jsonError(validation.error, 400);

  try {
    const userId = auth.payload.userId;
    const now = new Date();
    const todayKey = getDateKeyInTimeZone(now);
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    const expensesSince = dateKeyToUtcDate(addDaysToDateKey(todayKey, -(LOOKBACK_DAYS - 1)));
    const expensesUntil = dateKeyToUtcDate(addDaysToDateKey(todayKey, 1));
    const since = new Date(now.getTime() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000);
    const sinceDate = since.toISOString().slice(0, 10);
    const dataDomains = getChatDataIntents(validation.messages);
    const requestedExpenseDateKey = dataDomains.includes("expenses") ? getRequestedDateKey(validation.messages, todayKey) : null;
    const context: Record<string, unknown> = {};

    if (dataDomains.length > 0) {
      const userObjectId = new mongoose.Types.ObjectId(String(userId));
      const coverage: Record<string, string> = {};
      const loaders: Array<() => Promise<void>> = [];

      context.range = {
        from: since.toISOString(),
        to: now.toISOString(),
        lookbackDays: LOOKBACK_DAYS,
      };
      context.calendar = {
        timeZone: "Asia/Kolkata",
        today: todayKey,
        yesterday: yesterdayKey,
        generatedAt: now.toISOString(),
      };
      context.dateConvention = "Todo date keys and transaction date-only records are calendar dates in Asia/Kolkata. Transaction dates are stored as UTC-midnight anchors for those date keys; do not shift date-only values to another calendar day.";
      context.loadedDomains = dataDomains;

      if (dataDomains.includes("work")) {
        loaders.push(async () => {
          const [workLogs, workSummaryRows, userSettings] = await Promise.all([
            WorkLog.find({ userId, date: { $gte: since } })
              .select("date productiveTime totalOfficeTime totalBreakTime requiredWorkHours isHoliday notes")
              .sort({ date: -1 })
              .limit(100)
              .lean(),
            WorkLog.aggregate([
              { $match: { userId: userObjectId, date: { $gte: since } } },
              {
                $group: {
                  _id: null,
                  recordCount: { $sum: 1 },
                  productiveSeconds: { $sum: "$productiveTime" },
                  officeSeconds: { $sum: "$totalOfficeTime" },
                  breakSeconds: { $sum: "$totalBreakTime" },
                  holidayCount: { $sum: { $cond: ["$isHoliday", 1, 0] } },
                },
              },
            ]),
            User.findById(userId).select("defaultWorkHours").lean(),
          ]);
          context.work = {
            defaultWorkHoursPerDay: userSettings?.defaultWorkHours ?? null,
            summary90Days: workSummaryRows[0] ?? null,
            dailyRecords: workLogs.map((item) => ({
              date: safeDate(item.date)?.slice(0, 10) ?? null,
              productiveSeconds: item.productiveTime ?? 0,
              officeSeconds: item.totalOfficeTime ?? 0,
              breakSeconds: item.totalBreakTime ?? 0,
              requiredHours: item.requiredWorkHours ?? null,
              holiday: Boolean(item.isHoliday),
              note: clampText(item.notes, 240),
            })),
          };
          coverage.work = "Daily records cover the available 90-day range; the summary is an exact aggregate for that range.";
        });
      }

      if (dataDomains.includes("expenses")) {
        loaders.push(async () => {
          const [transactionSummaryRows, transactions] = await Promise.all([
            Transaction.aggregate([
              { $match: { userId: userObjectId, date: { $gte: expensesSince, $lt: expensesUntil } } },
              {
                $facet: {
                  daily: [
                    {
                      $group: {
                        _id: {
                          date: { $dateToString: { format: "%Y-%m-%d", date: "$date", timezone: "UTC" } },
                          type: "$type",
                        },
                        totalAmount: { $sum: "$amount" },
                        transactionCount: { $sum: 1 },
                      },
                    },
                    { $sort: { "_id.date": 1, "_id.type": 1 } },
                  ],
                  byCategory: [
                    { $match: { type: "expense" } },
                    {
                      $group: {
                        _id: { $ifNull: ["$category", "Uncategorized"] },
                        totalAmount: { $sum: "$amount" },
                        transactionCount: { $sum: 1 },
                      },
                    },
                    { $sort: { totalAmount: -1 } },
                    { $limit: 20 },
                  ],
                  byType: [
                    {
                      $group: {
                        _id: "$type",
                        totalAmount: { $sum: "$amount" },
                        transactionCount: { $sum: 1 },
                      },
                    },
                  ],
                },
              },
            ]),
            Transaction.find({ userId, date: { $gte: expensesSince, $lt: expensesUntil } })
              .select("type amount category note date paymentMethod toPaymentMethod")
              .sort({ date: -1 })
              .limit(40)
              .lean(),
          ]);
          const transactionSummary = transactionSummaryRows[0] ?? { daily: [], byCategory: [], byType: [] };
          const dailyExpense = (dateKey: string) => {
            const row = transactionSummary.daily.find(
              (item: any) => item?._id?.date === dateKey && item?._id?.type === "expense"
            );
            return {
              date: dateKey,
              totalAmount: row?.totalAmount ?? 0,
              transactionCount: row?.transactionCount ?? 0,
            };
          };
          const expenseContext: Record<string, unknown> = {
            today: dailyExpense(todayKey),
            yesterday: dailyExpense(yesterdayKey),
            summary90Days: transactionSummary,
            recentDetails: transactions.map((item) => ({
              date: safeDate(item.date)?.slice(0, 10) ?? null,
              type: item.type,
              amount: item.amount,
              paymentMethod: item.paymentMethod,
              category: clampText(item.category, 80),
              note: clampText(item.note, 140),
            })),
            currency: "INR (₹), matching the Hourbit expenses interface. The currency is an app display convention, not a per-transaction database field.",
          };
          expenseContext.calendarStartDate = addDaysToDateKey(todayKey, -(LOOKBACK_DAYS - 1));
          expenseContext.calendarEndDate = todayKey;
          if (requestedExpenseDateKey) {
            const dateStart = dateKeyToUtcDate(requestedExpenseDateKey);
            const dateEnd = dateKeyToUtcDate(addDaysToDateKey(requestedExpenseDateKey, 1));
            const dateQuery = { userId: userObjectId, date: { $gte: dateStart, $lt: dateEnd } };
            const [dateAggregates, dateTransactions, totalRecordCount] = await Promise.all([
              Transaction.aggregate([
                { $match: dateQuery },
                {
                  $facet: {
                    byType: [{ $group: { _id: "$type", totalAmount: { $sum: "$amount" }, transactionCount: { $sum: 1 } } }],
                    expenseByCategory: [
                      { $match: { type: "expense" } },
                      { $group: { _id: { $ifNull: ["$category", "Uncategorized"] }, totalAmount: { $sum: "$amount" }, transactionCount: { $sum: 1 } } },
                      { $sort: { totalAmount: -1 } },
                    ],
                    expenseByPaymentMethod: [
                      { $match: { type: "expense" } },
                      { $group: { _id: "$paymentMethod", totalAmount: { $sum: "$amount" }, transactionCount: { $sum: 1 } } },
                    ],
                  },
                },
              ]),
              Transaction.find({ ...dateQuery, type: "expense" })
                .select("type amount category note date paymentMethod")
                .sort({ createdAt: 1, _id: 1 })
                .limit(50)
                .lean(),
              Transaction.countDocuments(dateQuery),
            ]);
            const exactDate = dateAggregates[0] ?? { byType: [], expenseByCategory: [], expenseByPaymentMethod: [] };
            const getTypeSummary = (type: string) => {
              const row = (exactDate.byType ?? []).find((item: any) => item?._id === type);
              return { totalAmount: row?.totalAmount ?? 0, transactionCount: row?.transactionCount ?? 0 };
            };
            expenseContext.requestedDate = {
              date: requestedExpenseDateKey,
              dateConvention: "Asia/Kolkata calendar date; the stored database date is a UTC-midnight anchor and must not be shifted.",
              totalTransactionCount: totalRecordCount,
              expense: getTypeSummary("expense"),
              income: getTypeSummary("add_money"),
              transfers: getTypeSummary("transfer"),
              expenseByCategory: exactDate.expenseByCategory ?? [],
              expenseByPaymentMethod: exactDate.expenseByPaymentMethod ?? [],
              transactionDetails: dateTransactions.map((item) => ({
                type: item.type,
                amount: item.amount,
                paymentMethod: item.paymentMethod,
                toPaymentMethod: item.toPaymentMethod ?? null,
                category: clampText(item.category, 80),
                note: clampText(item.note, 140),
              })),
              transactionDetailsReturned: dateTransactions.length,
              transactionDetailsComplete: getTypeSummary("expense").transactionCount <= dateTransactions.length,
              transactionDetailsLimit: 50,
            };
          }
          context.expenses = expenseContext;
          coverage.expenses = "90-calendar-day aggregates cover all dates from calendarStartDate through calendarEndDate; recentDetails is limited to the latest 40. requestedDate, when present, is an exact all-time lookup with complete totals and counts; its detail list is limited to 50.";
        });
      }

      if (dataDomains.includes("wallet")) {
        loaders.push(async () => {
          const wallet = await Wallet.findOne({ userId }).select("cashBalance onlineBalance updatedAt").lean();
          context.wallet = wallet ? {
            cashBalance: wallet.cashBalance,
            onlineBalance: wallet.onlineBalance,
            updatedAt: safeDate(wallet.updatedAt),
          } : null;
          coverage.wallet = "The wallet record is the latest stored balance snapshot, if one exists.";
        });
      }

      if (dataDomains.includes("tasks")) {
        loaders.push(async () => {
          const [todoDays, todoSummaryRows] = await Promise.all([
            Todo.find({ userId, date: { $gte: sinceDate } })
              .select("date tasks")
              .sort({ date: -1 })
              .limit(90)
              .lean(),
            Todo.aggregate([
              { $match: { userId: userObjectId, date: { $gte: sinceDate } } },
              { $unwind: "$tasks" },
              {
                $group: {
                  _id: null,
                  totalTasks: { $sum: 1 },
                  completedTasks: { $sum: { $cond: ["$tasks.completed", 1, 0] } },
                  pendingTasks: { $sum: { $cond: ["$tasks.completed", 0, 1] } },
                },
              },
            ]),
          ]);
          const summarizeTaskDay = (dateKey: string) => {
            const day = todoDays.find((item) => item.date === dateKey);
            const tasks = (day?.tasks || []).map((task) => ({
              text: clampText(task.text, 150),
              completed: Boolean(task.completed),
            }));
            return {
              date: dateKey,
              totalTasks: tasks.length,
              completedCount: tasks.filter((task) => task.completed).length,
              pendingCount: tasks.filter((task) => !task.completed).length,
              completedTaskTexts: tasks.filter((task) => task.completed).map((task) => task.text).slice(0, 100),
              tasks: tasks.slice(0, 100),
            };
          };
          context.todos = {
            today: summarizeTaskDay(todayKey),
            yesterday: summarizeTaskDay(yesterdayKey),
            summary90Days: todoSummaryRows[0] ?? null,
            dailyDetails: todoDays.map((item) => ({
              date: clampText(item.date, 10),
              tasks: (item.tasks || []).slice(0, 20).map((task) => ({
                text: clampText(task.text, 150),
                completed: Boolean(task.completed),
              })),
            })),
          };
          coverage.tasks = "The aggregate counts every task in the 90-day window; today/yesterday summaries include exact counts and up to 100 task texts; dailyDetails is limited to 20 task texts per date.";
        });
      }

      if (dataDomains.includes("typing")) {
        loaders.push(async () => {
          const [typingResults, typingStats, typingDailyRows] = await Promise.all([
            TypingResult.find({ userId, createdAt: { $gte: since } })
              .select("createdAt wpm accuracy typingMode timerDuration")
              .sort({ createdAt: -1 })
              .limit(50)
              .lean(),
            TypingStats.findOne({ userId, timerDuration: 0 })
              .select("totalTests totalWpmSum highestWpm highestAccuracy accuracyAtHighestWpm wpmAtHighestAccuracy updatedAt")
              .lean(),
            TypingResult.aggregate([
              { $match: { userId: userObjectId, createdAt: { $gte: since } } },
              {
                $group: {
                  _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
                  testCount: { $sum: 1 },
                  averageWpm: { $avg: "$wpm" },
                  bestWpm: { $max: "$wpm" },
                  averageAccuracy: { $avg: "$accuracy" },
                },
              },
              { $sort: { _id: 1 } },
            ]),
          ]);
          context.typing = {
            allTimeAcrossTimers: typingStats ? {
              totalTests: typingStats.totalTests,
              averageWpm: typingStats.totalTests > 0
                ? Math.round((typingStats.totalWpmSum / typingStats.totalTests) * 10) / 10
                : null,
              highestWpm: typingStats.highestWpm,
              highestAccuracy: typingStats.highestAccuracy,
              updatedAt: safeDate(typingStats.updatedAt),
            } : null,
            dailySummary90Days: typingDailyRows.map((item) => ({
              date: item._id,
              testCount: item.testCount,
              averageWpm: Math.round(item.averageWpm * 10) / 10,
              bestWpm: item.bestWpm,
              averageAccuracy: Math.round(item.averageAccuracy * 10) / 10,
            })),
            recentDetails: typingResults.map((item) => ({
              date: safeDate(item.createdAt),
              wordsPerMinute: item.wpm,
              accuracy: item.accuracy,
              mode: clampText(item.typingMode, 40),
              timerSeconds: item.timerDuration,
            })),
          };
          coverage.typing = "Daily summaries cover every test in the 90-day window; recentDetails contains only the latest 50 tests; lifetime stats are supplied separately.";
        });
      }

      if (dataDomains.includes("quiz")) {
        loaders.push(async () => {
          const [quizAttempts, quizSummaryRows, levelProgressRows, userXp] = await Promise.all([
            QuizAttemptResult.find({ userId, createdAt: { $gte: since } })
              .select("createdAt outcome totalQuestions correctAnswers wrongAnswers score timeTakenSecs earnedXp categoryId subcategoryId levelId")
              .sort({ createdAt: -1 })
              .limit(40)
              .lean(),
            QuizAttemptResult.aggregate([
              { $match: { userId: userObjectId, createdAt: { $gte: since } } },
              {
                $group: {
                  _id: null,
                  attempts: { $sum: 1 },
                  completedAttempts: { $sum: { $cond: [{ $eq: ["$outcome", "completed"] }, 1, 0] } },
                  abandonedAttempts: { $sum: { $cond: [{ $eq: ["$outcome", "abandoned"] }, 1, 0] } },
                  averageScore: { $avg: "$score" },
                  bestScore: { $max: "$score" },
                  totalQuestions: { $sum: "$totalQuestions" },
                  correctAnswers: { $sum: "$correctAnswers" },
                  earnedXp: { $sum: "$earnedXp" },
                },
              },
            ]),
            UserLevelProgress.aggregate([
              { $match: { userId: userObjectId } },
              {
                $group: {
                  _id: null,
                  trackedLevels: { $sum: 1 },
                  completedLevels: { $sum: { $cond: ["$isCompleted", 1, 0] } },
                  exhaustedLevels: { $sum: { $cond: ["$isExhausted", 1, 0] } },
                  attemptsUsed: { $sum: "$attemptsUsed" },
                  bestScore: { $max: "$bestScore" },
                  recordedEarnedXp: { $sum: "$earnedXp" },
                },
              },
            ]),
            UserXp.findOne({ userId }).select("totalXp updatedAt").lean(),
          ]);

          const categoryIds = Array.from(new Set(quizAttempts.map((item) => item.categoryId ? String(item.categoryId) : null).filter(Boolean)));
          const subcategoryIds = Array.from(new Set(quizAttempts.map((item) => item.subcategoryId ? String(item.subcategoryId) : null).filter(Boolean)));
          const levelIds = Array.from(new Set(quizAttempts.map((item) => item.levelId ? String(item.levelId) : null).filter(Boolean)));
          const [categoryRows, subcategoryRows, levelRows] = await Promise.all([
            categoryIds.length ? Category.find({ _id: { $in: categoryIds } }).select("name").lean() : Promise.resolve([]),
            subcategoryIds.length ? Subcategory.find({ _id: { $in: subcategoryIds } }).select("name").lean() : Promise.resolve([]),
            levelIds.length ? Level.find({ _id: { $in: levelIds } }).select("name levelNumber difficulty").lean() : Promise.resolve([]),
          ]);
          const categoryNames = new Map<string, string>(categoryRows.map((item) => [String(item._id), clampText(item.name, 80)] as [string, string]));
          const subcategoryNames = new Map<string, string>(subcategoryRows.map((item) => [String(item._id), clampText(item.name, 80)] as [string, string]));
          const levelDetails = new Map<string, { name: string; levelNumber: number; difficulty: string }>(
            levelRows.map((item) => [String(item._id), {
              name: clampText(item.name, 100),
              levelNumber: item.levelNumber,
              difficulty: clampText(item.difficulty, 20),
            }] as [string, { name: string; levelNumber: number; difficulty: string }])
          );
          const quizSummary = quizSummaryRows[0] ?? null;

          context.quiz = {
            summary90Days: quizSummary ? {
              attempts: quizSummary.attempts,
              completedAttempts: quizSummary.completedAttempts,
              abandonedAttempts: quizSummary.abandonedAttempts,
              averageScore: typeof quizSummary.averageScore === "number" ? Math.round(quizSummary.averageScore * 10) / 10 : null,
              bestScore: quizSummary.bestScore,
              totalQuestions: quizSummary.totalQuestions,
              correctAnswers: quizSummary.correctAnswers,
              earnedXp: quizSummary.earnedXp,
            } : null,
            allTimeLevelProgress: levelProgressRows[0] ?? null,
            currentXpBalance: userXp ? userXp.totalXp : null,
            recentAttempts: quizAttempts.map((item) => {
              const level = levelDetails.get(String(item.levelId));
              return {
                date: safeDate(item.createdAt),
                category: categoryNames.get(String(item.categoryId)) ?? null,
                subcategory: subcategoryNames.get(String(item.subcategoryId)) ?? null,
                level: level ? {
                  name: level.name,
                  number: level.levelNumber,
                  difficulty: level.difficulty,
                } : null,
                outcome: item.outcome,
                score: item.score,
                correctAnswers: item.correctAnswers,
                totalQuestions: item.totalQuestions,
                timeTakenSeconds: item.timeTakenSecs,
                earnedXp: item.earnedXp,
              };
            }),
          };
          coverage.quiz = "The aggregate covers all attempts in the 90-day window; recentAttempts is limited to the latest 40; level progress and XP are all-time snapshots.";
        });
      }

      if (dataDomains.includes("diary")) {
        loaders.push(async () => {
          const diaryEntries = await DiaryEntry.find({ userId, entryDate: { $gte: since } })
            .select("entryDate heading content mood")
            .sort({ entryDate: -1 })
            .limit(10)
            .lean();
          context.diaryEntries = diaryEntries.map((item) => ({
            date: safeDate(item.entryDate)?.slice(0, 10) ?? null,
            heading: clampText(item.heading, 50),
            content: clampText(item.content, 1000),
            mood: clampText(item.mood, 40),
          }));
          coverage.diary = "Only the latest 10 diary entries in the 90-day window are supplied.";
        });
      }

      await Promise.all(loaders.map((load) => load()));
      context.coverage = coverage;
    }

    const systemInstructions = buildAiSystemPrompt(dataDomains);
    const modelMessages = [
      { role: "system", content: systemInstructions },
      ...(dataDomains.length > 0
        ? [{ role: "system", content: "Authenticated user's relevant Hourbit database context (JSON):\n" + JSON.stringify(context) }]
        : []),
      ...validation.messages,
    ];

    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.GROQ_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: modelMessages,
        max_completion_tokens: 2400,
        reasoning_effort: "medium",
        include_reasoning: false,
        temperature: 0.2,
        stream: false,
      }),
      signal: AbortSignal.timeout(25000),
    });

    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("Groq API error:", upstream.status, result?.error?.type || "unknown");
      return jsonError(
        upstream.status === 429
          ? "The AI service is busy or its usage limit was reached. Please try again shortly."
          : "The AI service could not complete your request. Please try again.",
        upstream.status === 429 ? 429 : 502
      );
    }

    const choice = result.choices?.[0];
    const rawAnswer = choice?.message?.content;
    const answer = typeof rawAnswer === "string" ? rawAnswer.trim() : "";
    if (!answer) {
      console.error("Groq returned an empty completion:", {
        finishReason: choice?.finish_reason ?? null,
        usage: result?.usage ?? null,
        model: result?.model ?? MODEL,
      });
      return jsonError("The AI returned an empty response. Please try again.", 502);
    }

    const truncated = choice?.finish_reason === "length";
    return NextResponse.json({
      success: true,
      answer,
      truncated,
      model: MODEL,
      rateLimit: { limit: RATE_LIMIT, remaining: rate.remaining, window: "1 hour" },
    }, {
      headers: {
        "X-RateLimit-Limit": String(RATE_LIMIT),
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    });
  } catch (error) {
    console.error("Hourbit AI request failed:", error instanceof Error ? error.message : "unknown");
    return jsonError("Unable to answer right now. Please try again in a moment.", 500);
  }
}
