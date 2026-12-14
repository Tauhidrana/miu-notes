/**
 * Derives every brand asset from the original `public/logo.png`.
 *
 * The source file is the artwork of record: it is never edited, redrawn or
 * recoloured. This script only crops, re-sizes and composes it.
 *
 * Outputs (all in `public/brand/`):
 *
 *   logo-wordmark.png      wordmark only, transparent background — the header
 *   logo-full.png          wordmark + tagline, transparent background — hero,
 *                          footer and the admin login page
 *   favicon.png            64x64 icon
 *   apple-touch-icon.png   180x180 icon
 *   icon-192.png           192x192 home-screen icon
 *   icon-512.png           512x512 home-screen icon
 *   icon-maskable-192.png  192x192 maskable icon (artwork inside the safe zone)
 *   icon-maskable-512.png  512x512 maskable icon
 *   og-image.png           1200x630 share card
 *
 * The measurements below were read off the source image itself (see
 * `scripts/verify-logo-bands.mjs`): the artwork occupies x 304–975, the
 * wordmark band is y 486–726 and the tagline band is y 744–791. Cropping to
 * those bounds is what produces a tightly cropped header wordmark and a full
 * lockup for the hero — without any hand-drawn geometry.
 *
 * Run with: node scripts/generate-logo-assets.mjs
 */

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const brand = join(root, "public", "brand");
const source = join(root, "public", "logo.png");

/**
 * The artwork bounds inside the 1254x1254 source, measured from the pixels.
 *
 * `wordmark` is the big "Miu" lockup and `tagline` is the small
 * "The Divine Light Guides Us." line underneath it.
 *
 * The wordmark runs from y 480 to y 725 (the arrow swoosh descends to
 * 725) and the tagline starts at y 744, so the crop stops at 730 and
 * leaves the gap between the two out of the picture. Without that the
 * header logo carries a strip of dead space and the tagline appears to
 * bleed out of the bottom of the wordmark.
 */
const BOUNDS = {
  wordmark: { left: 300, top: 476, width: 680, height: 254 },
  tagline: { left: 300, top: 740, width: 680, height: 54 },
};

/** The full lockup: wordmark plus the tagline band below it. */
const FULL = {
  left: 300,
  top: 476,
  width: 680,
  height: 318,
};

const BRAND_BLUE = { r: 31, g: 94, b: 255, alpha: 1 };
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const PAPER = { r: 244, g: 247, b: 255, alpha: 1 };

/**
 * Removes the white background.
 *
 * The source is a flat white backdrop, so the background is recovered with a
 * luminance-key rather than a flood fill: a pixel is treated as background
 * when it is close enough to white, and the alpha is ramped across a narrow
 * band so the edges of the artwork stay smooth instead of getting a jagged
 * fringe. Dark artwork is untouched, and the faint anti-aliasing around the
 * letters fades out rather than turning into a grey halo.
 */
async function transparent(input) {
  return sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
    .then(({ data, info }) => {
      const { width, height, channels } = info;

      for (let i = 0; i < width * height; i++) {
        const o = i * channels;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];

        // How close this pixel is to pure white.
        const whiteness = Math.min(r, g, b);

        let alpha = 255;
        if (whiteness >= 250) {
          alpha = 0;
        } else if (whiteness > 225) {
          // A soft ramp over the last few steps of near-white so the
          // anti-aliased edge of the artwork fades out cleanly.
          alpha = Math.round(((250 - whiteness) / 25) * 255);
        }

        // Un-premultiply toward the surviving colour so a semi-transparent
        // edge keeps the hue of the artwork rather than drifting to white.
        if (alpha > 0 && alpha < 255) {
          const scale = 255 / alpha;
          data[o] = Math.min(255, Math.round(r * scale));
          data[o + 1] = Math.min(255, Math.round(g * scale));
          data[o + 2] = Math.min(255, Math.round(b * scale));
        }

        data[o + 3] = alpha;
      }

      return sharp(data, { raw: { width, height, channels: 4 } })
        .png()
        .toBuffer();
    });
}

/** Reads the source and crops it to the given bounds. */
async function crop(bounds) {
  return sharp(source)
    .extract({
      left: bounds.left,
      top: bounds.top,
      width: bounds.width,
      height: bounds.height,
    })
    .png()
    .toBuffer();
}

/**
 * Scales a buffer to a target width, keeping the aspect ratio.
 */
async function scaled(buffer, width) {
  return sharp(buffer)
    .resize(width, undefined, { fit: "inside", withoutEnlargement: false })
    .png()
    .toBuffer();
}

/**
 * Centres artwork on a square plate.
 *
 * `fill` is the fraction of the plate the artwork is allowed to occupy. A
 * maskable icon uses a smaller value so the artwork stays inside the safe
 * zone that Android may crop to.
 */
async function plate(artwork, size, background, fill) {
  const inner = Math.round(size * fill);
  const resized = await sharp(artwork)
    .resize(inner, undefined, { fit: "inside", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const meta = await sharp(resized).metadata();
  const artworkHeight = meta.height ?? inner;
  const artworkWidth = meta.width ?? inner;

  return sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([
      {
        input: resized,
        top: Math.round((size - artworkHeight) / 2),
        left: Math.round((size - artworkWidth) / 2),
      },
    ])
    .png()
    .toBuffer();
}

/**
 * The Open Graph share card.
 *
 * The full lockup sits centred on a very light blue plate with a thin brand
 * rule above it, which keeps the card recognisable at thumbnail size without
 * adding any text that is not part of the artwork.
 */
async function shareCard(lockup) {
  const width = 1200;
  const height = 630;

  const logoWidth = 720;
  const logo = await sharp(lockup)
    .resize(logoWidth, undefined, { fit: "inside", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const meta = await sharp(logo).metadata();
  const logoHeight = meta.height ?? 300;

  const rule = await sharp({
    create: { width: 120, height: 6, channels: 4, background: BRAND_BLUE },
  })
    .png()
    .toBuffer();

  return sharp({
    create: { width, height, channels: 4, background: PAPER },
  })
    .composite([
      { input: rule, top: 150, left: Math.round((width - 120) / 2) },
      {
        input: logo,
        top: Math.round((height - logoHeight) / 2) + 28,
        left: Math.round((width - logoWidth) / 2),
      },
    ])
    .png()
    .toBuffer();
}

// --- Build every asset -----------------------------------------------------

const wordmarkSource = await crop(BOUNDS.wordmark);
const fullSource = await crop(FULL);

const wordmark = await transparent(wordmarkSource);
const lockup = await transparent(fullSource);

// The header uses the wordmark only; the hero, footer and login use the full
// lockup with the tagline.
writeFileSync(join(brand, "logo-wordmark.png"), await scaled(wordmark, 672));
writeFileSync(join(brand, "logo-full.png"), await scaled(lockup, 672));

// Icons. The wordmark is letterboxed into the square because it is wide.
writeFileSync(join(brand, "favicon.png"), await plate(wordmark, 64, WHITE, 0.82));
writeFileSync(join(brand, "apple-touch-icon.png"), await plate(wordmark, 180, WHITE, 0.82));
writeFileSync(join(brand, "icon-192.png"), await plate(wordmark, 192, WHITE, 0.82));
writeFileSync(join(brand, "icon-512.png"), await plate(wordmark, 512, WHITE, 0.82));

// Maskable icons keep the artwork well inside the safe zone.
writeFileSync(join(brand, "icon-maskable-192.png"), await plate(wordmark, 192, WHITE, 0.5));
writeFileSync(join(brand, "icon-maskable-512.png"), await plate(wordmark, 512, WHITE, 0.5));

writeFileSync(join(brand, "og-image.png"), await shareCard(lockup));

console.log("Wrote brand assets to public/brand/");

