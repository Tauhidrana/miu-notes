/**
 * Session-scoped data access.
 *
 * These helpers depend on the visitor's cookies, so they must NOT be cached
 * with `"use cache"`. They live apart from `data.ts` to keep the cached public
 * reads and the per-request session reads clearly separated.
 */

import { cache } from "react";
import { createClientServer } from "./supabase/server";
import type { Profile } from "./types";

/** Returns the currently signed-in user, or null when anonymous. */
export const getCurrentUser = cache(async () => {
  const supabase = await createClientServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/**
 * Returns the profile of the signed-in user.
 * `is_admin` is the single source of truth for admin access.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClientServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, is_admin, created_at")
    .eq("id", user.id)
    .maybeSingle();

  return (data as Profile | null) ?? null;
});

/** True when the signed-in user is flagged as an administrator. */
export const isAdmin = cache(async (): Promise<boolean> => {
  const profile = await getCurrentProfile();
  return profile?.is_admin === true;
});
