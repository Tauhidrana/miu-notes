import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SITE } from "@/lib/constants";

/**
 * The brand logo.
 *
 * Four source files are used:
 *
 *   `miu-logo-horizontal.svg`      the mark and the NOTES wordmark side by side
 *   `miu-logo-horizontal-dark.svg` the same, with the ink swapped to white
 *   `miu-mark.svg`                 the icon-only crop
 *   `miu-mark-dark.svg`            the same, with the ink swapped to white
 *
 * The horizontal lockup exists because the official artwork stacks the
 * wordmark underneath the mark. In a 36-pixel header that makes the wordmark
 * about six pixels tall — too small to read. Setting the two side by side
 * keeps every element legible without redrawing, recolouring or stretching
 * any part of the logo.
 *
 * The dark variants are separate files rather than one file plus a CSS
 * filter, because a filter would also recolour the blue swoosh. Swapping the
 * whole file leaves the blue exactly as the designer drew it.
 *
 * Every image declares an explicit width and height, so the space is
 * reserved before the file arrives and the layout never shifts.
 */

type LogoVariant = "full" | "mark" | "horizontal";

/**
 * The intrinsic size of each source file.
 *
 * These must match the `width`/`height` attributes of the SVG exactly.
 * Next.js reserves the layout box from these numbers while the browser paints
 * the file at its own intrinsic size, so a mismatch clips the artwork: a box
 * narrower than the file cuts off the right-hand end of the wordmark.
 */
const SOURCE_SIZE: Record<LogoVariant, { width: number; height: number }> = {
  full: { width: 1080, height: 680 },
  horizontal: { width: 760, height: 150 },
  mark: { width: 448, height: 188 },
};

/** The source file for each variant. */
const SOURCE_FILE: Record<LogoVariant, { light: string; dark: string }> = {
  full: {
    light: "/brand/miu-logo-full.svg",
    dark: "/brand/miu-logo-full-dark.svg",
  },
  horizontal: {
    light: "/brand/miu-logo-horizontal.svg",
    dark: "/brand/miu-logo-horizontal-dark.svg",
  },
  mark: {
    light: "/brand/miu-mark.svg",
    dark: "/brand/miu-mark-dark.svg",
  },
};

export function Logo({
  variant = "horizontal",
  className,
  priority = false,
}: {
  /** `horizontal` shows the lockup, `mark` shows the icon only. */
  variant?: LogoVariant;
  className?: string;
  priority?: boolean;
}) {
  const size = SOURCE_SIZE[variant];

  return (
    <Image
      src={SOURCE_FILE[variant].light}
      alt={`${SITE.fullName} logo`}
      width={size.width}
      height={size.height}
      priority={priority}
      // The light file is hidden in the dark theme; the dark file takes over.
      className={cn("w-auto object-contain dark:hidden", className)}
    />
  );
}

/**
 * The dark-theme counterpart of {@link Logo}.
 *
 * Both are rendered and the theme picks one, so the swap happens in CSS
 * without a flash and without a hydration mismatch.
 */
export function LogoDark({
  variant = "horizontal",
  className,
}: {
  variant?: LogoVariant;
  className?: string;
}) {
  const size = SOURCE_SIZE[variant];

  return (
    <Image
      src={SOURCE_FILE[variant].dark}
      alt=""
      width={size.width}
      height={size.height}
      className={cn("hidden w-auto object-contain dark:block", className)}
    />
  );
}

/**
 * The logo wrapped in a link to the homepage.
 *
 * `className` sizes the image, not the link, so a caller can say `h-8` and
 * get an eight-pixel-tall logo rather than an eight-pixel-tall anchor.
 */
export function LogoLink({
  variant = "horizontal",
  className,
  priority = false,
}: {
  variant?: LogoVariant;
  /** Applied to the image itself, so the size is set on the asset. */
  className?: string;
  priority?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label={`${SITE.fullName} — home`}
      className="inline-flex shrink-0 items-center rounded-lg transition-opacity hover:opacity-80"
    >
      <Logo variant={variant} priority={priority} className={className} />
      <LogoDark variant={variant} className={className} />
    </Link>
  );
}
