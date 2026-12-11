import Link from "next/link";
import type { Department } from "@/lib/types";
import { formatCount } from "@/lib/constants";

/**
 * Department card shown on the homepage grid.
 * `count` is the number of published notes in that department.
 */
export function DepartmentCard({
  department,
  count,
}: {
  department: Department;
  count: number;
}) {
  return (
    <Link
      href={`/departments/${department.slug}`}
      className="group flex flex-col rounded-[14px] border border-border-soft bg-white p-5 shadow-sm shadow-black/[0.03] transition-all hover:-translate-y-0.5 hover:border-brand-blue/40 hover:shadow-lg hover:shadow-brand-blue/10"
    >
      <span
        aria-hidden="true"
        className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blue-soft text-xl transition-transform group-hover:scale-105"
      >
        {department.icon ?? "📘"}
      </span>

      <h3 className="text-[15px] font-semibold leading-snug text-brand-black">
        {department.name}
      </h3>

      {department.code ? (
        <span className="mt-1.5 inline-flex w-fit rounded-md bg-surface px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted">
          {department.code}
        </span>
      ) : null}

      <div className="mt-4 flex items-center justify-between border-t border-border-soft pt-3">
        <span className="text-xs font-medium text-muted">
          {formatCount(count)} {count === 1 ? "note" : "notes"}
        </span>
        <span
          aria-hidden="true"
          className="text-brand-blue transition-transform group-hover:translate-x-0.5"
        >
          →
        </span>
      </div>
    </Link>
  );
}
