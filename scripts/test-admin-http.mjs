/**
 * HTTP-level test of the admin panel.
 *
 * Signs in through the Supabase auth API, stores the session cookies the way
 * the browser would, and then checks that the admin pages are reachable and
 * that the protected pages are blocked without a session.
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
const EMAIL = process.env.ADMIN_EMAIL ?? "tauhidrana00@gmail.com";
const PASSWORD = process.env.ADMIN_PASSWORD;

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

/* ------------------------------------------------------------------ */
/* 1. Protected pages are blocked without a session                    */
/* ------------------------------------------------------------------ */
console.log("\n1. Anonymous access to /admin is blocked");

for (const path of ["/admin", "/admin/notes", "/admin/subjects", "/admin/departments"]) {
  const response = await fetch(`${BASE}${path}`, { redirect: "manual" });
  check(
    `GET ${path} redirects to login`,
    response.status === 307 &&
      (response.headers.get("location") ?? "").startsWith("/admin/login"),
    `status ${response.status} -> ${response.headers.get("location")}`,
  );
}

/* ------------------------------------------------------------------ */
/* 2. Sign in through the Supabase auth API                            */
/* ------------------------------------------------------------------ */
console.log("\n2. Sign in");

const signIn = await fetch(
  `${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=password`,
  {
    method: "POST",
    headers: {
      apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  },
);

if (!signIn.ok) {
  console.error("Sign-in failed:", await signIn.text());
  process.exit(1);
}

const session = await signIn.json();
check("credentials accepted", Boolean(session.access_token));

// Build the cookie header the way @supabase/ssr stores the session.
const projectRef = env.NEXT_PUBLIC_SUPABASE_URL.split("//")[1].split(".")[0];
const cookieName = `sb-${projectRef}-auth-token`;
const sessionValue = JSON.stringify({
  access_token: session.access_token,
  refresh_token: session.refresh_token,
  expires_in: session.expires_in,
  expires_at: session.expires_at,
  token_type: "bearer",
  user: session.user,
});
const cookieHeader = `${cookieName}=${encodeURIComponent(sessionValue)}`;

console.log(`\n3. Admin pages with a valid admin session`);

for (const path of [
  "/admin",
  "/admin/notes",
  "/admin/notes/new",
  "/admin/subjects",
  "/admin/departments",
  "/admin/login",
]) {
  const response = await fetch(`${BASE}${path}`, {
    headers: { cookie: cookieHeader },
    redirect: "manual",
  });

  const text = await response.text();
  const isErrorPage = text.includes("__next_error__");
  const isLoginRedirect =
    response.status === 307 &&
    (response.headers.get("location") ?? "").includes("/admin/login");

  check(
    `GET ${path} renders for an admin`,
    response.status === 200 && !isErrorPage && !isLoginRedirect,
    `status ${response.status} errorpage=${isErrorPage} redirect=${response.headers.get("location")}`,
  );
}

/* ------------------------------------------------------------------ */
/* 4. Admin page content sanity                                       */
/* ------------------------------------------------------------------ */
console.log("\n4. Admin page content");

const dashboard = await fetch(`${BASE}/admin`, {
  headers: { cookie: cookieHeader },
});
const dashboardHtml = await dashboard.text();
check("dashboard shows the heading", dashboardHtml.includes("Dashboard"));
check(
  "dashboard shows the note-count metric",
  dashboardHtml.includes("Total notes"),
);
check(
  "dashboard lists departments",
  dashboardHtml.includes("Notes per department"),
);

const departments = await fetch(`${BASE}/admin/departments`, {
  headers: { cookie: cookieHeader },
});
const departmentsHtml = await departments.text();
check(
  "departments admin lists Civil Engineering",
  departmentsHtml.includes("Civil Engineering"),
);
check(
  "departments admin marks seeded rows as locked",
  departmentsHtml.includes("Seeded"),
);

const subjects = await fetch(`${BASE}/admin/subjects`, {
  headers: { cookie: cookieHeader },
});
const subjectsHtml = await subjects.text();
check(
  "subjects admin renders the subject management screen",
  subjectsHtml.includes("Manage Subjects") || subjectsHtml.includes("Subjects"),
);
check(
  "subjects admin offers a new-subject form",
  subjectsHtml.includes("New Subject"),
);

const newNote = await fetch(`${BASE}/admin/notes/new`, {
  headers: { cookie: cookieHeader },
});
const newNoteHtml = await newNote.text();
check("add-note form renders", newNoteHtml.includes("Add Note"));
check("add-note form has the file input", newNoteHtml.includes("note-file"));
check(
  "add-note form has a free-text subject name input",
  newNoteHtml.includes('id="note-subject"'),
);
check(
  "add-note form has an optional subject code input",
  newNoteHtml.includes('id="note-subject-code"'),
);
check(
  "add-note form has the dependent dropdowns",
  newNoteHtml.includes("note-department") &&
    newNoteHtml.includes("note-semester") &&
    newNoteHtml.includes("note-subject"),
);

/* ------------------------------------------------------------------ */
/* 5. Non-admin cannot reach the panel                                  */
/* ------------------------------------------------------------------ */
console.log("\n5. Non-admin access is blocked");

// Sign in as a fresh, non-admin user.
const suffix = Date.now();
const studentEmail = `student-probe-${suffix}@miu.local`;
// Generated at runtime so no password literal is stored in the repository.
const studentPassword = `Probe!${suffix}Aa1`;

const createStudent = await fetch(
  `${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/admin/users`,
  {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: studentEmail,
      password: studentPassword,
      email_confirm: true,
    }),
  },
);

if (!createStudent.ok) {
  check("probe student could be created", false, await createStudent.text());
} else {
  check("probe student created", true);

  const studentSignIn = await fetch(
    `${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: studentEmail, password: studentPassword }),
    },
  );
  const studentSession = await studentSignIn.json();
  const studentCookie = `${cookieName}=${encodeURIComponent(
    JSON.stringify({
      access_token: studentSession.access_token,
      refresh_token: studentSession.refresh_token,
      expires_in: studentSession.expires_in,
      expires_at: studentSession.expires_at,
      token_type: "bearer",
      user: studentSession.user,
    }),
  )}`;

  for (const path of ["/admin", "/admin/notes", "/admin/subjects"]) {
    const response = await fetch(`${BASE}${path}`, {
      headers: { cookie: studentCookie },
      redirect: "manual",
    });
    const location = response.headers.get("location") ?? "";
    check(
      `GET ${path} redirects a non-admin to /admin/forbidden`,
      response.status === 307 && location.includes("/admin/forbidden"),
      `status ${response.status} -> ${location}`,
    );
  }

  // Clean up the probe user.
  const studentId = studentSession.user?.id;
  if (studentId) {
    await fetch(
      `${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/admin/users/${studentId}`,
      {
        method: "DELETE",
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        },
      },
    );
    check("probe student cleaned up", true);
  }
}

console.log(`\n${"=".repeat(46)}`);
console.log(`  ${passed} passed, ${failed} failed`);
console.log(`${"=".repeat(46)}\n`);

process.exit(failed > 0 ? 1 : 0);
