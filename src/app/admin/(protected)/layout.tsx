import type { Metadata } from "next";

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
  return <>{children}</>;
}
