/**
 * Public data access.
 *
 * Departments are stable reference data, identical for every visitor, so
 * those reads use the `"use cache"` directive and are prerendered with the
 * pages.
 *
 * Subjects and notes are deliberately NOT cached with `"use cache"`. That
 * directive keys the cache on the function arguments, which makes it easy to
 * serve a stale snapshot — a subject or note published after the cache was
 * written would not appear until the entry expired. Subjects are created by
 * admins from the panel and notes are published there, so both change
 * whenever the admin works, and both reads go straight to the database. The
 * queries are small, indexed and served from the same region, and the public
 * pages that use them render on demand.
 */

import { createPublicClient } from "./supabase/public";
import { normalizeNote, normalizeNotes } from "./types";
import type { Department, NoteWithRelations, Subject } from "./types";

/**
 * The relation select used everywhere notes are fetched.
 *
 * `department` is reached through the nested `subjects` -> `departments`
 * path rather than as a sibling embed. PostgREST cannot resolve two embeds
 * of the same `subjects` table with different hints in one select, so the
 * department is embedded inside the subject instead.
 */
export const NOTE_SELECT = `
  id,
  title,
  description,
  subject_id,
  file_path,
  file_name,
  file_size,
  mime_type,
  download_count,
  view_count,
  tags,
  is_published,
  created_at,
  updated_at,
  subject:subjects!notes_subject_id_fkey (
    id,
    name,
    code,
    semester,
    department:departments!subjects_department_id_fkey (
      id, slug, name, code, icon
    )
  )
`;

/**
 * Select used when notes are filtered by department or semester.
 *
 * The `!inner` hint is required to filter on the embedded `subjects` row, but
 * it cannot be combined with the plain embed in `NOTE_SELECT` — PostgREST
 * would register the `subjects` table twice. This variant therefore embeds
 * `subjects` only once, with `!inner`.
 */
export const NOTE_SELECT_INNER = `
  id,
  title,
  description,
  subject_id,
  file_path,
  file_name,
  file_size,
  mime_type,
  download_count,
  view_count,
  tags,
  is_published,
  created_at,
  updated_at,
  subject:subjects!inner!notes_subject_id_fkey (
    id,
    name,
    code,
    semester,
    department:departments!subjects_department_id_fkey (
      id, slug, name, code, icon
    )
  )
`;

/** All departments, ordered for display. */
export async function getDepartments(): Promise<Department[]> {
  "use cache";
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("departments")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Department[];
}

/** A single department by slug, or null when it does not exist. */
export async function getDepartmentBySlug(
  slug: string,
): Promise<Department | null> {
  "use cache";
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("departments")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return (data as Department | null) ?? null;
}

/**
 * Published note counts per department, keyed by department id.
 * Uses the SECURITY DEFINER RPC so anonymous users can read counts.
 */
export async function getNoteCountsByDepartment(): Promise<
  Record<string, number>
> {
  const supabase = await createPublicClient();
  const { data, error } = await supabase.rpc("department_note_counts");

  if (error) return {};
  const counts: Record<string, number> = {};
  (data ?? []).forEach((row: { department_id: string; note_count: number }) => {
    counts[row.department_id] = Number(row.note_count ?? 0);
  });
  return counts;
}

/**
 * Subjects belonging to a department, optionally filtered by semester.
 *
 * Only subjects that have at least one published note are returned. Admins
 * can create subjects ahead of time, but students should never land on a
 * subject page that is empty — the subject appears on the public site once
 * it has real material behind it.
 */
export async function getSubjects(
  departmentId: string,
  semester?: number,
): Promise<Subject[]> {
  const supabase = await createPublicClient();

  // Resolve the subject ids that actually have published notes, then read
  // those subjects. Doing it in two steps keeps the query index-friendly and
  // avoids relying on PostgREST's ability to filter on an embedded relation.
  const { data: noteSubjects, error: noteError } = await supabase
    .from("notes")
    .select("subject_id")
    .eq("is_published", true);

  if (noteError) throw noteError;

  const publishedSubjectIds = [
    ...new Set(
      (noteSubjects ?? [])
        .map((row: { subject_id: string }) => row.subject_id)
        .filter(Boolean),
    ),
  ];

  // Nothing is published yet — no subject has anything to show.
  if (publishedSubjectIds.length === 0) return [];

  let query = supabase
    .from("subjects")
    .select("*")
    .eq("department_id", departmentId)
    .in("id", publishedSubjectIds)
    .order("semester", { ascending: true })
    .order("name", { ascending: true });

  if (typeof semester === "number") {
    query = query.eq("semester", semester);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Subject[];
}

/** A single subject with its department attached. */
export async function getSubjectById(
  subjectId: string,
): Promise<(Subject & { department?: Department | null }) | null> {
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("subjects")
    .select("*, department:departments(*)")
    .eq("id", subjectId)
    .maybeSingle();

  if (error) throw error;
  return (data ?? null) as (Subject & { department?: Department | null }) | null;
}

/** Published notes for a subject. */
export async function getNotesBySubject(
  subjectId: string,
): Promise<NoteWithRelations[]> {
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("notes")
    .select(NOTE_SELECT)
    .eq("subject_id", subjectId)
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return normalizeNotes((data ?? []) as never[]);
}

/** Published notes across a whole department (optionally per semester). */
export async function getNotesByDepartment(
  departmentId: string,
  semester?: number,
): Promise<NoteWithRelations[]> {
  const supabase = await createPublicClient();

  // `notes` has no `department_id` column, so the department filter has to
  // go through the embedded `subjects` relation. The `!inner` hint makes
  // PostgREST filter on the embedded rows and drop non-matching notes.
  let query = supabase
    .from("notes")
    .select(NOTE_SELECT_INNER)
    .eq("subject.department_id", departmentId)
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (typeof semester === "number") {
    query = query.eq("subject.semester", semester);
  }

  const { data, error } = await query;
  if (error) throw error;
  return normalizeNotes((data ?? []) as never[]);
}

/** A single published note. */
export async function getNoteById(
  noteId: string,
): Promise<NoteWithRelations | null> {
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("notes")
    .select(NOTE_SELECT)
    .eq("id", noteId)
    .eq("is_published", true)
    .maybeSingle();

  if (error) throw error;
  return data ? normalizeNote(data as never) : null;
}

/** The most recently published notes, for the homepage. */
export async function getRecentNotes(
  limit = 8,
): Promise<NoteWithRelations[]> {
  const supabase = await createPublicClient();
  const { data, error } = await supabase
    .from("notes")
    .select(NOTE_SELECT)
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return normalizeNotes((data ?? []) as never[]);
}

/**
 * Full-text search across note titles, descriptions, subjects and departments.
 * Backed by the `search_notes` RPC (websearch_to_tsquery + trigram fallback).
 */
export async function searchNotes(
  query: string,
  limit = 40,
): Promise<NoteWithRelations[]> {
  const supabase = await createPublicClient();
  const { data, error } = await supabase.rpc("search_notes", {
    search_query: query,
    match_limit: limit,
  });

  if (error) throw error;
  return normalizeNotes((data ?? []) as never[]);
}
