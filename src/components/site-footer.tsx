import Link from "next/link";
import { SITE, SITE_COPY_YEAR } from "@/lib/constants";
import { LogoLink } from "@/components/ui/logo";

/**
 * Site footer.
 *
 * The Admin link lives here rather than in the header, so the public
 * navigation stays focused on browsing.
 */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-bg-subtle">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:justify-between">
          <div className="max-w-xs">
            <LogoLink variant="horizontal" className="h-8" />
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Free lecture notes, lab sheets and exam materials for every
              department of the Diploma in Engineering programme.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-6 sm:gap-x-16">
            <nav aria-label="Browse">
              <h2 className="mb-3 text-[13px] font-bold text-ink">Browse</h2>
              <ul className="space-y-2.5 text-[13px] text-muted">
                <li>
                  <Link href="/departments" className="transition-colors hover:text-accent">
                    Departments
                  </Link>
                </li>
                <li>
                  <Link href="/non-departmental" className="transition-colors hover:text-accent">
                    Non-Departmental
                  </Link>
                </li>
                <li>
                  <Link href="/search" className="transition-colors hover:text-accent">
                    Search
                  </Link>
                </li>
                <li>
                  <Link href="/recent" className="transition-colors hover:text-accent">
                    Recently added
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Account">
              <h2 className="mb-3 text-[13px] font-bold text-ink">Account</h2>
              <ul className="space-y-2.5 text-[13px] text-muted">
                <li>
                  <Link
                    href="/admin"
                    className="transition-colors hover:text-accent"
                    title="Administrator access"
                  >
                    Admin sign in
                  </Link>
                </li>
                <li>
                  <Link href="/admin/reset-password" className="transition-colors hover:text-accent">
                    Reset password
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-8 border-t border-line pt-6 text-[12px] text-muted">
          © {SITE_COPY_YEAR} {SITE.fullName}. {SITE.tagline} Built for
          Bangladeshi diploma students.
        </div>
      </div>
    </footer>
  );
}
