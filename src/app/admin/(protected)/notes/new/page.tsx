import type { Metadata } from "next";
import Link from "next/link";
import { createClientServer } from "@/lib/supabase/server";
import { AddNoteForm } from "@/components/admin/add-note-form";
import { Card } from "@/components/ui";
import type { Department, Subject } from "@/lib/types";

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

  const [{ data: departments }, { data: subjects }] = await Promise.all([
    supabase
      .from("departments")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("subjects")
      .select("*")
      .order("semester", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/notes"
          className="text-sm font-medium text-muted transition-colors hover:text-brand-blue"
        >
          ← Back to notes
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-brand-black">
          Add Note
        </h1>
        <p className="mt-1 text-sm text-muted">
          Upload a file and attach it to a department, semester and subject.
        </p>
      </div>

      <AddNoteForm
        departments={(departments ?? []) as Department[]}
        subjects={(subjects ?? []) as Subject[]}
      />

      {/* Reference: how many subjects exist per department.
          Subjects are created by the admin, so this starts at zero and grows
          as real subjects are added. */}
      <Card className="p-5">
        <h2 className="mb-3 font-semibold text-brand-black">Reference</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {departments?.map((department) => {
            const count =
              subjects?.filter(
                (subject) => subject.department_id === department.id,
              ).length ?? 0;
            return (
              <li key={department.id} className="flex items-center justify-between gap-3">
                <span className="truncate text-brand-black/80">
                  {department.icon} {department.name}
                </span>
                <span className="shrink-0 text-xs text-muted">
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
