import type { Metadata } from "next";
import { connection } from "next/server";
import NotFoundScreen from "@/components/not-found-screen";

/**
 * Dedicated route the proxy rewrites to when a note does not exist or is no
 * longer published.
 *
 * The rewrite happens before rendering starts, so the proxy can set the HTTP
 * status to 404 on the response. The route renders at request time
 * (`connection()` plus `instant = false`) so it is never served from a
 * prerendered cache entry, which would override the status with a 200.
 */
export const instant = false;

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default async function NoteNotFoundRoute() {
  await connection();
  return <NotFoundScreen />;
}
