import { NextResponse } from "next/server";
import { createClientServer } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";

/**
 * GET /api/subjects/suggestions?department_id=…&semester=…&q=…
 *
 * Returns the subjects that already exist for a department + semester, so the
 * Add Note form can offer them as suggestions.
 *
 * The form loads these on demand once the admin has picked a department and
 * a semester, instead of pulling the whole `subjects` table on every page
 * load. Only admins may call it — subject names are admin-managed data.
 */
export async function GET(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "Not authorised." },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(request.url);
  const departmentId = searchParams.get("department_id");
  const semester = Number(searchParams.get("semester"));
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();

  if (!departmentId || !Number.isInteger(semester) || semester < 1 || semester > 8) {
    return NextResponse.json(
      { error: "A department and a semester are required." },
      { status: 400 },
    );
  }

  const supabase = await createClientServer();

  let statement = supabase
    .from("subjects")
    .select("id, name, code, semester, department_id")
    .eq("department_id", departmentId)
    .eq("semester", semester)
    .order("name", { ascending: true })
    .limit(50);

  if (query) {
    statement = statement.ilike("name", `%${query}%`);
  }

  const { data, error } = await statement;

  if (error) {
    console.error("[subject suggestions] query failed", error);
    return NextResponse.json(
      { error: "Could not load subjects." },
      { status: 500 },
    );
  }

  return NextResponse.json({ subjects: data ?? [] });
}
