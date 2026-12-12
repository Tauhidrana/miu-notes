"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { formatCount } from "@/lib/constants";
import { cn } from "@/lib/utils";

/**
 * Debounced global search.
 *
 * Queries the `search_notes` RPC as the user types and shows a live dropdown.
 * On a desktop keyboard the whole field can be reached with Cmd/Ctrl+K, and
 * the last few queries are kept in `localStorage` so a student who returns to
 * the site does not have to retype the same subject name.
 */

type SearchResult = {
  id: string;
  title: string;
  file_name: string;
  download_count: number;
  /** The subject and department arrive as JSON objects from the RPC. */
  subject: { id: string; name: string; semester: number } | null;
  department: { id: string; slug: string; name: string } | null;
};

const RECENT_KEY = "miu-recent-searches";
const RECENT_LIMIT = 5;

/**
 * The empty list used as the server snapshot.
 *
 * `useSyncExternalStore` compares the snapshot with `Object.is` on every
 * render, so this constant must be the same array every time.
 */
const EMPTY_RECENT: string[] = [];

function readRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return EMPTY_RECENT;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_RECENT;

    const searches = parsed.filter(
      (value): value is string => typeof value === "string",
    );

    // The snapshot has to be referentially stable, so an unchanged list is
    // returned as the previous array rather than a new one.
    if (
      searches.length === cachedSearches.length &&
      searches.every((value, index) => value === cachedSearches[index])
    ) {
      return cachedSearches;
    }
    cachedSearches = searches;
    return cachedSearches;
  } catch {
    return EMPTY_RECENT;
  }
}

/** The last list returned by `readRecentSearches`. */
let cachedSearches: string[] = EMPTY_RECENT;

/** Called when the stored list changes, so subscribers re-read it. */
const recentListeners = new Set<() => void>();

function notifyRecentChanged() {
  recentListeners.forEach((listener) => listener());
}

function writeRecentSearches(searches: string[]) {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(searches));
  } catch {
    // A private-mode browser can refuse writes; the search still works.
  }
  notifyRecentChanged();
}

/**
 * The recent searches, read as an external store.
 *
 * `localStorage` is outside React, so it is read through
 * `useSyncExternalStore` rather than through an effect that copies it into
 * state. The subscription only fires when the stored list actually changes.
 */
function useRecentSearches(): string[] {
  return useSyncExternalStore(
    (onChange) => {
      // The `storage` event fires in other tabs when the list changes, and
      // `notifyRecentChanged` covers changes made in this tab.
      recentListeners.add(onChange);
      window.addEventListener("storage", onChange);
      return () => {
        recentListeners.delete(onChange);
        window.removeEventListener("storage", onChange);
      };
    },
    () => readRecentSearches(),
    // The server snapshot must be a stable value: `useSyncExternalStore`
    // compares it with `Object.is` on every render, so a fresh array would
    // report a change forever and loop.
    () => EMPTY_RECENT,
  );
}

export function GlobalSearch({
  variant = "hero",
  autoFocus = false,
}: {
  variant?: "hero" | "compact";
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const recent = useRecentSearches();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isHero = variant === "hero";

  // Debounce: wait 300ms after the last keystroke before querying.
  useEffect(() => {
    const trimmed = query.trim();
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
        setResults((data ?? []) as SearchResult[]);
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

  // Cmd/Ctrl+K focuses the field, and Escape clears it.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      if (event.key === "Escape" && document.activeElement === inputRef.current) {
        setQuery("");
        setResults([]);
        setOpen(false);
        inputRef.current?.blur();
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  /** Remembers a query so it can be offered again later. */
  const rememberSearch = useCallback((term: string) => {
    const trimmed = term.trim();
    if (trimmed.length < 2) return;

    const next = [
      trimmed,
      ...readRecentSearches().filter((item) => item !== trimmed),
    ].slice(0, RECENT_LIMIT);

    writeRecentSearches(next);
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    rememberSearch(trimmed);
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  /** Navigates to the full results page for the current query. */
  function seeAllResults() {
    const trimmed = query.trim();
    if (!trimmed) return;

    rememberSearch(trimmed);
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  function clearSearch() {
    setQuery("");
    setResults([]);
    setLoading(false);
    setOpen(false);
    inputRef.current?.focus();
  }

  const trimmedQuery = query.trim();
  const showPanel = open && trimmedQuery.length >= 2;
  const showRecent = open && trimmedQuery.length === 0 && recent.length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={submit} role="search" className="relative">
        <Search
          aria-hidden="true"
          strokeWidth={1.75}
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted",
            isHero ? "left-4 size-5" : "left-3.5 size-[18px]",
          )}
        />

        <input
          ref={inputRef}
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
          className={cn(
            "w-full rounded-xl border border-line bg-bg-raised text-ink shadow-sm transition placeholder:text-subtle",
            "focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/12",
            isHero
              ? "h-14 pl-12 pr-12 text-base sm:h-[60px] sm:text-lg"
              : "h-11 pl-10 pr-10 text-sm",
          )}
        />

        {trimmedQuery.length > 0 ? (
          <button
            type="button"
            onClick={clearSearch}
            aria-label="Clear search"
            className={cn(
              "absolute top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition-colors hover:bg-bg-inset hover:text-ink",
              isHero ? "right-3" : "right-2.5",
            )}
          >
            <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
        ) : null}
      </form>

      {/* The dropdown */}
      {showPanel || showRecent ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-line bg-bg-raised shadow-xl">
          {showRecent ? (
            <div className="p-2">
              <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                Recent searches
              </p>
              <ul>
                {recent.map((term) => (
                  <li key={term}>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        setOpen(true);
                        setLoading(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-muted transition-colors hover:bg-bg-inset hover:text-ink"
                    >
                      <Search aria-hidden="true" className="size-4" strokeWidth={1.75} />
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted">
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              Searching…
            </div>
          ) : results.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted">
              No matches for “{trimmedQuery}”
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((result) => (
                <li key={result.id}>
                  <Link
                    href={
                      result.department && result.subject
                        ? `/departments/${result.department.slug}/subjects/${result.subject.id}`
                        : `/notes/${result.id}`
                    }
                    onClick={() => {
                      rememberSearch(trimmedQuery);
                      setOpen(false);
                    }}
                    className="block px-4 py-2.5 transition-colors hover:bg-bg-inset"
                  >
                    <p className="truncate text-sm font-medium text-ink">
                      {result.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {result.subject?.name ?? "General"} ·{" "}
                      {result.department?.name ?? "MIU Notes"} ·{" "}
                      {formatCount(result.download_count)} downloads
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {showPanel ? (
            <button
              type="button"
              onClick={seeAllResults}
              className="block w-full border-t border-line px-4 py-2.5 text-center text-xs font-semibold text-accent transition-colors hover:bg-accent-soft"
            >
              See all results
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
