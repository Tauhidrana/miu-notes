import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { SITE } from "@/lib/constants";
import "./globals.css";

/** Poppins matches the rounded sans-serif feel of the MIU logo. */
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/**
 * Root layout: font, metadata and the shared site chrome.
 * `metadataBase` is set so Open Graph / Twitter images resolve to absolute URLs.
 */
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s | ${SITE.name} Notes`,
  },
  description: SITE.description,
  keywords: [
    "MIU Notes",
    "Bangladesh diploma notes",
    "polytechnic notes",
    "engineering notes",
    "lecture notes Bangladesh",
    "semester notes",
  ],
  openGraph: {
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    url: "/",
    siteName: SITE.fullName,
    images: [
      {
        url: "/logo.png",
        width: 1254,
        height: 1254,
        alt: `${SITE.name} logo`,
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    images: ["/logo.png"],
  },
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white text-brand-black">
        {children}
      </body>
    </html>
  );
}
