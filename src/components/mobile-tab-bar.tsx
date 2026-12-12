"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, Home, LayoutGrid, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The mobile tab bar.
 *
 * It sits at the bottom of the viewport on phones, where the thumb already
 * is, and follows the home indicator through `env(safe-area-inset-bottom)`.
 * The bar is hidden on desktop, where the header carries the navigation.
 */

export function MobileTabBar() {
  const pathname = usePathname();

  const tabs = [
    { href: "/", label: "Home", Icon: Home },
    { href: "/departments", label: "Subjects", Icon: LayoutGrid },
    { href: "/search", label: "Search", Icon: Search },
    { href: "/recent", label: "Recent", Icon: Clock },
  ];

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-xl md:hidden"
    >
      <ul className="grid grid-cols-4 pb-[env(safe-area-inset-bottom,0px)]">
        {tabs.map(({ href, label, Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-[var(--tabbar-height)] flex-col items-center justify-center gap-1 transition-colors duration-[var(--duration-fast)]",
                  isActive ? "text-accent" : "text-muted hover:text-ink",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-[21px] transition-transform duration-[var(--duration-fast)]",
                    isActive && "scale-105",
                  )}
                  strokeWidth={isActive ? 2.1 : 1.75}
                />
                <span className="text-[10.5px] font-semibold leading-none">
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
