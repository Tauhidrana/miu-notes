import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Segmented control.
 *
 * Used for the semester selector. The items are links rather than buttons,
 * so the selection is shareable, survives a refresh and works without
 * JavaScript.
 *
 * On a phone the control scrolls horizontally rather than wrapping, which
 * keeps the row a single line and leaves the thumb one movement away.
 */
export function SegmentedControl({
  items,
  className,
}: {
  items: { label: string; href: string; value?: string | number }[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "-mx-4 flex gap-1.5 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0",
        className,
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
              "inline-flex h-10 shrink-0 items-center justify-center rounded-lg px-3.5 text-sm font-semibold transition-all duration-[var(--duration-fast)]",
              isActive
                ? "bg-ink text-bg-raised shadow-sm"
                : "border border-line bg-bg-raised text-muted hover:border-line-strong hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
