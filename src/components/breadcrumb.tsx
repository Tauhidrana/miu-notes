import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/**
 * Breadcrumb navigation used on detail pages.
 */
export function Breadcrumb({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <li>
          <Link href="/" className="transition-colors hover:text-brand-blue">
            Home
          </Link>
        </li>
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
            <ChevronLeft
              aria-hidden="true"
              className="h-3.5 w-3.5 rotate-180 text-border-soft"
            />
            {item.href ? (
              <Link
                href={item.href}
                className="transition-colors hover:text-brand-blue"
              >
                {item.label}
              </Link>
            ) : (
              <span className="font-medium text-brand-black">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
