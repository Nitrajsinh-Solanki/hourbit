"use client";

import { forwardRef, useId, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from "react";

const controlClass = "h-[38px] w-full rounded-[10px] border-[1.5px] border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";

interface LabeledProps { label: string; error?: string; className?: string; }

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & LabeledProps>(
  function Input({ label, error, className = "", id, ...props }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    return (
      <div className="grid gap-1.5">
        <label htmlFor={inputId} className="text-[13px] font-medium text-foreground">{label}</label>
        <input ref={ref} id={inputId} aria-invalid={!!error} aria-describedby={errorId} className={`${controlClass} ${error ? "border-danger" : ""} ${className}`} {...props} />
        {error ? <p id={errorId} className="text-xs text-danger-text">{error}</p> : null}
      </div>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & LabeledProps>(
  function Textarea({ label, error, className = "", id, ...props }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    return (
      <div className="grid gap-1.5">
        <label htmlFor={inputId} className="text-[13px] font-medium text-foreground">{label}</label>
        <textarea ref={ref} id={inputId} aria-invalid={!!error} aria-describedby={errorId} className={`${controlClass} h-auto min-h-24 py-2.5${error ? " border-danger" : ""} ${className}`} {...props} />
        {error ? <p id={errorId} className="text-xs text-danger-text">{error}</p> : null}
      </div>
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & LabeledProps>(
  function Select({ label, error, className = "", id, children, ...props }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    return (
      <div className="grid gap-1.5">
        <label htmlFor={inputId} className="text-[13px] font-medium text-foreground">{label}</label>
        <select ref={ref} id={inputId} aria-invalid={!!error} aria-describedby={errorId} className={`${controlClass} ${error ? "border-danger" : ""} ${className}`} {...props}>{children}</select>
        {error ? <p id={errorId} className="text-xs text-danger-text">{error}</p> : null}
      </div>
    );
  },
);

export default Input;
