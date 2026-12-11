/**
 * Layout for the admin auth pages (login, forbidden).
 * These render without the admin chrome so they are usable when signed out.
 */
export default function AdminAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
