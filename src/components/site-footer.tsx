import Link from "next/link";
import { SITE, SITE_COPY_YEAR } from "@/lib/constants";
import { Logo } from "@/components/ui/logo";

/**
 * Site footer.
 *
 * The full logo with the tagline sits here, where there is room for it to be
 * read. The Admin link lives in the footer rather than the header, so the
 * public navigation stays focused on browsing.
 */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-bg-subtle">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="flex flex-col gap-10 sm:flex-row sm:justify-between sm:gap-12">
          <div className="max-w-xs">
            {/*
              The full lockup: the wordmark with the tagline underneath.
              It is rendered as a plain image rather than a link, because the
              footer is not the way back to the homepage.
            */}
            <Logo variant="full" className="h-16 w-auto" sizes="180px" />

            <p className="mt-4 text-sm leading-relaxed text-muted">
              Free lecture notes, lab sheets and exam materials for every
              department of the Diploma in Engineering programme.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-8 sm:gap-x-16">
            <nav aria-label="Browse">
              <h2 className="mb-3.5 text-[13px] font-bold uppercase tracking-wider text-ink">
                Browse
              </h2>
              <ul className="space-y-3 text-sm text-muted">
                <li>
                  <Link
                    href="/departments"
                    className="inline-flex min-h-8 items-center transition-colors hover:text-accent"
                  >
                    Departments
                  </Link>
                </li>
                <li>
                  <Link
                    href="/non-departmental"
                    className="inline-flex min-h-8 items-center transition-colors hover:text-accent"
                  >
                    Non-Departmental
                  </Link>
                </li>
                <li>
                  <Link
                    href="/search"
                    className="inline-flex min-h-8 items-center transition-colors hover:text-accent"
                  >
                    Search
                  </Link>
                </li>
                <li>
                  <Link
                    href="/recent"
                    className="inline-flex min-h-8 items-center transition-colors hover:text-accent"
                  >
                    Recently added
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Account">
              <h2 className="mb-3.5 text-[13px] font-bold uppercase tracking-wider text-ink">
                Account
              </h2>
              <ul className="space-y-3 text-sm text-muted">
                <li>
                  <Link
                    href="/admin"
                    className="inline-flex min-h-8 items-center transition-colors hover:text-accent"
                  >
                    Admin sign in
                  </Link>
                </li>
                <li>
                  <Link
                    href="/admin/reset-password"
                    className="inline-flex min-h-8 items-center transition-colors hover:text-accent"
                  >
                    Reset password
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {SITE_COPY_YEAR} {SITE.fullName}. {SITE.tagline}
          </p>
          <p>Built for Bangladeshi diploma students.</p>
        </div>
      </div>
    </footer>
  );
}
