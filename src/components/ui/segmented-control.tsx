import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The semester selector.
 *
 * The items are links rather than buttons, so the selection is shareable,
 * survives a refresh and works without JavaScript.
 *
 * On a phone the rail scrolls horizontally instead of wrapping, which keeps
 * it on one line and puts every semester one thumb movement away. The
 * scroll is snapped so a semester always stops flush with the edge.
 *
 * The rail is sticky under the header, so the current semester stays in
 * sight while a long subject list scrolls past.
 */
export function SegmentedControl({
  items,
  className,
  sticky = false,
}: {
  items: { label: string; href: string; value?: string | number }[];
  className?: string;
  /** Pins the rail below the header while the page scrolls. */
  sticky?: boolean;
}) {
  return (
    <div
      className={cn(
        sticky ? "sticky top-[var(--header-height)] z-30 -mx-4 bg-bg/90 px-4 py-2 backdrop-blur-xl sm:-mx-6 sm:px-6" : "",
        className,
      )}
    >
      <div
        role="tablist"
        aria-label="Filter by semester"
        className={cn(
          "no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto",
          sticky
            ? "pb-1"
            : "-mx-4 px-4 sm:mx-0 sm:flex-wrap sm:px-0",
        )}
      >
        {items.map((item) => {
          const isActive = item.value !== undefined;

          return (
            <Link
              key={item.href}
              href={item.href}
              role="tab"
              aria-selected={isActive}
              className={cn(
                "inline-flex h-10 shrink-0 snap-start items-center justify-center rounded-full px-4 text-sm font-semibold transition-all duration-[var(--duration-fast)]",
                isActive
                  ? "bg-accent text-on-accent shadow-brand"
                  : "border border-line bg-bg-raised text-muted hover:border-accent/40 hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
