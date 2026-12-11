/**
 * Shared database types for the MIU Notes schema.
 * These mirror the SQL migration in supabase/migrations/ and are the single
 * source of truth for what the application expects Supabase to return.
 */

export type Department = {
  id: string;
  slug: string;
  name: string;
  code: string | null;
  icon: string | null;
  description: string | null;
  is_seeded: boolean;
  created_at: string;
};

export type Subject = {
  id: string;
  department_id: string;
  name: string;
  code: string | null;
  semester: number;
  created_at: string;
};

/**
 * The subset of a department the admin forms need.
 *
 * The forms only render a picker, so only the id, name and icon are read
 * from the database. Selecting fewer columns keeps the response small and
 * avoids shipping columns nobody displays.
 */
export type DepartmentOption = {
  id: string;
  name: string;
  icon: string | null;
};

export type Note = {
  id: string;
  title: string;
  description: string | null;
  subject_id: string;
  file_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  download_count: number;
  view_count: number;
  tags: string[] | null;
  is_published: boolean;
  created_at: string;
  updated_at: string | null;
};

/**
 * Note joined with its subject and department, used by most read paths.
 *
 * PostgREST returns embedded relations either as an object or as a one-element
 * array depending on whether the relationship was detected as one-to-one, so
 * the relation fields are normalised to a single object here.
 */
export type NoteWithRelations = Omit<Note, never> & {
  subject:
    | (Pick<Subject, "id" | "name" | "code" | "semester"> & {
        department?: Pick<
          Department,
          "id" | "slug" | "name" | "code" | "icon"
        > | null;
      })
    | null;
  department: Pick<Department, "id" | "slug" | "name" | "code" | "icon"> | null;
};

/**
 * Flattens a PostgREST embedded relation to a single object or null.
 * Handles both the object form and the one-element array form.
 */
export function normalizeRelation<T>(relation: T | T[] | null): T | null {
  if (relation === null || relation === undefined) return null;
  if (Array.isArray(relation)) return (relation[0] ?? null) as T | null;
  return relation as T;
}

/**
 * Normalises the `subject` / `department` relations on a raw note row.
 *
 * The department is embedded inside the subject by the SQL select, so it is
 * lifted out here to keep callers working with a flat, predictable shape.
 */
export function normalizeNote(
  row: Omit<NoteWithRelations, "subject" | "department"> & {
    subject?: unknown;
    department?: unknown;
  },
): NoteWithRelations {
  const subject = normalizeRelation<
    Pick<Subject, "id" | "name" | "code" | "semester"> & {
      department?: Pick<
        Department,
        "id" | "slug" | "name" | "code" | "icon"
      > | null;
    }
  >(row.subject as never);

  // Prefer the nested department (inside subject); fall back to a sibling one.
  const nestedDepartment = subject?.department ?? null;
  const siblingDepartment = normalizeRelation<
    Pick<Department, "id" | "slug" | "name" | "code" | "icon">
  >(row.department as never);

  const department = nestedDepartment ?? siblingDepartment;

  return {
    ...row,
    subject: subject
      ? { ...subject, department: nestedDepartment }
      : null,
    department,
  };
}

/** Normalises an array of raw note rows. */
export function normalizeNotes(
  rows: (Omit<NoteWithRelations, "subject" | "department"> & {
    subject?: unknown;
    department?: unknown;
  })[],
): NoteWithRelations[] {
  return rows.map(normalizeNote);
}

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  is_admin: boolean;
  created_at: string;
};

/** Shape returned by the note listing RPC used for global search. */
export type SearchResult = {
  note_id: string;
  title: string;
  description: string | null;
  file_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  download_count: number;
  view_count: number;
  subject_name: string;
  subject_code: string | null;
  semester: number;
  department_name: string;
  department_slug: string;
  rank: number;
};
