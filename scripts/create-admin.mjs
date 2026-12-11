/**
 * Creates (or promotes) an admin user.
 *
 * Usage:
 *   node scripts/create-admin.mjs <email> <password>
 *
 * The user is created through the Supabase Admin API using the service-role
 * key, then the matching `profiles` row is updated with `is_admin = true`.
 * The `handle_new_user` trigger creates the profile row automatically, but
 * this script also handles the case where the row is missing.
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

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error("Usage: node scripts/create-admin.mjs <email> <password>");
  process.exit(1);
}

if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Missing Supabase URL or service-role key in .env.local");
  process.exit(1);
}

const adminHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  "Content-Type": "application/json",
};

// 1. Find an existing user with this email, or create one.
const listResponse = await fetch(
  `${url}/auth/v1/admin/users?page=1&per_page=200`,
  { headers: adminHeaders },
);

if (!listResponse.ok) {
  console.error("Could not list users:", await listResponse.text());
  process.exit(1);
}

const listBody = await listResponse.json();
const existing = (listBody.users ?? []).find(
  (user) => user.email?.toLowerCase() === email.toLowerCase(),
);

let userId = existing?.id;

if (existing) {
  // Update the password so the supplied one always works.
  const updateResponse = await fetch(
    `${url}/auth/v1/admin/users/${existing.id}`,
    {
      method: "PUT",
      headers: adminHeaders,
      body: JSON.stringify({
        password,
        email_confirm: true,
      }),
    },
  );

  if (!updateResponse.ok) {
    console.error("Could not update user:", await updateResponse.text());
    process.exit(1);
  }
  console.log(`Updated existing user: ${email}`);
} else {
  const createResponse = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
    }),
  });

  if (!createResponse.ok) {
    console.error("Could not create user:", await createResponse.text());
    process.exit(1);
  }

  const created = await createResponse.json();
  userId = created.id;
  console.log(`Created user: ${email}`);
}

// 2. Make sure a profile row exists, then flag it as an admin.
const profileResponse = await fetch(`${url}/rest/v1/profiles?select=*`, {
  headers: adminHeaders,
});

if (!profileResponse.ok) {
  console.error("Could not read profiles:", await profileResponse.text());
  process.exit(1);
}

const profiles = await profileResponse.json();
const profile = (profiles ?? []).find((row) => row.id === userId);

if (!profile) {
  // The trigger normally creates this row; insert it if it is missing.
  const insertResponse = await fetch(`${url}/rest/v1/profiles`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      id: userId,
      email,
      is_admin: true,
    }),
  });

  if (!insertResponse.ok) {
    console.error("Could not create profile:", await insertResponse.text());
    process.exit(1);
  }
  console.log("Created profile row with is_admin = true");
} else if (!profile.is_admin) {
  const promoteResponse = await fetch(
    `${url}/rest/v1/profiles?id=eq.${userId}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({ is_admin: true }),
    },
  );

  if (!promoteResponse.ok) {
    console.error("Could not promote profile:", await promoteResponse.text());
    process.exit(1);
  }
  console.log("Promoted existing profile to is_admin = true");
} else {
  console.log("Profile already has is_admin = true");
}

console.log(`\nAdmin user ready: ${email}`);
