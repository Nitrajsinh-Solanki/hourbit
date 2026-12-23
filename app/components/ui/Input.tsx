"use client";

import { forwardRef, useId, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from "react";

interface LabeledProps { label: string; error?: string; helperText?: string; className?: string; }
const controlClass = "min-h-[38px] w-full rounded-[10px] border-[1.5px] border-border-strong bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted transition-[border-color,box-shadow] duration-[120ms] focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:border-border disabled:bg-soft disabled:text-muted";
function Hint({ id, error, helperText }: { id: string; error?: string; helperText?: string }) {
  if (error) return <p id={id} className="text-[13px] leading-5 text-danger-text" role="alert">{error}</p>;
  if (helperText) return <p id={id} className="text-[13px] leading-5 text-muted">{helperText}</p>;
  return null;
}
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & LabeledProps>(
  function Input({ label, error, helperText, className = "", id, required, ...props }, ref) {
    const generatedId = useId(); const inputId = id ?? generatedId;
    const hintId = error || helperText ? inputId + "-hint" : undefined;
    return <div className="grid gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">{label} {required ? <span className="font-normal text-muted">(required)</span> : null}</label>
      <input ref={ref} id={inputId} required={required} aria-invalid={!!error} aria-describedby={hintId} className={controlClass + " " + (error ? "border-danger " : "") + className} {...props} />
      {hintId ? <Hint id={hintId} error={error} helperText={helperText} /> : null}
    </div>;
  },
);
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & LabeledProps>(
  function Textarea({ label, error, helperText, className = "", id, required, ...props }, ref) {
    const generatedId = useId(); const inputId = id ?? generatedId;
    const hintId = error || helperText ? inputId + "-hint" : undefined;
    return <div className="grid gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">{label} {required ? <span className="font-normal text-muted">(required)</span> : null}</label>
      <textarea ref={ref} id={inputId} required={required} aria-invalid={!!error} aria-describedby={hintId} className={controlClass + " min-h-24 py-2.5 " + (error ? "border-danger " : "") + className} {...props} />
      {hintId ? <Hint id={hintId} error={error} helperText={helperText} /> : null}
    </div>;
  },
);
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & LabeledProps>(
  function Select({ label, error, helperText, className = "", id, children, required, ...props }, ref) {
    const generatedId = useId(); const inputId = id ?? generatedId;
    const hintId = error || helperText ? inputId + "-hint" : undefined;
    return <div className="grid gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">{label} {required ? <span className="font-normal text-muted">(required)</span> : null}</label>
      <select ref={ref} id={inputId} required={required} aria-invalid={!!error} aria-describedby={hintId} className={controlClass + " " + (error ? "border-danger " : "") + className} {...props}>{children}</select>
      {hintId ? <Hint id={hintId} error={error} helperText={helperText} /> : null}
    </div>;
  },
);
export default Input;
