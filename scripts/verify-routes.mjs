/**
 * Verifies every public route on a running server.
 *
 * Usage: node scripts/verify-routes.mjs [baseUrl]
 */
import { readFileSync } from "node:fs";

const BASE = process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3111";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);

const serviceHeaders = {
  apikey: env.SUPABASE_SERVICE_ROLE_KEY,
  Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
};

async function rest(path) {
  const response = await fetch(
    `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`,
    { headers: serviceHeaders },
  );
  return response.json();
}

const [bangla] = await rest("subjects?select=id,name&name=eq.Bangla");
const [note] = await rest("notes?select=id,title&limit=1");
const departments = await rest("departments?select=slug,name&order=sort_order");

let failures = 0;

async function check(label, path, expected = 200) {
  const response = await fetch(`${BASE}${path}`, { redirect: "manual" });
  const body = await response.text();
  const ok = response.status === expected;
  if (!ok) failures += 1;
  const flag = ok ? "PASS" : "FAIL";
  console.log(
    `  ${flag}  ${label.padEnd(52)} ${response.status}${
      ok ? "" : ` (expected ${expected})`
    }`,
  );
  return body;
}

console.log(`Verifying routes on ${BASE}\n`);

console.log("Public pages");
await check("Home", "/");
await check("Departments directory", "/departments");
await check("Non-departmental redirect", "/non-departmental", 307);
await check("Search", "/search?q=Bangla");
await check("Admin login", "/admin/login");

console.log("\nDepartment pages");
for (const department of departments) {
  await check(department.name, `/departments/${department.slug}`);
}

console.log("\nSubject + note pages");
const subjectBody = await check(
  "Subject page (Bangla)",
  `/departments/non-departmental/subjects/${bangla.id}`,
);
if (!subjectBody.includes("Bangla Notes")) {
  console.log("  FAIL  subject page does not list the note title");
  failures += 1;
} else {
  console.log("  PASS  subject page lists the note title");
}

const deptBody = await check(
  "Department page (non-departmental)",
  "/departments/non-departmental",
);
if (!deptBody.includes("Bangla Notes")) {
  console.log("  FAIL  department page does not list the note title");
  failures += 1;
} else {
  console.log("  PASS  department page lists the note title");
}

const semesterBody = await check(
  "Department page filtered to semester 1",
  "/departments/non-departmental?semester=1",
);
if (!semesterBody.includes("Bangla Notes")) {
  console.log("  FAIL  semester-filtered page does not list the note title");
  failures += 1;
} else {
  console.log("  PASS  semester-filtered page lists the note title");
}

await check("Note detail page", `/notes/${note.id}`);

console.log("\n404 handling");
await check("Missing note (uuid)", "/notes/00000000-0000-0000-0000-000000000000", 404);
await check("Missing note (slug)", "/notes/not-a-real-note", 404);
await check("Unknown route", "/this-route-does-not-exist", 404);

console.log(
  `\n${failures === 0 ? "All route checks passed." : `${failures} route check(s) failed.`}`,
);
process.exit(failures === 0 ? 0 : 1);
