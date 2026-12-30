import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Transaction from "@/app/models/Transaction";
import { requireAuth } from "@/app/lib/authGuard";
import { rateLimit } from "@/app/lib/rateLimiter";
import { dateKeyToUtcDate, getDateKeyInTimeZone } from "@/app/lib/date-utils.mjs";
import {
  buildExpenseDigest,
  buildExpenseDigestSignature,
  buildInsightMessages,
  parseInsightReport,
  previousMonthKey,
  type DigestRow,
} from "@/app/lib/expense-insights.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const HOURLY_LIMIT = 10;
const RATE_WINDOW_SECONDS = 60 * 60;
const GROQ_TIMEOUT_MS = 25_000;

function fail(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ success: false, error }, { status, headers });
}

function isValidMonth(month: unknown, todayKey: string): month is string {
  return typeof month === "string"
    && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    && Number(month.slice(0, 4)) >= 1000
    && month <= todayKey.slice(0, 7);
}

async function loadDigest(userId: string, month: string, todayKey: string) {
  const start = dateKeyToUtcDate(month + "-01");
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  const previousStart = dateKeyToUtcDate(previousMonthKey(month) + "-01");

  const rows = await Transaction.find({
    userId,
    $or: [
      {
        type: { $in: ["expense", "add_money"] },
        date: { $gte: start, $lt: end },
      },
      {
        type: "expense",
        date: { $gte: previousStart, $lt: start },
      },
    ],
  })
    .select("type amount paymentMethod category date -_id")
    .lean<DigestRow[]>();

  const current = rows.filter((row) => {
    const date = new Date(row.date).getTime();
    return date >= start.getTime() && date < end.getTime();
  });
  const previous = rows.filter((row) => {
    const date = new Date(row.date).getTime();
    return date >= previousStart.getTime() && date < start.getTime();
  });

  const digest = buildExpenseDigest({ month, todayKey, current, previous });
  return { digest, signature: buildExpenseDigestSignature(digest) };
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return fail(auth.message, auth.status);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("Request body must be valid JSON.", 400);
  }

  const requestBody = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const todayKey = getDateKeyInTimeZone();
  const month = requestBody.month;
  const expectedSignature = requestBody.signature;

  if (!isValidMonth(month, todayKey)) {
    return fail("Choose a valid month that is not in the future.", 400);
  }
  if (typeof expectedSignature !== "string" || !/^[a-f0-9]{64}$/.test(expectedSignature)) {
    return fail("Refresh the Analysis tab before requesting an AI review.", 400);
  }
  if (!process.env.GROQ_API_KEY) {
    return fail("AI is not configured yet.", 503);
  }

  try {
    await connectDB();

    const userId = auth.payload.userId;
    const { digest, signature } = await loadDigest(userId, month, todayKey);
    if (signature !== expectedSignature) {
      return fail("Your expenses changed since this analysis loaded. Refresh the Analysis tab and try again.", 409);
    }
    if (digest.expenseCount === 0) {
      return fail("Add at least one expense for this month first.", 422);
    }

    const limit = await rateLimit("expense-insights:" + userId, HOURLY_LIMIT, RATE_WINDOW_SECONDS);
    if (!limit.allowed) {
      return fail("AI analysis limit reached. Please try again when the hourly limit resets.", 429, {
        "Retry-After": String(Math.max(1, limit.resetIn)),
      });
    }

    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.GROQ_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: buildInsightMessages(digest),
        response_format: { type: "json_object" },
        reasoning_effort: "low",
        include_reasoning: false,
        max_completion_tokens: 1800,
        temperature: 0.2,
        stream: false,
      }),
      signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
    });

    if (!upstream.ok) {
      console.error("Expense insights: Groq returned", upstream.status);
      if (upstream.status === 429) {
        return fail("The AI service is busy. Please try again shortly.", 429, {
          "Retry-After": upstream.headers.get("retry-after") || "30",
        });
      }
      return fail("The AI service could not analyse your expenses. Please try again.", 502);
    }

    const result: unknown = await upstream.json();
    const content = (result as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
    const report = parseInsightReport(content, digest);
    if (!report) return fail("The AI reply could not be read safely. Please try again.", 502);

    // Do not return a report if a transaction changed while Groq was responding.
    const latest = await loadDigest(userId, month, getDateKeyInTimeZone());
    if (latest.signature !== signature) {
      return fail("Your expenses changed while the review was running. Refresh the Analysis tab and try again.", 409);
    }

    return NextResponse.json({
      success: true,
      signature,
      report,
      comparison: {
        isCurrentMonth: digest.isCurrentMonth,
        previousPeriodSpent: digest.previousPeriodSpent,
        projectedSpend: digest.projectedSpend,
      },
    });
  } catch (error) {
    console.error("Expense insights failed:", error instanceof Error ? error.message : "unknown");
    return fail("Could not analyse your expenses. Please try again.", 500);
  }
}
