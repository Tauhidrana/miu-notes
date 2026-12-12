/**
 * Checks every route for horizontal overflow at the target widths.
 *
 * A page that scrolls sideways on a phone is a bug, and it is easy to miss
 * in a screenshot. This script measures the document width against the
 * viewport width and reports the elements that stick out.
 *
 * Usage: node scripts/check-overflow.mjs [base-url]
 */
import { chromium } from "playwright";
import { createTestSession } from "./lib/test-session.mjs";

const baseUrl = process.argv[2] ?? "http://localhost:3111";

const WIDTHS = [360, 375, 390, 768, 1024, 1440];

const ROUTES = [
  "/",
  "/departments",
  "/departments/civil-engineering",
  "/departments/non-departmental",
  "/search",
  "/search?q=math",
  "/recent",
  "/admin/login",
  "/admin/reset-password",
  "/not-found-page",
];

/** The admin routes, checked only when a session is available. */
const ADMIN_ROUTES = [
  "/admin",
  "/admin/notes",
  "/admin/notes/new",
  "/admin/subjects",
  "/admin/departments",
];

const adminEmail = process.env.ADMIN_EMAIL;

const browser = await chromium.launch();
let failures = 0;

/**
 * Returns the elements that extend past the right edge of the viewport.
 *
 * `getBoundingClientRect` is used rather than `offsetWidth` because an
 * element can be wider than the viewport without causing a scrollbar if it
 * is clipped.
 */
async function findOverflow(page) {
  return page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const offenders = [];

    document.querySelectorAll("*").forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      // A fixed or absolutely positioned element is allowed to sit outside
      // the flow — the hero wash and the mobile tab bar both do.
      const style = window.getComputedStyle(element);
      if (style.position === "fixed") return;

      if (rect.right > viewportWidth + 1 || rect.left < -1) {
        offenders.push({
          tag: element.tagName.toLowerCase(),
          className: String(element.className).slice(0, 90),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
        });
      }
    });

    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: viewportWidth,
      offenders: offenders.slice(0, 5),
    };
  });
}

for (const width of WIDTHS) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
  });

  if (adminEmail) {
    const { cookie } = await createTestSession({ email: adminEmail });
    const separator = cookie.indexOf("=");
    await context.addCookies([
      {
        name: cookie.slice(0, separator),
        value: cookie.slice(separator + 1),
        domain: new URL(baseUrl).hostname,
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
  }

  const page = await context.newPage();

  const routes = adminEmail ? [...ROUTES, ...ADMIN_ROUTES] : ROUTES;

  for (const route of routes) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);

    const result = await findOverflow(page);

    if (result.scrollWidth > result.clientWidth + 1) {
      failures += 1;
      console.log(`  FAIL ${width}px ${route}`);
      console.log(
        `       scrollWidth ${result.scrollWidth} > clientWidth ${result.clientWidth}`,
      );
      result.offenders.forEach((offender) => {
        console.log(
          `       ${offender.tag} [${offender.left}..${offender.right}] ${offender.className}`,
        );
      });
    } else {
      console.log(`  PASS ${width}px ${route}`);
    }
  }

  await context.close();
}

await browser.close();

console.log(
  failures === 0
    ? "\nNo horizontal overflow found."
    : `\n${failures} page(s) scroll sideways.`,
);
process.exit(failures === 0 ? 0 : 1);
