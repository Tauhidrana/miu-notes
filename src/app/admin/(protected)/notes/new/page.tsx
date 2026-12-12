import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClientServer } from "@/lib/supabase/server";
import { AddNoteForm } from "@/components/admin/add-note-form";
import { Card } from "@/components/ui/surface";
import { getDepartmentIcon } from "@/lib/department-icons";
import type { DepartmentOption } from "@/lib/types";

export const metadata: Metadata = {
  title: "Add Note",
};

/**
 * The admin panel is session-scoped: it reads the signed-in user cookie,
 * so it is rendered on demand rather than prerendered.
 */
export const instant = false;

/**
 * Add-note screen.
 * Shows the upload form plus the reference lists needed by the dropdowns.
 */
export default async function AdminNewNotePage() {
  const supabase = await createClientServer();

  // Only the departments are needed to render the page. The subject
  // suggestions in the form are fetched on demand once the admin picks a
  // department and a semester, so the whole `subjects` table is never
  // downloaded just to open this page.
  const { data: departments } = await supabase
    .from("departments")
    .select("id, name, icon, slug, sort_order")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  // Subject counts per department, grouped in the database.
  const { data: counts } = await supabase.rpc("subject_counts_by_department");

  const subjectCounts = Object.fromEntries(
    (counts ?? []).map((row: { department_id: string; subject_count: number }) => [
      row.department_id,
      Number(row.subject_count ?? 0),
    ]),
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/notes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
          Back to notes
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Add Note</h1>
        <p className="mt-1 text-sm text-muted">
          Upload a file and attach it to a department, semester and subject.
        </p>
      </div>

      <AddNoteForm departments={(departments ?? []) as DepartmentOption[]} />

      {/* Reference: how many subjects exist per department.
          Subjects are created by the admin, so this starts at zero and grows
          as real subjects are added. The counts come from a single grouped
          query rather than loading every subject row into memory. */}
      <Card className="p-5">
        <h2 className="mb-3 font-semibold text-ink">Subjects per department</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {departments?.map((department) => {
            const count = subjectCounts[department.id] ?? 0;
            const { icon: Icon, tint, color } = getDepartmentIcon(
              department.slug,
              department.name,
            );

            return (
              <li
                key={department.id}
                className="flex min-w-0 items-center justify-between gap-3"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${tint} ${color}`}
                  >
                    <Icon className="size-4" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 truncate text-ink/80">
                    {department.name}
                  </span>
                </span>
                <span className="tabular shrink-0 text-xs text-muted">
                  {count} subject{count === 1 ? "" : "s"}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
