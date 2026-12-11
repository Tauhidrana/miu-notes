"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, BookOpen, FileText } from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/departments", label: "Departments", icon: Building2 },
  { href: "/admin/subjects", label: "Subjects", icon: BookOpen },
  { href: "/admin/notes", label: "Notes", icon: FileText },
];

/**
 * Admin panel navigation.
 * The active item is derived from the current pathname.
 */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <>
      {LINKS.map((link) => {
        const isActive =
          link.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(link.href);
        const Icon = link.icon;

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-brand-blue-soft text-brand-blue"
                : "text-brand-black/70 hover:bg-surface hover:text-brand-black"
            }`}
          >
            <Icon aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">{link.label}</span>
          </Link>
        );
      })}
    </>
  );
}
