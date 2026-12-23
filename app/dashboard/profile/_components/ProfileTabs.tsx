// app/dashboard/profile/_components/ProfileTabs.tsx
"use client";

import { BarChart3, LockKeyhole, UserRound, Monitor } from "lucide-react";

type Props = {
  activeTab: "basic" | "security" | "insights" | "sessions";
  setActiveTab: (tab: "basic" | "security" | "insights" | "sessions") => void;
};

const TABS = [
  { id: "basic" as const, label: "Basic Info", icon: UserRound },
  { id: "security" as const, label: "Security", icon: LockKeyhole },
  { id: "sessions" as const, label: "Sessions", icon: Monitor },
  { id: "insights" as const, label: "Insights", icon: BarChart3 },
];

export default function ProfileTabs({ activeTab, setActiveTab }: Props) {
  return (
    <div
      className="w-full overflow-x-auto no-scrollbar"
    >
      <div
        className="flex gap-2 p-1.5 rounded-2xl min-w-max"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border-strong)",
        }}
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;

          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-150 cursor-pointer`}
              style={{
                background: active
                  ? "linear-gradient(135deg, color-mix(in srgb, var(--primary) 22%, transparent), color-mix(in srgb, var(--primary) 10%, transparent))"
                  : "transparent",
                color: active ? "var(--foreground)" : "var(--muted)",
                border: active
                  ? "1px solid color-mix(in srgb, var(--primary) 35%, transparent)"
                  : "1px solid transparent",
              }}
            >
              <Icon
                size={16}
                style={{
                  color: active ? "var(--primary)" : "var(--muted)",
                }}
              />
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}