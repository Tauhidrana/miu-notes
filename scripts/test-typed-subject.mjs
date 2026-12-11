/**
 * End-to-end test for the admin-managed subject flow.
 *
 * Verifies, against the live Supabase project:
 *   1. An admin can create a note with a brand-new typed subject name.
 *   2. The subject and note appear on the public site in the right place.
 *   3. A duplicate typed name in a different case reuses the same subject
 *      instead of creating a second one.
 *   4. The site shows nothing else — no leftover probe subjects or notes.
 *
 * Usage:
 *   node scripts/test-typed-subject.mjs [admin-email]
 *
 * The admin session is minted through the Supabase admin API when no
 * password is supplied, so no credential has to be passed on the command
 * line or stored in the repository.
 */
import { readFileSync } from "node:fs";
import { createTestSession } from "./lib/test-session.mjs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

const [email, password] = process.argv.slice(2);

if (!email) {
  console.error(
    "Usage: node scripts/test-typed-subject.mjs [admin-email]",
  );
  process.exit(1);
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  console.error("Missing Supabase keys in .env.local");
  process.exit(1);
}

const { createClient } = await import("@supabase/supabase-js");

const service = createClient(url, serviceKey, { auth: { persistSession: false } });
const publicClient = createClient(url, anonKey, {
  auth: { persistSession: false },
});

let passed = 0;
let failed = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/** A probe name that cannot collide with real content. */
const PROBE_SUBJECT = "Zzz Probe Subject";
const PROBE_SUBJECT_ALT = "zzz PROBE subject"; // same name, different case
const PROBE_TITLE = "Zzz Probe Note";

/** Clean up anything left behind by an earlier interrupted run. */
async function purgeProbes() {
  const { data: notes } = await service
    .from("notes")
    .select("id, file_path, subject_id")
    .like("title", "Zzz Probe%");
  for (const note of notes ?? []) {
    await service.storage.from("notes").remove([note.file_path]);
    await service.from("notes").delete().eq("id", note.id);
  }
  const { data: subjects } = await service
    .from("subjects")
    .select("id")
    .ilike("name", "zzz probe subject");
  for (const subject of subjects ?? []) {
    await service.from("subjects").delete().eq("id", subject.id);
  }
}

async function main() {
  console.log("Admin-managed subject flow\n");

  await purgeProbes();

  // 1. Sign in as the admin.
  const adminClient = createClient(url, anonKey, {
    auth: { persistSession: false },
  });

  // A password grant is used when one is supplied. Otherwise the session is
  // minted through the Supabase admin API and installed on the client, so
  // the rest of the script can use it exactly like a browser session.
  const minted = await createTestSession({ email, password });
  if (!minted.accessToken) {
    console.error("Sign-in failed");
    process.exit(1);
  }
  adminClient.auth.setSession({
    access_token: minted.accessToken,
    refresh_token: minted.accessToken,
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: minted.user,
  });

  const session = { user: minted.user };
  console.log(`Signed in as ${session.user.email}\n`);

  const { data: profile } = await service
    .from("profiles")
    .select("is_admin")
    .eq("id", session.user.id)
    .maybeSingle();
  check("admin profile has is_admin = true", profile?.is_admin === true);

  // Pick a department to test with.
  const { data: department } = await service
    .from("departments")
    .select("id, name, slug")
    .eq("slug", "civil-engineering")
    .maybeSingle();
  check("test department exists", !!department, department?.name);

  const semester = 3;

  // 2. The typed subject does not exist yet.
  const { data: before } = await service
    .from("subjects")
    .select("id")
    .eq("department_id", department.id)
    .eq("semester", semester)
    .ilike("name", PROBE_SUBJECT);
  check("typed subject does not exist before the note", (before ?? []).length === 0);

  // 3. Upload a file and create the note with the typed subject.
  const filePath = `probe/${Date.now()}-probe.pdf`;
  const pdfBytes = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
  );
  const { error: uploadError } = await service.storage
    .from("notes")
    .upload(filePath, pdfBytes, {
      contentType: "application/pdf",
      upsert: true,
    });
  check("probe file uploaded to storage", !uploadError, uploadError?.message);

  // Resolve the subject the way the admin form does: match case-insensitively
  // within the department + semester, creating it when missing.
  const { data: match } = await adminClient
    .from("subjects")
    .select("id")
    .eq("department_id", department.id)
    .eq("semester", semester)
    .ilike("name", PROBE_SUBJECT)
    .limit(1);

  let subjectId = match?.[0]?.id;

  if (!subjectId) {
    const { data: created, error: createError } = await adminClient
      .from("subjects")
      .insert({
        department_id: department.id,
        name: PROBE_SUBJECT,
        code: "PROBE101",
        semester,
      })
      .select("id")
      .single();
    check("admin created the typed subject", !createError, createError?.message);
    subjectId = created?.id;
  }

  const { data: note, error: noteError } = await adminClient
    .from("notes")
    .insert({
      title: PROBE_TITLE,
      description: "Automated probe note.",
      subject_id: subjectId,
      file_path: filePath,
      file_name: "probe.pdf",
      file_size: pdfBytes.length,
      mime_type: "application/pdf",
      tags: ["probe"],
      is_published: true,
      created_by: session.user.id,
    })
    .select("id")
    .single();
  check("admin created the note", !noteError, noteError?.message);

  // 4. The subject is visible on the public site (anon read).
  const { data: publicSubjects } = await publicClient
    .from("subjects")
    .select("id, name, semester")
    .eq("department_id", department.id)
    .eq("semester", semester)
    .ilike("name", PROBE_SUBJECT);
  check(
    "subject is readable by the public",
    (publicSubjects ?? []).length === 1,
    `found ${(publicSubjects ?? []).length}`,
  );

  const { data: publicNotes } = await publicClient
    .from("notes")
    .select("id, title")
    .eq("subject_id", subjectId)
    .eq("is_published", true);
  check(
    "note is readable by the public",
    (publicNotes ?? []).some((row) => row.title === PROBE_TITLE),
  );

  // 5. A duplicate typed name in a different case reuses the same subject.
  const { data: altMatch } = await adminClient
    .from("subjects")
    .select("id")
    .eq("department_id", department.id)
    .eq("semester", semester)
    .ilike("name", PROBE_SUBJECT_ALT)
    .limit(1);
  check(
    "different-case name resolves to the same subject",
    altMatch?.[0]?.id === subjectId,
    `expected ${subjectId}, got ${altMatch?.[0]?.id}`,
  );

  // The database-level unique index must also refuse a duplicate.
  const { error: dupeError } = await adminClient
    .from("subjects")
    .insert({
      department_id: department.id,
      name: PROBE_SUBJECT_ALT,
      semester,
    });
  check(
    "database refuses a duplicate subject row",
    !!dupeError,
    dupeError ? "" : "insert unexpectedly succeeded",
  );

  // 6. Nothing else is left behind.
  const { count: subjectCount } = await service
    .from("subjects")
    .select("id", { count: "exact", head: true });
  check(
    "exactly one subject exists in the database",
    subjectCount === 1,
    `found ${subjectCount}`,
  );

  const { count: noteCount } = await service
    .from("notes")
    .select("id", { count: "exact", head: true });
  check("exactly one note exists in the database", noteCount === 1, `found ${noteCount}`);

  // 7. Clean up.
  await service.storage.from("notes").remove([filePath]);
  await service.from("notes").delete().eq("id", note.id);
  await service.from("subjects").delete().eq("id", subjectId);

  const { count: afterSubjects } = await service
    .from("subjects")
    .select("id", { count: "exact", head: true });
  const { count: afterNotes } = await service
    .from("notes")
    .select("id", { count: "exact", head: true });
  check("probe subject removed", afterSubjects === 0, `found ${afterSubjects}`);
  check("probe note removed", afterNotes === 0, `found ${afterNotes}`);

  const { data: leftoverFiles } = await service.storage
    .from("notes")
    .list("probe", { limit: 100 });
  check("probe files removed from storage", (leftoverFiles ?? []).length === 0);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("Test crashed:", error);
  process.exit(1);
});
