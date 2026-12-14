import Link from "next/link";
import { Download, Eye, FileText } from "lucide-react";
import type { NoteWithRelations } from "@/lib/types";
import {
  FILE_TYPE_LABEL,
  fileExtension,
  formatBytes,
  formatCount,
  formatDate,
} from "@/lib/constants";
import { Badge } from "@/components/ui/surface";
import { DownloadCounter } from "@/components/download-counter";
import { downloadUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";

/**
 * A single note in a list.
 *
 * The row is built around the title: the file type, subject and size are
 * supporting detail, and the download action is the thing a student came
 * for, so it sits on the right on desktop and along the bottom edge on a
 * phone — within thumb reach rather than at the top of the card.
 */
export function NoteRow({
  note,
  className,
  headingLevel = 3,
}: {
  note: NoteWithRelations;
  className?: string;
  /**
   * The heading level of the note title.
   *
   * The row is used in the recent list (directly under the page `h1`, so
   * level 2) and in the homepage grid (under a section `h2`, so level 3).
   */
  headingLevel?: 2 | 3;
}) {
  const extension = fileExtension(note.file_name);
  const typeLabel = FILE_TYPE_LABEL[extension] ?? extension.toUpperCase() ?? "FILE";
  const isPdf = extension === "pdf";

  const Heading = `h${headingLevel}` as "h2" | "h3";

  return (
    <article
      className={cn(
        "group rounded-xl border border-line bg-bg-raised p-4 shadow-xs transition-all duration-[var(--duration-base)] hover:border-accent/35 hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        {/* The file-type tile */}
        <span
          aria-hidden="true"
          className={cn(
            "hidden size-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold sm:flex",
            isPdf
              ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
              : "bg-accent-soft text-accent",
          )}
        >
          {typeLabel.slice(0, 4)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone="accent">{typeLabel}</Badge>

            {note.subject ? (
              <span className="truncate text-[12px] font-medium text-muted">
                {note.subject.name}
                {note.subject.semester ? ` · Sem ${note.subject.semester}` : ""}
              </span>
            ) : null}
          </div>

          <Heading className="text-[15px] font-semibold leading-snug text-ink">
            <Link
              href={`/notes/${note.id}`}
              className="transition-colors hover:text-accent"
            >
              <span className="clamp-2">{note.title}</span>
            </Link>
          </Heading>

          {note.description ? (
            <p className="clamp-2 mt-1 text-[13px] leading-relaxed text-muted">
              {note.description}
            </p>
          ) : null}

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
            <span className="tabular inline-flex items-center gap-1">
              <Download aria-hidden="true" className="size-3.5" />
              {formatCount(note.download_count)}
            </span>
            <span className="tabular inline-flex items-center gap-1">
              <Eye aria-hidden="true" className="size-3.5" />
              {formatCount(note.view_count)}
            </span>
            <span className="inline-flex items-center gap-1">
              <FileText aria-hidden="true" className="size-3.5" />
              {formatBytes(note.file_size)}
            </span>
            <span className="tabular">{formatDate(note.created_at)}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      {/*
        The two actions share the row on a wide screen. On a narrow one they
        wrap onto their own lines rather than shrinking below a comfortable
        tap target, which is what would otherwise push the card sideways.
      */}
      <div className="mt-3 flex flex-wrap gap-2 pl-0 sm:flex-nowrap sm:pl-14">
        <Link
          href={`/notes/${note.id}`}
          className="inline-flex h-10 min-w-[7rem] flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-[13px] font-semibold text-on-accent transition-colors hover:bg-accent-hover sm:flex-none sm:px-4"
        >
          {isPdf ? "Read" : "Preview"}
        </Link>

        <DownloadCounter noteId={note.id}>
          <a
            href={downloadUrl(note.file_path, note.file_name)}
            aria-label={`Download ${note.title}`}
            className="inline-flex h-10 min-w-[7rem] flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-bg-raised px-3 text-[13px] font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent sm:flex-none sm:px-4"
          >
            <Download aria-hidden="true" className="size-4" />
            Download
          </a>
        </DownloadCounter>
      </div>
    </article>
  );
}
