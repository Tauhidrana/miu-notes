import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClientServer } from "@/lib/supabase/server";
import { EditNoteForm } from "@/components/admin/edit-note-form";
import { Badge } from "@/components/ui";
import { normalizeNote } from "@/lib/types";
import { formatBytes, formatCount, formatDate } from "@/lib/constants";
import type { DepartmentOption } from "@/lib/types";

export const metadata: Metadata = {
  title: "Edit Note",
};

/**
 * The admin panel is session-scoped: it reads the signed-in user cookie,
 * so it is rendered on demand rather than prerendered.
 */
export const instant = false;

type PageProps = {
  params: Promise<{ id: string }>;
};

/** Edit a single note: metadata, file replacement and publishing state. */
export default async function EditNotePage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClientServer();

  const { data: raw } = await supabase
    .from("notes")
    .select(
      "id, title, description, subject_id, file_path, file_name, file_size, mime_type, download_count, view_count, tags, is_published, created_at, subject:subjects!notes_subject_id_fkey ( id, name, code, semester, department:departments!subjects_department_id_fkey ( id, slug, name, code, icon ) )",
    )
    .eq("id", id)
    .maybeSingle();

  if (!raw) notFound();
  const note = normalizeNote(raw as never);

  // Only the departments are needed. The subject suggestions in the form are
  // fetched on demand once a department and semester are chosen, so the
  // whole `subjects` table is never downloaded to open this page.
  const { data: departments } = await supabase
    .from("departments")
    .select("id, name, icon, sort_order")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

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
          Edit note
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
          {note.is_published ? (
            <Badge tone="green">Published</Badge>
          ) : (
            <Badge tone="amber">Draft</Badge>
          )}
          <span>{note.file_name}</span>
          <span>·</span>
          <span>{formatBytes(note.file_size)}</span>
          <span>·</span>
          <span>{formatCount(note.download_count)} downloads</span>
          <span>·</span>
          <span>{formatCount(note.view_count)} views</span>
          <span>·</span>
          <span>uploaded {formatDate(note.created_at)}</span>
        </div>
      </div>

      <EditNoteForm
        note={note}
        departments={(departments ?? []) as DepartmentOption[]}
      />

      <div className="flex gap-2">
        <Link
          href={`/notes/${note.id}`}
          className="rounded-xl border border-border-soft bg-white px-4 py-2.5 text-sm font-semibold text-brand-black transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
        >
          View public page
        </Link>
      </div>
    </div>
  );
}
