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
