/**
 * Cache-safe Supabase client.
 *
 * Public pages read the same data for every visitor, so their queries run
 * through `"use cache"`. A cached function may not touch `cookies()`, which
 * rules out the cookie-bound server client — but public reads only ever use
 * the anon key and are already constrained by RLS.
 *
 * This client deliberately does NOT persist a session: it is used exclusively
 * for anonymous, read-only queries.
 */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/**
 * Returns a plain, session-less Supabase client suitable for cached reads.
 */
export function createPublicClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill them in.",
    );
  }

  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
