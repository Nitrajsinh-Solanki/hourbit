import type { HTMLAttributes } from "react";

export type ProgressTone = "primary" | "success" | "warning";

const fills: Record<ProgressTone, string> = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning-text",
};

export function Progress({
  value,
  label,
  tone = "primary",
  showValue = true,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  value: number;
  label: string;
  tone?: ProgressTone;
  showValue?: boolean;
}) {
  const safeValue = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className={"grid gap-2 " + className} {...props}>
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="text-muted">{label}</span>
        {showValue ? <span className="font-mono tabular-nums text-foreground">{Math.round(safeValue)}%</span> : null}
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-soft"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(safeValue)}
      >
        <div className={"h-full rounded-full transition-[width] duration-300 ease-out " + fills[tone]} style={{ width: safeValue + "%" }} />
      </div>
    </div>
  );
}
export default Progress;
