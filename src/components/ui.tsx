import type { ReactNode } from "react";

/**
 * Small shared primitives used across the public site and the admin panel.
 * Keeping them in one file avoids scattering one-off Tailwind class strings.
 */

/** Primary call-to-action button. */
export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const variants: Record<string, string> = {
    primary:
      "bg-brand-blue text-white hover:bg-brand-blue-dark shadow-sm shadow-brand-blue/20",
    secondary:
      "border border-border-soft bg-white text-brand-black hover:bg-surface hover:border-brand-blue/40",
    ghost: "text-brand-black/70 hover:bg-surface hover:text-brand-black",
    danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-600/20",
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/** Card surface with the standard MIU radius and soft shadow. */
export function Card({
  children,
  className = "",
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-[14px] border border-border-soft bg-white shadow-sm shadow-black/[0.03] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

/** Section heading used across pages. */
export function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-brand-black sm:text-2xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/** Consistent empty-state block with an optional call to action. */
export function EmptyState({
  title = "No notes yet",
  message,
  action,
}: {
  title?: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-border-soft bg-surface/60 px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl shadow-sm">
        📄
      </div>
      <p className="font-semibold text-brand-black">{title}</p>
      {message ? (
        <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Loading skeleton block used while data is fetched. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}

/** Rounded pill badge. */
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "blue" | "green" | "amber" | "red";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-surface text-muted border-border-soft",
    blue: "bg-brand-blue-soft text-brand-blue border-brand-blue/20",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
