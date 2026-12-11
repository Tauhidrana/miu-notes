/**
 * Focused check: can an anonymous user modify an existing note row?
 *
 * PostgREST returns 204 for a PATCH/DELETE that matched zero rows, which is
 * easy to misread as "the write succeeded". This script therefore compares
 * the row's values before and after the anonymous attempt.
 *
 * The seeded-department check at the end uses a real admin JWT rather than
 * the service role: the service role bypasses RLS by design, so it would
 * delete the row and wrongly report that the protection failed.
 */
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

const adminHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};
const anonHeaders = {
  apikey: anonKey,
  Authorization: `Bearer ${anonKey}`,
  "Content-Type": "application/json",
};

async function rest(path, options = {}) {
  const response = await fetch(`${url}/rest/v1/${path}`, options);
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

// Sign in as a real admin so the seeded-department check exercises RLS
// rather than the service role's blanket bypass.
const signIn = await fetch(`${url}/auth/v1/token?grant_type=password`, {
  method: "POST",
  headers: { apikey: "[REDACTED]", "Content-Type": "application/json" },
  body: JSON.stringify({
    email: process.env.ADMIN_EMAIL ?? "tauhidrana00@gmail.com",
    password: process.env.ADMIN_PASSWORD,
  }),
});

const session = signIn.ok ? await signIn.json() : null;

const adminJwtHeaders = {
  apikey: "[REDACTED]",
  Authorization: `Bearer ${session?.access_token ?? ""}`,
  "Content-Type": "application/json",
};

const subject = await rest("subjects?select=id&limit=1", { headers: adminHeaders });
let subjectId = subject.body?.[0]?.id;
let temporarySubjectId = null;

// Subjects are created by admins, so a fresh database has none. Create one
// with the service role so the tamper checks have a target, and remove it
// again when the run finishes.
if (!subjectId) {
  const departments = await rest("departments?select=id&limit=1", {
    headers: adminHeaders,
  });
  const created = await rest("subjects", {
    method: "POST",
    headers: { ...adminHeaders, Prefer: "return=representation" },
    body: JSON.stringify({
      department_id: departments.body?.[0]?.id,
      name: "Tamper Test Subject",
      semester: 1,
    }),
  });
  const createdBody = Array.isArray(created.body)
    ? created.body[0]
    : created.body;
  subjectId = createdBody?.id ?? null;
  temporarySubjectId = subjectId;
}

if (!subjectId) {
  console.log("Could not create a subject for the tamper test.");
  process.exit(1);
}

const created = await rest("notes", {
  method: "POST",
  headers: adminHeaders,
  body: JSON.stringify({
    title: "Tamper Target Note",
    subject_id: subjectId,
    file_path: "smoke-test/tamper.pdf",
    file_name: "tamper.pdf",
    file_size: 10,
    mime_type: "application/pdf",
    is_published: true,
  }),
});

const noteId = created.body?.[0]?.id;
console.log("created note:", noteId);

const snapshot = async () => {
  const result = await rest(
    `notes?id=eq.${noteId}&select=download_count,view_count,title,is_published`,
    { headers: adminHeaders },
  );
  return result.body?.[0] ?? null;
};

const before = await snapshot();
console.log("before:", JSON.stringify(before));

// Attempt 1: anonymous direct UPDATE of the counter.
await rest(`notes?id=eq.${noteId}`, {
  method: "PATCH",
  headers: anonHeaders,
  body: JSON.stringify({ download_count: 999999 }),
});
const afterCounter = await snapshot();
console.log("after anon counter patch:", JSON.stringify(afterCounter));
console.log(
  afterCounter?.download_count === before?.download_count
    ? "  -> counter UNCHANGED (RLS blocked it)"
    : "  -> counter CHANGED (RLS FAILED!)",
);

// Attempt 2: anonymous attempt to unpublish a live note.
await rest(`notes?id=eq.${noteId}`, {
  method: "PATCH",
  headers: anonHeaders,
  body: JSON.stringify({ is_published: false }),
});
const afterUnpublish = await snapshot();
console.log("after anon unpublish:", JSON.stringify(afterUnpublish));
console.log(
  afterUnpublish?.is_published === before?.is_published
    ? "  -> publish state UNCHANGED (RLS blocked it)"
    : "  -> publish state CHANGED (RLS FAILED!)",
);

// Attempt 3: anonymous DELETE.
await rest(`notes?id=eq.${noteId}`, {
  method: "DELETE",
  headers: anonHeaders,
});
const afterDelete = await snapshot();
console.log(
  afterDelete ? "  -> note still EXISTS (RLS blocked delete)" : "  -> note DELETED (RLS FAILED!)",
);

// Attempt 4: anonymous DELETE on a seeded department (should be blocked by
// the is_seeded = false clause even for admins).
const seededDept = await rest("departments?select=id,is_seeded&is_seeded=eq.true&limit=1", {
  headers: adminHeaders,
});
const seededId = seededDept.body?.[0]?.id;
if (seededId && session?.access_token) {
  const adminDelete = await rest(`departments?id=eq.${seededId}`, {
    method: "DELETE",
    headers: adminJwtHeaders,
  });
  const stillThere = await rest(`departments?id=eq.${seededId}&select=id`, {
    headers: adminHeaders,
  });
  console.log(
    stillThere?.body?.length === 1
      ? "  -> seeded department still EXISTS (delete protected)"
      : "  -> seeded department DELETED (protection FAILED!)",
  );
  void adminDelete;
}

await rest(`notes?id=eq.${noteId}`, { method: "DELETE", headers: adminHeaders });
if (temporarySubjectId) {
  await rest(`subjects?id=eq.${temporarySubjectId}`, {
    method: "DELETE",
    headers: adminHeaders,
  });
}
console.log("cleaned up.");
