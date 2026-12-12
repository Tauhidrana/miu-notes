"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Clock, Home, LayoutGrid, Menu, Search, X } from "lucide-react";
import { LogoLink } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The site header.
 *
 * The same bar serves every breakpoint. On a phone it shows the mark, a
 * search action and the menu button; on a wider screen it shows the full
 * navigation inline. The bar is sticky so search is always within reach.
 */

const NAV = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/departments", label: "Departments", Icon: LayoutGrid },
  { href: "/recent", label: "Recent", Icon: Clock },
  { href: "/search", label: "Search", Icon: Search },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // The menu is an overlay, so the page behind it must not scroll.
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  // Escape closes the menu.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[var(--header-height)] max-w-6xl items-center gap-2 px-4 sm:px-6">
        <LogoLink priority className="h-8 sm:h-9" />

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.map(({ href, label }) => {
            const isActive =
              href === "/" ? pathname === "/" : pathname.startsWith(href);

            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-[var(--duration-fast)]",
                  isActive
                    ? "bg-bg-inset text-ink"
                    : "text-muted hover:bg-bg-inset hover:text-ink",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          {/* The search shortcut hint is desktop-only; on a phone the
              bottom tab bar and the menu both reach search. */}
          <Link
            href="/search"
            aria-label="Search notes"
            className="inline-flex size-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-bg-inset hover:text-ink md:hidden"
          >
            <Search aria-hidden="true" className="size-[19px]" strokeWidth={1.75} />
          </Link>

          <ThemeToggle compact className="hidden sm:inline-flex" />

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X aria-hidden="true" />
            ) : (
              <Menu aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {/* The mobile menu */}
      {menuOpen ? (
        <div
          id="mobile-menu"
          className="animate-[miu-fade-in_var(--duration-base)_var(--ease-out)] border-t border-line bg-bg-raised md:hidden"
        >
          <nav aria-label="Mobile" className="mx-auto max-w-6xl space-y-1 px-4 py-4">
            {NAV.map(({ href, label, Icon }) => {
              const isActive =
                href === "/" ? pathname === "/" : pathname.startsWith(href);

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors",
                    isActive ? "bg-accent-soft text-accent" : "text-ink hover:bg-bg-inset",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                  {label}
                </Link>
              );
            })}

            <div className="flex items-center justify-between gap-3 pt-3 sm:hidden">
              <span className="text-sm font-medium text-muted">Theme</span>
              <ThemeToggle />
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
