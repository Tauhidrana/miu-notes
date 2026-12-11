import Link from "next/link";
import Image from "next/image";
import { SITE, NAV_LINKS } from "@/lib/constants";

/**
 * Site header: logo + primary navigation.
 * The Admin link lives in the footer only, so it is intentionally absent here.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border-soft bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label={`${SITE.name} home`}
        >
          <Image
            src="/logo.png"
            alt={`${SITE.name} logo`}
            width={36}
            height={36}
            priority
            className="h-9 w-9 rounded-lg object-contain"
          />
          <span className="text-lg font-bold tracking-tight text-brand-black">
            {SITE.name}
            <span className="ml-1.5 hidden text-xs font-medium text-muted sm:inline">
              Notes
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-2.5 py-2 text-sm font-medium text-brand-black/70 transition-colors hover:bg-surface hover:text-brand-black sm:px-3"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
