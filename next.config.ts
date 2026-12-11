import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  env: {
    // The copyright year is resolved once at build time and inlined into the
    // bundle, so every prerender and render pass sees the identical value.
    // Reading the clock inside a Server Component instead makes the value
    // differ between the prerender worker and the render worker, which
    // Next.js's Cache Components check reports as an unstable value.
    NEXT_PUBLIC_SITE_COPY_YEAR: String(new Date().getFullYear()),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
