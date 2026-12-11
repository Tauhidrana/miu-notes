import Link from "next/link";
import { Download, Eye, FileText, Calendar } from "lucide-react";
import type { NoteWithRelations } from "@/lib/types";
import {
  FILE_TYPE_LABEL,
  fileExtension,
  formatBytes,
  formatCount,
  formatDate,
} from "@/lib/constants";
import { Badge } from "@/components/ui";
import { DownloadCounter } from "@/components/download-counter";
import { downloadUrl } from "@/lib/storage-url";

/**
 * A single note row on the subject page, with Read and Download actions.
 * `isPdf` decides whether the Read action opens the in-browser PDF viewer.
 */
export function NoteCard({
  note,
  isPdf,
}: {
  note: NoteWithRelations;
  isPdf: boolean;
}) {
  const extension = fileExtension(note.file_name);
  const typeLabel = FILE_TYPE_LABEL[extension] ?? extension.toUpperCase() ?? "FILE";

  return (
    <article className="rounded-[14px] border border-border-soft bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="blue">{typeLabel}</Badge>
            {note.subject ? (
              <span className="text-xs text-muted">
                Semester {note.subject.semester}
                {note.subject.code ? ` · ${note.subject.code}` : ""}
              </span>
            ) : null}
            {note.tags && note.tags.length > 0 ? (
              <span className="flex flex-wrap gap-1.5">
                {note.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </span>
            ) : null}
          </div>

          <h3 className="text-[15px] font-semibold leading-snug text-brand-black">
            <Link
              href={`/notes/${note.id}`}
              className="transition-colors hover:text-brand-blue"
            >
              {note.title}
            </Link>
          </h3>

          {note.description ? (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
              {note.description}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
              {formatCount(note.download_count)} downloads
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye aria-hidden="true" className="h-3.5 w-3.5" />
              {formatCount(note.view_count)} views
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
              {formatDate(note.created_at)}
            </span>
            <span className="inline-flex items-center gap-1">
              <FileText aria-hidden="true" className="h-3.5 w-3.5" />
              {formatBytes(note.file_size)}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 gap-2">
          <Link
            href={`/notes/${note.id}`}
            className="flex-1 rounded-xl bg-brand-blue px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark sm:flex-none"
          >
            {isPdf ? "Read" : "Preview"}
          </Link>
          <DownloadCounter noteId={note.id}>
            <a
              href={downloadUrl(note.file_path, note.file_name)}
              className="flex-1 rounded-xl border border-border-soft bg-white px-4 py-2.5 text-center text-sm font-semibold text-brand-black transition-colors hover:border-brand-blue/40 hover:text-brand-blue sm:flex-none"
            >
              Download
            </a>
          </DownloadCounter>
        </div>
      </div>
    </article>
  );
}
