import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { PageHeader } from "@/components/ui/surface";
import { EmptyState } from "@/components/ui/states";
import { NoteRow } from "@/components/note-row";
import { getRecentNotes } from "@/lib/data";
import { formatCount } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Recently Added Notes",
  description:
    "The newest lecture notes and study materials added to MIU Notes, updated as soon as an admin publishes.",
  alternates: { canonical: "/recent" },
};

/**
 * The recently added notes page.
 *
 * It renders on demand so the list is always current rather than a snapshot
 * from the last deployment.
 */
export const instant = false;

export default async function RecentNotesPage() {
  const notes = await getRecentNotes(40);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <PageHeader
        title="Recently added"
        subtitle="The latest notes published across every department."
      />

      {notes.length === 0 ? (
        <EmptyState
          icon={<Clock aria-hidden="true" />}
          title="No notes yet"
          message="Once an administrator publishes a note it will show up here, newest first."
          action={
            <Link
              href="/departments"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              Browse departments
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            {formatCount(notes.length)} note{notes.length === 1 ? "" : "s"}
          </p>

          <ul className="space-y-3">
            {notes.map((note) => (
              <li key={note.id}>
                <NoteRow note={note} headingLevel={2} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
