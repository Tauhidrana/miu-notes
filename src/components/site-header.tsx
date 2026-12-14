"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Clock, LayoutGrid, Menu, Search, X } from "lucide-react";
import { LogoLink } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The site header.
 *
 * The same bar serves every breakpoint, but the content changes with the
 * space available: a phone gets the wordmark, a search action and a menu
 * button; a tablet and up get an inline search field and the full
 * navigation. The bar is sticky so search is always within reach, and it
 * carries a bottom hairline that only appears once the page has scrolled,
 * which keeps the top of the page visually calm.
 */

const NAV = [
  { href: "/departments", label: "Departments", Icon: LayoutGrid },
  { href: "/recent", label: "Recent", Icon: Clock },
];

export function SiteHeader() {
  const pathname = usePathname();

  /*
   * The drawer is closed whenever the route changes.
   *
   * The open state is kept in a child component that is remounted with the
   * pathname as its key, so a navigation resets it without an effect that
   * calls `setState` — which would render the tree twice on every route
   * change. Every link in the drawer also closes it directly, so the reset
   * only matters for the browser's back and forward buttons.
   */
  return <HeaderBody key={pathname} pathname={pathname} />;
}

function HeaderBody({
  pathname,
}: {
  pathname: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // The menu is an overlay, so the page behind it must not scroll.
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  // Escape closes the menu and returns focus to the button that opened it.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape" || !menuOpen) return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // A hairline appears under the header once the page has scrolled.
  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 4);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Move focus into the drawer when it opens, so the keyboard follows.
  useEffect(() => {
    if (menuOpen) drawerRef.current?.focus();
  }, [menuOpen]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-bg/85 backdrop-blur-xl transition-[border-color,box-shadow] duration-[var(--duration-base)]",
        scrolled ? "border-line shadow-sm" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-[var(--header-height)] max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
        {/*
          The wordmark sits on the left. It is sized in pixels rather than
          with a responsive font size, because the artwork itself has to
          stay a predictable height next to the navigation.
        */}
        <LogoLink priority className="h-9 sm:h-10 lg:h-11" sizes="(max-width: 640px) 100px, 140px" />

        {/* Desktop navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 lg:flex"
        >
          {NAV.map(({ href, label, Icon }) => {
            const isActive = pathname.startsWith(href);

            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors duration-[var(--duration-fast)]",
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

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {/*
            The inline search field is the primary way to search on a
            desktop. On a phone the icon button below reaches the same
            page, and the hero has its own prominent field.
          */}
          <form action="/search" className="hidden lg:block">
            <label htmlFor="header-search" className="sr-only">
              Search notes
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
                strokeWidth={1.75}
              />
              <input
                id="header-search"
                name="q"
                type="search"
                placeholder="Search notes…"
                className="h-10 w-56 rounded-xl border border-line bg-bg-raised pl-9 pr-3 text-sm text-ink transition-[border-color,box-shadow,width] duration-[var(--duration-fast)] placeholder:text-subtle hover:border-line-strong focus:w-72 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/12"
              />
            </div>
          </form>

          {/* The search shortcut is for the small screens only. */}
          <Link
            href="/search"
            aria-label="Search notes"
            className="inline-flex size-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-bg-inset hover:text-ink lg:hidden"
          >
            <Search aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </Link>

          <ThemeToggle compact className="hidden sm:inline-flex" />

          <Button
            ref={menuButtonRef}
            variant="ghost"
            size="icon"
            className="lg:hidden"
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
        <>
          {/* A dimmed backdrop; tapping it closes the drawer. */}
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 bg-ink/25 backdrop-blur-[2px] lg:hidden"
          />

          <div
            id="mobile-menu"
            ref={drawerRef}
            tabIndex={-1}
            className="animate-[miu-fade-in_var(--duration-base)_var(--ease-out)] fixed inset-x-0 top-[var(--header-height)] z-40 max-h-[calc(100dvh-var(--header-height))] overflow-y-auto border-b border-line bg-bg-raised shadow-lg lg:hidden"
          >
            <nav aria-label="Mobile" className="px-4 py-4">
              <ul className="space-y-1">
                {[
                  { href: "/", label: "Home", Icon: LayoutGrid },
                  ...NAV,
                  { href: "/search", label: "Search", Icon: Search },
                ].map(({ href, label, Icon }) => {
                  const isActive =
                    href === "/" ? pathname === "/" : pathname.startsWith(href);

                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors",
                          isActive
                            ? "bg-accent-soft text-accent"
                            : "text-ink hover:bg-bg-inset",
                        )}
                      >
                        <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 sm:hidden">
                <span className="text-sm font-medium text-muted">Appearance</span>
                <ThemeToggle />
              </div>
            </nav>
          </div>
        </>
      ) : null}
    </header>
  );
}
