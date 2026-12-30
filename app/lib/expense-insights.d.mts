export interface DigestRow {
  type: string;
  amount: number;
  paymentMethod?: string;
  category?: string | null;
  date: Date | string;
}

export interface ExpenseDigest {
  month: string;
  currency: "INR";
  isCurrentMonth: boolean;
  daysElapsed: number;
  daysInMonth: number;
  expenseCount: number;
  totalSpent: number;
  totalAdded: number;
  cashSpent: number;
  onlineSpent: number;
  previousPeriodSpent: number;
  previousFullMonthSpent: number;
  projectedSpend: number | null;
  categories: { name: string; amount: number; count: number; sharePercent: number; previousAmount: number; change: number }[];
  largestExpenses: { category: string; amount: number; day: number }[];
}

export interface InsightReport {
  summary: string;
  focus: { category: string; amount: number; cutPercent: number; possibleSaving: number; reason: string; action: string }[];
  positives: string[];
  watch: string[];
}

export function previousMonthKey(month: string): string;
export function buildExpenseDigest(input: { month: string; todayKey: string; current: DigestRow[]; previous: DigestRow[] }): ExpenseDigest;
export function buildExpenseDigestSignature(digest: ExpenseDigest): string;
export function buildInsightMessages(digest: ExpenseDigest): { role: "system" | "user"; content: string }[];
export function parseInsightReport(raw: unknown, digest: ExpenseDigest): InsightReport | null;
