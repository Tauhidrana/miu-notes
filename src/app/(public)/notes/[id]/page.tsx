import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download, ExternalLink } from "lucide-react";
import { getAllStaticNotes, getNoteById } from "@/lib/data";

type PageProps = { params: Promise<{ id: string }> };

export const instant = false;

export function generateStaticParams() {
  return getAllStaticNotes().map((note) => ({ id: String(note.id) }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const note = getNoteById(id);
  return note ? { title: note.title } : { title: "Subject not found" };
}

export default async function NotePage({ params }: PageProps) {
  const { id } = await params;
  const note = getNoteById(id);
  if (!note) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <article className="rounded-xl border border-line bg-bg-raised p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-ink">{note.title}</h1>
        <p className="mt-2 text-sm text-muted">Read or download this subject material.</p>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href={note.driveLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover"
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            Read
          </a>
          <a
            href={note.downloadLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:border-accent/40 hover:text-accent"
          >
            <Download aria-hidden="true" className="size-4" />
            Download
          </a>
        </div>
      </article>
    </div>
  );
}
