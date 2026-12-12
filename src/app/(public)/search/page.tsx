import type { Metadata } from "next";
import { connection } from "next/server";
import { Search } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { NoteRow } from "@/components/note-row";
import { EmptyState } from "@/components/ui/states";
import { searchNotes } from "@/lib/data";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search every note on MIU Notes by title, subject, department or tag.",
  alternates: { canonical: "/search" },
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
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Search notes
      </h1>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Search across note titles, subjects, departments and tags.
      </p>

      <div className="mt-5">
        <GlobalSearch variant="compact" autoFocus={query.length === 0} />
      </div>

      <div className="mt-7">
        {query.length === 0 ? (
          <EmptyState
            icon={<Search />}
            title="Start typing to search"
            message="Enter at least two characters — try a subject name like “Mathematical” or a department like “Electrical”."
          />
        ) : query.length < 2 ? (
          <EmptyState
            icon={<Search />}
            title="Keep typing"
            message="Please enter at least two characters to search."
          />
        ) : notes.length === 0 ? (
          <EmptyState
            icon={<Search />}
            title={`No results for “${query}”`}
            message="Try a different spelling, a broader keyword, or browse the departments instead."
          />
        ) : (
          <>
            <p className="tabular mb-4 text-sm text-muted">
              {notes.length} {notes.length === 1 ? "result" : "results"} for{" "}
              <span className="font-semibold text-ink">“{query}”</span>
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
    </div>
  );
}
