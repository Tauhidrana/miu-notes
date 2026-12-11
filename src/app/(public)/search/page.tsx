import type { Metadata } from "next";
import { connection } from "next/server";
import { GlobalSearch } from "@/components/global-search";
import { NoteCard } from "@/components/note-card";
import { EmptyState } from "@/components/ui";
import { searchNotes } from "@/lib/data";
import { fileExtension } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search every note on MIU Notes by title, subject, department or tag.",
};

type PageProps = {
  searchParams: Promise<{ q?: string }>;
};

/**
 * Renders on demand — the search term arrives as a runtime query parameter.
 */
export const instant = false;

/** Full search results page. Supports a ?q= query parameter. */
export default async function SearchPage({ searchParams }: PageProps) {
  await connection();

  const { q } = await searchParams;
  const query = (q ?? "").trim();

  const notes = query.length >= 2 ? await searchNotes(query, 60) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="mb-2 text-2xl font-bold tracking-tight text-brand-black sm:text-3xl">
        Search notes
      </h1>
      <p className="mb-6 text-sm text-muted">
        Search across note titles, subjects, departments and tags.
      </p>

      <div className="mb-8">
        <GlobalSearch variant="compact" autoFocus={query.length === 0} />
      </div>

      {query.length === 0 ? (
        <EmptyState
          title="Start typing to search"
          message="Enter at least two characters — try a subject name like “Mathematical” or a department like “Electrical”."
        />
      ) : query.length < 2 ? (
        <EmptyState
          title="Keep typing"
          message="Please enter at least two characters to search."
        />
      ) : notes.length === 0 ? (
        <EmptyState
          title={`No results for “${query}”`}
          message="Try a different spelling, a broader keyword, or browse the departments instead."
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            {notes.length} {notes.length === 1 ? "result" : "results"} for{" "}
            <span className="font-semibold text-brand-black">“{query}”</span>
          </p>
          <ul className="space-y-3">
            {notes.map((note) => (
              <li key={note.id}>
                <NoteCard
                  note={note}
                  isPdf={fileExtension(note.file_name) === "pdf"}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
