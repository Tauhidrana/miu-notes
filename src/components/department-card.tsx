import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Department } from "@/lib/types";
import { formatCount } from "@/lib/constants";
import { getDepartmentIcon } from "@/lib/department-icons";
import { cn } from "@/lib/utils";

/**
 * A department card.
 *
 * The icon comes from the slug-to-icon map rather than the emoji stored in
 * the database, so every device renders the same, properly weighted glyph.
 * It sits in a soft tinted tile, which gives the grid enough colour to be
 * scannable without turning it into a rainbow.
 *
 * The whole card is one link, so the tap target covers the icon, the name
 * and the count rather than just the text.
 */
export function DepartmentCard({
  department,
  count,
  className,
  headingLevel = 3,
}: {
  department: Department;
  count: number;
  className?: string;
  /**
   * The heading level of the department name.
   *
   * The card is used in two places: directly under the page `h1` in the
   * departments directory (level 2), and under a section `h2` on the
   * homepage (level 3). Getting this wrong skips a level and breaks the
   * heading outline that screen-reader users navigate by.
   */
  headingLevel?: 2 | 3;
}) {
  const { icon: Icon, tint, color } = getDepartmentIcon(
    department.slug,
    department.name,
  );

  const Heading = `h${headingLevel}` as "h2" | "h3";

  return (
    <Link
      href={`/departments/${department.slug}`}
      className={cn(
        "group flex h-full flex-col rounded-xl border border-line bg-bg-raised p-4 shadow-xs transition-all duration-[var(--duration-base)] hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md focus-visible:-translate-y-0.5 active:translate-y-0 active:shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        {/*
          The icon tile. The tile is decorative — the department name beside
          it carries the meaning — so it is hidden from assistive
          technology to keep the card's label short.
        */}
        <span
          aria-hidden="true"
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-[var(--duration-base)] group-hover:scale-105",
            tint,
            color,
          )}
        >
          <Icon className="size-[22px]" strokeWidth={1.75} />
        </span>

        {department.code ? (
          <span className="rounded-md bg-bg-inset px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-muted">
            {department.code}
          </span>
        ) : null}
      </div>

      <Heading className="mt-3 text-[14px] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
        {department.name}
      </Heading>

      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="tabular text-[12px] font-medium text-muted">
          {formatCount(count)} {count === 1 ? "note" : "notes"}
        </span>

        <span
          aria-hidden="true"
          className="text-subtle transition-all duration-[var(--duration-base)] group-hover:translate-x-0.5 group-hover:text-accent"
        >
          <ArrowRight className="size-4" strokeWidth={1.75} />
        </span>
      </div>
    </Link>
  );
}
