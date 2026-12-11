/**
 * Confirms that a REAL admin session (authenticated JWT, not the
 * service role) cannot delete a seeded department.
 *
 * The service-role key bypasses RLS by design, so it is the wrong key for
 * testing RLS behaviour. This script signs in as the admin and uses the
 * returned access token.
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

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "tauhidrana00@gmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function rest(path, options = {}) {
  const { prefer, headers, ...restOptions } = options;
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...restOptions,
    headers: prefer ? { ...headers, Prefer: prefer } : headers,
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

// Sign in as the admin to get a genuine authenticated JWT.
const signIn = await fetch(`${url}/auth/v1/token?grant_type=password`, {
  method: "POST",
  headers: { apikey: anonKey, "Content-Type": "application/json" },
  body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
});

if (!signIn.ok) {
  console.error("Sign-in failed:", await signIn.text());
  process.exit(1);
}

const session = await signIn.json();
console.log("signed in as:", session.user?.email);

const adminJwtHeaders = {
  apikey: anonKey,
  Authorization: `Bearer ${session.access_token}`,
  "Content-Type": "application/json",
};
const serviceHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  "Content-Type": "application/json",
};

// Confirm the account really is an admin.
const profile = await rest(`profiles?id=eq.${session.user.id}&select=is_admin`, {
  headers: adminJwtHeaders,
});
console.log("is_admin:", profile.body?.[0]?.is_admin);

// Pick a seeded department.
const seeded = await rest(
  "departments?select=id,slug,name,is_seeded&is_seeded=eq.true&order=sort_order&limit=1",
  { headers: serviceHeaders },
);
const dept = seeded.body?.[0];
console.log("target seeded department:", dept?.slug);

// 1. Try to delete it with the admin JWT.
const del = await rest(`departments?id=eq.${dept.id}`, {
  method: "DELETE",
  headers: adminJwtHeaders,
});
console.log("admin DELETE status:", del.status, del.body ?? "");

const stillThere = await rest(`departments?id=eq.${dept.id}&select=id`, {
  headers: serviceHeaders,
});
console.log(
  stillThere.body?.length === 1
    ? "  -> seeded department STILL EXISTS (protection works)"
    : "  -> seeded department DELETED (protection FAILED)",
);

// 2. Try to delete a NON-seeded department — should be allowed for an admin.
const custom = await rest(
  "departments?select=id,slug&is_seeded=eq.false&limit=1",
  { headers: serviceHeaders },
);
if (custom.body?.[0]) {
  const customId = custom.body[0].id;
  const delCustom = await rest(`departments?id=eq.${customId}`, {
    method: "DELETE",
    headers: adminJwtHeaders,
  });
  const gone = await rest(`departments?id=eq.${customId}&select=id`, {
    headers: serviceHeaders,
  });
  console.log(
    `custom department delete -> status ${delCustom.status}, removed: ${gone.body?.length === 0}`,
  );
} else {
  console.log("no custom department to test deletion");
}

// 3. Admin should be able to insert a subject.
// The probe row is removed first so a previous run cannot cause a conflict.
await rest("subjects?name=eq.RLS Probe Subject", {
  method: "DELETE",
  headers: serviceHeaders,
});

const insert = await rest("subjects", {
  method: "POST",
  headers: adminJwtHeaders,
  prefer: "return=representation",
  body: JSON.stringify({
    department_id: dept.id,
    name: "RLS Probe Subject",
    semester: 1,
  }),
});
console.log("admin INSERT subject status:", insert.status);
if (insert.body?.[0]?.id) {
  await rest(`subjects?id=eq.${insert.body[0].id}`, {
    method: "DELETE",
    headers: serviceHeaders,
  });
  console.log("  -> probe subject cleaned up");
}

// Remove any probe row left over from an earlier run so the script is
// repeatable and never leaves residue behind.
const leftover = await rest("subjects?name=eq.RLS Probe Subject", {
  method: "DELETE",
  headers: serviceHeaders,
  prefer: "return=representation",
});
if (leftover.body?.length) {
  console.log(`  -> removed ${leftover.body.length} leftover probe subject(s)`);
}
