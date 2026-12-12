import type { Metadata } from "next";
import { createClientServer } from "@/lib/supabase/server";
import { DepartmentManager } from "@/components/admin/department-manager";
import type { Department } from "@/lib/types";

export const metadata: Metadata = {
  title: "Manage Departments",
};

/**
 * The admin panel is session-scoped: it reads the signed-in user cookie,
 * so it is rendered on demand rather than prerendered.
 */
export const instant = false;

/**
 * Department management screen.
 * Shows every department with its subject and note counts.
 */
export default async function AdminDepartmentsPage() {
  const supabase = await createClientServer();

  const { data: departments } = await supabase
    .from("departments")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  const { data: subjects } = await supabase
    .from("subjects")
    .select("id, department_id");

  // Count in the database instead of downloading every note row.
  const { data: noteCounts } = await supabase.rpc("department_note_counts");

  const subjectCount = new Map<string, number>();
  (subjects ?? []).forEach((subject) => {
    subjectCount.set(
      subject.department_id,
      (subjectCount.get(subject.department_id) ?? 0) + 1,
    );
  });

  const noteCount = new Map<string, number>();
  (noteCounts ?? []).forEach(
    (row: { department_id: string; note_count: number }) => {
      noteCount.set(row.department_id, Number(row.note_count ?? 0));
    },
  );

  const rows = (departments ?? []).map((department) => ({
    ...(department as Department),
    subjectCount: subjectCount.get(department.id) ?? 0,
    noteCount: noteCount.get(department.id) ?? 0,
  }));

  return <DepartmentManager departments={rows} />;
}
