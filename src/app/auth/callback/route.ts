import { NextResponse } from "next/server";
import { createClientServer } from "@/lib/supabase/server";
import { isAllowedAdminEmail } from "@/lib/constants";

/**
 * GET /auth/callback
 *
 * Completes the Google OAuth sign-in.
 *
 * Supabase redirects here with a `code` query parameter. The code is
 * exchanged for a session, which Supabase stores in the cookies through the
 * server client, and the user is then sent to the admin panel.
 *
 * The allowlist is checked *before* the user is let in. An address that is
 * not on it is signed straight back out, so an OAuth sign-in can never
 * create a session for somebody who is not an administrator.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const errorDescription = searchParams.get("error_description");

  const loginUrl = new URL("/admin/login", origin);

  // The provider reported a failure, or sent us back without a code.
  if (errorDescription || !code) {
    loginUrl.searchParams.set(
      "error",
      errorDescription ?? "Google sign-in could not be completed.",
    );
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createClientServer();

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    loginUrl.searchParams.set("error", exchangeError.message);
    return NextResponse.redirect(loginUrl);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAllowedAdminEmail(user.email)) {
    // Not an administrator: drop the session so the cookie cannot be used to
    // reach any protected route.
    await supabase.auth.signOut();

    loginUrl.searchParams.set(
      "error",
      "This account does not have admin access.",
    );
    return NextResponse.redirect(loginUrl);
  }

  // Make sure the profile row carries the admin flag, so the database
  // policies agree with the allowlist.
  //
  // This goes through a SECURITY DEFINER RPC rather than a direct write,
  // because the RLS policy that permits writing `profiles.is_admin` is
  // itself guarded by `is_admin()` — a first-time admin could not promote
  // themselves with a plain update.
  const { data: promoted } = await supabase.rpc("promote_admin_if_allowlisted");

  if (!promoted) {
    await supabase.auth.signOut();
    loginUrl.searchParams.set(
      "error",
      "This account does not have admin access.",
    );
    return NextResponse.redirect(loginUrl);
  }

  // Only ever redirect to a path inside the admin area.
  const destination =
    next && next.startsWith("/admin") && !next.startsWith("//")
      ? next
      : "/admin";

  return NextResponse.redirect(new URL(destination, origin));
}
