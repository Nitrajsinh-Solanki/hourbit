import type { HTMLAttributes } from "react";

export type AvatarSize = "sm" | "md" | "lg";
const sizes: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-11 w-11 text-base",
};

export function Avatar({
  initials,
  size = "md",
  className = "",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { initials: string; size?: AvatarSize }) {
  return (
    <span
      role="img"
      aria-label={"Avatar: " + initials}
      className={"inline-flex shrink-0 items-center justify-center rounded-full bg-soft font-medium text-soft-foreground " + sizes[size] + " " + className}
      {...props}
    >
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
}
export default Avatar;
