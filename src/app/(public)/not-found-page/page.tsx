import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

/**
 * Dedicated route the proxy rewrites to when a note does not exist or is no
 * longer published.
 *
 * The proxy rewrites the request here before rendering starts. This route
 * then raises `notFound()`, which renders the app's styled 404 screen. Because
 * the route runs at request time (see `instant = false` below) the 404 status
 * is decided before the response starts streaming, so clients and crawlers
 * receive a genuine 404 rather than a soft one.
 */
export const instant = false;

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default async function NoteNotFoundRoute() {
  await connection();
  notFound();
}
