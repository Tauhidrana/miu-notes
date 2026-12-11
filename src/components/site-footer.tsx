import Link from "next/link";
import Image from "next/image";
import { SITE, SITE_COPY_YEAR } from "@/lib/constants";

/**
 * Site footer. Contains the small "Admin" link required by the spec —
 * deliberately not part of the main header navigation.
 */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border-soft bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 sm:flex-row sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <Image
            src="/logo.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-md object-contain"
          />
          <div className="text-sm">
            <p className="font-semibold text-brand-black">{SITE.fullName}</p>
            <p className="text-xs text-muted">{SITE.tagline}</p>
          </div>
        </div>

        <nav aria-label="Footer" className="flex items-center gap-5 text-sm text-muted">
          <Link href="/departments" className="transition-colors hover:text-brand-blue">
            Departments
          </Link>
          <Link href="/search" className="transition-colors hover:text-brand-blue">
            Search
          </Link>
          <Link
            href="/admin"
            className="transition-colors hover:text-brand-blue"
            title="Administrator access"
          >
            Admin
          </Link>
        </nav>
      </div>

      <div className="border-t border-border-soft py-4 text-center text-xs text-muted">
        © {SITE_COPY_YEAR} {SITE.fullName}. Built for Bangladeshi diploma
        students.
      </div>
    </footer>
  );
}
