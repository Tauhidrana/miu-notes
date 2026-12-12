import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Pagination.
 *
 * The links are real anchors so the page number can be shared, bookmarked and
 * crawled. The current page is marked with `aria-current`, and a disabled
 * arrow is rendered as a non-interactive element rather than a dead link.
 */
export function Pagination({
  page,
  totalPages,
  buildHref,
  className,
}: {
  page: number;
  totalPages: number;
  /** Builds the href for a page number. */
  buildHref: (page: number) => string;
  className?: string;
}) {
  if (totalPages <= 1) return null;

  // A short window around the current page, with the first and last page
  // always reachable.
  const pages: (number | "gap")[] = [];
  const window = 1;

  for (let index = 1; index <= totalPages; index += 1) {
    const isEdge = index === 1 || index === totalPages;
    const isNear = Math.abs(index - page) <= window;

    if (isEdge || isNear) {
      pages.push(index);
      continue;
    }

    if (pages[pages.length - 1] !== "gap") pages.push("gap");
  }

  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-between gap-3 pt-1", className)}
    >
      <p className="tabular text-xs text-muted">
        Page {page} of {totalPages}
      </p>

      <div className="flex items-center gap-1">
        {hasPrevious ? (
          <Link
            href={buildHref(page - 1)}
            rel="prev"
            aria-label="Previous page"
            className="inline-flex size-10 items-center justify-center rounded-lg border border-line bg-bg-raised text-ink transition-colors hover:border-accent/40 hover:text-accent"
          >
            <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </Link>
        ) : (
          <span
            aria-hidden="true"
            className="inline-flex size-10 items-center justify-center rounded-lg border border-line text-subtle opacity-50"
          >
            <ChevronLeft className="size-4" strokeWidth={1.75} />
          </span>
        )}

        <ol className="hidden items-center gap-1 sm:flex">
          {pages.map((entry, index) =>
            entry === "gap" ? (
              <li
                key={`gap-${index}`}
                aria-hidden="true"
                className="px-1 text-xs text-subtle"
              >
                …
              </li>
            ) : (
              <li key={entry}>
                <Link
                  href={buildHref(entry)}
                  aria-current={entry === page ? "page" : undefined}
                  aria-label={`Page ${entry}`}
                  className={cn(
                    "tabular inline-flex size-10 items-center justify-center rounded-lg text-sm font-semibold transition-colors",
                    entry === page
                      ? "bg-ink text-bg-raised"
                      : "text-muted hover:bg-bg-inset hover:text-ink",
                  )}
                >
                  {entry}
                </Link>
              </li>
            ),
          )}
        </ol>

        {hasNext ? (
          <Link
            href={buildHref(page + 1)}
            rel="next"
            aria-label="Next page"
            className="inline-flex size-10 items-center justify-center rounded-lg border border-line bg-bg-raised text-ink transition-colors hover:border-accent/40 hover:text-accent"
          >
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </Link>
        ) : (
          <span
            aria-hidden="true"
            className="inline-flex size-10 items-center justify-center rounded-lg border border-line text-subtle opacity-50"
          >
            <ChevronRight className="size-4" strokeWidth={1.75} />
          </span>
        )}
      </div>
    </nav>
  );
}
