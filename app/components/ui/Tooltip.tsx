"use client";

import { useId, type ReactNode } from "react";

export function Tooltip({ content, children, className = "" }: { content: string; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <span className={"group relative inline-flex " + className} aria-describedby={id}>
      {children}
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-[50] mb-2 w-max max-w-56 -translate-x-1/2 rounded-[6px] bg-foreground px-2 py-1 text-xs text-background opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
        style={{ boxShadow: "var(--shadow-md)" }}
      >
        {content}
      </span>
    </span>
  );
}
export default Tooltip;
