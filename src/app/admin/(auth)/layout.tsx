import { LogoLink } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/**
 * Layout for the admin auth pages (login, forbidden).
 *
 * These render without the admin chrome so they are usable when signed out,
 * but they still carry the brand and the theme switch.
 */
export default function AdminAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg-subtle">
      <header className="px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <LogoLink priority className="h-8" />
          <ThemeToggle compact />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6">
        {children}
      </main>
    </div>
  );
}
