import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { Toaster } from "@/components/ui/toaster";
import { RecoveryRedirect } from "@/components/recovery-redirect";

/**
 * Layout for all public (student-facing) pages.
 *
 * The admin panel uses its own layout under /admin.
 *
 * The bottom padding on the main element clears the mobile tab bar, so the
 * last item in a list is never hidden behind it.
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-on-accent"
      >
        Skip to content
      </a>

      <RecoveryRedirect />
      <SiteHeader />

      <main id="main" className="flex-1 pb-[calc(var(--tabbar-height)+1rem)] md:pb-0">
        {children}
      </main>

      <SiteFooter />
      <MobileTabBar />
      <Toaster />
    </>
  );
}
