import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDepartments } from "@/lib/data";

/**
 * The sitemap.
 *
 * Departments are read live so a newly added department appears without a
 * redeploy. Only the public routes are listed — the admin panel is excluded.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://miu-notes.vercel.app"
  ).replace(/\/+$/, "");

  const departments = await getDepartments().catch(() => []);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/departments`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/recent`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/search`, changeFrequency: "weekly", priority: 0.6 },
  ];

  const departmentRoutes: MetadataRoute.Sitemap = departments.map(
    (department) => ({
      url: `${base}/departments/${department.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }),
  );

  return [...staticRoutes, ...departmentRoutes];
}
