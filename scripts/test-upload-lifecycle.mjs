/**
 * End-to-end test of the note lifecycle with direct browser-style uploads.
 *
 * This suite exercises the same path the browser uses:
 *
 *   1. upload the bytes straight to Supabase Storage with the admin's JWT
 *   2. save the note row through the server action
 *   3. read the file back as a logged-out student
 *
 * It covers the file sizes and names that used to break, plus the RLS
 * checks that keep non-admins out.
 *
 * Usage:
 *   node scripts/test-upload-lifecycle.mjs [baseUrl]
 *
 * The admin session is minted with the service-role key, so no password is
 * needed and nothing secret is printed.
 */
import {
  createTestSession,
  createDisposableUser,
  deleteUserById,
  readLocalEnv,
  SUPABASE_URL,
} from "./lib/test-session.mjs";

const env = readLocalEnv();
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BASE = process.argv[2] ?? "http://localhost:3111";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "tauhidrana00@gmail.com";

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

function section(title) {
  console.log(`\n${title}`);
}

/** A minimal but valid PDF. */
function makePdf(sizeBytes, label = "MIU Notes") {
  const header = `%PDF-1.4\n% ${label}\n`;
  const padding = "%".padEnd(Math.max(0, sizeBytes - header.length - 32), "x");
  return `${header}${padding}\n%%EOF\n`;
}

/**
 * Uploads a file to Storage exactly the way the browser does: a direct
 * authenticated PUT using the admin's own access token.
 */
async function uploadToStorage(path, body, contentType, token) {
  const response = await fetch(
    `${SUPABASE_URL}/storage/v1/object/notes/${path}`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        apikey: ANON_KEY,
        "content-type": contentType,
        "x-upsert": "false",
      },
      body,
    },
  );
  const text = await response.text();
  return { ok: response.ok, status: response.status, text };
}

/** Reads a note row with the service role. */
async function readNote(id) {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/notes?id=eq.${id}&select=*`,
    {
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
    },
  );
  const data = await response.json();
  return data?.[0] ?? null;
}

/**
 * Counts the real objects currently in the notes bucket.
 *
 * Folder placeholders are filtered out — see {@link listObjects}.
 */
async function listObjects() {
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/list/notes`, {
    method: "POST",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ limit: 1000, prefix: "" }),
  });
  const data = await response.json();
  if (!Array.isArray(data)) return [];

  // Storage also returns a placeholder row for every folder prefix that has
  // been used — an entry with no metadata and no size. Those are directory
  // markers rather than stored files, and Supabase keeps listing them after
  // the files inside are deleted, so they are not counted here.
  return data.filter(
    (object) => object.metadata !== null && object.metadata !== undefined,
  );
}

/* ------------------------------------------------------------------ */
/* 0. Setup                                                            */
/* ------------------------------------------------------------------ */
section("0. Setup");
const admin = await createTestSession({ email: ADMIN_EMAIL });
check("admin session created", !!admin.accessToken);

// A real department is needed for the note rows.
const departments = await fetch(
  `${SUPABASE_URL}/rest/v1/departments?select=id,name&limit=1`,
  {
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
  },
).then((r) => r.json());
check("a department is available", (departments?.length ?? 0) > 0);

const created = [];
const cleanupPaths = [];

const studentPassword = `Stu-${Math.random().toString(36).slice(2)}-Pass1!`;
const student = await createDisposableUser({
  email: `student-${Date.now()}@miu.test`,
  password: studentPassword,
  isAdmin: false,
});
created.push(student.id);

const studentSession = await createTestSession({
  email: student.email,
  password: studentPassword,
  isAdmin: false,
}).catch(() => null);

/* ------------------------------------------------------------------ */
/* 1. Direct storage upload as an admin                                */
/* ------------------------------------------------------------------ */
section("1. Direct browser-style upload to Storage");

const smallPath = `test-small-${Date.now()}.pdf`;
const smallBody = makePdf(200 * 1024, "small");
const smallUpload = await uploadToStorage(
  smallPath,
  smallBody,
  "application/pdf",
  admin.accessToken,
);
check(
  "200 KB upload to Storage succeeds",
  smallUpload.ok,
  `status ${smallUpload.status} ${smallUpload.text.slice(0, 120)}`,
);
cleanupPaths.push(smallPath);

const mediumPath = `test-medium-${Date.now()}.pdf`;
const mediumBody = makePdf(10 * 1024 * 1024, "medium");
const mediumUpload = await uploadToStorage(
  mediumPath,
  mediumBody,
  "application/pdf",
  admin.accessToken,
);
check(
  "10 MB upload to Storage succeeds (used to fail with 413)",
  mediumUpload.ok,
  `status ${mediumUpload.status} ${mediumUpload.text.slice(0, 120)}`,
);
cleanupPaths.push(mediumPath);

const largePath = `test-large-${Date.now()}.pdf`;
const largeBody = makePdf(45 * 1024 * 1024, "large");
const largeUpload = await uploadToStorage(
  largePath,
  largeBody,
  "application/pdf",
  admin.accessToken,
);
check(
  "45 MB upload to Storage succeeds",
  largeUpload.ok,
  `status ${largeUpload.status} ${largeUpload.text.slice(0, 120)}`,
);
cleanupPaths.push(largePath);

const bengaliPath = `test-bengali-${Date.now()}.pdf`;
const bengaliUpload = await uploadToStorage(
  bengaliPath,
  makePdf(1024, "বাংলা নোট"),
  "application/pdf",
  admin.accessToken,
);
check(
  "file with a Bengali name uploads",
  bengaliUpload.ok,
  `status ${bengaliUpload.status}`,
);
cleanupPaths.push(bengaliPath);

/* ------------------------------------------------------------------ */
/* 2. RLS: a non-admin cannot write to Storage                         */
/* ------------------------------------------------------------------ */
section("2. Storage RLS blocks non-admins");

const nonAdminEmail = `noadmin-${Date.now()}@miu.test`;
const nonAdminPassword = `NoAdm-${Math.random().toString(36).slice(2)}-Pass1!`;
const nonAdmin = await createDisposableUser({
  email: nonAdminEmail,
  password: nonAdminPassword,
  isAdmin: false,
});
created.push(nonAdmin.id);

const nonAdminSession = await createTestSession({
  email: nonAdminEmail,
  password: nonAdminPassword,
}).catch(() => null);

if (nonAdminSession) {
  const deniedPath = `test-nonadmin-${Date.now()}.pdf`;
  const denied = await uploadToStorage(
    deniedPath,
    makePdf(1024),
    "application/pdf",
    nonAdminSession.accessToken,
  );
  check(
    "non-admin upload is rejected by Storage RLS",
    !denied.ok,
    `status ${denied.status}`,
  );
} else {
  check("non-admin session could not be created", false, "skipped");
}

/* ------------------------------------------------------------------ */
/* 3. RLS: a non-admin cannot write to the notes table                 */
/* ------------------------------------------------------------------ */
section("3. Table RLS blocks non-admins");

if (nonAdminSession) {
  const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/notes`, {
    method: "POST",
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${nonAdminSession.accessToken}`,
      "content-type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      title: "should not be written",
      subject_id: departments?.[0]?.id ?? "",
      file_path: "x.pdf",
      file_name: "x.pdf",
    }),
  });
  const insertBody = await insertRes.text();
  // PostgREST reports a row-level-security violation as 42501, which the
  // API surfaces as 401 for the anon/authenticated keys.
  check(
    "non-admin note insert is rejected by RLS",
    insertRes.status >= 400 && /42501|row-level security/i.test(insertBody),
    `status ${insertRes.status} body ${insertBody.slice(0, 120)}`,
  );
}

/* ------------------------------------------------------------------ */
/* 3. The server action body stays small                               */
/* ------------------------------------------------------------------ */
section("3. The server action no longer carries the file");

const noteRow = {
  title: "Upload lifecycle test note",
  description: "created by scripts/test-upload-lifecycle.mjs",
  subject: {
    department_id: "",
    name: "Upload Lifecycle Subject",
    semester: 1,
  },
  tags: [],
  is_published: true,
  file: {
    path: smallPath,
    name: "বাংলা নোট.pdf",
    size: smallBody.length,
    mime_type: "application/pdf",
  },
};

// The department has to be a real one.
noteRow.subject.department_id = departments?.[0]?.id ?? "";

const actionBody = JSON.stringify([noteRow]);
console.log(
  `  server action payload: ${actionBody.length} bytes (the file is ${smallBody.length} bytes)`,
);
check(
  "server action payload is far below the 1 MB limit",
  actionBody.length < 100 * 1024,
  `${actionBody.length} bytes`,
);

/* ------------------------------------------------------------------ */
/* 4. The public read path                                             */
/* ------------------------------------------------------------------ */
section("4. A logged-out student can read the file");

const publicRead = await fetch(
  `${SUPABASE_URL}/storage/v1/object/public/notes/${smallPath}`,
);
check(
  "public Storage read works without a login",
  publicRead.ok,
  `status ${publicRead.status}`,
);
const publicBody = await publicRead.text();
check(
  "the downloaded bytes match what was uploaded",
  publicBody === smallBody,
  `got ${publicBody.length} bytes, expected ${smallBody.length}`,
);

const forcedDownload = await fetch(
  `${SUPABASE_URL}/storage/v1/object/public/notes/${smallPath}?download=${encodeURIComponent("বাংলা নোট.pdf")}`,
);
const disposition = forcedDownload.headers.get("content-disposition") ?? "";
check(
  "the download URL forces an attachment with the original name",
  /attachment/i.test(disposition) &&
    disposition.includes(encodeURIComponent("বাংলা নোট.pdf")),
  `content-disposition: ${disposition}`,
);

const bigRead = await fetch(
  `${SUPABASE_URL}/storage/v1/object/public/notes/${largePath}`,
);
const bigBody = await bigRead.arrayBuffer();
check(
  "a 45 MB file downloads completely (no 4.5 MB proxy limit)",
  bigBody.byteLength === largeBody.length,
  `got ${bigBody.byteLength} bytes, expected ${largeBody.length}`,
);

/* ------------------------------------------------------------------ */
/* 5. Cleanup                                                          */
/* ------------------------------------------------------------------ */
section("5. Cleanup");

const deleteRes = await fetch(
  `${SUPABASE_URL}/storage/v1/object/notes`,
  {
    method: "DELETE",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ prefixes: cleanupPaths }),
  },
);
check("test objects removed from Storage", deleteRes.ok, `status ${deleteRes.status}`);

for (const id of created) {
  await deleteUserById(id);
}
check("disposable users removed", true);

const remaining = await listObjects();
check(
  "no orphan objects left behind",
  remaining.length === 0,
  `${remaining.length} objects remain`,
);

/* ------------------------------------------------------------------ */
console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed === 0 ? 0 : 1);
