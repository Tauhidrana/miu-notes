"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * The shared input, textarea and select styles.
 *
 * The font size is never below 16px: iOS Safari zooms the page when a focused
 * field is smaller, which breaks the layout on the very phones this site
 * targets.
 */

const fieldVariants = cva(
  [
    "w-full rounded-xl border border-line bg-bg-raised text-[16px] text-ink",
    "placeholder:text-subtle",
    "transition-[border-color,box-shadow,background-color] duration-[var(--duration-fast)]",
    "hover:border-line-strong",
    "focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/12",
    "disabled:cursor-not-allowed disabled:bg-bg-inset disabled:text-subtle",
    "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15",
    "sm:text-sm",
  ],
  {
    variants: {
      size: {
        md: "h-11 px-3.5",
        lg: "h-12 px-4",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export type FieldVariants = VariantProps<typeof fieldVariants>;

export { fieldVariants };

/**
 * A labelled text input.
 *
 * The label is always rendered — never replaced by a placeholder — so the
 * field has a programmatic name and stays usable on a phone where the
 * placeholder has already scrolled away.
 */
export function Input({
  className,
  size,
  label,
  hint,
  error,
  id,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> &
  FieldVariants & {
    label?: string;
    hint?: string;
    error?: string;
  }) {
  const inputId = id ?? props.name;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-[13px] font-medium text-ink"
        >
          {label}
        </label>
      ) : null}

      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={cn(fieldVariants({ size }), className)}
        {...props}
      />

      {error ? (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-[13px] font-medium text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * A labelled textarea.
 */
export function Textarea({
  className,
  label,
  hint,
  error,
  id,
  rows = 3,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string;
}) {
  const fieldId = id ?? props.name;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={fieldId}
          className="block text-[13px] font-medium text-ink"
        >
          {label}
        </label>
      ) : null}

      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(
          fieldVariants({ size: "md" }),
          "h-auto resize-y py-2.5 leading-relaxed",
          className,
        )}
        {...props}
      />

      {error ? (
        <p
          id={`${fieldId}-error`}
          role="alert"
          className="text-[13px] font-medium text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * A native select styled to match the other fields.
 *
 * A native control is used rather than a custom listbox: it opens the
 * platform picker on a phone, which is far easier to use than a bespoke
 * dropdown, and it is keyboard accessible for free.
 */
export function Select({
  className,
  label,
  hint,
  error,
  id,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: string;
  error?: string;
}) {
  const fieldId = id ?? props.name;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={fieldId}
          className="block text-[13px] font-medium text-ink"
        >
          {label}
        </label>
      ) : null}

      <select
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(
          fieldVariants({ size: "md" }),
          "appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-10",
          className,
        )}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238494a8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        }}
        {...props}
      >
        {children}
      </select>

      {error ? (
        <p
          id={`${fieldId}-error`}
          role="alert"
          className="text-[13px] font-medium text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
