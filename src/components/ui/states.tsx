import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Empty and error states.
 *
 * Every list in the app renders one of these when it has nothing to show, so
 * a blank screen never appears without an explanation.
 */

/**
 * An empty state.
 *
 * The icon is part of the message, not decoration: it gives the reader
 * something to look at while explaining what is missing and what to do next.
 */
export function EmptyState({
  icon,
  title = "No notes yet",
  message,
  action,
  className,
}: {
  icon?: ReactNode;
  title?: string;
  message?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-bg-subtle px-6 py-14 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-bg-raised text-muted shadow-xs [&_svg]:size-6">
          {icon}
        </div>
      ) : null}

      <p className="font-semibold text-ink">{title}</p>

      {message ? (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
          {message}
        </p>
      ) : null}

      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/**
 * An error state with a retry.
 *
 * The retry button is always offered, because the most common cause is a
 * dropped connection and the second most common is a transient server error.
 */
export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-danger/20 bg-danger-soft px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-bg-raised text-danger shadow-xs [&_svg]:size-6">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        </svg>
      </div>

      <p className="font-semibold text-ink">{title}</p>

      {message ? (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
          {message}
        </p>
      ) : null}

      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-semibold text-bg-raised transition-colors hover:opacity-90"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
