import type { Metadata } from "next";
import { createClientServer } from "@/lib/supabase/server";
import { SubjectManager } from "@/components/admin/subject-manager";
import type { Department } from "@/lib/types";

export const metadata: Metadata = {
  title: "Manage Subjects",
};

/**
 * The admin panel is session-scoped: it reads the signed-in user cookie,
 * so it is rendered on demand rather than prerendered.
 */
export const instant = false;

/** Subject management screen: add, edit and delete subjects. */
export default async function AdminSubjectsPage() {
  const supabase = await createClientServer();

  const [{ data: departments }, { data: subjects }, { data: notes }] =
    await Promise.all([
    supabase
      .from("departments")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("subjects")
      .select("*")
      .order("department_id", { ascending: true })
      .order("semester", { ascending: true })
      .order("name", { ascending: true }),
    supabase.from("notes").select("subject_id"),
  ]);

  // Notes per subject, so the delete dialog can explain what blocks a
  // deletion instead of silently failing.
  const noteCounts: Record<string, number> = {};
  for (const note of notes ?? []) {
    const subjectId = (note as { subject_id: string }).subject_id;
    if (!subjectId) continue;
    noteCounts[subjectId] = (noteCounts[subjectId] ?? 0) + 1;
  }

  return (
    <SubjectManager
      departments={(departments ?? []) as Department[]}
      subjects={subjects ?? []}
      noteCounts={noteCounts}
    />
  );
}
