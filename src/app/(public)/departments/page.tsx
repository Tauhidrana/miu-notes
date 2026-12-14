import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { DepartmentCard } from "@/components/department-card";
import { PageHeader } from "@/components/ui/surface";
import { getDepartments, getNoteCountsByDepartment } from "@/lib/data";

export const metadata: Metadata = {
  title: "All Departments",
  description:
    "Browse every department of the MIU Notes platform — 12 diploma departments plus shared Non-Departmental subjects.",
  alternates: { canonical: "/departments" },
};

/**
 * The department directory renders on demand so the per-department note
 * counts stay accurate. The data reads themselves are cached.
 */
export const instant = false;

/** Full directory of all departments with their published note counts. */
export default async function DepartmentsPage() {
  await connection();

  const [departments, counts] = await Promise.all([
    getDepartments(),
    getNoteCountsByDepartment(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/*
        The heading is the largest painted element on the page, so it is the
        one that defines the LCP. It is rendered as real text rather than an
        image, which keeps it crisp and lets it paint as soon as the HTML
        arrives.
      */}
      <PageHeader
        title="All Departments"
        subtitle="Every department has subjects and notes organised semester by semester."
      />

      {/*
        The track is named explicitly at every breakpoint. A grid with only
        a `lg:` track has no track on a phone, and the implicit track is
        sized to its content — which is what makes a page scroll sideways.
      */}
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3">
        {departments.map((department) => (
          <DepartmentCard
            key={department.id}
            department={department}
            count={counts[department.id] ?? 0}
            headingLevel={2}
          />
        ))}
      </div>

      <p className="mt-10 text-center text-sm text-muted">
        Looking for common subjects?{" "}
        <Link
          href="/departments/non-departmental"
          className="font-semibold text-accent transition-colors hover:text-accent-hover"
        >
          Visit Non-Departmental
        </Link>
      </p>
    </div>
  );
}
