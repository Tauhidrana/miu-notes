/**
 * Supabase client factories.
 *
 * `createClientBrowser` is safe to call in client components (it uses cookies
 * for auth session storage). `createServerClient` must be used inside Server
 * Components / Route Handlers where cookies can be mutated.
 *
 * Supabase now issues "publishable" keys (sb_publishable_*) alongside the
 * legacy anon key (sb_anon_* / a JWT). Both are supported here: the publishable
 * key is preferred when present, otherwise we fall back to the anon key.
 */

import { createBrowserClient } from "@supabase/ssr";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/**
 * The public (safe to expose to the browser) Supabase key.
 * Prefers the anon key, falling back to the publishable key.
 */
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/**
 * Browser-side Supabase client.
 * @throws if the public environment variables are missing.
 */
export function createClientBrowser() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill them in.",
    );
  }
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
