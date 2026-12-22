"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const DEFAULT_TAB = "/dashboard/today";
const NAV_TAB_HREFS = new Set([
  "/dashboard/today",
  "/dashboard/date-wise",
  "/dashboard/holiday",
  "/dashboard/analysis",
  "/dashboard/todo",
  "/dashboard/diary",
  "/dashboard/typing",
  "/dashboard/expenses",
  "/dashboard/ai",
  "/dashboard/profile",
]);

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    let destination = DEFAULT_TAB;

    try {
      const stored = localStorage.getItem("hb-sidebar-nav-order-v1");
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const firstValidTab = parsed.find(
            (href): href is string => typeof href === "string" && NAV_TAB_HREFS.has(href),
          );
          if (firstValidTab) destination = firstValidTab;
        }
      }
    } catch {
      // Fall back to Today's Track if browser storage is unavailable or invalid.
    }

    router.replace(destination);
  }, [router]);

  return null;
}
