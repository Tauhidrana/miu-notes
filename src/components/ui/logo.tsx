import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SITE } from "@/lib/constants";

/**
 * The brand logo.
 *
 * Every variant is derived from `public/logo.png` by
 * `scripts/generate-logo-assets.mjs`, which crops the original artwork and
 * removes its white background. The design itself is never redrawn.
 *
 *   `logo-wordmark.png`  the "Miu" wordmark on a transparent background —
 *                       used in the header, where the tagline would be
 *                       unreadable at that size
 *   `logo-full.png`      the wordmark plus the "The Divine Light Guides Us."
 *                       tagline — used on the hero, the footer and the admin
 *                       login page, where there is room for it
 *
 * The intrinsic sizes below must match the pixels of the files. Next.js
 * reserves the layout box from these numbers while the browser paints the
 * file at its own size, so a mismatch clips the artwork or leaves a gap.
 */

export type LogoVariant = "wordmark" | "full";

/**
 * The intrinsic size of each source file, in pixels.
 *
 * These must match the files `scripts/generate-logo-assets.mjs` writes.
 * Next.js reserves the layout box from these numbers while the browser
 * paints the file at its own size, so a mismatch clips the artwork or
 * leaves a gap.
 */
const SOURCE_SIZE: Record<LogoVariant, { width: number; height: number }> = {
  wordmark: { width: 672, height: 251 },
  full: { width: 672, height: 314 },
};

/** The source file for each variant. */
const SOURCE_FILE: Record<LogoVariant, string> = {
  wordmark: "/brand/logo-wordmark.png",
  full: "/brand/logo-full.png",
};

/**
 * The logo image.
 *
 * `className` sizes the image itself, so `h-10` produces a forty-pixel-tall
 * logo rather than a forty-pixel-tall box with the artwork at an arbitrary
 * size inside it.
 *
 * `sizes` tells Next.js how wide the image will actually be drawn, so it
 * serves a small file instead of the full-resolution one. The header logo is
 * about 110px wide on a phone and 150px on a desktop, so the `w` hint is
 * much smaller than the source — which is what keeps the logo from
 * dominating the page weight.
 */
export function Logo({
  variant = "wordmark",
  className,
  priority = false,
  sizes = "(max-width: 640px) 110px, 150px",
}: {
  variant?: LogoVariant;
  className?: string;
  priority?: boolean;
  /** The rendered width, used to pick the right image size. */
  sizes?: string;
}) {
  const size = SOURCE_SIZE[variant];

  return (
    <Image
      src={SOURCE_FILE[variant]}
      alt={`${SITE.fullName} logo`}
      width={size.width}
      height={size.height}
      priority={priority}
      sizes={sizes}
      // `contain` keeps the artwork at its own proportions. The width is
      // left to the class so the logo scales with its container.
      className={cn("h-auto w-auto object-contain", className)}
    />
  );
}

/**
 * The logo wrapped in a link to the homepage.
 *
 * `className` is applied to the image, so a caller can say `h-9` and get a
 * nine-pixel-tall logo rather than a nine-pixel-tall anchor.
 */
export function LogoLink({
  variant = "wordmark",
  className,
  priority = false,
  sizes,
}: {
  variant?: LogoVariant;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Link
      href="/"
      aria-label={`${SITE.fullName} — home`}
      className="inline-flex shrink-0 items-center rounded-lg transition-opacity hover:opacity-80"
    >
      <Logo
        variant={variant}
        priority={priority}
        sizes={sizes}
        className={className}
      />
    </Link>
  );
}
