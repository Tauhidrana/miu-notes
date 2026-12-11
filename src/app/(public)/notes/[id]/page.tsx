import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { Download, Eye, Calendar, FileText, Tag } from "lucide-react";
import { Breadcrumb } from "@/components/breadcrumb";
import { PdfViewer } from "@/components/pdf-viewer";
import { ViewCounter } from "@/components/view-counter";
import { DownloadCounter } from "@/components/download-counter";
import { Badge } from "@/components/ui";
import { getNoteById } from "@/lib/data";
import { downloadUrl, inlineFileUrl } from "@/lib/storage-url";
import {
  FILE_TYPE_LABEL,
  fileExtension,
  formatBytes,
  formatCount,
  formatDate,
} from "@/lib/constants";

type PageProps = {
  params: Promise<{ id: string }>;
};

/**
 * Renders on demand — the note is resolved from the database at request time.
 */
export const instant = false;

/** Note detail page: metadata, inline PDF reader and download action. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const note = await getNoteById(id);
  if (!note) return { title: "Note not found" };

  return {
    title: note.title,
    description:
      note.description ??
      `${note.title} — ${note.subject?.name ?? "Notes"} on MIU Notes. Read online or download free.`,
  };
}

export default async function NotePage({ params }: PageProps) {
  await connection();

  const { id } = await params;
  const note = await getNoteById(id);
  if (!note) notFound();

  const extension = fileExtension(note.file_name);
  const isPdf = extension === "pdf";
  const typeLabel = FILE_TYPE_LABEL[extension] ?? "FILE";
  // The file is served straight from the Supabase Storage CDN rather than
  // through this app. Proxied through a Vercel function the bytes would be
  // capped at ~4.5 MB and the download would fail for a large lecture PDF.
  const fileUrl = inlineFileUrl(note.file_path);
  const fileDownloadUrl = downloadUrl(note.file_path, note.file_name);

  const department = note.department;
  const subject = note.subject;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <ViewCounter noteId={note.id} />

      <Breadcrumb
        items={[
          { label: "Departments", href: "/departments" },
          ...(department
            ? [
                {
                  label: department.name,
                  href: `/departments/${department.slug}`,
                },
              ]
            : []),
          ...(subject && department
            ? [
                {
                  label: subject.name,
                  href: `/departments/${department.slug}/subjects/${subject.id}`,
                },
              ]
            : []),
          { label: note.title },
        ]}
      />

      <header className="mb-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone="blue">{typeLabel}</Badge>
          {subject ? (
            <span className="text-xs text-muted">
              Semester {subject.semester}
              {subject.code ? ` · ${subject.code}` : ""}
            </span>
          ) : null}
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-brand-black sm:text-3xl">
          {note.title}
        </h1>

        {note.description ? (
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-muted">
            {note.description}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            {formatCount(note.download_count)} downloads
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Eye aria-hidden="true" className="h-3.5 w-3.5" />
            {formatCount(note.view_count)} views
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
            {formatDate(note.created_at)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
            {formatBytes(note.file_size)}
          </span>
        </div>

        {note.tags && note.tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Tag aria-hidden="true" className="h-3.5 w-3.5 text-muted" />
            {note.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
        ) : null}
      </header>

      {/* Viewer / download panel */}
      {isPdf ? (
        <PdfViewer url={fileUrl} downloadHref={fileDownloadUrl} fileName={note.file_name} />
      ) : (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-dashed border-border-soft bg-surface/60 px-6 py-16 text-center">
          <span aria-hidden="true" className="text-5xl">
            {extension === "png" || extension === "jpg" || extension === "jpeg"
              ? "🖼️"
              : "📄"}
          </span>
          <div>
            <p className="font-semibold text-brand-black">
              Preview for {typeLabel} files is not available in the browser
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted">
              {extension === "png" || extension === "jpg" || extension === "jpeg"
                ? "Open the image in a new tab to view it full size."
                : "Download the file and open it in the app you normally use."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {extension === "png" || extension === "jpg" || extension === "jpeg" ? (
              <a
                href={fileUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-border-soft bg-white px-4 py-2.5 text-sm font-semibold text-brand-black transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
              >
                Open image
              </a>
            ) : null}
            <DownloadCounter noteId={note.id}>
              <a
                href={fileDownloadUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                Download file
              </a>
            </DownloadCounter>
          </div>
        </div>
      )}

      {/* Sticky download bar on mobile */}
      <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-border-soft bg-white/95 p-3 shadow-lg shadow-black/10 backdrop-blur sm:hidden">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-brand-black">
            {note.file_name}
          </p>
          <p className="text-xs text-muted">{formatBytes(note.file_size)}</p>
        </div>
        <DownloadCounter noteId={note.id}>
          <a
            href={fileDownloadUrl}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Download
          </a>
        </DownloadCounter>
      </div>

      <div className="mt-8 hidden justify-end sm:flex">
        <DownloadCounter noteId={note.id}>
          <a
            href={fileDownloadUrl}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Download {typeLabel}
          </a>
        </DownloadCounter>
      </div>

      {subject && department ? (
        <p className="mt-8 text-sm text-muted">
          Looking for more? Browse other subjects in{" "}
          <Link
            href={`/departments/${department.slug}?semester=${subject.semester}`}
            className="font-semibold text-brand-blue hover:text-brand-blue-dark"
          >
            {department.name} — Semester {subject.semester}
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
