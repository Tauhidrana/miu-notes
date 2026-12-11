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

  const [{ data: departments }, { data: subjects }] = await Promise.all([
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
  ]);

  return (
    <SubjectManager
      departments={(departments ?? []) as Department[]}
      subjects={subjects ?? []}
    />
  );
}
