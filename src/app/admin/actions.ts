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
import { MAX_FILE_SIZE_BYTES, SEMESTERS } from "@/lib/constants";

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

/** Creates a subject within a department and semester. */
export async function createSubject(input: SubjectInput) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const name = input.name.trim();
    if (!name) return { ok: false as const, error: "Name is required." };
    if (!SEMESTERS.includes(input.semester as never)) {
      return { ok: false as const, error: "Semester must be between 1 and 8." };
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
    if (!name) return { ok: false as const, error: "Name is required." };
    if (!SEMESTERS.includes(input.semester as never)) {
      return { ok: false as const, error: "Semester must be between 1 and 8." };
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

/** Deletes a subject (and, by cascade, its notes). */
export async function deleteSubject(id: string) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    // Remove the stored files first so orphaned objects are not left behind.
    const { data: notes } = await supabase
      .from("notes")
      .select("id, file_path")
      .eq("subject_id", id);

    if (notes && notes.length > 0) {
      const paths = notes.map((note) => note.file_path);
      await supabase.storage.from("notes").remove(paths);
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
  subject_id: string;
  tags?: string[];
  is_published: boolean;
};

export type NoteUploadInput = NoteInput & {
  file: File;
};

/** Builds a unique, readable storage path for an uploaded file. */
function buildStoragePath(noteId: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${noteId}/${Date.now()}-${safeName}`;
}

/**
 * Creates a note and uploads its file.
 *
 * The database row is inserted first so the storage path can reference the
 * note id. If the upload fails the row is removed again, leaving no orphan.
 */
export async function createNote(input: NoteUploadInput) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    const title = input.title.trim();
    if (!title) return { ok: false as const, error: "Title is required." };
    if (!input.file || input.file.size === 0) {
      return { ok: false as const, error: "Please choose a file to upload." };
    }
    if (input.file.size > MAX_FILE_SIZE_BYTES) {
      return {
        ok: false as const,
        error: "File is larger than the 50 MB limit.",
      };
    }

    // 1. Insert the note row.
    const { data: note, error: insertError } = await supabase
      .from("notes")
      .insert({
        title,
        description: input.description?.trim() || null,
        subject_id: input.subject_id,
        file_path: "pending",
        file_name: input.file.name,
        file_size: input.file.size,
        mime_type: input.file.type || null,
        tags: input.tags ?? [],
        is_published: input.is_published,
      })
      .select("id")
      .single();

    if (insertError || !note) throw insertError ?? new Error("Insert failed.");

    // 2. Upload the file to storage.
    const filePath = buildStoragePath(note.id, input.file.name);
    const { error: uploadError } = await supabase.storage
      .from("notes")
      .upload(filePath, input.file, {
        contentType: input.file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      // Roll back the row so we do not leave a note without a file.
      await supabase.from("notes").delete().eq("id", note.id);
      throw uploadError;
    }

    // 3. Point the note at the uploaded object.
    const { error: updateError } = await supabase
      .from("notes")
      .update({ file_path: filePath })
      .eq("id", note.id);

    if (updateError) {
      await supabase.storage.from("notes").remove([filePath]);
      await supabase.from("notes").delete().eq("id", note.id);
      throw updateError;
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

    const { error } = await supabase
      .from("notes")
      .update({
        title,
        description: input.description?.trim() || null,
        subject_id: input.subject_id,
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
export async function replaceNoteFile(id: string, file: File) {
  try {
    await requireAdmin();
    const supabase = await createClientServer();

    if (!file || file.size === 0) {
      return { ok: false as const, error: "Please choose a file to upload." };
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return {
        ok: false as const,
        error: "File is larger than the 50 MB limit.",
      };
    }

    const { data: note, error: fetchError } = await supabase
      .from("notes")
      .select("id, file_path")
      .eq("id", id)
      .single();

    if (fetchError || !note) throw fetchError ?? new Error("Note not found.");

    const filePath = buildStoragePath(note.id, file.name);
    const { error: uploadError } = await supabase.storage
      .from("notes")
      .upload(filePath, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { error: updateError } = await supabase
      .from("notes")
      .update({
        file_path: filePath,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type || null,
      })
      .eq("id", id);

    if (updateError) {
      await supabase.storage.from("notes").remove([filePath]);
      throw updateError;
    }

    // Remove the previous object (it is no longer referenced).
    if (note.file_path && note.file_path !== "pending") {
      await supabase.storage.from("notes").remove([note.file_path]);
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
      await supabase.storage.from("notes").remove([note.file_path]);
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
