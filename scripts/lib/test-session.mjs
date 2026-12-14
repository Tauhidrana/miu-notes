/**
 * Test helper: mint a real Supabase session for an existing user.
 *
 * Signs in through the standard password grant when a password is supplied.
 * Otherwise it uses the Supabase Admin API (service role) to issue a
 * one-time magic link, verifies it, and returns the resulting session —
 * the same session the browser would get, without ever needing the
 * account owner's password.
 *
 * Secrets are read from `.env.local` and are never printed.
 */
import { readFileSync } from "node:fs";

/**
 * Reads `.env.local` into a plain object.
 *
 * The values are unquoted, because a dotenv file may wrap a value in quotes
 * and a quoted URL is not a valid URL when it is concatenated with a path.
 */
export function readLocalEnv() {
  let raw = "";
  try {
    raw = readFileSync(".env.local", "utf8");
  } catch {
    return {};
  }
  return Object.fromEntries(
    raw
      .split("\n")
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const index = line.indexOf("=");
        if (index === -1) return ["", ""];
        return [
          line.slice(0, index).trim(),
          line.slice(index + 1).trim().replace(/^["']|["']$/g, ""),
        ];
      }),
  );
}

const env = readLocalEnv();
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

/** The auth cookie name Supabase SSR uses for this project. */
export function authCookieName(url = SUPABASE_URL) {
  const host = url.split("//")[1].split(".")[0];
  return `sb-${host}-auth-token`;
}

/**
 * Builds the cookie value Supabase SSR expects: a base64url-encoded JSON
 * session object.
 *
 * @supabase/ssr 0.12 writes the value with a `base64-` prefix and decodes
 * it with that prefix present. A value without the prefix is treated as a
 * plain (JSON) string, so it would fail to parse and the session would be
 * treated as absent.
 */
export function encodeSessionCookie(session) {
  const payload = JSON.stringify({
    access_token: session.access_token,
    token_type: "bearer",
    expires_in: session.expires_in ?? 3600,
    expires_at: session.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
    refresh_token: session.refresh_token,
    user: session.user,
  });

  const base64url = Buffer.from(payload)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  return `base64-${base64url}`;
}

/**
 * Returns `{ accessToken, user, cookie }` for the given user.
 *
 * @param {{ email: string, password?: string, isAdmin?: boolean }} options
 */
export async function createTestSession({ email, password, isAdmin = true }) {
  if (!SUPABASE_URL || !ANON_KEY) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / ANON_KEY in .env.local");
  }

  // Preferred path: a normal password sign-in.
  if (password) {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: { apikey: ANON_KEY, "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      },
    );
    const body = await response.json();
    if (!body.access_token) {
      throw new Error(
        `Password sign-in failed (${response.status}): ${body.error_description ?? body.msg ?? body.error ?? "unknown"}`,
      );
    }
    return {
      accessToken: body.access_token,
      user: body.user,
      cookie: `${authCookieName()}=${encodeSessionCookie(body)}`,
    };
  }

  // Fallback: issue a magic link with the admin API and redeem it.
  if (!SERVICE_KEY) {
    throw new Error("Need a password or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  }

  const adminHeaders = {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    "Content-Type": "application/json",
  };

  const linkResponse = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      type: "magiclink",
      email,
      options: { redirect_to: "https://miu-notes.vercel.app/admin" },
    }),
  });

  const linkBody = await linkResponse.json();
  if (!linkResponse.ok) {
    throw new Error(
      `generate_link failed (${linkResponse.status}): ${JSON.stringify(linkBody).slice(0, 200)}`,
    );
  }

  // The one-time token is returned at the top level of the response.
  const hashed = linkBody.hashed_token;
  if (!hashed) {
    throw new Error("generate_link returned no hashed_token");
  }

  // Redeem the one-time code for a real session. The verify endpoint wants
  // the verification type, the email and the emailed OTP together.
  const verifyResponse = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: "POST",
    headers: { apikey: ANON_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      type: "magiclink",
      email,
      token: linkBody.email_otp,
    }),
  });

  const verifyBody = await verifyResponse.json();
  if (!verifyBody.access_token) {
    throw new Error(
      `verify failed (${verifyResponse.status}): ${JSON.stringify(verifyBody).slice(0, 200)}`,
    );
  }

  if (isAdmin) {
    // Make sure the profile carries the admin flag for this test user.
    await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
      method: "PATCH",
      headers: {
        ...adminHeaders,
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        id: verifyBody.user.id,
        is_admin: true,
      }),
    });
  }

  return {
    accessToken: verifyBody.access_token,
    user: verifyBody.user,
    cookie: `${authCookieName()}=${encodeSessionCookie(verifyBody)}`,
  };
}

/** Creates a brand-new disposable user (student or admin). */
export async function createDisposableUser({
  email,
  password,
  isAdmin = false,
}) {
  if (!SERVICE_KEY) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");

  const adminHeaders = {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    "Content-Type": "application/json",
  };

  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { is_admin: isAdmin },
    }),
  });

  const body = await response.json();
  if (!response.ok) {
    throw new Error(
      `admin create user failed (${response.status}): ${JSON.stringify(body).slice(0, 200)}`,
    );
  }

  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: "PATCH",
    headers: { ...adminHeaders, Prefer: "return=minimal" },
    body: JSON.stringify({ id: body.id, is_admin: isAdmin }),
  });

  return { id: body.id, email: body.email };
}

/** Deletes a user by id using the admin API. */
export async function deleteUserById(id) {
  if (!SERVICE_KEY) return;
  await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${id}`, {
    method: "DELETE",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
  });
}

/**
 * Signs in and returns `{ accessToken, user, cookie }`.
 *
 * A password grant is used when `password` is supplied. Otherwise the
 * session is minted through the Supabase admin API, so the scripts never
 * need the account owner's password to be stored anywhere.
 */
export async function signIn({ email, password }) {
  return createTestSession({ email, password });
}

export { SUPABASE_URL, ANON_KEY, SERVICE_KEY };
