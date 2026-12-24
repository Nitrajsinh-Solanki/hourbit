"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import Button from "./Button";
import { X } from "lucide-react";

export interface DialogProps {
  open: boolean; title: string; description?: string; children?: ReactNode; footer?: ReactNode;
  icon?: ReactNode; iconVariant?: "neutral" | "danger" | "success"; role?: "dialog" | "alertdialog";
  loading?: boolean; onClose: () => void; className?: string;
}
export function Dialog({
  open, title, description, children, footer, icon, iconVariant = "neutral",
  role = "dialog", loading = false, onClose, className = "",
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId(); const descriptionId = useId();
  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
    return () => { if (element.open) element.close(); };
  }, [open]);
  return (
    <dialog ref={dialogRef} role={role} aria-modal="true" aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={"hb-dialog m-auto w-[calc(100%-2rem)] max-w-[440px] rounded-[14px] border border-border bg-surface p-5 text-foreground " + className}
      onCancel={(event) => { if (loading) { event.preventDefault(); return; } onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget && !loading) onClose(); }}>
      <div className="hb-dialog-header flex items-start gap-3">
        {icon ? <div className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-full " + (iconVariant === "danger" ? "bg-danger-soft text-danger-text" : iconVariant === "success" ? "bg-success-soft text-success" : "bg-soft text-soft-foreground")}>{icon}</div> : null}
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="break-words text-base font-medium text-foreground">{title}</h2>
          {description ? <p id={descriptionId} className="mt-1 break-words text-[13px] leading-5 text-muted">{description}</p> : null}
        </div>
        <Button type="button" variant="ghost" size="sm" iconOnly onClick={onClose} disabled={loading} aria-label="Close dialog" className="ml-auto h-9 w-9 shrink-0 rounded-[10px] text-muted">
          <X size={16} aria-hidden="true" />
        </Button>
      </div>
      {children ? <div className="hb-dialog-body mt-4 min-h-0 min-w-0 flex-1">{children}</div> : null}
      {footer ? <div className="hb-dialog-footer mt-5 flex flex-wrap justify-end gap-2">{footer}</div> : null}
    </dialog>
  );
}
export interface ConfirmDialogProps {
  open: boolean; title: string; description?: string; confirmLabel?: string; cancelLabel?: string;
  onConfirm: () => void; onClose: () => void; loading?: boolean;
}
export function ConfirmDialog({
  open, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel",
  onConfirm, onClose, loading = false,
}: ConfirmDialogProps) {
  return <Dialog open={open} title={title} description={description} loading={loading} onClose={onClose}
    footer={<><Button variant="outline" onClick={onClose} disabled={loading}>{cancelLabel}</Button><Button onClick={onConfirm} loading={loading}>{confirmLabel}</Button></>} />;
}
export function DestructiveDialog(props: ConfirmDialogProps & { keepLabel?: string }) {
  const { keepLabel = "Keep it", confirmLabel = "Delete", ...rest } = props;
  return <Dialog open={rest.open} title={rest.title} description={rest.description} loading={rest.loading}
    onClose={rest.onClose} icon={<span aria-hidden="true">!</span>} iconVariant="danger" role="alertdialog"
    footer={<><Button variant="outline" onClick={rest.onClose} disabled={rest.loading}>{keepLabel}</Button><Button variant="danger" onClick={rest.onConfirm} loading={rest.loading}>{confirmLabel}</Button></>} />;
}
export function FormDialog(props: DialogProps) { return <Dialog {...props} />; }
export function SuccessDialog({
  open, title, description, onClose, confirmLabel = "Continue",
}: { open: boolean; title: string; description?: string; onClose: () => void; confirmLabel?: string; }) {
  return <Dialog open={open} title={title} description={description} onClose={onClose} iconVariant="success"
    className="text-center [&>div:first-child]:justify-center [&>div:first-child>div:last-child]:text-center"
    footer={<Button onClick={onClose}>{confirmLabel}</Button>} />;
}
