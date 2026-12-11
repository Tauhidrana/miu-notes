import Link from "next/link";
import { Compass } from "lucide-react";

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
      <span
        aria-hidden="true"
        className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-blue-soft text-brand-blue"
      >
        <Compass className="h-8 w-8" />
      </span>

      <p className="mt-6 text-sm font-semibold tracking-wide text-brand-blue">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-brand-black sm:text-3xl">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        The note you are looking for may have been removed, renamed, or is not
        published yet. Try browsing by department or semester instead.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-brand-blue px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Back to home
        </Link>
        <Link
          href="/departments"
          className="rounded-xl border border-border-soft bg-white px-5 py-3 text-sm font-semibold text-brand-black transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
        >
          Browse departments
        </Link>
      </div>
    </div>
  );
}
