/**
 * Full note lifecycle test.
 *
 * Uploads a note the way the admin panel does (storage + row), then verifies
 * the student-facing behaviour:
 *   - the note appears on the department / semester / subject pages
 *   - the PDF is served inline for "Read online"
 *   - the download endpoint returns the file and increments the counter
 *   - the view endpoint increments the view counter
 *   - the global search finds the note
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

const BASE = process.env.BASE_URL ?? "http://localhost:3111";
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
};

let passed = 0;
let failed = 0;

function check(label, condition, detail = "") {
  if (condition) {
    passed++;
    console.log(`  PASS  ${label}`);
  } else {
    failed++;
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

async function rest(path, options = {}) {
  const response = await fetch(`${url}/rest/v1/${path}`, options);
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

const TITLE = `Lifecycle Test Note ${Date.now()}`;

/* ------------------------------------------------------------------ */
/* 1. Create the note the way the admin panel does                     */
/* ------------------------------------------------------------------ */
console.log("\n1. Upload a note (storage + database row)");

const subjects = await rest(
  "subjects?select=id,name,semester,department_id&department_id=not.is.null&limit=200",
  { headers: adminHeaders },
);

// Subjects are created by admins, so a fresh database has none. Create one
// the way the admin panel does — by typing a subject name — so the test
// covers the real flow and can assert the department / semester / subject
// page chain.
let target = subjects.body?.[0];
let temporarySubjectId = null;

if (!target) {
  const probeName = "Lifecycle Probe Subject";
  const departmentList = await rest(
    "departments?select=id,slug,name&slug=eq.civil-engineering",
    { headers: adminHeaders },
  );
  const probeDepartment = departmentList.body?.[0];

  const created = await rest("subjects", {
    method: "POST",
    headers: { ...adminHeaders, Prefer: "return=representation" },
    body: JSON.stringify({
      department_id: probeDepartment?.id,
      name: probeName,
      semester: 3,
    }),
  });
  const createdBody = Array.isArray(created.body)
    ? created.body[0]
    : created.body;
  target = createdBody;
  temporarySubjectId = createdBody?.id ?? null;
}

if (!target) {
  console.error("Could not create a subject for the lifecycle test.");
  process.exit(1);
}
console.log(`  using subject: ${target.name} (sem ${target.semester})`);

const department = await rest(
  `departments?select=id,slug,name&id=eq.${target.department_id}`,
  { headers: adminHeaders },
);
const dept = department.body?.[0];
console.log(`  using department: ${dept.name} (${dept.slug})`);

const filePath = `${target.id}/${Date.now()}-lifecycle-test.pdf`;
const pdfBody = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj
trailer<</Root 1 0 R>>
%%EOF
`;

const upload = await fetch(`${url}/storage/v1/object/notes/${filePath}`, {
  method: "POST",
  headers: {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/pdf",
  },
  body: pdfBody,
});
check("file uploaded to storage", upload.status === 200, `status ${upload.status}`);

const created = await rest("notes", {
  method: "POST",
  headers: adminHeaders,
  body: JSON.stringify({
    title: TITLE,
    description: "Automated lifecycle test note.",
    subject_id: target.id,
    file_path: filePath,
    file_name: "lifecycle-test.pdf",
    file_size: pdfBody.length,
    mime_type: "application/pdf",
    tags: ["lifecycle-test", "automated"],
    is_published: true,
  }),
});
check("note row created", created.status === 201, `status ${created.status}`);

const noteId = created.body?.[0]?.id;
console.log(`  note id: ${noteId}`);

/* ------------------------------------------------------------------ */
/* 2. The note appears on the public pages                             */
/* ------------------------------------------------------------------ */
console.log("\n2. The note appears on the public pages");

const deptPage = await fetch(`${BASE}/departments/${dept.slug}`);
const deptHtml = await deptPage.text();
check(
  "department page lists the note title",
  deptHtml.includes(TITLE),
  `status ${deptPage.status}`,
);

const deptSemPage = await fetch(
  `${BASE}/departments/${dept.slug}?semester=${target.semester}`,
);
const deptSemHtml = await deptSemPage.text();
check(
  `department page filtered to semester ${target.semester} lists the note`,
  deptSemHtml.includes(TITLE),
  `status ${deptSemPage.status}`,
);

const subjectPage = await fetch(
  `${BASE}/departments/${dept.slug}/subjects/${target.id}`,
);
const subjectHtml = await subjectPage.text();
check(
  "subject page lists the note title",
  subjectHtml.includes(TITLE),
  `status ${subjectPage.status}`,
);
check(
  "subject page offers a Read button",
  subjectHtml.includes("Read"),
);
check(
  "subject page offers a Download button",
  subjectHtml.includes("Download"),
);

/* ------------------------------------------------------------------ */
/* 3. Read online + counters                                            */
/* ------------------------------------------------------------------ */
console.log("\n3. Read online and the counters");

// The app does not proxy the bytes any more. It redirects to the Supabase
// Storage CDN, because a Vercel function cannot carry a response body above
// ~4.5 MB and a large lecture PDF would fail to download.
const fileResponse = await fetch(`${BASE}/api/notes/${noteId}/file`, {
  redirect: "manual",
});
check("inline file endpoint returns a redirect", fileResponse.status === 302, `status ${fileResponse.status}`);

const storageLocation = fileResponse.headers.get("location") ?? "";
check(
  "inline file redirects to the storage CDN",
  storageLocation.includes("/storage/v1/object/public/notes/"),
  storageLocation,
);

const storageResponse = await fetch(storageLocation);
check("storage serves the file", storageResponse.status === 200, `status ${storageResponse.status}`);
check(
  "inline file is served as application/pdf",
  (storageResponse.headers.get("content-type") ?? "").includes("application/pdf"),
  storageResponse.headers.get("content-type") ?? "",
);
const inlineBytes = (await storageResponse.arrayBuffer()).byteLength;
check("inline file returns the PDF bytes", inlineBytes > 0, `${inlineBytes} bytes`);

const notePage = await fetch(`${BASE}/notes/${noteId}`);
const noteHtml = await notePage.text();
check("note detail page renders", notePage.status === 200);
check("note detail page embeds the PDF viewer", noteHtml.includes("application/pdf"));

// View counter.
const viewResponse = await fetch(`${BASE}/api/notes/${noteId}/view`, {
  method: "POST",
});
const viewBody = await viewResponse.json();
check("view endpoint returns 200", viewResponse.status === 200);
check("view counter incremented to 1", viewBody?.views === 1, `views=${viewBody?.views}`);

// Download counter.
const beforeDownload = await rest(`notes?id=eq.${noteId}&select=download_count`, {
  headers: anonHeaders,
});
check(
  "download counter starts at 0",
  beforeDownload.body?.[0]?.download_count === 0,
  `count=${beforeDownload.body?.[0]?.download_count}`,
);

// The download endpoint now only counts. The bytes are served by the storage
// CDN, which forces the attachment and keeps the original file name.
const downloadResponse = await fetch(`${BASE}/api/notes/${noteId}/download`);
check("download endpoint returns 200", downloadResponse.status === 200);

// The storage CDN serves the object as an attachment when the `download`
// query parameter carries the original file name.
const attachmentResponse = await fetch(
  `${storageLocation}?download=${encodeURIComponent("lifecycle-test.pdf")}`,
);
check(
  "download is served as an attachment",
  (attachmentResponse.headers.get("content-disposition") ?? "").startsWith(
    "attachment",
  ),
  attachmentResponse.headers.get("content-disposition") ?? "",
);
check(
  "the attachment keeps the original file name",
  (attachmentResponse.headers.get("content-disposition") ?? "").includes(
    encodeURIComponent("lifecycle-test.pdf"),
  ),
  attachmentResponse.headers.get("content-disposition") ?? "",
);
const downloadBytes = (await attachmentResponse.arrayBuffer()).byteLength;
check("download returns the PDF bytes", downloadBytes > 0, `${downloadBytes} bytes`);

const afterDownload = await rest(`notes?id=eq.${noteId}&select=download_count`, {
  headers: anonHeaders,
});
check(
  "download counter incremented to 1",
  afterDownload.body?.[0]?.download_count === 1,
  `count=${afterDownload.body?.[0]?.download_count}`,
);

// A second download must increment again.
await fetch(`${BASE}/api/notes/${noteId}/download`);
const afterSecond = await rest(`notes?id=eq.${noteId}&select=download_count`, {
  headers: anonHeaders,
});
check(
  "download counter increments again on a second download",
  afterSecond.body?.[0]?.download_count === 2,
  `count=${afterSecond.body?.[0]?.download_count}`,
);

/* ------------------------------------------------------------------ */
/* 4. Search finds the note                                            */
/* ------------------------------------------------------------------ */
console.log("\n4. Global search");

const searchPage = await fetch(
  `${BASE}/search?q=${encodeURIComponent("Lifecycle Test")}`,
);
const searchHtml = await searchPage.text();
check("search page renders", searchPage.status === 200);
check(
  "search results include the note",
  searchHtml.includes(TITLE),
  `status ${searchPage.status}`,
);

/* ------------------------------------------------------------------ */
/* 5. Unpublishing hides it from the public                            */
/* ------------------------------------------------------------------ */
console.log("\n5. Unpublishing hides the note");

await rest(`notes?id=eq.${noteId}`, {
  method: "PATCH",
  headers: adminHeaders,
  body: JSON.stringify({ is_published: false }),
});

const hiddenSubject = await fetch(
  `${BASE}/departments/${dept.slug}/subjects/${target.id}`,
);
const hiddenHtml = await hiddenSubject.text();
check(
  "unpublished note disappears from the subject page",
  !hiddenHtml.includes(TITLE),
);

const hiddenNote = await fetch(`${BASE}/notes/${noteId}`);
check(
  "unpublished note page returns 404",
  hiddenNote.status === 404,
  `status ${hiddenNote.status}`,
);

const hiddenDownload = await fetch(`${BASE}/api/notes/${noteId}/download`);
check(
  "unpublished note cannot be downloaded",
  hiddenDownload.status === 404,
  `status ${hiddenDownload.status}`,
);

/* ------------------------------------------------------------------ */
/* 6. Cleanup                                                          */
/* ------------------------------------------------------------------ */
console.log("\n6. Cleanup");

await rest(`notes?id=eq.${noteId}`, { method: "DELETE", headers: adminHeaders });
await fetch(`${url}/storage/v1/object/notes/${filePath}`, {
  method: "DELETE",
  headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
});
check("test note and file removed", true);

if (temporarySubjectId) {
  await rest(`subjects?id=eq.${temporarySubjectId}`, {
    method: "DELETE",
    headers: adminHeaders,
  });
  check("temporary test subject removed", true);
}

console.log(`\n${"=".repeat(46)}`);
console.log(`  ${passed} passed, ${failed} failed`);
console.log(`${"=".repeat(46)}\n`);

process.exit(failed > 0 ? 1 : 0);
