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

async function rest(path, options = {}) {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`, {
    headers: serviceHeaders,
    ...options,
  });
  // A DELETE returns no body, so parsing it as JSON would throw.
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

const departments = await rest("departments?select=slug,name&order=sort_order");

// Subjects and notes are created by admins, so a fresh database has none.
// Create one here so the subject / note pages have something to show, and
// remove both again when the run finishes.
const PROBE_SUBJECT = "Route Probe Subject";
const PROBE_NOTE = "Route Probe Note";

const [nonDepartmental] = await rest(
  "departments?select=id,slug,name&slug=eq.non-departmental",
);

// A previous run that failed part-way can leave the probe rows behind, and
// the subject name is unique per department and semester. Clearing the stale
// rows first keeps the run repeatable.
await rest(`notes?title=eq.${encodeURIComponent(PROBE_NOTE)}`, {
  method: "DELETE",
  headers: serviceHeaders,
});
await rest(`subjects?name=eq.${encodeURIComponent(PROBE_SUBJECT)}`, {
  method: "DELETE",
  headers: serviceHeaders,
});

const createdSubject = await rest("subjects", {
  method: "POST",
  headers: {
    ...serviceHeaders,
    Prefer: "return=representation",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    department_id: nonDepartmental.id,
    name: PROBE_SUBJECT,
    semester: 1,
  }),
});

const bangla = (Array.isArray(createdSubject)
  ? createdSubject[0]
  : createdSubject) ?? null;

if (!bangla?.id) {
  console.error(
    "Could not create the probe subject:",
    JSON.stringify(createdSubject),
  );
  process.exit(1);
}

const createdNote = await rest("notes", {
  method: "POST",
  headers: {
    ...serviceHeaders,
    Prefer: "return=representation",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    title: PROBE_NOTE,
    subject_id: bangla.id,
    file_path: "route-probe/probe.pdf",
    file_name: "probe.pdf",
    file_size: 10,
    mime_type: "application/pdf",
    is_published: true,
  }),
});

const note = (Array.isArray(createdNote) ? createdNote[0] : createdNote) ?? null;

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
await check("Search", `/search?q=${encodeURIComponent(PROBE_NOTE)}`);
await check("Admin login", "/admin/login");

console.log("\nDepartment pages");
for (const department of departments) {
  await check(department.name, `/departments/${department.slug}`);
}

console.log("\nSubject + note pages");
const subjectBody = await check(
  "Subject page",
  `/departments/non-departmental/subjects/${bangla.id}`,
);
if (!subjectBody.includes(PROBE_NOTE)) {
  console.log("  FAIL  subject page does not list the note title");
  failures += 1;
} else {
  console.log("  PASS  subject page lists the note title");
}

const deptBody = await check(
  "Department page (non-departmental)",
  "/departments/non-departmental",
);
if (!deptBody.includes(PROBE_NOTE)) {
  console.log("  FAIL  department page does not list the note title");
  failures += 1;
} else {
  console.log("  PASS  department page lists the note title");
}

const semesterBody = await check(
  "Department page filtered to semester 1",
  "/departments/non-departmental?semester=1",
);
if (!semesterBody.includes(PROBE_NOTE)) {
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

console.log("\nCleanup");
await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/notes?id=eq.${note.id}`, {
  method: "DELETE",
  headers: serviceHeaders,
});
await fetch(
  `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/subjects?id=eq.${bangla.id}`,
  { method: "DELETE", headers: serviceHeaders },
);
console.log("  probe note and subject removed");

console.log(
  `\n${failures === 0 ? "All route checks passed." : `${failures} route check(s) failed.`}`,
);
process.exit(failures === 0 ? 0 : 1);
