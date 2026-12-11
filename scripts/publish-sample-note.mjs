/**
 * Publishes a small sample note so the site has real content to verify.
 *
 * Uses the Supabase admin API with a genuine admin JWT, exactly the way the
 * admin panel does, so RLS is exercised rather than bypassed.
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

// A minimal, valid one-page PDF.
const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>endobj
4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
5 0 obj<</Length 88>>stream
BT /F1 22 Tf 60 760 Td (MIU Notes - Sample Lecture Note) Tj 0 -34 Td (Bangladesh Diploma in Engineering) Tj ET
endstream
endobj
trailer<</Root 1 0 R/Size 6>>
%%EOF`;

const email = "setup-test@miu.local";

// Read the admin password from the existing RLS check script rather than
// duplicating the credential in a second file.
const password = readFileSync("scripts/check-admin-rls.mjs", "utf8").match(
  /ADMIN_PASSWORD = "([^"]+)"/,
)?.[1];

if (!password) {
  console.error("Could not read the admin password from check-admin-rls.mjs");
  process.exit(1);
}

const signIn = await fetch(`${url}/auth/v1/token?grant_type=password`, {
  method: "POST",
  headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});

if (!signIn.ok) {
  console.error("Sign-in failed:", await signIn.text());
  process.exit(1);
}

const session = await signIn.json();
const token = session.access_token;

const authHeaders = {
  apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

async function rest(path, options = {}) {
  const response = await fetch(`${url}/rest/v1/${path}`, options);
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

// The subject the sample note belongs to.
const subjects = await rest(
  "subjects?select=id,name,semester,department:departments(slug)&name=eq.Bangla",
  { headers: authHeaders },
);
const subject = subjects.body?.[0];
if (!subject) {
  console.error("Bangla subject not found");
  process.exit(1);
}
console.log("subject:", subject.name, "sem", subject.semester, "dept", subject.department?.slug);

const TITLE = "Bangla Notes — 1st Semester Lecture";
const fileName = "bangla-lecture-1.pdf";

// 1. Create the note row.
const created = await rest("notes", {
  method: "POST",
  headers: authHeaders,
  body: JSON.stringify({
    title: TITLE,
    description:
      "Sample lecture note covering Bangla grammar, sentence construction and comprehension passages for 1st semester students.",
    subject_id: subject.id,
    file_path: "pending",
    file_name: fileName,
    file_size: Buffer.byteLength(PDF),
    mime_type: "application/pdf",
    tags: ["lecture", "semester-1", "bangla"],
    is_published: true,
  }),
});

if (created.status !== 201) {
  console.error("Insert failed", created.status, created.body);
  process.exit(1);
}

const noteId = created.body[0].id;
console.log("note id:", noteId);

// 2. Upload the file to the public bucket.
const path = `${noteId}/${Date.now()}-${fileName}`;
const upload = await fetch(`${url}/storage/v1/object/notes/${path}`, {
  method: "POST",
  headers: {
    apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/pdf",
    "x-upsert": "false",
  },
  body: PDF,
});

if (!upload.ok) {
  console.error("Upload failed", upload.status, await upload.text());
  await rest(`notes?id=eq.${noteId}`, { method: "DELETE", headers: authHeaders });
  process.exit(1);
}
console.log("uploaded ->", path);

// 3. Point the note at the uploaded object.
const updated = await rest(`notes?id=eq.${noteId}`, {
  method: "PATCH",
  headers: authHeaders,
  body: JSON.stringify({ file_path: path }),
});

console.log("updated:", updated.status);
console.log("\nPublished sample note:", TITLE);
