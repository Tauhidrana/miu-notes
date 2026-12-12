/**
 * Runs Lighthouse against the app in mobile mode.
 *
 * Usage: node scripts/lighthouse.mjs [base-url] [route]
 *
 * The report is written to `lighthouse/report.json` and the scores are
 * printed to the console.
 */
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://localhost:3111";
const route = process.argv[3] ?? "/";
const target = `${baseUrl}${route}`;

const outDir = path.resolve("lighthouse");
await mkdir(outDir, { recursive: true });

const chrome = await chromeLauncher.launch({
  chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"],
});

try {
  const runnerResult = await lighthouse(
    target,
    {
      port: chrome.port,
      output: ["json", "html"],
      logLevel: "error",
      screenEmulation: {
        mobile: true,
        width: 412,
        height: 823,
        deviceScaleFactor: 1.75,
        disabled: false,
      },
      formFactor: "mobile",
      throttling: {
        rttMs: 150,
        throughputKbps: 1638.4,
        cpuSlowdownMultiplier: 4,
        requestLatencyMs: 562.5,
        downloadThroughputKbps: 1474.56,
        uploadThroughputKbps: 675,
      },
    },
    undefined,
  );

  const lhr = runnerResult.lhr;

  await writeFile(
    path.join(outDir, "report.json"),
    JSON.stringify(lhr, null, 2),
  );
  await writeFile(
    path.join(outDir, "report.html"),
    runnerResult.report[1],
  );

  const score = (category) => Math.round((lhr.categories[category]?.score ?? 0) * 100);

  console.log(`\nLighthouse — ${target} (mobile)\n`);
  console.log(`  Performance  ${score("performance")}`);
  console.log(`  Accessibility ${score("accessibility")}`);
  console.log(`  Best Practices ${score("best-practices")}`);
  console.log(`  SEO           ${score("seo")}`);
  console.log(`\n  LCP           ${lhr.audits["largest-contentful-paint"]?.displayValue}`);
  console.log(`  FCP           ${lhr.audits["first-contentful-paint"]?.displayValue}`);
  console.log(`  CLS           ${lhr.audits["cumulative-layout-shift"]?.displayValue}`);
  console.log(`  TBT           ${lhr.audits["total-blocking-time"]?.displayValue}`);

  // The audits that scored below 100 are the ones worth fixing.
  const opportunities = Object.values(lhr.audits)
    .filter(
      (audit) =>
        audit.score !== null &&
        audit.score < 1 &&
        audit.scoreDisplayMode === "binary",
    )
    .map((audit) => `  FAIL  ${audit.title}`);

  if (opportunities.length > 0) {
    console.log("\n  Failing audits:");
    opportunities.forEach((line) => console.log(line));
  }

  console.log(`\n  Report: ${path.join(outDir, "report.html")}`);
} finally {
  await chrome.kill();
}
