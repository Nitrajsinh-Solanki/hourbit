"use client";

import { useState } from "react";
import { Lightbulb, Loader2 } from "lucide-react";
import type { InsightReport } from "@/app/lib/expense-insights.mjs";

export interface InsightResult {
  signature: string;
  report: InsightReport;
  comparison: {
    isCurrentMonth: boolean;
    previousPeriodSpent: number;
    projectedSpend: number | null;
  };
}

interface ApiResponse {
  success?: boolean;
  error?: string;
  signature?: string;
  report?: InsightReport;
  comparison?: InsightResult["comparison"];
}

const inr = (value: number) =>
  "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 0 });

export default function AiInsightsCard({
  month,
  signature,
  result,
  onResult,
  onStale,
}: {
  month: string;
  signature: string;
  result?: InsightResult;
  onResult: (month: string, result: InsightResult) => void;
  onStale: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);

  const analyse = async () => {
    if (loading || !consentGiven || !/^[a-f0-9]{64}$/.test(signature)) return;

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/expenses/ai-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month, signature }),
      });
      const data = await response.json().catch(() => null) as ApiResponse | null;

      if (!response.ok || !data?.success || !data.report || !data.comparison || !data.signature) {
        const message = data?.error || "Could not analyse your expenses. Please try again.";
        setError(message);
        if (response.status === 409) onStale();
        return;
      }

      onResult(month, {
        signature: data.signature,
        report: data.report,
        comparison: data.comparison,
      });
    } catch {
      setError("Could not analyse your expenses. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const muted = { fontSize: 12, color: "var(--tx4)" } as const;
  const column = { display: "flex", flexDirection: "column", gap: 10 } as const;
  const resultIsStale = Boolean(result && result.signature !== signature);

  return (
    <section className="surface" aria-labelledby="ai-expense-insights-title" style={{ padding: 20 }}>
      <p id="ai-expense-insights-title" className="section-title">
        <Lightbulb size={14} color="var(--ac)" />
        AI Spending Review
      </p>
      <div style={column}>
        <p style={muted}>
          With your permission, Hourbit sends this month&apos;s totals, a previous-month comparison, category names,
          payment-method totals, and up to five largest expense amounts with their day of the month to Groq.
          Transaction notes, transaction IDs, and account identifiers are not sent.
        </p>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12, color: "var(--tx2)" }}>
          <input
            type="checkbox"
            checked={consentGiven}
            disabled={loading}
            onChange={(event) => setConsentGiven(event.target.checked)}
            style={{ marginTop: 2, accentColor: "var(--ac)" }}
          />
          <span>I agree to send this month&apos;s spending summary to Groq to generate suggestions.</span>
        </label>
        <div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => void analyse()}
            disabled={loading || !consentGiven || !/^[a-f0-9]{64}$/.test(signature)}
          >
            {loading && <Loader2 size={13} className="spin" />}
            {loading ? "Analysing…" : result ? "Analyse again" : "Analyse this month"}
          </button>
        </div>

        <div aria-live="polite" style={column}>
          {error && (
            <div role="status" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <p style={{ fontSize: 12, color: "var(--tx2)" }}>
                AI review unavailable. Your standard Smart Insights are still shown below.
              </p>
              <p role="alert" style={{ fontSize: 13, color: "var(--red)" }}>{error}</p>
            </div>
          )}
          {result && (
            <>
              {resultIsStale && (
                <p role="status" style={{ fontSize: 12, color: "var(--warning-text)" }}>
                  Your expenses changed since this review. This report is based on older figures. Analyse again to update it.
                </p>
              )}
              <p style={{ fontSize: 13, color: "var(--tx2)" }}>{result.report.summary}</p>
              {result.comparison.previousPeriodSpent > 0 && (
                <p style={muted}>
                  {result.comparison.isCurrentMonth ? "Same days last month" : "Previous month"}:
                  {" "}{inr(result.comparison.previousPeriodSpent)}
                </p>
              )}
              {result.comparison.projectedSpend !== null && (
                <p style={muted}>
                  Rough month-end estimate at this pace: {inr(result.comparison.projectedSpend)}
                </p>
              )}
              {result.report.focus.map((item) => (
                <div key={item.category} className="insight-item">
                  <span className="insight-dot" />
                  <div>
                    <p style={{ fontWeight: 600, color: "var(--tx)" }}>
                      {item.category}: {inr(item.amount)}
                      {item.cutPercent > 0 && (
                        <> · cutting {item.cutPercent}% saves about {inr(item.possibleSaving)}</>
                      )}
                    </p>
                    <p>{item.reason}</p>
                    <p>{item.action}</p>
                  </div>
                </div>
              ))}
              {([["Going well", result.report.positives], ["Keep an eye on", result.report.watch]] as const).map(
                ([title, items]) => items.length > 0 && (
                  <div key={title}>
                    <p style={{ fontSize: 12, fontWeight: 600, color: "var(--tx2)" }}>{title}</p>
                    {items.map((line, index) => (
                      <p key={index} style={{ fontSize: 13, color: "var(--tx2)" }}>{line}</p>
                    ))}
                  </div>
                ),
              )}
              <p style={muted}>AI suggestions can be inaccurate. Review them against your records before acting.</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
