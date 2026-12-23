"use client";

export interface SegmentedOption<T extends string> { value: T; label: string; }

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  disabled = false,
  className = "",
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={"inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-[10px] bg-soft p-1 " + className}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={[
              "min-h-[34px] shrink-0 rounded-[8px] border px-3 text-[13px] font-medium transition-colors duration-[120ms]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              selected ? "border-border bg-surface text-foreground shadow-sm" : "border-transparent bg-transparent text-muted hover:text-foreground",
              disabled ? "cursor-not-allowed opacity-60" : "",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
export default SegmentedControl;
