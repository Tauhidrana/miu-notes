"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { searchStaticNotes } from "@/lib/data";
import { cn } from "@/lib/utils";

export function GlobalSearch({
  variant = "hero",
  autoFocus = false,
}: {
  variant?: "hero" | "compact";
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const trimmed = query.trim();
  const results = trimmed.length >= 2 ? searchStaticNotes(trimmed).slice(0, 8) : [];
  const isHero = variant === "hero";

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!trimmed) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={submit} role="search" className="relative">
        <Search aria-hidden="true" strokeWidth={1.75} className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted", isHero ? "left-4 size-5" : "left-3.5 size-[18px]")} />
        <input
          ref={inputRef}
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search subjects…"
          aria-label="Search subjects"
          className={cn("w-full rounded-xl border border-line bg-bg-raised text-ink shadow-sm transition placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/12", isHero ? "h-14 pl-12 pr-12 text-base sm:h-[60px] sm:text-lg" : "h-11 pl-10 pr-10 text-sm")}
        />
        {trimmed ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOpen(false);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className={cn("absolute top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:bg-bg-inset", isHero ? "right-3" : "right-2.5")}
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </form>
      {open && trimmed.length >= 2 ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-line bg-bg-raised shadow-xl">
          {results.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted">No matches for “{trimmed}”</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((result) => (
                <li key={result.id}>
                  <a
                    href={result.driveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block px-4 py-2.5 transition-colors hover:bg-bg-inset"
                  >
                    <p className="truncate text-sm font-medium text-ink">{result.title}</p>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              router.push(`/search?q=${encodeURIComponent(trimmed)}`);
            }}
            className="block w-full border-t border-line px-4 py-2.5 text-center text-xs font-semibold text-accent hover:bg-accent-soft"
          >
            See all results
          </button>
        </div>
      ) : null}
    </div>
  );
}
