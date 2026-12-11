"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatCount } from "@/lib/constants";

/**
 * Debounced global search.
 * Queries the `search_notes` RPC as the user types and shows a live dropdown.
 */
export function GlobalSearch({
  variant = "hero",
  autoFocus = false,
}: {
  variant?: "hero" | "compact";
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<
    {
      id: string;
      title: string;
      file_name: string;
      subject_name: string;
      department_name: string;
      department_slug: string;
      download_count: number;
    }[]
  >([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Debounce: wait 300ms after the last keystroke before querying.
  useEffect(() => {
    const trimmed = query.trim();
    // A query that is too short has no results. The list is cleared in the
    // input handler rather than here, so the effect only ever fetches.
    if (trimmed.length < 2) return;

    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const { createClientBrowser } = await import("@/lib/supabase/client");
        const supabase = createClientBrowser();
        const { data, error } = await supabase.rpc("search_notes", {
          search_query: trimmed,
          match_limit: 8,
        });
        if (error) throw error;
        setResults((data ?? []) as typeof results);
      } catch {
        // Network or RLS errors degrade silently — the full search page still works.
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Close the dropdown when clicking outside of the search box.
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  /** Navigates to the full results page for the current query. */
  function seeAllResults() {
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  const isHero = variant === "hero";

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={submit} role="search" className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-muted"
        >
          🔍
        </span>
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setOpen(true);
            // A query shorter than two characters has no results, so the
            // previous list is cleared straight away.
            if (next.trim().length < 2) {
              setResults([]);
              setLoading(false);
            } else {
              setLoading(true);
            }
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search notes, subjects, departments…"
          aria-label="Search notes"
          className={`w-full rounded-2xl border border-border-soft bg-white pl-11 pr-4 text-brand-black shadow-sm shadow-black/[0.04] outline-none transition placeholder:text-muted/80 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 ${
            isHero
              ? "py-4 text-base sm:py-5 sm:text-lg"
              : "py-2.5 text-sm"
          }`}
        />
      </form>

      {open && query.trim().length >= 2 ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border-soft bg-white shadow-xl shadow-black/10">
          {loading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton h-10 rounded-lg" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted">
              No matches for “{query.trim()}”
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((result) => (
                <li key={result.id}>
                  <Link
                    href={`/departments/${result.department_slug}?subject=${result.id}`}
                    onClick={() => setOpen(false)}
                    className="block px-4 py-2.5 transition-colors hover:bg-surface"
                  >
                    <p className="truncate text-sm font-medium text-brand-black">
                      {result.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {result.subject_name} · {result.department_name} ·{" "}
                      {formatCount(result.download_count)} downloads
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={seeAllResults}
            className="block w-full border-t border-border-soft px-4 py-2.5 text-center text-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue-soft"
          >
            See all results
          </button>
        </div>
      ) : null}
    </div>
  );
}
