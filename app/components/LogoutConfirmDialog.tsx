"use client";

import { useEffect, useRef } from "react";
import { LoaderCircle, LogOut, X } from "lucide-react";

type LogoutConfirmDialogProps = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
  error?: string | null;
};

export default function LogoutConfirmDialog({
  open,
  onCancel,
  onConfirm,
  isLoading = false,
  error = null,
}: LogoutConfirmDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  const isLoadingRef = useRef(isLoading);

  useEffect(() => {
    onCancelRef.current = onCancel;
    isLoadingRef.current = isLoading;
  }, [onCancel, isLoading]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!isLoadingRef.current) onCancelRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = document.getElementById("hour-bit-logout-dialog");
      const focusable = dialog?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{
        background: "rgba(5, 7, 14, 0.76)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isLoading) onCancel();
      }}
    >
      <section
        id="hour-bit-logout-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="hour-bit-logout-title"
        aria-describedby="hour-bit-logout-description"
        className="relative w-full max-w-md overflow-hidden rounded-[26px] p-6 shadow-2xl sm:p-7"
        style={{
          background: "var(--surface, #181b24)",
          border: "1px solid var(--border2, rgba(255,255,255,0.13))",
          color: "var(--text, #f0f2f8)",
          boxShadow: "0 28px 90px rgba(0,0,0,0.48)",
        }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          aria-label="Close logout confirmation"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            color: "var(--text3, #7a8499)",
            background: "var(--surface2, #1e2130)",
            borderColor: "var(--border, rgba(255,255,255,0.07))",
          }}
        >
          <X size={17} />
        </button>

        <div
          className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{
            color: "var(--danger, #f87171)",
            background: "rgba(248,113,113,0.12)",
            border: "1px solid rgba(248,113,113,0.2)",
          }}
        >
          <LogOut size={21} />
        </div>

        <h2
          id="hour-bit-logout-title"
          className="pr-8 text-xl font-bold tracking-tight sm:text-2xl"
          style={{ color: "var(--text, #f0f2f8)" }}
        >
          Log out of Hour Bit?
        </h2>
        <p
          id="hour-bit-logout-description"
          className="mt-2 text-sm leading-6"
          style={{ color: "var(--text3, #7a8499)" }}
        >
          Are you sure you want to end your session? You can sign in again at any time.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl px-3 py-2.5 text-sm"
            style={{
              color: "var(--danger, #f87171)",
              background: "rgba(248,113,113,0.09)",
              border: "1px solid rgba(248,113,113,0.18)",
            }}
          >
            {error}
          </p>
        )}

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              color: "var(--text2, #c2c8d8)",
              background: "var(--surface2, #1e2130)",
              borderColor: "var(--border2, rgba(255,255,255,0.13))",
            }}
          >
            Stay signed in
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
            style={{
              background: "var(--danger, #f87171)",
              boxShadow: "0 8px 24px rgba(248,113,113,0.2)",
            }}
          >
            {isLoading ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                Logging out…
              </>
            ) : (
              <>
                <LogOut size={16} />
                Yes, log out
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
