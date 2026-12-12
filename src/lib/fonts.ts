import { Inter, Hind_Siliguri } from "next/font/google";

/**
 * Typography.
 *
 * Inter carries the Latin text. Hind Siliguri is loaded with a `unicode-range`
 * that covers only the Bengali block, so the browser fetches it only when
 * Bengali text is actually on the page — on the common all-Latin path it
 * costs nothing.
 *
 * Both use `display: swap`, so a slow connection shows the fallback rather
 * than a blank page.
 */

export const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  subsets: ["bengali"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});
