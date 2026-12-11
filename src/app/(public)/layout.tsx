import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { RecoveryRedirect } from "@/components/recovery-redirect";

/**
 * Layout for all public (student-facing) pages.
 * The admin panel uses its own layout under /admin.
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <RecoveryRedirect />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
