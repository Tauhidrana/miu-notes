"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Building2, FileText, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Admin panel navigation.
 *
 * On a wide screen the items sit inline in the header. Below the `md`
 * breakpoint they become a scrollable rail under the header, which keeps
 * every destination one tap away without a hamburger menu.
 */

const LINKS = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/notes", label: "Notes", Icon: FileText },
  { href: "/admin/subjects", label: "Subjects", Icon: BookOpen },
  { href: "/admin/departments", label: "Departments", Icon: Building2 },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop: inline in the header */}
      <nav aria-label="Admin" className="hidden items-center gap-0.5 lg:flex">
        {LINKS.map(({ href, label, Icon }) => {
          const isActive =
            href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors duration-[var(--duration-fast)]",
                isActive
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:bg-bg-inset hover:text-ink",
              )}
            >
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

/**
 * The admin navigation rail for small screens.
 *
 * Rendered as a separate row beneath the header rather than inside it, so the
 * four destinations stay legible at 360px instead of collapsing into icons.
 */
export function AdminNavRail() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin"
      className="min-w-0 overflow-hidden border-b border-line bg-bg-raised lg:hidden"
    >
      {/*
        The negative margin lets the rail run to the edge of the screen while
        the first and last chips still line up with the page padding. The
        `min-w-0` on the list is what lets it shrink below its content width
        so the horizontal scroll stays inside the rail instead of widening the
        whole document.
      */}
      <ul className="no-scrollbar flex w-full min-w-0 gap-1 overflow-x-auto px-4 py-2">
        {LINKS.map(({ href, label, Icon }) => {
          const isActive =
            href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors",
                  isActive
                    ? "bg-accent-soft text-accent"
                    : "text-muted hover:bg-bg-inset hover:text-ink",
                )}
              >
                <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
