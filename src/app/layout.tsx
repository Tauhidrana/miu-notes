import type { Metadata, Viewport } from "next";
import { inter, hindSiliguri } from "@/lib/fonts";
import { SITE } from "@/lib/constants";
import { ThemeProvider, themeInitScript } from "@/components/theme-provider";
import { ServiceWorkerRegistrar } from "@/components/service-worker-registrar";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

/**
 * Root layout: fonts, metadata and the shared site chrome.
 *
 * `metadataBase` is set so Open Graph / Twitter images resolve to absolute
 * URLs, which is required for link previews to work in chat apps.
 */
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://miu-notes.vercel.app",
  ),
  title: {
    default: `${SITE.fullName} — ${SITE.tagline}`,
    template: `%s | ${SITE.fullName}`,
  },
  description: SITE.description,
  applicationName: SITE.fullName,
  keywords: [
    "MIU Notes",
    "Bangladesh diploma notes",
    "polytechnic notes",
    "engineering notes",
    "lecture notes Bangladesh",
    "semester notes",
    "lab sheet",
    "exam materials",
  ],
  authors: [{ name: SITE.fullName }],
  creator: SITE.fullName,
  /*
   * No `alternates.canonical` here on purpose.
   *
   * A canonical declared in the root layout is inherited by every page, so
   * each subpage would claim the homepage as its canonical URL — which tells
   * a crawler the page is a duplicate of "/".
   *
   * Next.js does not emit a canonical on its own, so each public route
   * declares its own self-referencing one. `metadataBase` turns the relative
   * path into an absolute URL.
   */
  openGraph: {
    type: "website",
    locale: "en_BD",
    url: "/",
    siteName: SITE.fullName,
    title: `${SITE.fullName} — ${SITE.tagline}`,
    description: SITE.description,
    images: [
      {
        url: "/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: `${SITE.fullName} — ${SITE.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.fullName} — ${SITE.tagline}`,
    description: SITE.description,
    images: ["/brand/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/brand/favicon.png", type: "image/png", sizes: "64x64" },
      { url: "/brand/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/brand/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${hindSiliguri.variable} h-full`}
    >
      <head>
        {/*
          Applies the saved theme before the first paint, so a visitor who
          prefers dark mode never sees a flash of the light theme.
        */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-bg text-ink antialiased">
        <ThemeProvider>
          {children}
          <ServiceWorkerRegistrar />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
