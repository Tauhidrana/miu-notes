import Link from "next/link";
import { LogoLink } from "@/components/ui/logo";

/**
 * The branded 404 screen.
 *
 * Shared by the root `not-found.tsx` (unmatched URLs) and the
 * `/not-found-page` route the proxy rewrites to when a note is missing or
 * unpublished. Keeping one component means the 404 experience is identical
 * no matter which path produced it.
 */
export default function NotFoundScreen() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <LogoLink variant="mark" priority className="h-12 w-auto" />

      <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-accent">
        Error 404
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        The note you are looking for may have been removed, renamed, or is not
        published yet. Try browsing by department or semester instead.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
        >
          Back to home
        </Link>
        <Link
          href="/departments"
          className="inline-flex h-11 items-center rounded-xl border border-line bg-bg-raised px-5 text-sm font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
        >
          Browse departments
        </Link>
      </div>
    </div>
  );
}
