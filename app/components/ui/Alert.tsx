import type { HTMLAttributes, ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

export type AlertVariant = "neutral" | "success" | "warning" | "danger";
const styles: Record<AlertVariant, string> = {
  neutral: "bg-soft text-soft-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning-text",
  danger: "bg-danger-soft text-danger-text",
};
const icons: Record<AlertVariant, ReactNode> = {
  neutral: <Info size={16} aria-hidden="true" />,
  success: <CheckCircle2 size={16} aria-hidden="true" />,
  warning: <TriangleAlert size={16} aria-hidden="true" />,
  danger: <AlertCircle size={16} aria-hidden="true" />,
};

export function Alert({ variant = "neutral", children, className = "", ...props }: HTMLAttributes<HTMLDivElement> & { variant?: AlertVariant; children: ReactNode }) {
  return <div role={variant === "danger" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] ${styles[variant]} ${className}`} {...props}><span className="mt-0.5 shrink-0">{icons[variant]}</span><div>{children}</div></div>;
}

export default Alert;
