// app/dashboard/profile/_components/ProfileHeader.tsx
"use client";

import {
  BadgeCheck,
  Building2,
  Clock3,
  Mail,
  Shield,
} from "lucide-react";
import type { ProfileUser } from "../page";

export default function ProfileHeader({ user }: { user: ProfileUser }) {
  const initials = (user.fullName || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const role = user.role || "employee";

  return (
    <div
      className="rounded-2xl overflow-hidden w-full"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border-strong)",
      }}
    >
      {/* Top accent strip */}
      <div
        style={{
          height: 4,
          background:
            "linear-gradient(90deg, var(--primary) 0%, var(--success) 100%)",
        }}
      />

      <div className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">

          {/* ── Avatar ── */}
          <div className="relative shrink-0">
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-xl sm:text-2xl font-bold"
              style={{
                background:
                  "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 50%, transparent) 100%)",
                color: "var(--on-primary)",
                border: "2px solid color-mix(in srgb, var(--primary) 30%, transparent)",
                boxShadow: "0 8px 32px color-mix(in srgb, var(--primary) 25%, transparent)",
              }}
            >
              {initials}
            </div>

            {/* Online dot */}
            <span
              className="absolute -bottom-1 -right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2"
              style={{
                background: "var(--success)",
                borderColor: "var(--surface)",
              }}
            />
          </div>

          {/* ── Identity ── */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2
                className="text-lg sm:text-xl font-bold truncate"
                style={{ color: "var(--foreground)" }}
              >
                {user.fullName || "Unnamed User"}
              </h2>

              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  background: "color-mix(in srgb, var(--success) 10%, transparent)",
                  color: "var(--success)",
                  border: "1px solid color-mix(in srgb, var(--success) 22%, transparent)",
                }}
              >
                <BadgeCheck className="w-3 h-3" />
                Active
              </span>
            </div>

            <p
              className="text-sm mb-4 break-all"
              style={{ color: "var(--muted)" }}
            >
              {user.email}
            </p>

            {/* ── Info chips grid ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <InfoChip
                icon={<Mail className="w-3.5 h-3.5" />}
                label="Email"
                value={user.email || "—"}
                color="var(--primary)"
                bg="color-mix(in srgb, var(--primary) 10%, transparent)"
              />
              <InfoChip
                icon={<Building2 className="w-3.5 h-3.5" />}
                label="Company"
                value={user.companyName || "Not set"}
                color="var(--primary)"
                bg="color-mix(in srgb, var(--primary) 10%, transparent)"
              />
              <InfoChip
                icon={<Clock3 className="w-3.5 h-3.5" />}
                label="Daily Target"
                value={`${user.defaultWorkHours ?? 8.5} hrs`}
                color="var(--success)"
                bg="color-mix(in srgb, var(--success) 10%, transparent)"
              />
              <InfoChip
                icon={<Shield className="w-3.5 h-3.5" />}
                label="Role"
                value={role.charAt(0).toUpperCase() + role.slice(1)}
                color="var(--warning-text)"
                bg="color-mix(in srgb, var(--warning-text) 10%, transparent)"
              />
            </div>
          </div>

          {/* ── Status pill (desktop right) ── */}
          <div className="hidden lg:flex flex-col items-end gap-2 shrink-0">
            <div
              className="rounded-xl px-4 py-3 text-right"
              style={{
                background: "var(--soft)",
                border: "1px solid var(--border-strong)",
                minWidth: 160,
              }}
            >
              <p
                className="text-[11px] font-bold uppercase tracking-widest mb-1"
                style={{ color: "var(--muted)" }}
              >
                Status
              </p>

              <p
                className="text-sm font-semibold"
                style={{ color: "var(--success)" }}
              >
                Healthy & Ready
              </p>

              <p
                className="text-xs mt-0.5"
                style={{ color: "var(--muted)" }}
              >
                All systems normal
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function InfoChip({
  icon,
  label,
  value,
  color,
  bg,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  bg: string;
}) {
  return (
    <div
      className="rounded-xl px-3 py-2.5 flex items-center gap-2.5 min-w-0"
      style={{
        background: "var(--soft)",
        border: "1px solid var(--border-strong)",
      }}
    >
      <div
        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: bg, color }}
      >
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--muted)" }}
        >
          {label}
        </p>

        <p
          className="text-xs font-semibold truncate mt-0.5"
          style={{ color: "var(--foreground)" }}
          title={value}
        >
          {value}
        </p>
      </div>
    </div>
  );
}