/**
 * Generates the raster brand assets from the SVG sources.
 *
 * The SVG files are the originals — this script only rasterises them, so the
 * logo artwork is never redrawn or edited. Every derivative is written to its
 * own file.
 *
 * Run with: node scripts/generate-brand-icons.mjs
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const brand = join(root, "public", "brand");

const read = (name) => readFileSync(join(brand, name));

/**
 * The mark sits inside a plate so it reads on any surface.
 *
 * The plate uses the logo's own background colour, and the mark is centred
 * inside it — nothing about the artwork itself is distorted or recoloured.
 *
 * The mark is wide (the MIU letters with the arrow swoosh), so it is
 * letterboxed into the square: `fit: "contain"` keeps the aspect ratio and
 * the artwork is scaled to fill the plate's width, leaving the extra height
 * as padding above and below.
 */
async function plate(svg, size, background, fill = 0.78) {
  const innerWidth = Math.round(size * fill);
  const mark = await sharp(svg)
    .resize(innerWidth, undefined, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toBuffer();

  const meta = await sharp(mark).metadata();
  const markHeight = meta.height ?? innerWidth;

  return sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([
      {
        input: mark,
        top: Math.round((size - markHeight) / 2),
        left: Math.round((size - innerWidth) / 2),
      },
    ])
    .png()
    .toBuffer();
}

/**
 * A maskable icon needs the artwork inside the safe zone.
 *
 * The safe zone is the middle of the canvas, so the mark is scaled down and
 * centred. That keeps the logo clear of the edges a platform may crop when
 * it applies its own mask.
 */
async function maskable(svg, size, background) {
  const innerWidth = Math.round(size * 0.56);
  const mark = await sharp(svg)
    .resize(innerWidth, undefined, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toBuffer();

  const meta = await sharp(mark).metadata();
  const markHeight = meta.height ?? innerWidth;

  return sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([
      {
        input: mark,
        top: Math.round((size - markHeight) / 2),
        left: Math.round((size - innerWidth) / 2),
      },
    ])
    .png()
    .toBuffer();
}

const mark = read("miu-mark.svg");
const markDark = read("miu-mark-dark.svg");
const full = read("miu-logo-full.svg");

const white = { r: 255, g: 255, b: 255, alpha: 1 };
const ink = { r: 11, g: 18, b: 32, alpha: 1 };

const outputs = [
  ["icon-192.png", await plate(mark, 192, white)],
  ["icon-512.png", await plate(mark, 512, white)],
  ["icon-maskable-192.png", await maskable(mark, 192, white)],
  ["icon-maskable-512.png", await maskable(mark, 512, white)],
  ["apple-touch-icon.png", await plate(mark, 180, white)],
  ["favicon.png", await plate(mark, 64, white)],
  ["icon-512-dark.png", await plate(markDark, 512, ink)],
];

for (const [name, buffer] of outputs) {
  writeFileSync(join(brand, name), buffer);
  console.log("wrote", name);
}

// The Open Graph share image: the full logo on a white plate.
const ogWidth = 1200;
const ogHeight = 630;
const logoWidth = 780;
const logoHeight = Math.round((logoWidth * 340) / 540);
const logo = await sharp(full)
  .resize(logoWidth, logoHeight, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .toBuffer();

const og = await sharp({
  create: {
    width: ogWidth,
    height: ogHeight,
    channels: 4,
    background: { r: 255, g: 255, b: 255, alpha: 1 },
  },
})
  .composite([
    {
      input: logo,
      top: Math.round((ogHeight - logoHeight) / 2) - 16,
      left: Math.round((ogWidth - logoWidth) / 2),
    },
  ])
  .png()
  .toBuffer();

writeFileSync(join(brand, "og-image.png"), og);
console.log("wrote og-image.png");
