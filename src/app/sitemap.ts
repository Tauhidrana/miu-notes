import type { MetadataRoute } from "next";
import { getAllStaticNotes } from "@/lib/data";

/**
 * The sitemap.
 *
 * Departments are read live so a newly added department appears without a
 * redeploy. Only the public routes are listed — the admin panel is excluded.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://miu-notes.vercel.app"
  ).replace(/\/+$/, "");

  const notes = getAllStaticNotes();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/search`, changeFrequency: "weekly", priority: 0.6 },
  ];
  const noteRoutes: MetadataRoute.Sitemap = notes.map((note) => ({
    url: `${base}/notes/${note.id}`,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...noteRoutes];
}
