/**
 * Captures the redesign at the three target widths.
 *
 * Usage: node scripts/screenshot.mjs [base-url] [out-dir]
 *
 * The script signs in as the admin when `ADMIN_EMAIL` and `ADMIN_PASSWORD`
 * are set, so the admin screens can be captured too. Without them the admin
 * pages are captured on the login screen.
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createTestSession } from "./lib/test-session.mjs";

const baseUrl = process.argv[2] ?? "http://localhost:3111";
const outDir = path.resolve(process.argv[3] ?? "screenshots");

const WIDTHS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1280", width: 1280, height: 900 },
];

/** The public routes to capture. */
const PUBLIC_ROUTES = [
  { name: "home", path: "/" },
  { name: "departments", path: "/departments" },
  { name: "department", path: "/departments/civil-engineering" },
  { name: "search", path: "/search" },
  { name: "recent", path: "/recent" },
];

/** The admin routes to capture. */
const ADMIN_ROUTES = [
  { name: "admin-login", path: "/admin/login" },
  { name: "admin-dashboard", path: "/admin" },
  { name: "admin-notes", path: "/admin/notes" },
  { name: "admin-add-note", path: "/admin/notes/new" },
];

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();

/**
 * Signs the browser in as the admin.
 *
 * The session is minted through the Supabase admin API, so the account
 * owner's password is never needed and never stored. The resulting cookie
 * is exactly the one a human admin's browser would hold.
 */
async function signIn(context) {
  if (!adminEmail) return false;

  const { cookie } = await createTestSession({
    email: adminEmail,
    password: adminPassword || undefined,
  });

  const separator = cookie.indexOf("=");
  const name = cookie.slice(0, separator);
  const value = cookie.slice(separator + 1);
  const host = new URL(baseUrl).hostname;

  await context.addCookies([
    {
      name,
      value,
      domain: host,
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);

  return true;
}

for (const viewport of WIDTHS) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });

  const signedIn = await signIn(context);
  console.log(`\n${viewport.name}px${signedIn ? " (admin signed in)" : ""}`);

  const page = await context.newPage();

  for (const route of PUBLIC_ROUTES) {
    await page.goto(`${baseUrl}${route.path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);

    const file = path.join(outDir, `${route.name}-${viewport.name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log(`  ${route.name}`);
  }

  // The dark theme is captured on the widest and the narrowest width.
  if (viewport.name === "1280" || viewport.name === "375") {
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      localStorage.setItem("miu-theme", "dark");
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(400);

    const file = path.join(outDir, `home-dark-${viewport.name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log("  home-dark");

    await page.evaluate(() => {
      localStorage.setItem("miu-theme", "light");
    });
  }

  for (const route of ADMIN_ROUTES) {
    await page.goto(`${baseUrl}${route.path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);

    const file = path.join(outDir, `${route.name}-${viewport.name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log(`  ${route.name}`);
  }

  await context.close();
}

await browser.close();
console.log(`\nScreenshots written to ${outDir}`);
