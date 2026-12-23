"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "danger-soft" | "success-soft" | "link";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconOnly?: boolean;
  fullWidth?: boolean;
}

const variants: Record<ButtonVariant, string> = {
  primary: "border-primary bg-primary text-on-primary hover:border-primary-hover hover:bg-primary-hover",
  secondary: "border-primary bg-soft text-soft-foreground hover:bg-soft",
  outline: "border-border-strong bg-surface text-foreground hover:border-primary hover:bg-soft",
  ghost: "border-transparent bg-transparent text-foreground hover:bg-soft",
  danger: "border-danger bg-danger text-on-danger hover:border-danger-hover hover:bg-danger-hover",
  "danger-soft": "border-danger bg-danger-soft text-danger-text hover:bg-danger-soft",
  "success-soft": "border-success bg-success-soft text-success hover:bg-success-soft",
  link: "h-auto border-0 bg-transparent p-0 text-primary underline-offset-4 hover:underline",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-[30px] px-3 text-[13px]",
  md: "h-[38px] px-4 text-sm",
  lg: "h-[46px] px-[22px] text-[15px]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    iconOnly = false,
    fullWidth = false,
    disabled,
    className = "",
    children,
    ...props
  },
  ref,
) {
  const iconSize = size === "sm" ? 14 : 16;
  return (
    <button
      ref={ref}
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-transparent font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:border-dashed disabled:border-border-strong disabled:bg-soft disabled:text-muted",
        sizes[size],
        variants[variant],
        iconOnly ? "aspect-square !px-0" : "",
        fullWidth ? "w-full" : "",
        className,
      ].filter(Boolean).join(" ")}
    >
      {loading ? <LoaderCircle size={iconSize} className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});

export default Button;
