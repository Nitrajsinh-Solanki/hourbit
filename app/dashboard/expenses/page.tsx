"use client";
// app/dashboard/expenses/page.tsx

import { useState, useEffect, useCallback, useRef } from "react";
import { Dialog, DestructiveDialog } from "@/app/components/ui/Dialog";
import AiInsightsCard, { type InsightResult } from "./_components/AiInsightsCard";
import { addDaysToDateKey, formatDateKey, getDateKeyInTimeZone, getMonthKeyInTimeZone } from "@/app/lib/date-utils.mjs";
import {
  Wallet,
  PlusCircle,
  MinusCircle,
  TrendingUp,
  Banknote,
  CreditCard,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeftRight,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  Loader2,
  Lightbulb,
  Tag,
  Pencil,
  Trash2,
  CheckSquare,
  Square,
  AlertTriangle,
  ShieldAlert,
  CalendarDays,
  RotateCcw,
  TrendingDown,
  Activity,
  DollarSign,
  Layers,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface WalletData {
  cashBalance: number;
  onlineBalance: number;
  totalBalance: number;
}

interface Transaction {
  _id: string;
  type: "add_money" | "expense" | "transfer";
  amount: number;
  paymentMethod: "cash" | "online";
  toPaymentMethod?: "cash" | "online";
  category?: string;
  note?: string;
  date: string;
  createdAt: string;
}

interface AnalysisData {
  summary: {
    totalSpent: number;
    totalAdded: number;
    biggestCategory: string;
    cashSpent: number;
    onlineSpent: number;
    averageDailySpend: number;
    expenseCount: number;
  };
  categoryBreakdown: { category: string; amount: number }[];
  paymentMethodBreakdown: { method: string; amount: number }[];
  monthlyTrend: { month: string; amount: number }[];
  insights: string[];
  insightsSignature: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);

const fmtDec = (n: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);

const todayStr = () => getDateKeyInTimeZone();

const monthStr = (d = new Date()) => getMonthKeyInTimeZone(d);

const minDateStr = () => addDaysToDateKey(todayStr(), -90);

const formatDisplayDate = (dateString: string) =>
  formatDateKey(dateString.slice(0, 10), { day: "2-digit", month: "short", year: "numeric" });

const CAT_COLORS = ["var(--primary)"];

// ─── Global CSS ───────────────────────────────────────────────────────────────
//
// The expense tracker keeps local shorthand names for its bespoke layout.
// Each shorthand maps directly to a shared Indigo Focus semantic token, so
// the same light/dark source values drive this screen and every other tool.

const GLOBAL_CSS = `
  /* Map expense-specific shorthand names directly to Indigo Focus tokens. */
  .exp-root {
    --sf:      var(--surface);
    --sf2:     var(--soft);
    --sf3:     var(--soft);      /* closest equivalent */
    --b1:      var(--border);
    --b2:      var(--border-strong);
    --tx:      var(--foreground);
    --tx2:     var(--foreground);
    --tx3:     var(--muted);
    --tx4:     var(--muted);
    --ac:      var(--primary);
    --ac-d:    var(--soft-foreground);
    --red:     var(--danger-text);
    --blue:    var(--primary);
    --radius:    12px;
    --radius-sm: 8px;
    --shadow:    0 1px 3px color-mix(in srgb, var(--overlay) 14%, transparent), 0 1px 2px color-mix(in srgb, var(--overlay) 10%, transparent);
    --shadow-lg: 0 10px 40px color-mix(in srgb, var(--overlay) 22%, transparent);
  }

  .exp-root * { box-sizing: border-box; margin: 0; padding: 0; }
  .exp-root {
    font-family: var(--font-manrope), system-ui, sans-serif;
    background: var(--background);
    color: var(--tx);
    min-height: 100vh;
    transition: background 0.2s, color 0.2s;
  }
  .exp-page { width: 100%; min-width: 0; max-width: 1080px; margin: 0 auto; padding: 24px 0 48px; }

  /* Animations */
  @keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes shimmer { from { background-position: -200% 0; } to { background-position: 200% 0; } }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
  .fade-in { animation: fadeUp 0.28s cubic-bezier(.2,.8,.4,1) both; }
  .spin { animation: spin 0.8s linear infinite; }

  /* Skeleton */
  .skeleton {
    background: linear-gradient(90deg, var(--sf2) 25%, var(--sf3) 50%, var(--sf2) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.4s infinite;
    border-radius: var(--radius-sm);
  }

  /* Surface */
  .surface {
    min-width: 0;
    background: var(--sf);
    border: 1px solid var(--b1);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
  }

  /* Tabs */
  .tab-nav {
    display: flex;
    gap: 2px;
    background: var(--sf);
    border: 1px solid var(--b1);
    border-radius: var(--radius);
    padding: 4px;
    width: fit-content;
  }
  .tab-btn {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 8px 18px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    border: none;
    background: transparent;
    color: var(--tx3);
    transition: all 0.15s;
    white-space: nowrap;
  }
  .tab-btn:hover { color: var(--tx2); background: var(--sf2); }
  .tab-btn.active { background: var(--ac); color: var(--on-primary); }

  /* Inputs */
  .inp {
    width: 100%;
    background: var(--sf2);
    border: 1.5px solid var(--b1);
    border-radius: var(--radius-sm);
    padding: 10px 13px;
    font-size: 14px;
    color: var(--tx);
    outline: none;
    transition: border-color 0.15s, box-shadow 0.15s;
    font-family: inherit;
  }
  .inp:focus { border-color: var(--ac); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 12%, transparent); }
  .inp::placeholder { color: var(--tx4); }
  select.inp { appearance: none; cursor: pointer; }

  /* Toggle pills */
  .toggle-group { display: flex; gap: 6px; }
  .toggle-pill {
    flex: 1;
    padding: 10px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    text-align: center;
    border: 1.5px solid var(--b1);
    background: transparent;
    color: var(--tx3);
    transition: all 0.15s;
    font-family: inherit;
  }
  .toggle-pill:hover { border-color: var(--ac); color: var(--tx); }
  .toggle-pill.active { background: var(--ac); border-color: var(--ac); color: var(--on-primary); }

  /* Buttons */
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 10px 18px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    border: none;
    transition: all 0.15s;
    font-family: inherit;
    white-space: nowrap;
  }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-primary { background: var(--ac); color: var(--on-primary); }
  .btn-primary:hover:not(:disabled) { background: var(--ac-d); }
  .btn-ghost { background: transparent; color: var(--tx2); border: 1.5px solid var(--b1); }
  .btn-ghost:hover:not(:disabled) { border-color: var(--b2); color: var(--tx); }
  .btn-danger { background: color-mix(in srgb, var(--danger-text) 8%, transparent); color: var(--red); border: 1.5px solid color-mix(in srgb, var(--danger-text) 20%, transparent); }
  .btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--danger-text) 15%, transparent); }
  .btn-green { background: color-mix(in srgb, var(--success) 8%, transparent); color: var(--success); border: 1.5px solid color-mix(in srgb, var(--success) 20%, transparent); }
  .btn-green:hover:not(:disabled) { background: color-mix(in srgb, var(--success) 14%, transparent); }
  .btn-sm { padding: 6px 12px; font-size: 12px; }
  .btn-icon { padding: 7px; width: 30px; height: 30px; justify-content: center; border: 1.5px solid var(--b1); background: transparent; color: var(--tx3); border-radius: var(--radius-sm); }
  .btn-icon:hover { color: var(--tx); border-color: var(--b2); }
  .btn-icon-danger { border-color: color-mix(in srgb, var(--danger-text) 20%, transparent); color: var(--red); }
  .btn-icon-danger:hover { border-color: color-mix(in srgb, var(--danger-text) 40%, transparent); background: color-mix(in srgb, var(--danger-text) 8%, transparent); }

  /* Modal */
  .modal-backdrop {
    position: fixed; inset: 0; z-index: 200;
    background: color-mix(in srgb, var(--overlay) 65%, transparent);
    backdrop-filter: blur(8px);
    display: flex; align-items: center; justify-content: center;
    padding: 16px;
    animation: fadeUp 0.15s ease both;
  }
  .modal-box {
    background: var(--sf);
    border: 1px solid var(--b1);
    border-radius: 18px;
    padding: 26px;
    width: 100%;
    max-width: 440px;
    max-height: 90dvh;
    overflow-y: auto;
    box-shadow: var(--shadow-lg);
    animation: fadeUp 0.2s cubic-bezier(.2,.8,.4,1) both;
    position: relative;
  }
  .modal-title {
    font-size: 15px;
    font-weight: 600;
    color: var(--tx);
    margin-bottom: 22px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  /* Form fields */
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field-label { font-size: 12px; font-weight: 500; color: var(--tx3); letter-spacing: 0.03em; }
  .field-hint { font-size: 11px; color: var(--tx4); margin-top: 3px; }

  /* Error */
  .err-box {
    background: color-mix(in srgb, var(--danger-text) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--danger-text) 20%, transparent);
    border-radius: var(--radius-sm);
    padding: 10px 13px;
    font-size: 13px;
    color: var(--red);
  }

  /* Transaction table */
  .txn-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .txn-table th {
    padding: 10px 12px;
    text-align: left;
    font-weight: 500;
    color: var(--tx4);
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    border-bottom: 1px solid var(--b1);
    white-space: nowrap;
  }
  .txn-row { transition: background 0.1s; }
  .txn-row:hover td { background: var(--sf2); }
  .txn-row td {
    padding: 10px 12px;
    border-bottom: 1px solid var(--b1);
    vertical-align: middle;
    background: var(--sf);
    transition: background 0.1s;
  }
  .txn-row.selected td { background: color-mix(in srgb, var(--primary) 5%, transparent); }
  .txn-row:last-child td { border-bottom: none; }

  /* Tags / badges */
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 5px;
    font-size: 11px;
    font-weight: 500;
  }
  .badge-expense { background: color-mix(in srgb, var(--danger-text) 10%, transparent); color: var(--red); }
  .badge-income { background: color-mix(in srgb, var(--success) 10%, transparent); color: var(--success); }
  .badge-method { background: var(--sf3); color: var(--tx3); border: 1px solid var(--b1); }

  /* Wallet cards */
  .wallet-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 640px) {
    .wallet-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 18px !important;
    }
    .wallet-card {
      min-width: 0;
      padding: 13px 14px;
      gap: 8px;
      border-radius: 13px;
    }
    .wallet-card-total { grid-column: 1 / -1; }
    .wallet-card-label { font-size: 12px !important; line-height: 1.25; }
    .wallet-card-icon { width: 27px !important; height: 27px !important; }
    .wallet-card-icon svg { width: 13px; height: 13px; }
    .wallet-card-value { font-size: clamp(17px, 5vw, 21px) !important; line-height: 1.2; overflow-wrap: anywhere; }
    .wallet-card-sub { font-size: 10px !important; line-height: 1.35; margin-top: 2px !important; }
    .wallet-card:not(.wallet-card-total) {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas: "label icon" "value value" "sub sub";
      align-content: start;
      gap: 7px 4px;
    }
    .wallet-card:not(.wallet-card-total) > div:first-child { display: contents !important; }
    .wallet-card:not(.wallet-card-total) .wallet-card-label { grid-area: label; align-self: center; }
    .wallet-card:not(.wallet-card-total) .wallet-card-icon { grid-area: icon; }
    .wallet-card:not(.wallet-card-total) .wallet-card-details { display: contents; }
    .wallet-card:not(.wallet-card-total) .wallet-card-value { grid-area: value; }
    .wallet-card:not(.wallet-card-total) .wallet-card-sub { grid-area: sub; }
    .wallet-card-total .wallet-card-value { font-size: 25px !important; }
  }
  @media (max-width: 360px) {
    .wallet-grid { gap: 8px; }
    .wallet-card { padding: 12px 11px; }
    .wallet-card-label { font-size: 11px !important; }
  }

  /* Progress bar */
  .progress-bar {
    height: 6px;
    background: var(--sf3);
    border-radius: 3px;
    overflow: hidden;
  }
  .progress-fill {
    height: 100%;
    border-radius: 3px;
    transition: width 0.8s cubic-bezier(.4,0,.2,1);
  }

  /* Filter row */
  .filter-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; min-width: 0; }
  .filter-select {
    background: var(--sf);
    border: 1.5px solid var(--b1);
    color: var(--tx);
    border-radius: var(--radius-sm);
    padding: 8px 11px;
    font-size: 13px;
    outline: none;
    font-family: inherit;
    transition: border-color 0.15s;
    cursor: pointer;
  }
  .filter-select:focus { border-color: var(--ac); }

  /* Batch bar */
  .batch-bar {
    display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    padding: 10px 16px;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--primary) 6%, transparent);
    border: 1.5px solid color-mix(in srgb, var(--primary) 20%, transparent);
    animation: fadeUp 0.2s ease both;
  }

  /* Rate limit */
  .rl-banner {
    display: flex; align-items: center; gap: 8px;
    padding: 10px 14px;
    border-radius: var(--radius-sm);
    background: color-mix(in srgb, var(--warning-text) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--warning-text) 20%, transparent);
    color: var(--warning-text);
    font-size: 12px;
  }

  /* Danger box */
  .danger-box {
    background: color-mix(in srgb, var(--danger-text) 6%, transparent);
    border: 1px solid color-mix(in srgb, var(--danger-text) 16%, transparent);
    border-radius: var(--radius-sm);
    padding: 14px;
    display: flex; gap: 10px; align-items: flex-start;
  }

  /* Mobile txn cards */
  .txn-mobile { display: none; flex-direction: column; gap: 8px; }
  @media (max-width: 820px) {
    .txn-table-wrap { display: none; }
    .txn-mobile { display: flex; }
  }

  /* Mobile txn card */
  .txn-card {
    background: var(--sf);
    border: 1px solid var(--b1);
    border-radius: var(--radius);
    padding: 13px 14px;
    transition: background 0.1s;
  }
  .txn-card.selected { background: color-mix(in srgb, var(--primary) 5%, transparent); border-color: color-mix(in srgb, var(--primary) 20%, transparent); }

  /* Analysis */
  .analysis-2col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  @media (max-width: 760px) { .analysis-2col { grid-template-columns: minmax(0, 1fr); } }
  .summary-4col { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  @media (max-width: 700px) { .summary-4col { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

  /* Bar chart */
  .bar-chart { display: flex; align-items: flex-end; gap: 8px; height: 130px; min-width: 0; overflow-x: auto; padding: 0 0 8px; }
  .bar-wrap { display: flex; flex-direction: column; align-items: center; gap: 5px; flex: 1 0 44px; min-width: 44px; height: 100%; }
  .bar-col { width: 100%; display: flex; align-items: flex-end; flex: 1; }
  .bar { width: 100%; border-radius: 5px 5px 0 0; transition: height 0.8s cubic-bezier(.4,0,.2,1), opacity 0.2s; cursor: default; }
  .bar:hover { opacity: 0.8; }
  .bar-label { font-size: 10px; color: var(--tx4); text-align: center; white-space: nowrap; }
  .bar-amt { font-size: 9px; color: var(--tx3); text-align: center; white-space: nowrap; }

  /* Insight item */
  .insight-item {
    display: flex; gap: 10px; align-items: flex-start;
    padding: 10px 12px;
    border-radius: var(--radius-sm);
    background: var(--sf2);
    font-size: 13px;
    color: var(--tx2);
    border: 1px solid var(--b1);
  }
  .insight-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ac); flex-shrink: 0; margin-top: 4px; }

  /* Overview list item */
  .txn-list-item {
    display: flex; align-items: center; justify-content: space-between;
    padding: 11px 0;
    border-bottom: 1px solid var(--b1);
    gap: 12px;
    min-width: 0;
  }
  .txn-list-item:last-child { border-bottom: none; }

  /* Scrollbar */
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--b2); border-radius: 4px; }

  /* Header */
  .page-header {
    display: flex; flex-wrap: wrap; align-items: flex-start;
    justify-content: space-between; gap: 14px; margin-bottom: 26px;
  }
  .page-header-actions { display: flex; gap: 10px; flex-wrap: wrap; min-width: 0; }
  .page-title { font-size: 22px; font-weight: 700; color: var(--tx); letter-spacing: -0.3px; }
  .page-sub { font-size: 13px; color: var(--tx4); margin-top: 3px; }

  /* Checkbox */
  .cb { cursor: pointer; display: flex; align-items: center; user-select: none; }

  /* Pagination */
  .pagination { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 16px; }
  .page-btn {
    width: 32px; height: 32px; border-radius: var(--radius-sm);
    display: flex; align-items: center; justify-content: center;
    background: var(--sf); border: 1.5px solid var(--b1);
    cursor: pointer; color: var(--tx2);
    transition: all 0.15s;
  }
  .page-btn:hover:not(:disabled) { border-color: var(--ac); color: var(--ac); }
  .page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
  .page-info { font-size: 13px; color: var(--tx3); }

  /* Wallet stat card */
  .wallet-card {
    border-radius: var(--radius);
    padding: 18px 20px;
    display: flex; flex-direction: column; gap: 12px;
    background: var(--sf);
    border: 1px solid var(--b1);
    box-shadow: var(--shadow);
    transition: border-color 0.2s;
  }
  .wallet-card:hover { border-color: var(--b2); }
  .wallet-card-total { background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 10%, transparent) 0%, color-mix(in srgb, var(--primary) 3%, transparent) 100%); border-color: color-mix(in srgb, var(--primary) 22%, transparent); }

  /* Loading empty states */
  .empty-state {
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; padding: 60px 20px; gap: 12px;
    color: var(--tx4);
  }
  .empty-state p { font-size: 13px; color: var(--tx3); }

  /* Section header */
  .section-title {
    font-size: 13px; font-weight: 600; color: var(--tx);
    margin-bottom: 14px; display: flex; align-items: center; gap: 8px;
  }

  /* Responsive tabs: keep labels visible and stack them under icons on phones. */
  @media (max-width: 480px) {
    .tab-nav {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      width: 100%;
      gap: 2px;
    }
    .tab-btn {
      width: 100%;
      min-width: 0;
      white-space: normal;
      flex-direction: column;
      justify-content: center;
      gap: 4px;
      padding: 8px 3px;
      font-size: 10px;
    }
    .tab-btn span { display: block; }
  }

  /* Responsive refinements for phones and small tablets. */
  .exp-root, .exp-page { min-width: 0; }
  .filter-select { min-width: 0; max-width: 100%; }
  .filter-row > div:first-child { flex: 1 1 220px; min-width: 0 !important; }
  .filter-row > .filter-select { flex: 1 1 145px; min-width: 0; }
  .txn-list-item > div { flex: 1; min-width: 0; }
  .txn-list-item > div p { overflow-wrap: anywhere; }
  .insight-item { min-width: 0; overflow-wrap: anywhere; }
  .category-add-row { display: flex; flex-wrap: wrap; gap: 10px; }
  .category-add-input { flex: 1 1 180px; min-width: 0; }
  .category-chip { max-width: 100%; min-width: 0; overflow-wrap: anywhere; }

  @media (max-width: 760px) {
    .page-header { align-items: stretch; }
    .page-header-actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      width: 100%;
    }
    .page-header-actions .btn {
      width: 100%;
      min-width: 0;
      justify-content: center;
      padding-left: 8px;
      padding-right: 8px;
    }
    .txn-list-item { align-items: flex-start; }
  }

  @media (max-width: 480px) {
    .exp-page { padding-top: 20px; padding-bottom: 36px; }
    .analysis-2col > .surface { padding: 16px !important; }
    .summary-4col > .surface { padding: 12px !important; }
    .summary-4col > .surface p:last-child {
      font-size: clamp(15px, 4.8vw, 20px) !important;
      overflow-wrap: anywhere;
    }
    .txn-card { padding: 12px; }
    .txn-card > div > div { min-width: 0; }
    .txn-card > div > div > div:last-child { flex-wrap: wrap; }
    .txn-card > div > div > div:last-child > span {
      flex: 1 1 120px;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .surface .section-title { flex-wrap: wrap; }
  }

  @media (max-width: 360px) {
    .page-header-actions { grid-template-columns: minmax(0, 1fr); }
    .summary-4col { grid-template-columns: minmax(0, 1fr); }
  }

  /* Keep expense dialogs usable on phones and short viewports. The page-level
     reset above also targets the shared dialog, so restore its spacing here. */
  .exp-root dialog.exp-modal {
    box-sizing: border-box;
    width: min(calc(100vw - 32px), 440px);
    max-width: 440px;
    max-height: calc(100vh - 32px);
    max-height: calc(100dvh - 32px);
    margin: auto;
    padding: 20px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
  }
  .exp-root dialog.exp-modal > div + div { margin-top: 16px; }
  .exp-root dialog.exp-modal > div:first-child > button { margin-left: auto; }
  .exp-root dialog.exp-modal .field { min-width: 0; }
  .exp-root dialog.exp-modal .inp {
    width: 100%;
    min-width: 0;
    max-width: 100%;
  }
  .exp-root dialog.exp-modal .toggle-group { min-width: 0; }
  .exp-root dialog.exp-modal .toggle-pill {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .exp-root dialog.exp-modal .modal-actions {
    display: grid !important;
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
    gap: 10px;
  }
  .exp-root dialog.exp-modal .modal-actions > .btn {
    width: 100%;
    min-width: 0;
    justify-content: center;
    white-space: normal;
    padding-left: 8px;
    padding-right: 8px;
  }
  @media (max-width: 640px) {
    .exp-root dialog.exp-modal {
      width: 100%;
      max-width: none;
      max-height: calc(100vh - env(safe-area-inset-top, 0px) - 8px);
      max-height: calc(100dvh - env(safe-area-inset-top, 0px) - 8px);
      margin: auto 0 0;
      padding: 18px 16px calc(16px + env(safe-area-inset-bottom, 0px));
      border-radius: 16px 16px 0 0;
    }
    .exp-root dialog.exp-modal .inp { font-size: 16px; }
  }
  /* Compact mobile layout prioritizes the transaction list. */
  @media (max-width: 640px) {
    .exp-page { padding: 12px 0 28px; }
    .page-header { gap: 9px; margin-bottom: 12px; }
    .page-title { font-size: 19px; }
    .page-header-actions { gap: 7px; }
    .page-header-actions .btn { min-height: 38px; padding-top: 8px; padding-bottom: 8px; font-size: 12px; }
    .wallet-grid {
      display: flex; gap: 8px; overflow-x: auto;
      overscroll-behavior-x: contain; padding: 0 0 5px;
      margin-bottom: 10px !important; scrollbar-width: thin;
    }
    .wallet-card, .wallet-card-total, .wallet-card:not(.wallet-card-total) {
      display: flex; flex: 0 0 142px; min-width: 142px;
      grid-column: auto; padding: 10px 11px; gap: 7px;
    }
    .wallet-card > div:first-child,
    .wallet-card:not(.wallet-card-total) > div:first-child { display: flex !important; }
    .wallet-card-details,
    .wallet-card:not(.wallet-card-total) .wallet-card-details { display: block !important; }
    .wallet-card-value, .wallet-card-total .wallet-card-value { font-size: 18px !important; line-height: 1.2; }
    .wallet-card-sub { font-size: 10px !important; }
    .tab-nav { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); width: 100%; }
    .tab-btn { min-width: 0; justify-content: center; padding: 9px 5px; font-size: 11px; }
    .filter-row {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 7px; margin-bottom: 10px;
    }
    .filter-row > div:first-child {
      grid-column: 1 / -1; min-height: 38px; padding: 7px 10px !important;
    }
    .filter-row > .filter-select {
      width: 100%; min-width: 0; height: 38px;
      padding: 7px 8px; font-size: 12px;
    }
    .txn-mobile { gap: 7px; }
    .txn-card { padding: 10px 11px; }
    .pagination { margin-top: 10px; }
  }
  @media (max-width: 360px) {
    .wallet-card, .wallet-card-total, .wallet-card:not(.wallet-card-total) { flex-basis: 130px; min-width: 130px; }
    .page-header-actions .btn { font-size: 11px; gap: 5px; }
  }

  @media (max-width: 360px) {
    .exp-root dialog.exp-modal { padding-left: 12px; padding-right: 12px; }
    .exp-root dialog.exp-modal .toggle-pill { padding: 9px 6px; font-size: 12px; }
  }
`;

// ─── Style Injector ───────────────────────────────────────────────────────────

function Styles() {
  return <style dangerouslySetInnerHTML={{ __html: GLOBAL_CSS }} />;
}

// ─── Shared Field Wrapper ─────────────────────────────────────────────────────

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

// ─── Toggle Pills ─────────────────────────────────────────────────────────────

function TogglePill({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="toggle-group">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`toggle-pill${value === o.value ? " active" : ""}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ─── Modal Wrapper ────────────────────────────────────────────────────────────

function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      className="exp-modal"
    >
      {children}
    </Dialog>
  );
}
// ─── Rate Limit Banner ────────────────────────────────────────────────────────

function RateLimitBanner({
  editsRemaining,
  deletesRemaining,
}: {
  editsRemaining?: number;
  deletesRemaining?: number;
}) {
  const low =
    (editsRemaining !== undefined && editsRemaining <= 5) ||
    (deletesRemaining !== undefined && deletesRemaining <= 5);
  if (!low) return null;
  return (
    <div className="rl-banner">
      <ShieldAlert size={13} />
      <span>
        {editsRemaining !== undefined && editsRemaining <= 5
          ? `${editsRemaining} edits`
          : ""}
        {editsRemaining !== undefined &&
          editsRemaining <= 5 &&
          deletesRemaining !== undefined &&
          deletesRemaining <= 5
          ? " · "
          : ""}
        {deletesRemaining !== undefined && deletesRemaining <= 5
          ? `${deletesRemaining} deletes`
          : ""}
        {" remaining today"}
      </span>
    </div>
  );
}

// ─── Add Money Modal ──────────────────────────────────────────────────────────

function AddMoneyModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (w: WalletData) => void;
}) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayStr);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setAmount("");
    setMethod("cash");
    setNote("");
    setDate(todayStr());
    setError("");
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const submit = async () => {
    setError("");
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return setError("Please enter a valid amount.");
    setLoading(true);
    try {
      const res = await fetch("/api/expenses/add-money", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt, paymentMethod: method, note, date }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed to add money.");
      window.dispatchEvent(new Event("expenses:changed"));
      onSuccess(data.wallet);
      handleClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="💵 Add Money to Wallet">
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Field label="Amount (₹)">
          <input
            className="inp"
            type="number"
            min="1"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
        </Field>

        <Field label="Wallet Type">
          <TogglePill
            options={[
              { value: "cash", label: "💵 Cash" },
              { value: "online", label: "💳 Online" },
            ]}
            value={method}
            onChange={setMethod}
          />
        </Field>

        <Field label="Date" hint="Select any date within the last 90 days">
          <input
            className="inp"
            type="date"
            value={date}
            min={minDateStr()}
            max={todayStr()}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>

        <Field label="Note (optional)">
          <input
            className="inp"
            type="text"
            placeholder="e.g. Salary, Freelance, Gift…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
          />
        </Field>

        {error && <div className="err-box">{error}</div>}

        <div className="modal-actions" style={{ marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={handleClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            style={{ flex: 1, justifyContent: "center" }}
            onClick={submit}
            disabled={loading}
          >
            {loading && <Loader2 size={13} className="spin" />}
            Add Money
          </button>
        </div>
      </div>
    </Modal>
  );
}


// ─── Transfer Between Wallets Modal ───────────────────────────────────────────

function AddTransferModal({
  open,
  onClose,
  onSuccess,
  wallet,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (w: WalletData) => void;
  wallet: WalletData | null;
}) {
  const [amount, setAmount] = useState("");
  const [fromMethod, setFromMethod] = useState("online");
  const [toMethod, setToMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayStr);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setAmount("");
    setFromMethod("online");
    setToMethod("cash");
    setNote("");
    setDate(todayStr());
    setError("");
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const availableBalance = wallet
    ? fromMethod === "cash" ? wallet.cashBalance : wallet.onlineBalance
    : 0;

  const submit = async () => {
    setError("");
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return setError("Please enter a valid amount.");
    if (fromMethod === toMethod) return setError("Choose two different wallets.");
    setLoading(true);
    try {
      const res = await fetch("/api/expenses/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amt,
          fromPaymentMethod: fromMethod,
          toPaymentMethod: toMethod,
          note,
          date,
        }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed to transfer money.");
      window.dispatchEvent(new Event("expenses:changed"));
      onSuccess(data.wallet);
      handleClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const walletOptions = [
    { value: "cash", label: "💵 Cash" },
    { value: "online", label: "💳 Online" },
  ];

  return (
    <Modal open={open} onClose={handleClose} title="↔ Transfer Between Wallets">
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Field label="Amount (₹)">
          <input
            className="inp"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
        </Field>

        <Field label="Transfer from" hint={`Available: ₹${fmt(availableBalance)}`}>
          <TogglePill
            options={walletOptions}
            value={fromMethod}
            onChange={(value) => {
              setFromMethod(value);
              setToMethod(value === "cash" ? "online" : "cash");
            }}
          />
        </Field>

        <div style={{ display: "flex", justifyContent: "center" }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setFromMethod(toMethod);
              setToMethod(fromMethod);
            }}
            aria-label="Swap transfer direction"
            title="Swap transfer direction"
          >
            <ArrowLeftRight size={13} /> Swap direction
          </button>
        </div>

        <Field label="Transfer to">
          <TogglePill
            options={walletOptions}
            value={toMethod}
            onChange={(value) => {
              setToMethod(value);
              setFromMethod(value === "cash" ? "online" : "cash");
            }}
          />
        </Field>

        <Field label="Date" hint="Select any date within the last 90 days">
          <input
            className="inp"
            type="date"
            value={date}
            min={minDateStr()}
            max={todayStr()}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>

        <Field label="Note (optional)">
          <input
            className="inp"
            type="text"
            placeholder="e.g. ATM withdrawal"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
          />
        </Field>

        {error && <div className="err-box">{error}</div>}

        <div className="modal-actions" style={{ marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={handleClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            style={{ flex: 1, justifyContent: "center" }}
            onClick={submit}
            disabled={loading}
          >
            {loading && <Loader2 size={13} className="spin" />}
            Transfer Money
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Add Expense Modal ────────────────────────────────────────────────────────

function AddExpenseModal({
  open,
  onClose,
  onSuccess,
  categories,
  wallet,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (w: WalletData) => void;
  categories: string[];
  wallet: WalletData | null;
}) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayStr);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setAmount("");
    setMethod("cash");
    setCategory("");
    setNote("");
    setDate(todayStr());
    setError("");
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const availBal = wallet
    ? method === "cash"
      ? wallet.cashBalance
      : wallet.onlineBalance
    : 0;

  const submit = async () => {
    setError("");
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return setError("Please enter a valid amount.");
    if (!category) return setError("Please select a category.");
    setLoading(true);
    try {
      const res = await fetch("/api/expenses/add-expense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amt,
          paymentMethod: method,
          category,
          note,
          date,
        }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed to add expense.");
      window.dispatchEvent(new Event("expenses:changed"));
      onSuccess(data.wallet);
      handleClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="➖ Add Expense">
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Field label="Amount (₹)">
          <input
            className="inp"
            type="number"
            min="1"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
        </Field>

        <Field
          label="Payment Method"
          hint={
            wallet
              ? `Available: ₹${fmt(availBal)} (${method})`
              : undefined
          }
        >
          <TogglePill
            options={[
              { value: "cash", label: "💵 Cash" },
              { value: "online", label: "💳 Online" },
            ]}
            value={method}
            onChange={setMethod}
          />
        </Field>

        <Field label="Category">
          <select
            className="inp"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={categories.length === 0}
          >
            <option value="">{categories.length > 0 ? "Select a category…" : "Add a category first"}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Date" hint="Select any date within the last 90 days">
          <input
            className="inp"
            type="date"
            value={date}
            min={minDateStr()}
            max={todayStr()}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>

        <Field label="Note (optional)">
          <input
            className="inp"
            type="text"
            placeholder="e.g. Lunch, Uber, Netflix…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
          />
        </Field>

        {error && <div className="err-box">{error}</div>}

        <div className="modal-actions" style={{ marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={handleClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            style={{ flex: 1, justifyContent: "center" }}
            onClick={submit}
            disabled={loading}
          >
            {loading && <Loader2 size={13} className="spin" />}
            Add Expense
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

function EditModal({
  txn,
  onClose,
  onSuccess,
  categories,
  wallet,
}: {
  txn: Transaction | null;
  onClose: () => void;
  onSuccess: (updated: Transaction, newWallet: WalletData) => void;
  categories: string[];
  wallet: WalletData | null;
}) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayStr());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (txn) {
      setAmount(String(txn.amount));
      setMethod(txn.paymentMethod);
      setCategory(txn.category || "");
      setNote(txn.note || "");
      setDate(getDateKeyInTimeZone(new Date(txn.date)));
      setError("");
    }
  }, [txn]);

  const submit = async () => {
    setError("");
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return setError("Please enter a valid amount.");
    if (txn?.type === "expense" && !category)
      return setError("Category is required.");
    setLoading(true);
    try {
      const res = await fetch(`/api/expenses/transactions/${txn!._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amt,
          paymentMethod: method,
          category: category || undefined,
          note,
          date,
        }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed to update.");
      onSuccess(data.transaction, data.wallet);
      onClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={!!txn}
      onClose={onClose}
      title={`✏️ Edit ${txn?.type === "expense" ? "Expense" : "Money Added"}`}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Field label="Amount (₹)">
          <input
            className="inp"
            type="number"
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>

        <Field label="Payment Method">
          <TogglePill
            options={[
              { value: "cash", label: "💵 Cash" },
              { value: "online", label: "💳 Online" },
            ]}
            value={method}
            onChange={setMethod}
          />
        </Field>

        {txn?.type === "expense" && (
          <Field label="Category">
            <select
              className="inp"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            disabled={categories.length === 0}
            >
              <option value="">{categories.length > 0 ? "Select a category…" : "Add a category first"}</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        )}

        <Field label="Date">
          <input
            className="inp"
            type="date"
            value={date}
            min={minDateStr()}
            max={todayStr()}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>

        <Field label="Note (optional)">
          <input
            className="inp"
            type="text"
            placeholder="Add a note…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
          />
        </Field>

        {error && <div className="err-box">{error}</div>}

        <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            style={{ flex: 1, justifyContent: "center" }}
            onClick={submit}
            disabled={loading}
          >
            {loading && <Loader2 size={13} className="spin" />}
            Save Changes
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

function DeleteModal({
  txn,
  onClose,
  onSuccess,
}: {
  txn: Transaction | null;
  onClose: () => void;
  onSuccess: (id: string, newWallet: WalletData) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/expenses/transactions/${txn!._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed to delete.");
      onSuccess(txn!._id, data.wallet);
      onClose();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={!!txn} onClose={onClose} title="Delete Transaction">
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="danger-box">
          <AlertTriangle
            size={16}
            color="var(--red)"
            style={{ flexShrink: 0, marginTop: 1 }}
          />
          <div>
            <p style={{ fontSize: 13, color: "var(--tx)", fontWeight: 500 }}>
              This will permanently delete the transaction and reverse its wallet
              effect.
            </p>
            {txn && (
              <p style={{ fontSize: 12, color: "var(--tx3)", marginTop: 6 }}>
                {txn.type === "transfer"
                  ? `₹${fmt(txn.amount)} · ${txn.paymentMethod} → ${txn.toPaymentMethod}`
                  : txn.type === "expense" ? `−₹${fmt(txn.amount)}` : `+₹${fmt(txn.amount)}`}{" "}
                · {txn.type === "transfer" ? "Wallet Transfer" : txn.category || "Money Added"} ·{" "}
                {formatDisplayDate(txn.date)}
              </p>
            )}
          </div>
        </div>

        {error && <div className="err-box">{error}</div>}

        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-danger"
            style={{ flex: 1, justifyContent: "center" }}
            onClick={confirm}
            disabled={loading}
          >
            {loading && <Loader2 size={13} className="spin" />}
            Delete Transaction
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Batch Delete Modal ───────────────────────────────────────────────────────

function BatchDeleteModal({
  ids,
  onClose,
  onSuccess,
}: {
  ids: string[];
  onClose: () => void;
  onSuccess: (deletedIds: string[], newWallet: WalletData) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/expenses/transactions/batch-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed.");
      onSuccess(ids, data.wallet);
      onClose();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={ids.length > 0}
      onClose={onClose}
      title={`Delete ${ids.length} Transaction${ids.length !== 1 ? "s" : ""}`}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="danger-box">
          <AlertTriangle
            size={16}
            color="var(--red)"
            style={{ flexShrink: 0, marginTop: 1 }}
          />
          <p style={{ fontSize: 13, color: "var(--tx)" }}>
            You're about to permanently delete{" "}
            <strong>{ids.length} transaction{ids.length !== 1 ? "s" : ""}</strong>. This will
            reverse all wallet effects and cannot be undone.
          </p>
        </div>

        {error && <div className="err-box">{error}</div>}

        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-danger"
            style={{ flex: 1, justifyContent: "center" }}
            onClick={confirm}
            disabled={loading}
          >
            {loading && <Loader2 size={13} className="spin" />}
            Delete {ids.length} item{ids.length !== 1 ? "s" : ""}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Wallet Cards ─────────────────────────────────────────────────────────────

function WalletCards({ wallet, loading }: { wallet: WalletData | null; loading: boolean }) {
  if (loading) {
    return (
      <div className="wallet-grid" style={{ marginBottom: 22 }}>
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton" style={{ height: 88 }} />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: "Online Balance",
      value: wallet?.onlineBalance ?? 0,
      sub: "UPI · Card · Net Banking",
      icon: CreditCard,
      color: "var(--blue)",
      accent: false,
    },
    {
      label: "Cash Balance",
      value: wallet?.cashBalance ?? 0,
      sub: "Physical money",
      icon: Banknote,
      color: "var(--success)",
      accent: false,
    },
    {
      label: "Total Balance",
      value: wallet?.totalBalance ?? 0,
      sub: "Cash + Online",
      icon: Wallet,
      color: "var(--ac)",
      accent: true,
    },
  ];

  return (
    <div className="wallet-grid" style={{ marginBottom: 22 }}>
      {cards.map(({ label, value, sub, icon: Icon, color, accent }) => (
        <div key={label} className={`wallet-card${accent ? " wallet-card-total" : ""}`}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span className="wallet-card-label" style={{ fontSize: 12, color: "var(--tx3)" }}>{label}</span>
            <span
              className="wallet-card-icon"
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: `${color}18`,
                color,
                flexShrink: 0,
              }}
            >
              <Icon size={14} />
            </span>
          </div>
          <div className="wallet-card-details">
            <p className="wallet-card-value" style={{ fontSize: 22, fontWeight: 700, color: "var(--tx)", letterSpacing: "-0.5px" }}>
              ₹{fmt(value)}
            </p>
            <p className="wallet-card-sub" style={{ fontSize: 11, color: "var(--tx4)", marginTop: 3 }}>{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Transactions Tab ─────────────────────────────────────────────────────────

function TransactionsTab({
  categories,
  wallet,
  onWalletUpdate,
}: {
  categories: string[];
  wallet: WalletData | null;
  onWalletUpdate: (w: WalletData) => void;
}) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterMethod, setFilterMethod] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editTxn, setEditTxn] = useState<Transaction | null>(null);
  const [deleteTxn, setDeleteTxn] = useState<Transaction | null>(null);
  const [batchDeleteIds, setBatchDeleteIds] = useState<string[]>([]);
  const [rlStatus, setRlStatus] = useState<{ editsRemaining?: number; deletesRemaining?: number }>({});

  const fetchTxns = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams();
    p.set("page", String(page));
    p.set("limit", "15");
    if (filterType) p.set("type", filterType);
    if (filterMethod) p.set("paymentMethod", filterMethod);
    if (filterCategory) p.set("category", filterCategory);
    if (filterDate) p.set("date", filterDate);
    if (search) p.set("search", search);
    try {
      const res = await fetch(`/api/expenses/transactions?${p}`);
      const data = await res.json();
      if (data.success) {
        setTransactions(data.transactions);
        setTotalPages(data.pagination.pages || 1);
      }
    } catch {}
    finally { setLoading(false); }
  }, [page, filterType, filterMethod, filterCategory, filterDate, search]);

  useEffect(() => { fetchTxns(); }, [fetchTxns]);
  useEffect(() => {
    const refreshTransactions = () => { void fetchTxns(); };
    window.addEventListener("expenses:changed", refreshTransactions);
    return () => window.removeEventListener("expenses:changed", refreshTransactions);
  }, [fetchTxns]);
  useEffect(() => { setSelected(new Set()); }, [filterType, filterMethod, filterCategory, filterDate, search, page]);

  const toggleSelect = (id: string) => {
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const toggleAll = () => {
    setSelected((s) => s.size === transactions.length ? new Set() : new Set(transactions.map((t) => t._id)));
  };

  const handleEditSuccess = (updated: Transaction, newWallet: WalletData) => {
    setTransactions((ts) => ts.map((t) => (t._id === updated._id ? updated : t)));
    onWalletUpdate(newWallet);
    setRlStatus((s) => ({ ...s, editsRemaining: Math.max(0, (s.editsRemaining ?? 20) - 1) }));
  };

  const handleDeleteSuccess = (id: string, newWallet: WalletData) => {
    setTransactions((ts) => ts.filter((t) => t._id !== id));
    setSelected((s) => { const n = new Set(s); n.delete(id); return n; });
    onWalletUpdate(newWallet);
    setRlStatus((s) => ({ ...s, deletesRemaining: Math.max(0, (s.deletesRemaining ?? 20) - 1) }));
  };

  const handleBatchDeleteSuccess = (deletedIds: string[], newWallet: WalletData) => {
    setTransactions((ts) => ts.filter((t) => !deletedIds.includes(t._id)));
    setSelected(new Set());
    onWalletUpdate(newWallet);
    setRlStatus((s) => ({ ...s, deletesRemaining: Math.max(0, (s.deletesRemaining ?? 20) - deletedIds.length) }));
  };

  const isAllSelected = transactions.length > 0 && selected.size === transactions.length;

  const renderDesktopRow = (txn: Transaction) => {
    const isExp = txn.type === "expense";
    const isTransfer = txn.type === "transfer";
    const isSel = selected.has(txn._id);
    return (
      <tr key={txn._id} className={`txn-row${isSel ? " selected" : ""}`}>
        <td style={{ width: 42 }}>
          <div className="cb" onClick={() => toggleSelect(txn._id)}>
            {isSel ? <CheckSquare size={14} color="var(--ac)" /> : <Square size={14} color="var(--tx4)" />}
          </div>
        </td>
        <td style={{ color: "var(--tx3)", fontSize: 12, whiteSpace: "nowrap" }}>{formatDisplayDate(txn.date)}</td>
        <td>
          <span className={`badge ${isTransfer ? "badge-method" : isExp ? "badge-expense" : "badge-income"}`}>
            {isTransfer ? <ArrowLeftRight size={10} /> : isExp ? <ArrowDownRight size={10} /> : <ArrowUpRight size={10} />}
            {isTransfer ? "Transfer" : isExp ? "Expense" : "Added"}
          </span>
        </td>
        <td style={{ color: "var(--tx)", fontSize: 13 }}>
          {isTransfer ? "Wallet Transfer" : txn.category || <span style={{ color: "var(--tx4)" }}>—</span>}
        </td>
        <td>
          <span className="badge badge-method">
            {isTransfer ? <ArrowLeftRight size={10} /> : txn.paymentMethod === "cash" ? <Banknote size={10} /> : <CreditCard size={10} />}
            {isTransfer
              ? `${txn.paymentMethod === "cash" ? "Cash" : "Online"} → ${txn.toPaymentMethod === "cash" ? "Cash" : "Online"}`
              : txn.paymentMethod === "cash" ? "Cash" : "Online"}
          </span>
        </td>
        <td style={{ color: "var(--tx4)", fontSize: 12, maxWidth: 140 }}>
          <span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {txn.note || <span style={{ color: "var(--tx4)" }}>—</span>}
          </span>
        </td>
        <td style={{ fontWeight: 600, whiteSpace: "nowrap", color: isTransfer ? "var(--tx2)" : isExp ? "var(--red)" : "var(--success)", fontSize: 13 }}>
          {isTransfer ? "" : isExp ? "−" : "+"}₹{fmt(txn.amount)}
        </td>
        <td>
          <div style={{ display: "flex", gap: 5 }}>
            {!isTransfer && <button className="btn btn-icon" title="Edit" onClick={() => setEditTxn(txn)}><Pencil size={11} /></button>}
            <button className="btn btn-icon btn-icon-danger" title="Delete" onClick={() => setDeleteTxn(txn)}><Trash2 size={11} /></button>
          </div>
        </td>
      </tr>
    );
  };

  const renderMobileCard = (txn: Transaction) => {
    const isExp = txn.type === "expense";
    const isTransfer = txn.type === "transfer";
    const isSel = selected.has(txn._id);
    return (
      <div key={txn._id} className={`txn-card${isSel ? " selected" : ""}`}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <div className="cb" onClick={() => toggleSelect(txn._id)} style={{ marginTop: 3 }}>
            {isSel ? <CheckSquare size={14} color="var(--ac)" /> : <Square size={14} color="var(--tx4)" />}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--tx)" }}>{isTransfer ? "Wallet Transfer" : txn.category || "Money Added"}</span>
                <span className={`badge ${isTransfer ? "badge-method" : isExp ? "badge-expense" : "badge-income"}`}>{isTransfer ? "Transfer" : isExp ? "Expense" : "Added"}</span>
                <span className="badge badge-method">{isTransfer ? `${txn.paymentMethod} → ${txn.toPaymentMethod}` : txn.paymentMethod}</span>
              </div>
              <span style={{ fontSize: 14, fontWeight: 700, color: isTransfer ? "var(--tx2)" : isExp ? "var(--red)" : "var(--success)", flexShrink: 0 }}>
                {isTransfer ? "" : isExp ? "−" : "+"}₹{fmt(txn.amount)}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 5 }}>
              <span style={{ fontSize: 11, color: "var(--tx4)" }}>
                {formatDisplayDate(txn.date)}{txn.note ? ` · ${txn.note}` : ""}
              </span>
              <div style={{ display: "flex", gap: 5 }}>
                {!isTransfer && <button className="btn btn-icon" style={{ width: 26, height: 26 }} onClick={() => setEditTxn(txn)}><Pencil size={10} /></button>}
                <button className="btn btn-icon btn-icon-danger" style={{ width: 26, height: 26 }} onClick={() => setDeleteTxn(txn)}><Trash2 size={10} /></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <EditModal txn={editTxn} onClose={() => setEditTxn(null)} onSuccess={handleEditSuccess} categories={categories} wallet={wallet} />
      <DeleteModal txn={deleteTxn} onClose={() => setDeleteTxn(null)} onSuccess={handleDeleteSuccess} />
      <BatchDeleteModal ids={batchDeleteIds} onClose={() => setBatchDeleteIds([])} onSuccess={handleBatchDeleteSuccess} />
      <RateLimitBanner editsRemaining={rlStatus.editsRemaining} deletesRemaining={rlStatus.deletesRemaining} />

      {/* Filters */}
      <div className="filter-row">
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--sf)", border: "1.5px solid var(--b1)", borderRadius: "var(--radius-sm)", padding: "8px 12px", flex: 1, minWidth: 180 }}>
          <Search size={13} color="var(--tx4)" />
          <input
            type="text"
            placeholder="Search by note or category…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ background: "transparent", border: "none", outline: "none", fontSize: 13, color: "var(--tx)", width: "100%", fontFamily: "inherit" }}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--tx4)", display: "flex", padding: 0 }}>
              <X size={12} />
            </button>
          )}
        </div>

        <input className="filter-select" aria-label="Filter by date" type="date" value={filterDate} onChange={(e) => { setFilterDate(e.target.value); setPage(1); }} />

        <select className="filter-select" value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }}>
          <option value="">All types</option>
          <option value="expense">Expense</option>
          <option value="add_money">Money Added</option>
          <option value="transfer">Transfer</option>
        </select>

        <select className="filter-select" value={filterMethod} onChange={(e) => { setFilterMethod(e.target.value); setPage(1); }}>
          <option value="">All methods</option>
          <option value="cash">Cash</option>
          <option value="online">Online</option>
        </select>

        <select className="filter-select" value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {categories.map((c) => (<option key={c} value={c}>{c}</option>))}
        </select>
      </div>

      {/* Batch bar */}
      {selected.size > 0 && (
        <div className="batch-bar">
          <CheckSquare size={13} color="var(--ac)" />
          <span style={{ fontSize: 13, fontWeight: 500, color: "var(--tx)" }}>{selected.size} selected</span>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            <button className="btn btn-danger btn-sm" onClick={() => setBatchDeleteIds(Array.from(selected))}>
              <Trash2 size={12} /> Delete {selected.size}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>
              <X size={12} /> Clear
            </button>
          </div>
        </div>
      )}

      {/* Desktop table */}
      <div className="txn-table-wrap surface" style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 52 }}>
            <Loader2 size={22} color="var(--ac)" className="spin" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <Tag size={26} />
            <p>No transactions found</p>
            
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="txn-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }}>
                    <div className="cb" onClick={toggleAll}>
                      {isAllSelected ? <CheckSquare size={14} color="var(--ac)" /> : <Square size={14} color="var(--tx4)" />}
                    </div>
                  </th>
                  {["Date", "Type", "Category", "Method", "Note", "Amount", ""].map((h) => (<th key={h}>{h}</th>))}
                </tr>
              </thead>
              <tbody>{transactions.map(renderDesktopRow)}</tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mobile cards */}
      <div className="txn-mobile">
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 40 }}>
            <Loader2 size={22} color="var(--ac)" className="spin" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state"><Tag size={24} /><p>No transactions found</p></div>
        ) : (
          <>
            <div className="cb" onClick={toggleAll} style={{ fontSize: 12, color: "var(--tx3)", gap: 6, padding: "4px 0" }}>
              {isAllSelected ? <CheckSquare size={13} color="var(--ac)" /> : <Square size={13} color="var(--tx4)" />}
              Select all
            </div>
            {transactions.map(renderMobileCard)}
          </>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button className="page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}><ChevronLeft size={14} /></button>
          <span className="page-info">Page {page} of {totalPages}</span>
          <button className="page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}><ChevronRight size={14} /></button>
        </div>
      )}
    </div>
  );
}

// ─── Analysis Tab ─────────────────────────────────────────────────────────────

function AnalysisTab({
  aiResults,
  onAiResult,
  onStale,
  refreshVersion,
}: {
  aiResults: Record<string, InsightResult>;
  onAiResult: (month: string, result: InsightResult) => void;
  onStale: () => void;
  refreshVersion: number;
}) {
  const [data, setData] = useState<AnalysisData | null>(null);
  const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null);
  const [month, setMonth] = useState(monthStr());
  const requestKey = month + ":" + refreshVersion;
  const loading = loadedRequestKey !== requestKey;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/expenses/analysis?month=${month}`)
      .then((r) => r.json())
      .then((d) => { if (!cancelled && d.success) setData(d); })
      .catch(() => { if (!cancelled) setData(null); })
      .finally(() => { if (!cancelled) setLoadedRequestKey(requestKey); });
    return () => { cancelled = true; };
  }, [month, refreshVersion, requestKey]);

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 60 }}>
        <Loader2 size={26} color="var(--ac)" className="spin" />
      </div>
    );
  }

  if (!data) return null;

  const { summary, categoryBreakdown, monthlyTrend, insights, paymentMethodBreakdown } = data;
  const maxTrend = Math.max(...monthlyTrend.map((m) => m.amount), 1);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <input className="filter-select" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        {summary.expenseCount > 0 && (
          <span style={{ fontSize: 12, color: "var(--tx4)", background: "var(--sf)", border: "1px solid var(--b1)", padding: "5px 10px", borderRadius: 7 }}>
            {summary.expenseCount} expense{summary.expenseCount !== 1 ? "s" : ""} this month
          </span>
        )}
      </div>

      {/* AI review is opt-in and bound to this exact server-generated data snapshot. */}
      {summary.expenseCount > 0 && (
        <AiInsightsCard
          key={month + ":" + data.insightsSignature}
          month={month}
          signature={data.insightsSignature}
          result={aiResults[month]}
          onResult={onAiResult}
          onStale={onStale}
        />
      )}

      {/* Summary cards */}
      <div className="summary-4col">
        {[
          { label: "Total Spent", value: fmt(summary.totalSpent), color: "var(--red)", icon: TrendingDown },
          { label: "Total Added", value: fmt(summary.totalAdded), color: "var(--success)", icon: TrendingUp },
          { label: "Cash Spent", value: fmt(summary.cashSpent), color: "var(--primary)", icon: Banknote },
          { label: "Online Spent", value: fmt(summary.onlineSpent), color: "var(--muted)", icon: CreditCard },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="surface" style={{ padding: "14px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <p style={{ fontSize: 11, color: "var(--tx4)" }}>{label}</p>
              <span style={{ width: 26, height: 26, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", background: `${color}18`, color }}>
                <Icon size={12} />
              </span>
            </div>
            <p style={{ fontSize: 20, fontWeight: 700, color, letterSpacing: "-0.5px" }}>₹{value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="analysis-2col">
        <div className="surface" style={{ padding: 20 }}>
          <p className="section-title"><Layers size={14} color="var(--ac)" />Spending by Category</p>
          {categoryBreakdown.length === 0 ? (
            <div className="empty-state" style={{ padding: "30px 0" }}><p>No expenses this month</p></div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {categoryBreakdown.slice(0, 7).map(({ category, amount }, i) => {
                const pct = Math.round((amount / summary.totalSpent) * 100);
                const color = CAT_COLORS[i % CAT_COLORS.length];
                return (
                  <div key={category}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5, alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
                        <span style={{ color: "var(--tx2)" }}>{category}</span>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ color: "var(--tx4)", fontSize: 11 }}>{pct}%</span>
                        <span style={{ color: "var(--tx)", fontWeight: 600, fontSize: 12 }}>₹{fmt(amount)}</span>
                      </div>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="surface" style={{ padding: 20 }}>
          <p className="section-title"><BarChart3 size={14} color="var(--ac)" />6-Month Spending Trend</p>
          {monthlyTrend.every((m) => m.amount === 0) ? (
            <div className="empty-state" style={{ padding: "30px 0" }}><p>No data available</p></div>
          ) : (
            <div className="bar-chart">
              {monthlyTrend.map(({ month: m, amount }, i) => {
                const h = maxTrend > 0 ? (amount / maxTrend) * 100 : 0;
                const isCurr = i === monthlyTrend.length - 1;
                const shortMonth = m.split(" ")[0];
                return (
                  <div key={m} className="bar-wrap">
                    <div className="bar-col">
                      <div
                        className="bar"
                        title={`${m}: ₹${fmt(amount)}`}
                        style={{
                          height: `${Math.max(h, amount > 0 ? 5 : 0)}%`,
                          background: isCurr ? "linear-gradient(180deg, var(--ac), var(--ac-d))" : "var(--sf3)",
                          border: isCurr ? "none" : "1px solid var(--b1)",
                        }}
                      />
                    </div>
                    <span className="bar-label" style={{ color: isCurr ? "var(--ac)" : "var(--tx4)" }}>{shortMonth}</span>
                    {amount > 0 && <span className="bar-amt">₹{fmt(amount)}</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cash vs Online */}
      {summary.totalSpent > 0 && (
        <div className="surface" style={{ padding: 20 }}>
          <p className="section-title"><DollarSign size={14} color="var(--ac)" />Cash vs Online Breakdown</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {paymentMethodBreakdown.map(({ method, amount }) => {
              const pct = Math.round((amount / summary.totalSpent) * 100);
              const color = method === "Cash" ? "var(--primary)" : "var(--muted)";
              return (
                <div key={method}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6, alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7, color: "var(--tx2)", fontWeight: 500 }}>
                      {method === "Cash" ? <Banknote size={13} color={color} /> : <CreditCard size={13} color={color} />}
                      {method}
                    </div>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <span style={{ fontSize: 12, color: "var(--tx4)" }}>{pct}%</span>
                      <span style={{ fontWeight: 700, color, fontSize: 14 }}>₹{fmt(amount)}</span>
                    </div>
                  </div>
                  <div className="progress-bar" style={{ height: 8 }}>
                    <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Insights */}
      {insights.length > 0 && (
        <div className="surface" style={{ padding: 20 }}>
          <p className="section-title"><Lightbulb size={14} color="var(--warning-text)" />Smart Insights</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {insights.map((insight, i) => (
              <div key={i} className="insight-item">
                <span className="insight-dot" />
                {insight}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Avg daily */}
      {summary.totalSpent > 0 && (
        <div className="surface" style={{ padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Activity size={14} color="var(--ac)" />
            <span style={{ fontSize: 13, color: "var(--tx2)" }}>Average daily spend this month</span>
          </div>
          <span style={{ fontSize: 18, fontWeight: 700, color: "var(--tx)", letterSpacing: "-0.3px" }}>
            ₹{fmtDec(summary.averageDailySpend)}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Manage Tab (Categories) ──────────────────────────────────────────────────

function ManageTab({
  categories,
  onCategoriesUpdate,
}: {
  categories: string[];
  onCategoriesUpdate: () => void;
}) {
  const [newCat, setNewCat] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [removingCategory, setRemovingCategory] = useState<string | null>(null);
  const [categoryToRemove, setCategoryToRemove] = useState<string | null>(null);
  const [clearHistoryDialogOpen, setClearHistoryDialogOpen] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [requestingClearOtp, setRequestingClearOtp] = useState(false);
  const [verifyingClearOtp, setVerifyingClearOtp] = useState(false);
  const [clearHistoryOtp, setClearHistoryOtp] = useState("");
  const [clearHistoryOtpSent, setClearHistoryOtpSent] = useState(false);
  const [clearHistoryOtpVerified, setClearHistoryOtpVerified] = useState(false);
  const [clearHistoryError, setClearHistoryError] = useState("");
  const [clearHistorySuccess, setClearHistorySuccess] = useState("");

  const removeCategory = async () => {
    if (!categoryToRemove) return;
    const category = categoryToRemove;
    setRemovingCategory(category);
    setError("");
    try {
      const response = await fetch("/api/expenses/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: category }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to remove category.");
      setSuccess('"' + category + '" removed. Historical transactions are unchanged.');
      onCategoriesUpdate();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to remove category.");
    } finally {
      setRemovingCategory(null);
      setCategoryToRemove(null);
    }
  };

  const requestClearHistoryOtp = async () => {
    setRequestingClearOtp(true);
    setClearHistoryError("");
    try {
      const response = await fetch("/api/expenses/transactions/request-clear-otp", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send verification code.");
      setClearHistoryOtpSent(true);
      setClearHistoryOtpVerified(false);
      setClearHistoryOtp("");
    } catch (error) {
      setClearHistoryError(error instanceof Error ? error.message : "Could not send verification code.");
    } finally {
      setRequestingClearOtp(false);
    }
  };

  const verifyClearHistoryOtp = async () => {
    setVerifyingClearOtp(true);
    setClearHistoryError("");
    try {
      const response = await fetch("/api/expenses/transactions/verify-clear-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp: clearHistoryOtp }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not verify code.");
      setClearHistoryOtpVerified(true);
    } catch (error) {
      setClearHistoryError(error instanceof Error ? error.message : "Could not verify code.");
    } finally {
      setVerifyingClearOtp(false);
    }
  };

  const clearExpenseHistory = async () => {
    if (!clearHistoryOtpVerified) return;
    setClearingHistory(true);
    setClearHistoryError("");
    setClearHistorySuccess("");
    try {
      const response = await fetch("/api/expenses/transactions/clear-history", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to clear history.");
      setClearHistorySuccess("Deleted " + data.deletedCount + " transaction(s). Cash and Online balances are now ₹0.");
      setClearHistoryDialogOpen(false);
      setClearHistoryOtp("");
      setClearHistoryOtpSent(false);
      setClearHistoryOtpVerified(false);
      window.dispatchEvent(new Event("expenses:changed"));
      window.dispatchEvent(new Event("expenses:history-cleared"));
    } catch (error) {
      setClearHistoryError(error instanceof Error ? error.message : "Failed to clear history.");
    } finally {
      setClearingHistory(false);
    }
  };

  const addCategory = async () => {
    setError(""); setSuccess("");
    if (!newCat.trim()) return setError("Please enter a category name.");
    setLoading(true);
    try {
      const res = await fetch("/api/expenses/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCat.trim() }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed.");
      setNewCat("");
      setSuccess(`"${data.category}" added successfully.`);
      onCategoriesUpdate();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="surface" style={{ padding: 20 }}>
        <p className="section-title"><Tag size={14} color="var(--ac)" />Add Category</p>
        <div className="category-add-row">
          <input
            className="inp category-add-input"
            type="text"
            placeholder="e.g. Gym, Subscriptions, Investment…"
            value={newCat}
            onChange={(e) => { setNewCat(e.target.value); setError(""); setSuccess(""); }}
            maxLength={50}
            onKeyDown={(e) => e.key === "Enter" && addCategory()}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" onClick={addCategory} disabled={loading} style={{ flexShrink: 0 }}>
            {loading && <Loader2 size={13} className="spin" />}
            Add
          </button>
        </div>
        {error && <div className="err-box" style={{ marginTop: 10 }}>{error}</div>}
        {success && (
          <div style={{ marginTop: 10, padding: "9px 12px", borderRadius: "var(--radius-sm)", background: "color-mix(in srgb, var(--success) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--success) 20%, transparent)", color: "var(--success)", fontSize: 13 }}>
            ✓ {success}
          </div>
        )}
      </div>

      <div className="surface" style={{ padding: 20 }}>
        <p className="section-title"><Layers size={14} color="var(--ac)" />All Categories ({categories.length})</p>
        {categories.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {categories.map((cat, i) => (
              <span key={cat} className="category-chip" style={{ padding: "6px 9px 6px 12px", borderRadius: 7, fontSize: 12, fontWeight: 500, background: "var(--sf2)", border: "1px solid var(--b1)", color: "var(--tx2)", display: "inline-flex", alignItems: "center", gap: 7 }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: CAT_COLORS[i % CAT_COLORS.length], flexShrink: 0 }} />
                {cat}
                <button type="button" aria-label={"Remove " + cat + " category"} title="Remove category" disabled={removingCategory === cat} onClick={() => setCategoryToRemove(cat)} style={{ border: 0, background: "transparent", color: "var(--tx3)", padding: 2, display: "inline-flex", cursor: "pointer", opacity: removingCategory === cat ? 0.5 : 1 }}>
                  {removingCategory === cat ? <Loader2 size={12} className="spin" /> : <X size={12} />}
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p style={{ color: "var(--tx3)", fontSize: 13 }}>
            No categories yet. Add your first category above.
          </p>
        )}
      </div>

      <div className="surface" style={{ padding: 20, border: "1px solid color-mix(in srgb, var(--danger-text) 35%, transparent)" }}>
        <p className="section-title"><ShieldAlert size={14} color="var(--danger-text)" />Danger Zone</p>
        <p style={{ color: "var(--tx3)", fontSize: 13, lineHeight: 1.6, margin: "0 0 12px" }}>
          Permanently remove all of your expense transactions and reset Cash Balance and Online Balance independently to ₹0. This does not affect other account data.
        </p>
        <button type="button" className="btn" onClick={() => setClearHistoryDialogOpen(true)} disabled={clearingHistory} style={{ background: "color-mix(in srgb, var(--danger-text) 10%, transparent)", color: "var(--danger-text)", border: "1px solid color-mix(in srgb, var(--danger-text) 35%, transparent)" }}>
          {clearingHistory ? <Loader2 size={13} className="spin" /> : <Trash2 size={13} />}
          {clearingHistory ? "Clearing…" : "Delete complete expense history"}
        </button>
        {clearHistoryError && <div className="err-box" style={{ marginTop: 10 }}>{clearHistoryError}</div>}
        {clearHistorySuccess && <p role="status" style={{ color: "var(--success)", fontSize: 12, marginTop: 10 }}>{clearHistorySuccess}</p>}
      </div>
    </div>
    <DestructiveDialog
      open={categoryToRemove !== null}
      title="Remove this category?"
      description={categoryToRemove ? `Remove "${categoryToRemove}" from your categories? Existing transactions will keep this category label.` : undefined}
      confirmLabel="Remove category"
      keepLabel="Cancel"
      onClose={() => { if (!removingCategory) setCategoryToRemove(null); }}
      onConfirm={() => void removeCategory()}
      loading={removingCategory !== null}
    />
    <Dialog
      open={clearHistoryDialogOpen}
      title="Delete all expense history?"
      description="This permanently deletes every expense transaction and resets Cash and Online balances to ₹0. Verify your account email first. This cannot be undone."
      onClose={() => {
        if (!clearingHistory && !requestingClearOtp && !verifyingClearOtp) {
          setClearHistoryDialogOpen(false);
          setClearHistoryOtp("");
          setClearHistoryOtpSent(false);
          setClearHistoryOtpVerified(false);
          setClearHistoryError("");
        }
      }}
      loading={clearingHistory || requestingClearOtp || verifyingClearOtp}
      icon={<ShieldAlert size={16} />}
      iconVariant="danger"
      role="alertdialog"
      footer={<>
        <button type="button" className="btn" disabled={clearingHistory || requestingClearOtp || verifyingClearOtp} onClick={() => setClearHistoryDialogOpen(false)}>Cancel</button>
        {!clearHistoryOtpSent ? (
          <button type="button" className="btn" disabled={requestingClearOtp} onClick={() => void requestClearHistoryOtp()}>{requestingClearOtp ? "Sending…" : "Email me a code"}</button>
        ) : !clearHistoryOtpVerified ? (
          <button type="button" className="btn" disabled={verifyingClearOtp || !/^\\d{6}$/.test(clearHistoryOtp)} onClick={() => void verifyClearHistoryOtp()}>{verifyingClearOtp ? "Verifying…" : "Verify code"}</button>
        ) : (
          <button type="button" className="btn" disabled={clearingHistory} onClick={() => void clearExpenseHistory()}>{clearingHistory ? "Deleting…" : "Permanently delete history"}</button>
        )}
      </>}
    >
      {!clearHistoryOtpSent ? (
        <p style={{ color: "var(--tx2)", fontSize: 13 }}>We will send a one-time code to the email address registered to your account.</p>
      ) : (
        <div>
          <label htmlFor="clear-history-otp" style={{ display: "block", fontSize: 13, marginBottom: 8 }}>Enter the 6-digit code sent to your email</label>
          <input id="clear-history-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={clearHistoryOtp} disabled={clearHistoryOtpVerified || verifyingClearOtp} onChange={(event) => setClearHistoryOtp(event.target.value.replace(/\\D/g, "").slice(0, 6))} style={{ width: "100%", padding: "12px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)", color: "var(--tx)", letterSpacing: 4, fontSize: 18 }} />
          {clearHistoryOtpVerified && <p role="status" style={{ color: "var(--success)", fontSize: 13, marginTop: 8 }}>Email verified. Press “Permanently delete history” to continue.</p>}
          {!clearHistoryOtpVerified && <button type="button" className="btn" style={{ marginTop: 10 }} disabled={requestingClearOtp} onClick={() => void requestClearHistoryOtp()}>Resend code</button>}
        </div>
      )}
      {clearHistoryError && <div className="err-box" role="alert" style={{ marginTop: 12 }}>{clearHistoryError}</div>}
    </Dialog>
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ExpensesPage() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"transactions" | "analysis" | "manage">("transactions");
  const [aiResults, setAiResults] = useState<Record<string, InsightResult>>({});
  const [analysisRefreshVersion, setAnalysisRefreshVersion] = useState(0);
  const refreshAnalysis = useCallback(() => {
    setAnalysisRefreshVersion((version) => version + 1);
  }, []);
  const saveAiResult = useCallback((month: string, result: InsightResult) => {
    setAiResults((previous) => ({ ...previous, [month]: result }));
  }, []);
  const [addMoneyOpen, setAddMoneyOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);

  const fetchWallet = useCallback(async () => {
    try {
      const res = await fetch("/api/expenses/wallet");
      const data = await res.json();
      if (data.success) setWallet(data.wallet);
    } catch {}
    finally { setWalletLoading(false); }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/expenses/categories");
      const data = await res.json();
      if (data.success) setCategories(data.categories);
    } catch {}
  }, []);

  useEffect(() => {
    fetchWallet();
    fetchCategories();
  }, [fetchWallet, fetchCategories]);
  useEffect(() => {
    const refreshWallet = () => { void fetchWallet(); };
    window.addEventListener("expenses:history-cleared", refreshWallet);
    return () => window.removeEventListener("expenses:history-cleared", refreshWallet);
  }, [fetchWallet]);

  const TABS = [
    { key: "transactions" as const, label: "Transactions", icon: BarChart3 },
    { key: "analysis" as const, label: "Analysis", icon: TrendingUp },
    { key: "manage" as const, label: "Categories", icon: Tag },
  ];

  return (
    <>
      <Styles />
      <div className="exp-root">
        <AddMoneyModal
          open={addMoneyOpen}
          onClose={() => setAddMoneyOpen(false)}
          onSuccess={(w) => { setWallet(w); setAddMoneyOpen(false); refreshAnalysis(); }}
        />
        <AddTransferModal
          open={transferOpen}
          onClose={() => setTransferOpen(false)}
          onSuccess={(w) => { setWallet(w); setTransferOpen(false); refreshAnalysis(); }}
          wallet={wallet}
        />
        <AddExpenseModal
          open={addExpenseOpen}
          onClose={() => setAddExpenseOpen(false)}
          onSuccess={(w) => { setWallet(w); setAddExpenseOpen(false); refreshAnalysis(); }}
          categories={categories}
          wallet={wallet}
        />

        <div className="exp-page">
          <div className="page-header">
            <div>
              <h1 className="page-title">Expense Tracker</h1>
              
            </div>
            <div className="page-header-actions">
              <button className="btn btn-green" onClick={() => setAddMoneyOpen(true)}>
                <PlusCircle size={14} />
                Add Money
              </button>
              <button className="btn btn-ghost" onClick={() => setTransferOpen(true)}>
                <ArrowLeftRight size={14} />
                Transfer
              </button>
              <button className="btn btn-primary" onClick={() => setAddExpenseOpen(true)}>
                <MinusCircle size={14} />
                Add Expense
              </button>
            </div>
          </div>

          <WalletCards wallet={wallet} loading={walletLoading} />

          <div style={{ marginBottom: 20, overflowX: "auto" }}>
            <div className="tab-nav">
              {TABS.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-label={label}
                  title={label}
                  className={`tab-btn${activeTab === key ? " active" : ""}`}
                  onClick={() => setActiveTab(key)}
                >
                  <Icon size={13} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="fade-in" key={activeTab}>
            {activeTab === "transactions" && <TransactionsTab categories={categories} wallet={wallet} onWalletUpdate={setWallet} />}
            {activeTab === "analysis" && (
              <AnalysisTab
                aiResults={aiResults}
                onAiResult={saveAiResult}
                onStale={refreshAnalysis}
                refreshVersion={analysisRefreshVersion}
              />
            )}
            {activeTab === "manage" && <ManageTab categories={categories} onCategoriesUpdate={fetchCategories} />}
          </div>
        </div>
      </div>
    </>
  );
}