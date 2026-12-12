"use server";

/**
 * Admin server actions.
 *
 * Every action performs its own authorisation check (the signed-in user must
 * have `is_admin = true`) before touching the database. RLS provides a
 * second, independent layer of protection, so a forged request cannot write
 * data even if this check were bypassed.
 */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClientServer } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";
import { MAX_FILE_SIZE_BYTES, SEMESTERS, isAllowedAdminEmail } from "@/lib/constants";

/** Thrown when the caller is not allowed to perform the action. */
class AdminAuthError extends Error {
  constructor() {
    super("Not authorised");
    this.name = "AdminAuthError";
  }
}

/**
 * Verifies the caller is a signed-in admin.
 * @throws AdminAuthError when the caller is not an admin.
 */
async function requireAdmin() {
  const allowed = await isAdmin();
  if (!allowed) throw new AdminAuthError();
}

/**
 * Revalidates every public page that reflects note / subject changes.
 *
 * The public pages read through `"use cache"`, so each affected path has to be
 * revalidated explicitly. Department and subject paths are dynamic segments,
 * which `revalidatePath` matches by prefix, so a single call per collection
 * covers every dynamic child.
 */
function revalidatePublicContent() {
  revalidatePath("/");
  revalidatePath("/departments");
  revalidatePath("/departments/[slug]", "page");
  revalidatePath("/departments/[slug]/subjects/[subjectId]", "page");
  revalidatePath("/notes/[id]", "page");
  revalidatePath("/search");
  revalidatePath("/non-departmental");
}

/** Escapes user text so ILIKE treats %, _ and \ as literal characters. */
function likeLiteral(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

/** Converts a thrown error into a serialisable result for the client. */
function toErrorResult(error: unknown): {
  ok: false;
  error: string;
} {
  if (error instanceof AdminAuthError) {
    return { ok: false, error: "You are not authorised to do that." };
  }
  console.error("[admin-action]", error);
  return {
    ok: false,
    error: error instanceof Error ? error.message : "Something went wrong.",
  };
}

/* -------------------------------------------------------------------------- */
/* Departments                                                                */
/* -------------------------------------------------------------------------- */

export type DepartmentInput = {
  name: string;
  code?: string;
  icon?: string;
  description?: string;
};

/** Creates a new department. */
export async function createDepartment(input: DepartmentInput) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const name = input.name.trim();
    if (!name) return { ok: false as const, error: "Name is required." };

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const { error } = await supabase.from("departments").insert({
      name,
      slug,
      code: input.code?.trim() || null,
      icon: input.icon?.trim() || "📘",
      description: input.description?.trim() || null,
      is_seeded: false,
      sort_order: 100,
    });

    if (error) throw error;
    revalidatePath("/admin/departments");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Updates a department's name, code, icon or description. */
export async function updateDepartment(
  id: string,
  input: DepartmentInput,
) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const name = input.name.trim();
    if (!name) return { ok: false as const, error: "Name is required." };

    const { error } = await supabase
      .from("departments")
      .update({
        name,
        code: input.code?.trim() || null,
        icon: input.icon?.trim() || null,
        description: input.description?.trim() || null,
      })
      .eq("id", id);

    if (error) throw error;
    revalidatePath("/admin/departments");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/**
 * Deletes a department.
 * Seeded departments are protected by an RLS policy that rejects the delete.
 */
export async function deleteDepartment(id: string) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const { error } = await supabase.from("departments").delete().eq("id", id);
    if (error) throw error;

    revalidatePath("/admin/departments");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/* -------------------------------------------------------------------------- */
/* Subjects                                                                   */
/* -------------------------------------------------------------------------- */

export type SubjectInput = {
  department_id: string;
  name: string;
  code?: string;
  semester: number;
};

/**
 * Resolves a subject for a note.
 *
 * The admin types the subject name by hand, so the same subject can arrive
 * with different casing or surrounding whitespace ("physics", " Physics ").
 * The lookup therefore trims the input and compares case-insensitively
 * within the same department + semester. When a match exists it is reused;
 * otherwise the subject is created on the spot.
 *
 * @returns the subject id, or an error message when the input is unusable.
 */
async function resolveSubject(input: {
  department_id: string;
  name: string;
  code?: string;
  semester: number;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const name = input.name.trim();
  const pattern = likeLiteral(name);
  if (!name) return { ok: false, error: "Subject name is required." };
  if (!input.department_id) {
    return { ok: false, error: "Please choose a department." };
  }
  if (!SEMESTERS.includes(input.semester as never)) {
    return { ok: false, error: "Semester must be between 1 and 8." };
  }

  const supabase = await createClientServer();

  // 1. Look for an existing subject with the same name in the same place.
  const { data: existing, error: lookupError } = await supabase
    .from("subjects")
    .select("id")
    .eq("department_id", input.department_id)
    .eq("semester", input.semester)
    .ilike("name", pattern)
    .limit(1);

  if (lookupError) throw lookupError;

  if (existing && existing.length > 0) {
    return { ok: true, id: existing[0].id };
  }

  // 2. No match — create the subject.
  const { data: created, error: insertError } = await supabase
    .from("subjects")
    .insert({
      department_id: input.department_id,
      name,
      code: input.code?.trim() || null,
      semester: input.semester,
    })
    .select("id")
    .single();

  if (insertError || !created) {
    // A concurrent insert can win the race against the unique index.
    // Re-run the lookup and reuse the row that was created in the meantime.
    const { data: retry } = await supabase
      .from("subjects")
      .select("id")
      .eq("department_id", input.department_id)
      .eq("semester", input.semester)
      .ilike("name", pattern)
      .limit(1);

    if (retry && retry.length > 0) return { ok: true, id: retry[0].id };

    throw insertError ?? new Error("Could not create the subject.");
  }

  return { ok: true, id: created.id };
}

/** Creates a subject within a department and semester. */
export async function createSubject(input: SubjectInput) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const name = input.name.trim();
    const pattern = likeLiteral(name);
    if (!name) return { ok: false as const, error: "Name is required." };
    if (!SEMESTERS.includes(input.semester as never)) {
      return { ok: false as const, error: "Semester must be between 1 and 8." };
    }

    // Do not create a second subject with the same name in the same place.
    const { data: duplicate } = await supabase
      .from("subjects")
      .select("id")
      .eq("department_id", input.department_id)
      .eq("semester", input.semester)
      .ilike("name", pattern)
      .limit(1);

    if (duplicate && duplicate.length > 0) {
      return {
        ok: false as const,
        error: "A subject with this name already exists in that department and semester.",
      };
    }

    const { error } = await supabase.from("subjects").insert({
      department_id: input.department_id,
      name,
      code: input.code?.trim() || null,
      semester: input.semester,
    });

    if (error) throw error;
    revalidatePath("/admin/subjects");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Updates a subject. */
export async function updateSubject(id: string, input: SubjectInput) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const name = input.name.trim();
    const pattern = likeLiteral(name);
    if (!name) return { ok: false as const, error: "Name is required." };
    if (!SEMESTERS.includes(input.semester as never)) {
      return { ok: false as const, error: "Semester must be between 1 and 8." };
    }

    // Guard the case-insensitive uniqueness of the new name.
    const { data: duplicate } = await supabase
      .from("subjects")
      .select("id")
      .eq("department_id", input.department_id)
      .eq("semester", input.semester)
      .ilike("name", pattern)
      .neq("id", id)
      .limit(1);

    if (duplicate && duplicate.length > 0) {
      return {
        ok: false as const,
        error: "A subject with this name already exists in that department and semester.",
      };
    }

    const { error } = await supabase
      .from("subjects")
      .update({
        department_id: input.department_id,
        name,
        code: input.code?.trim() || null,
        semester: input.semester,
      })
      .eq("id", id);

    if (error) throw error;
    revalidatePath("/admin/subjects");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/**
 * Deletes a subject.
 *
 * Deletion is blocked while the subject still has notes. Removing the
 * subject row would cascade-delete its notes and their files, and that
 * data loss is rarely what the admin intends — the safer choice is to
 * require the notes to be moved or deleted first. The admin panel shows
 * the blocking reason so the next step is obvious.
 */
export async function deleteSubject(id: string) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const { count } = await supabase
      .from("notes")
      .select("id", { count: "exact", head: true })
      .eq("subject_id", id);

    if (count && count > 0) {
      return {
        ok: false as const,
        error: `This subject still has ${count} note${count === 1 ? "" : "s"}. Move or delete ${count === 1 ? "it" : "them"} first, then delete the subject.`,
      };
    }

    const { error } = await supabase.from("subjects").delete().eq("id", id);
    if (error) throw error;

    revalidatePath("/admin/subjects");
    revalidatePath("/admin/notes");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/* -------------------------------------------------------------------------- */
/* Notes                                                                      */
/* -------------------------------------------------------------------------- */

export type NoteInput = {
  title: string;
  description?: string;
  /**
   * The subject to attach the note to.
   *
   * `subject_id` points at an existing subject. `subject` names a subject
   * by hand and is resolved (matched case-insensitively, or created) when
   * the admin types one that does not exist yet.
   */
  subject_id?: string;
  subject?: {
    department_id: string;
    name: string;
    code?: string;
    semester: number;
  };
  tags?: string[];
  is_published: boolean;
};

export type NoteUploadInput = NoteInput & {
  /**
   * The storage path of a file that was already uploaded by the browser.
   *
   * The upload itself happens straight from the browser to Supabase Storage
   * so it never passes through a Vercel function — that is what keeps large
   * PDFs working. The server action only records where the file landed.
   */
  file: {
    path: string;
    name: string;
    size: number;
    mime_type?: string | null;
  };
};

/** Removes a stored object, ignoring failures. */
async function removeStoredFile(
  supabase: Awaited<ReturnType<typeof createClientServer>>,
  path: string | null | undefined,
) {
  if (!path) return;
  try {
    const { error } = await supabase.storage.from("notes").remove([path]);
    if (error) throw error;
  } catch {
    // Best-effort cleanup — a sweep removes anything left behind.
  }
}

/**
 * Creates a note whose file was already uploaded by the browser.
 *
 * The bytes went straight from the browser to Supabase Storage, so this
 * action only writes the database row. That keeps the request body tiny and
 * lets files of any size through — the previous implementation streamed the
 * file through this action, which Vercel rejects above ~4.5 MB and which the
 * Server Action body limit rejects above 1 MB.
 */
export async function createNote(input: NoteUploadInput) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const title = input.title.trim();
    if (!title) return { ok: false as const, error: "Title is required." };
    if (!input.file?.path || input.file.size === 0) {
      return { ok: false as const, error: "Please choose a file to upload." };
    }
    if (input.file.size > MAX_FILE_SIZE_BYTES) {
      return {
        ok: false as const,
        error: `File is larger than the ${Math.floor(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB limit.`,
      };
    }

    // 1. Work out which subject the note belongs to.
    let subjectId = input.subject_id;
    if (!subjectId) {
      if (!input.subject) {
        return { ok: false as const, error: "Please choose a subject." };
      }
      const resolved = await resolveSubject(input.subject);
      if (!resolved.ok) return resolved;
      subjectId = resolved.id;
    }

    // 2. Insert the note row, pointing at the object the browser uploaded.
    const { data: note, error: insertError } = await supabase
      .from("notes")
      .insert({
        title,
        description: input.description?.trim() || null,
        subject_id: subjectId,
        file_path: input.file.path,
        file_name: input.file.name,
        file_size: input.file.size,
        mime_type: input.file.mime_type ?? null,
        tags: input.tags ?? [],
        is_published: input.is_published,
      })
      .select("id")
      .single();

    if (insertError || !note) {
      // The upload already succeeded, so the object must be cleaned up or it
      // stays in the bucket forever with nothing pointing at it.
      await removeStoredFile(supabase, input.file.path);
      throw insertError ?? new Error("Insert failed.");
    }

    revalidatePath("/admin/notes");
    revalidatePublicContent();
    return { ok: true as const, id: note.id };
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Updates a note's metadata (not its file). */
export async function updateNote(id: string, input: NoteInput) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const title = input.title.trim();
    if (!title) return { ok: false as const, error: "Title is required." };

    let subjectId = input.subject_id;
    if (!subjectId) {
      if (!input.subject) {
        return { ok: false as const, error: "Please choose a subject." };
      }
      const resolved = await resolveSubject(input.subject);
      if (!resolved.ok) return resolved;
      subjectId = resolved.id;
    }

    const { error } = await supabase
      .from("notes")
      .update({
        title,
        description: input.description?.trim() || null,
        subject_id: subjectId,
        tags: input.tags ?? [],
        is_published: input.is_published,
      })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/notes");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Toggles a note between published and unpublished. */
export async function setNotePublished(id: string, isPublished: boolean) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const { error } = await supabase
      .from("notes")
      .update({ is_published: isPublished })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/notes");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/**
 * Replaces the file attached to an existing note.
 * The old file is removed from storage once the new one is uploaded.
 */
export async function replaceNoteFile(
  id: string,
  file: {
    path: string;
    name: string;
    size: number;
    mime_type?: string | null;
  },
) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    if (!file?.path || file.size === 0) {
      return { ok: false as const, error: "Please choose a file to upload." };
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return {
        ok: false as const,
        error: `File is larger than the ${Math.floor(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB limit.`,
      };
    }

    const { data: note, error: fetchError } = await supabase
      .from("notes")
      .select("id, file_path")
      .eq("id", id)
      .single();

    if (fetchError || !note) throw fetchError ?? new Error("Note not found.");

    const { error: updateError } = await supabase
      .from("notes")
      .update({
        file_path: file.path,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.mime_type ?? null,
      })
      .eq("id", id);

    if (updateError) {
      // The new object is not referenced by anything — remove it again.
      await removeStoredFile(supabase, file.path);
      throw updateError;
    }

    // Remove the previous object (it is no longer referenced).
    if (note.file_path && note.file_path !== "pending") {
      await removeStoredFile(supabase, note.file_path);
    }

    revalidatePath("/admin/notes");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Deletes a note and its stored file. */
export async function deleteNote(id: string) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const { data: note } = await supabase
      .from("notes")
      .select("id, file_path")
      .eq("id", id)
      .maybeSingle();

    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) throw error;

    if (note?.file_path && note.file_path !== "pending") {
      await removeStoredFile(supabase, note.file_path);
    }

    revalidatePath("/admin/notes");
    revalidatePublicContent();
    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/* -------------------------------------------------------------------------- */
/* Auth                                                                       */
/* -------------------------------------------------------------------------- */

/** Signs a user in with email and password. */
export async function signIn(email: string, password: string) {
  try {
    const supabase = await createClientServer();

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return {
        ok: false as const,
        error:
          error.message === "Invalid login credentials"
            ? "Incorrect email or password."
            : error.message,
      };
    }

    // Confirm the account actually carries the admin flag before letting
    // the user into the panel.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false as const, error: "Could not sign in." };

    // The allowlist is the single authority on who may administer the
    // platform. It is checked on every sign-in path, so an account that
    // holds the admin flag but is not on the list is still refused.
    if (!isAllowedAdminEmail(user.email)) {
      await supabase.auth.signOut();
      return {
        ok: false as const,
        error: "This account does not have admin access.",
      };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile?.is_admin) {
      await supabase.auth.signOut();
      return {
        ok: false as const,
        error: "This account does not have admin access.",
      };
    }

    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Signs the current user out and returns to the login screen. */
export async function signOut() {
  const supabase = await createClientServer();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/**
 * Sends a password reset email.
 *
 * Supabase always reports success, whether or not the address exists, so the
 * caller cannot use the response to find out which accounts are registered.
 * The message below reflects that.
 */
export async function requestPasswordReset(email: string) {
  try {
    const supabase = await createClientServer();

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://miu-notes.vercel.app"}/admin/reset-password`,
      },
    );

    if (error) {
      return { ok: false as const, error: error.message };
    }

    return { ok: true as const };
  } catch (error) {
    return toErrorResult(error);
  }
}
