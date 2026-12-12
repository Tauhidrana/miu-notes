import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { isAdmin } from "@/lib/auth";
import { AdminNav, AdminNavRail } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { LogoLink } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | MIU Admin" },
  robots: { index: false, follow: false },
};

/**
 * Admin layout.
 *
 * Enforces the admin gate again on the server (in addition to the
 * middleware), so the panel can never be rendered for a non-admin.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await isAdmin();

  if (!admin) {
    redirect("/admin/login");
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg-subtle">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <LogoLink variant="mark" priority className="h-7 shrink-0" />

          <Link
            href="/admin"
            className="shrink-0 text-[15px] font-bold tracking-tight text-ink"
          >
            MIU <span className="text-accent">Admin</span>
          </Link>

          <div className="ml-auto flex min-w-0 items-center gap-1.5">
            <Link
              href="/"
              className="hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-bg-inset hover:text-ink sm:inline-flex"
            >
              <ExternalLink aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              View site
            </Link>

            <ThemeToggle compact />

            <AdminNav />

            <SignOutButton />
          </div>
        </div>

        <AdminNavRail />
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-line bg-bg-raised py-4 text-center text-xs text-muted">
        MIU Admin · Signed in as administrator
      </footer>
    </div>
  );
}
