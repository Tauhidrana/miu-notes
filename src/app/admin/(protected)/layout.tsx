import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { isAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { SITE } from "@/lib/constants";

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
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="sticky top-0 z-40 border-b border-border-soft bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt={`${SITE.name} logo`}
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg object-contain"
            />
            <span className="text-base font-bold tracking-tight text-brand-black">
              MIU <span className="text-brand-blue">Admin</span>
            </span>
          </Link>

          <nav aria-label="Admin" className="flex items-center gap-1 sm:gap-2">
            <AdminNav />
            <SignOutButton />
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-border-soft bg-white py-4 text-center text-xs text-muted">
        MIU Admin · Signed in as administrator
      </footer>
    </div>
  );
}
