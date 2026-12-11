import type { Metadata } from "next";
import { createClientServer } from "@/lib/supabase/server";
import { NotesTable } from "@/components/admin/notes-table";
import { NOTE_SELECT_INNER } from "@/lib/data";
import { normalizeNotes } from "@/lib/types";
import type { Department } from "@/lib/types";

export const metadata: Metadata = {
  title: "Manage Notes",
};

/**
 * The admin panel is session-scoped: it reads the signed-in user cookie,
 * so it is rendered on demand rather than prerendered.
 */
export const instant = false;

type PageProps = {
  searchParams: Promise<{
    q?: string;
    department?: string;
    semester?: string;
    status?: string;
    page?: string;
  }>;
};

const PAGE_SIZE = 15;

/** Notes list with search, filters and pagination. */
export default async function AdminNotesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClientServer();

  const query = (params.q ?? "").trim();
  const departmentFilter = params.department ?? "";
  const semesterFilter = params.semester ?? "";
  const statusFilter = params.status ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  // Fetch the departments for the filter dropdown. Only the columns the
  // dropdown needs are selected — the whole row is never used.
  //
  // Subjects are deliberately NOT loaded here. The listing table does not
  // render a subject filter (it filters by department, semester and status),
  // so loading every subject on every page load was pure overhead that grew
  // with the size of the catalogue.
  const { data: departments } = await supabase
    .from("departments")
    .select("id, name, icon")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  // Build the filter query server-side so pagination stays correct.
  //
  // `notes` has no `department_id` / `semester` column of its own, so the
  // department and semester filters go through the embedded `subjects`
  // relation. The `!inner` hint makes PostgREST drop notes whose subject
  // does not match.
  let queryBuilder = supabase
    .from("notes")
    .select(NOTE_SELECT_INNER, { count: "exact" })
    .order("created_at", { ascending: false });

  if (departmentFilter) {
    queryBuilder = queryBuilder.eq("subject.department_id", departmentFilter);
  }
  if (semesterFilter) {
    queryBuilder = queryBuilder.eq("subject.semester", Number(semesterFilter));
  }
  if (statusFilter === "published") {
    queryBuilder = queryBuilder.eq("is_published", true);
  } else if (statusFilter === "draft") {
    queryBuilder = queryBuilder.eq("is_published", false);
  }
  if (query) {
    queryBuilder = queryBuilder.ilike("title", `%${query}%`);
  }

  const offset = (page - 1) * PAGE_SIZE;
  const { data: notes, count } = await queryBuilder.range(
    offset,
    offset + PAGE_SIZE - 1,
  );

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <NotesTable
      notes={normalizeNotes((notes ?? []) as never[])}
      departments={(departments ?? []) as Department[]}
      total={total}
      page={page}
      totalPages={totalPages}
      filters={{
        q: query,
        department: departmentFilter,
        semester: semesterFilter,
        status: statusFilter,
      }}
    />
  );
}
