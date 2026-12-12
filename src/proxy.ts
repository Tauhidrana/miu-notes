import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAllowedAdminEmail } from "@/lib/constants";

/**
 * Request proxy (Next.js 16 renamed `middleware` to `proxy`).
 *
 * Refreshes the Supabase session on every request so Server Components always
 * see a valid session, and blocks unauthenticated or non-admin users from the
 * entire `/admin` tree.
 *
 * The `is_admin` check is a defence-in-depth measure — the database RLS
 * policies remain the authoritative enforcement layer, so even if this
 * proxy were bypassed an anonymous user still could not write data.
 *
 * It also resolves note existence for `/notes/[id]`. Under Cache Components
 * the prerendered shell commits the response to `200 OK` before the page body
 * runs, so a `notFound()` thrown from the page would render the 404 UI under
 * a 200 status. The official guidance is to return a request-time 404 from
 * Proxy, which runs before rendering starts.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { pathname } = request.nextUrl;

  // -------------------------------------------------------------------
  // Public note pages.
  //
  // Only the note's existence is checked here, and only the id column is
  // read. The note page itself loads the same row with its relations, so
  // this is the one extra round trip the request-time 404 costs.
  // -------------------------------------------------------------------
  const noteId = extractNoteId(pathname);
  if (noteId) {
    const { data: note } = await supabase
      .from("notes")
      .select("id")
      .eq("id", noteId)
      .eq("is_published", true)
      .maybeSingle();

    if (!note) {
      // Return the 404 directly from the proxy.
      //
      // Under Cache Components the prerendered shell commits the response to
      // 200 before the page body runs, so a `notFound()` thrown from the
      // note page would only produce a soft 404. The proxy runs before
      // rendering starts, so it is the right place to decide the status.
      //
      // The body is fetched from the app's own not-found route so the
      // student sees the same branded screen as every other missing route.
      // Returning the response from here (rather than rewriting) keeps the
      // 404 status on every host: a rewrite lands on a prerendered page,
      // and that page's cached 200 status would win.
      const notFoundUrl = request.nextUrl.clone();
      notFoundUrl.pathname = "/not-found-page";
      notFoundUrl.search = "";

      const rendered = await fetch(notFoundUrl, {
        headers: { "x-middleware-rewrite": "1" },
      });

      return new NextResponse(rendered.body, {
        status: 404,
        headers: {
          "content-type":
            rendered.headers.get("content-type") ?? "text/html; charset=utf-8",
          "cache-control":
            "private, no-cache, no-store, max-age=0, must-revalidate",
        },
      });
    }

    return response;
  }

  if (!pathname.startsWith("/admin")) {
    return response;
  }

  // -------------------------------------------------------------------
  // Admin pages.
  //
  // From here on the session has to be resolved, because the admin gate
  // depends on it. `auth.getUser()` reaches the Supabase Auth server, so it
  // is only called on `/admin` routes — a public page never pays for it.
  // -------------------------------------------------------------------

  // The login, password reset and forbidden screens must stay reachable for
  // signed-out visitors, otherwise redirecting to them would loop forever.
  // The reset screen in particular is opened from the recovery email, before
  // the owner has a session.
  const isAuthPage =
    pathname === "/admin/login" ||
    pathname === "/admin/forbidden" ||
    pathname === "/admin/reset-password";
  if (isAuthPage) {
    return response;
  }

  // Refresh the session cookie if it is close to expiry.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not signed in -> send to the admin login page.
  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    // Preserve the intended destination so the user lands where they wanted.
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Signed in but not an admin -> forbid.
  //
  // The `profiles` lookup is the one extra round trip this guard costs on
  // every admin request. It is kept because `profiles.is_admin` is the
  // single source of truth for admin access — the alternative of trusting a
  // claim in the JWT would let a stale claim grant admin rights.
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();

  // The allowlist is checked as well as the flag, so a session that outlives
  // its admin rights is refused even if the profile row still says yes.
  if (!profile?.is_admin || !isAllowedAdminEmail(user.email)) {
    const forbiddenUrl = request.nextUrl.clone();
    forbiddenUrl.pathname = "/admin/forbidden";
    forbiddenUrl.search = "";
    return NextResponse.redirect(forbiddenUrl);
  }

  // An admin who is already signed in has no use for the login screen.
  if (pathname === "/admin/login") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/admin";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

/**
 * Extracts the note id from a `/notes/<id>` path.
 *
 * Returns null for any other path. Ids that are not UUIDs are still returned
 * so the existence check runs and the request is answered with a 404 rather
 * than falling through to the page.
 */
function extractNoteId(pathname: string): string | null {
  const match = pathname.match(/^\/notes\/([^/]+)$/);
  if (!match) return null;

  return decodeURIComponent(match[1]);
}

export const config = {
  matcher: ["/admin/:path*", "/notes/:id"],
};
