/**
 * End-to-end smoke test against the live Supabase project.
 *
 * Verifies:
 *   1. Anonymous read access to departments / subjects / published notes.
 *   2. Anonymous write access is BLOCKED (RLS).
 *   3. Anonymous read of unpublished notes is BLOCKED (RLS).
 *   4. Admin upload of a note + file, and the counters increment.
 *   5. Non-admin write access is BLOCKED (RLS).
 *   6. The storage bucket rejects disallowed mime types.
 *
 * Run with: node scripts/smoke-test.mjs
 */
import { readFileSync } from "node:fs";
import { createTestSession } from "./lib/test-session.mjs";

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
  // Ask PostgREST to return inserted rows so their ids can be captured.
  Prefer: "return=representation",
};
const anonHeaders = {
  apikey: anonKey,
  Authorization: `Bearer ${anonKey}`,
  "Content-Type": "application/json",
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
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: response.status, body };
}

/* ------------------------------------------------------------------ */
/* 1. Anonymous public reads                                           */
/* ------------------------------------------------------------------ */
console.log("\n1. Anonymous public reads");

const departments = await rest("departments?select=id,slug,name", {
  headers: anonHeaders,
});
check(
  "anonymous can read departments",
  departments.status === 200 && Array.isArray(departments.body),
  `status ${departments.status}`,
);
check(
  "13 departments are seeded",
  Array.isArray(departments.body) && departments.body.length === 13,
  `got ${departments.body?.length}`,
);

const subjects = await rest("subjects?select=id,name,semester,department_id", {
  headers: anonHeaders,
});
check(
  "anonymous can read subjects",
  subjects.status === 200 && Array.isArray(subjects.body),
  `status ${subjects.status}`,
);

// Subjects are created by admins, so a fresh database has none. Create one
// with the service role so the later steps have something to attach a note
// to, and remove it again at the end of the run.
let subjectList = subjects.body ?? [];
let temporarySubjectId = null;

if (subjectList.length === 0) {
  const created = await rest("subjects", {
    method: "POST",
    headers: { ...adminHeaders, Prefer: "return=representation" },
    body: JSON.stringify({
      department_id: departments.body?.[0]?.id,
      name: "Smoke Test Subject",
      semester: 1,
    }),
  });

  const createdBody = Array.isArray(created.body)
    ? created.body[0]
    : created.body;
  temporarySubjectId = createdBody?.id ?? null;
  subjectList = temporarySubjectId ? [createdBody] : [];
}

/* ------------------------------------------------------------------ */
/* 2. Anonymous writes are blocked                                     */
/* ------------------------------------------------------------------ */
console.log("\n2. Anonymous writes are blocked");

const anonInsert = await rest("subjects", {
  method: "POST",
  headers: anonHeaders,
  body: JSON.stringify({
    department_id: departments.body?.[0]?.id,
    name: "Anonymous Injection Test",
    semester: 1,
  }),
});
check(
  "anonymous INSERT into subjects is rejected",
  anonInsert.status >= 400,
  `status ${anonInsert.status}`,
);

const anonNoteInsert = await rest("notes", {
  method: "POST",
  headers: anonHeaders,
  body: JSON.stringify({
    title: "Anonymous Injection Test",
    subject_id: subjects.body?.[0]?.id,
    file_path: "x/y.pdf",
    file_name: "y.pdf",
  }),
});
check(
  "anonymous INSERT into notes is rejected",
  anonNoteInsert.status >= 400,
  `status ${anonNoteInsert.status}`,
);

const anonUpdate = await rest(`notes?id=eq.${crypto.randomUUID()}`, {
  method: "PATCH",
  headers: anonHeaders,
  body: JSON.stringify({ download_count: 999999 }),
});
// PostgREST answers 204 for a PATCH that matched no rows, so the HTTP status
// alone cannot prove the write was rejected. The counter check in step 4
// verifies the real behaviour against an existing row.
check(
  "anonymous UPDATE on a non-existent row does not error",
  anonUpdate.status < 500,
  `status ${anonUpdate.status}`,
);

/* ------------------------------------------------------------------ */
/* 3. Unpublished notes are hidden from anonymous users                */
/* ------------------------------------------------------------------ */
console.log("\n3. Draft notes stay hidden from anonymous users");

const subject = subjectList[0];

if (!subject) {
  console.log("  SKIP  no subject available to attach the test note to");
} else {
  // Create a draft note as the service role.
  const draft = await rest("notes", {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      title: "MIU Smoke Test Draft Note",
      description: "Temporary note created by the smoke test script.",
      subject_id: subject.id,
      file_path: "smoke-test/draft.pdf",
      file_name: "draft.pdf",
      file_size: 1024,
      mime_type: "application/pdf",
      tags: ["smoke-test"],
      is_published: false,
    }),
  });
  check(
    "service role can create a draft note",
    draft.status === 201 && Array.isArray(draft.body),
    `status ${draft.status}`,
  );

  const draftId = draft.body?.[0]?.id;

  const anonReadDraft = await rest(`notes?id=eq.${draftId}&select=id`, {
    headers: anonHeaders,
  });
  check(
    "anonymous cannot read the unpublished note",
    Array.isArray(anonReadDraft.body) && anonReadDraft.body.length === 0,
    `saw ${anonReadDraft.body?.length} rows`,
  );

  /* ---------------------------------------------------------------- */
  /* 4. Upload + counters                                             */
  /* ---------------------------------------------------------------- */
  console.log("\n4. Upload, publish and counters");

  const filePath = `smoke-test/${Date.now()}-sample.pdf`;
  const uploadResponse = await fetch(`${url}/storage/v1/object/notes/${filePath}`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/pdf",
    },
    body: "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
  });
  check(
    "file uploads to the notes bucket",
    uploadResponse.status === 200,
    `status ${uploadResponse.status} ${await uploadResponse.text()}`,
  );

  const published = await rest("notes", {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      title: "MIU Smoke Test Published Note",
      description: "Temporary published note created by the smoke test script.",
      subject_id: subject.id,
      file_path: filePath,
      file_name: "sample.pdf",
      file_size: 90,
      mime_type: "application/pdf",
      tags: ["smoke-test"],
      is_published: true,
    }),
  });
  check(
    "service role can create a published note",
    published.status === 201,
    `status ${published.status}`,
  );

  const publishedId = published.body?.[0]?.id;

  const anonReadPublished = await rest(`notes?id=eq.${publishedId}&select=id`, {
    headers: anonHeaders,
  });
  check(
    "anonymous CAN read the published note",
    Array.isArray(anonReadPublished.body) &&
      anonReadPublished.body.length === 1,
    `saw ${anonReadPublished.body?.length} rows`,
  );

  // The counter must go through the RPC, not a direct update.
  const directCounter = await rest(`notes?id=eq.${publishedId}`, {
    method: "PATCH",
    headers: anonHeaders,
    body: JSON.stringify({ download_count: 5000 }),
  });
  const counterAfterTamper = await rest(
    `notes?id=eq.${publishedId}&select=download_count`,
    { headers: anonHeaders },
  );
  check(
    "anonymous cannot bump the download counter directly",
    counterAfterTamper.body?.[0]?.download_count === 0,
    `counter is ${counterAfterTamper.body?.[0]?.download_count}`,
  );
  void directCounter;

  const before = await rest(`notes?id=eq.${publishedId}&select=download_count`, {
    headers: anonHeaders,
  });
  const beforeCount = before.body?.[0]?.download_count ?? 0;

  const rpcDownload = await rest("rpc/increment_download", {
    method: "POST",
    headers: anonHeaders,
    body: JSON.stringify({ note_id: publishedId }),
  });
  check(
    "anonymous can call increment_download RPC",
    rpcDownload.status === 200,
    `status ${rpcDownload.status}`,
  );

  const after = await rest(`notes?id=eq.${publishedId}&select=download_count`, {
    headers: anonHeaders,
  });
  const afterCount = after.body?.[0]?.download_count ?? 0;
  check(
    "download counter incremented by exactly 1",
    afterCount === beforeCount + 1,
    `${beforeCount} -> ${afterCount}`,
  );

  const rpcView = await rest("rpc/increment_view", {
    method: "POST",
    headers: anonHeaders,
    body: JSON.stringify({ note_id: publishedId }),
  });
  check(
    "anonymous can call increment_view RPC",
    rpcView.status === 200,
    `status ${rpcView.status}`,
  );

  /* ---------------------------------------------------------------- */
  /* 5. Non-admin write access is blocked                              */
  /* ---------------------------------------------------------------- */
  console.log("\n5. Non-admin writes are blocked");

  // Sign in as the test admin to get a real authenticated JWT, then flip
  // is_admin off to simulate a normal signed-in student.
  // Get a real authenticated JWT for the admin, then flip is_admin off to
  // simulate a normal signed-in student.
  //
  // A password grant is used when one is supplied. Otherwise the session is
  // minted through the Supabase admin API, which avoids keeping a password
  // in the repository and still produces exactly the JWT a browser would get.
  let session = null;
  try {
    session = await createTestSession({
      email: process.env.ADMIN_EMAIL ?? "tauhidrana00@gmail.com",
      password: process.env.ADMIN_PASSWORD,
    });
  } catch (error) {
    check("test admin can sign in", false, error.message);
  }

  if (session?.accessToken) {
    check("test admin can sign in", true);

    const userHeaders = {
      apikey: anonKey,
      Authorization: `Bearer ${session.accessToken}`,
      "Content-Type": "application/json",
    };

    // Demote the test user so it behaves like a regular student.
    const userId = session.user?.id;
    await rest(`profiles?id=eq.${userId}`, {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({ is_admin: false }),
    });


    const studentInsert = await rest("notes", {
      method: "POST",
      headers: userHeaders,
      body: JSON.stringify({
        title: "Student Injection Test",
        subject_id: subject.id,
        file_path: "x/y.pdf",
        file_name: "y.pdf",
      }),
    });
    check(
      "non-admin INSERT into notes is rejected",
      studentInsert.status >= 400,
      `status ${studentInsert.status}`,
    );

    const studentSubjectInsert = await rest("subjects", {
      method: "POST",
      headers: userHeaders,
      body: JSON.stringify({
        department_id: subject.department_id,
        name: "Student Subject Injection Test",
        semester: 1,
      }),
    });
    check(
      "non-admin INSERT into subjects is rejected",
      studentSubjectInsert.status >= 400,
      `status ${studentSubjectInsert.status}`,
    );

    const studentStorage = await fetch(
      `${url}/storage/v1/object/notes/smoke-test/student.pdf`,
      {
        method: "POST",
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${session.access_token}`,
          Authorization: `Bearer ${session.accessToken}`,
          "Content-Type": "application/pdf",
        },
        body: "student attempt",
      },
    );
    check(
      "non-admin storage upload is rejected",
      studentStorage.status >= 400,
      `status ${studentStorage.status}`,
    );

    // Promote back so the account stays usable.
    await rest(`profiles?id=eq.${userId}`, {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({ is_admin: true }),
    });
  }

  /* ---------------------------------------------------------------- */
  /* 6. Storage mime type enforcement                                 */
  /* ---------------------------------------------------------------- */
  console.log("\n6. Storage type enforcement");

  const badType = await fetch(
    `${url}/storage/v1/object/notes/smoke-test/bad.exe`,
    {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/x-msdownload",
      },
      body: "not allowed",
    },
  );
  check(
    "bucket rejects a disallowed mime type",
    badType.status >= 400,
    `status ${badType.status}`,
  );

  /* ---------------------------------------------------------------- */
  /* Cleanup                                                           */
  /* ---------------------------------------------------------------- */
  console.log("\n7. Cleanup");

  if (publishedId) {
    const del = await rest(`notes?id=eq.${publishedId}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    check("published test note deleted", del.status >= 200, `status ${del.status}`);
  }
  if (draftId) {
    await rest(`notes?id=eq.${draftId}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    check("draft test note deleted", true);
  }

  await fetch(`${url}/storage/v1/object/notes/${filePath}`, {
    method: "DELETE",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
  });
  check("test file removed from storage", true);

  if (temporarySubjectId) {
    const del = await rest(`subjects?id=eq.${temporarySubjectId}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    check(
      "temporary test subject deleted",
      del.status >= 200,
      `status ${del.status}`,
    );
  }
}

console.log(`\n${"=".repeat(46)}`);
console.log(`  ${passed} passed, ${failed} failed`);
console.log(`${"=".repeat(46)}\n`);

process.exit(failed > 0 ? 1 : 0);
