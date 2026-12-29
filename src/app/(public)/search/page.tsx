import type { Metadata } from "next";
import { Download, ExternalLink, Search } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { EmptyState } from "@/components/ui/states";
import { searchStaticNotes } from "@/lib/data";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search every subject on MIU Notes.",
  alternates: { canonical: "/search" },
};

type PageProps = {
  searchParams: Promise<{ q?: string }>;
};

export const instant = false;

/**
 * Renders on demand — the search term arrives as a runtime query parameter.
 */
/** Full search results page. Supports a ?q= query parameter. */
export default async function SearchPage({ searchParams }: PageProps) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const notes = query.length >= 2 ? searchStaticNotes(query) : [];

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
            message="Enter at least two characters — try a subject name like “Mathematics” or “Physics”."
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
            message="Try a different spelling or a broader keyword."
          />
        ) : (
          <>
            <p className="tabular mb-4 text-sm text-muted">
              {notes.length} {notes.length === 1 ? "result" : "results"} for{" "}
              <span className="font-semibold text-ink">“{query}”</span>
            </p>
            <ul className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3">
              {notes.map((note) => (
                <li key={note.id}>
                  <article className="h-full rounded-xl border border-line bg-bg-raised p-4 shadow-xs">
                    <h2 className="text-base font-semibold text-ink">{note.title}</h2>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <a
                        href={note.driveLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-on-accent hover:bg-accent-hover"
                      >
                        <ExternalLink aria-hidden="true" className="size-4" />
                        Read
                      </a>
                      <a
                        href={note.downloadLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-ink hover:border-accent/40 hover:text-accent"
                      >
                        <Download aria-hidden="true" className="size-4" />
                        Download
                      </a>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
