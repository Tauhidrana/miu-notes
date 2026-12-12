import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { createClientServer } from "@/lib/supabase/server";
import { EditNoteForm } from "@/components/admin/edit-note-form";
import { Badge } from "@/components/ui/surface";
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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
          Back to notes
        </Link>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
          Edit note
        </h1>

        <div className="tabular mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          {note.is_published ? (
            <Badge tone="success">Published</Badge>
          ) : (
            <Badge tone="warning">Draft</Badge>
          )}
          <span className="font-medium text-ink/80">{note.file_name}</span>
          <span aria-hidden="true">·</span>
          <span>{formatBytes(note.file_size)}</span>
          <span aria-hidden="true">·</span>
          <span>{formatCount(note.download_count)} downloads</span>
          <span aria-hidden="true">·</span>
          <span>{formatCount(note.view_count)} views</span>
          <span aria-hidden="true">·</span>
          <span>uploaded {formatDate(note.created_at)}</span>
        </div>
      </div>

      <EditNoteForm
        note={note}
        departments={(departments ?? []) as DepartmentOption[]}
      />

      <div>
        <Link
          href={`/notes/${note.id}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-bg-raised px-4 text-sm font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
        >
          <ExternalLink aria-hidden="true" className="size-4" strokeWidth={1.75} />
          View public page
        </Link>
      </div>
    </div>
  );
}
