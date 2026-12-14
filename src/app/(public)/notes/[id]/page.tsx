import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import {
  Calendar,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Tag,
} from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { PdfViewer } from "@/components/pdf-viewer";
import { ViewCounter } from "@/components/view-counter";
import { DownloadCounter } from "@/components/download-counter";
import { Badge } from "@/components/ui/surface";
import { getNoteById } from "@/lib/data";
import { downloadUrl, publicFileUrl } from "@/lib/storage-url";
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
    alternates: { canonical: `/notes/${id}` },
  };
}

export default async function NotePage({ params }: PageProps) {
  await connection();

  const { id } = await params;
  const note = await getNoteById(id);
  if (!note) notFound();

  const extension = fileExtension(note.file_name);
  const isPdf = extension === "pdf";
  const isImage = extension === "png" || extension === "jpg" || extension === "jpeg" || extension === "webp";
  const typeLabel = FILE_TYPE_LABEL[extension] ?? extension.toUpperCase() ?? "FILE";

  // The file is served straight from the Supabase Storage CDN rather than
  // through this app. Proxied through a Vercel function the bytes would be
  // capped at ~4.5 MB and the download would fail for a large lecture PDF.
  const fileUrl = publicFileUrl(note.file_path);
  const fileDownloadUrl = downloadUrl(note.file_path, note.file_name);

  const department = note.department;
  const subject = note.subject;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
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

      <header className="mt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone="accent">{typeLabel}</Badge>
          {subject ? (
            <span className="text-xs font-medium text-muted">
              Semester {subject.semester}
              {subject.code ? ` · ${subject.code}` : ""}
            </span>
          ) : null}
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {note.title}
        </h1>

        {note.description ? (
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-muted">
            {note.description}
          </p>
        ) : null}

        <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
          <div className="inline-flex items-center gap-1.5">
            <Download aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            <dt className="sr-only">Downloads</dt>
            <dd className="tabular">{formatCount(note.download_count)} downloads</dd>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <Eye aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            <dt className="sr-only">Views</dt>
            <dd className="tabular">{formatCount(note.view_count)} views</dd>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <Calendar aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            <dt className="sr-only">Published</dt>
            <dd className="tabular">{formatDate(note.created_at)}</dd>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <FileText aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            <dt className="sr-only">File size</dt>
            <dd className="tabular">{formatBytes(note.file_size)}</dd>
          </div>
        </dl>

        {note.tags && note.tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Tag aria-hidden="true" className="size-3.5 text-muted" strokeWidth={1.75} />
            {note.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
        ) : null}
      </header>

      {/* Viewer / download panel */}
      {isPdf ? (
        <div className="mt-6">
          <PdfViewer
            url={fileUrl}
            downloadHref={fileDownloadUrl}
            fileName={note.file_name}
          />
        </div>
      ) : (
        <div className="mt-6">
          {isImage ? (
            /*
             * An image is shown inline. It goes through next/image so it is
             * scaled down on a phone instead of forcing the page sideways,
             * and the full size is still one tap away.
             */
            <figure className="overflow-hidden rounded-xl border border-line bg-bg-raised shadow-xs">
              {/*
                A plain image element rather than `next/image`.
                The file lives on Supabase Storage, and the image optimizer
                would have to proxy it through this app — which fails for a
                cross-origin object. The file is already served from a CDN,
                so it is loaded directly.
              */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl}
                alt={note.title}
                loading="lazy"
                className="h-auto w-full bg-white object-contain"
              />
              <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
                <span className="text-[13px] text-muted">
                  {typeLabel} image · {formatBytes(note.file_size)}
                </span>
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3.5 text-[13px] font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
                >
                  <ImageIcon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  Open full size
                </a>
              </figcaption>
            </figure>
          ) : (
            /*
             * An office document has no browser preview, so the page shows a
             * file card with the download action instead of an empty box.
             */
            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-line bg-bg-subtle px-6 py-16 text-center">
              <span
                aria-hidden="true"
                className="flex size-14 items-center justify-center rounded-xl bg-bg-raised text-muted shadow-xs"
              >
                <FileText className="size-7" strokeWidth={1.75} />
              </span>
              <div>
                <p className="font-semibold text-ink">
                  Preview for {typeLabel} files is not available in the browser
                </p>
                <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
                  Download the file and open it in the app you normally use.
                </p>
              </div>
              <DownloadCounter noteId={note.id}>
                <a
                  href={fileDownloadUrl}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
                >
                  <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  Download {typeLabel}
                </a>
              </DownloadCounter>
            </div>
          )}
        </div>
      )}

      {/* Sticky download bar — kept within thumb reach on a phone. */}
      <div className="sticky bottom-[calc(var(--tabbar-height)+0.75rem)] z-30 mt-6 flex items-center justify-between gap-3 rounded-xl border border-line bg-bg-raised/95 p-3 shadow-lg backdrop-blur sm:hidden">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">
            {note.file_name}
          </p>
          <p className="tabular text-xs text-muted">{formatBytes(note.file_size)}</p>
        </div>
        <DownloadCounter noteId={note.id}>
          <a
            href={fileDownloadUrl}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
          >
            <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Download
          </a>
        </DownloadCounter>
      </div>

      <div className="mt-8 hidden justify-end sm:flex">
        <DownloadCounter noteId={note.id}>
          <a
            href={fileDownloadUrl}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
          >
            <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Download {typeLabel}
          </a>
        </DownloadCounter>
      </div>

      {subject && department ? (
        <p className="mt-8 text-sm text-muted">
          Looking for more? Browse other subjects in{" "}
          <Link
            href={`/departments/${department.slug}?semester=${subject.semester}`}
            className="font-semibold text-accent transition-colors hover:text-accent-hover"
          >
            {department.name} — Semester {subject.semester}
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
