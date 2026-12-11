"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Sends a visitor who arrived from a password reset email to the reset screen.
 *
 * Supabase's recovery link redirects back to the site with the session tokens
 * in the URL fragment. The fragment is only readable in the browser, and the
 * site root is the one address the project allows in the redirect list, so
 * the tokens can land here instead of on the reset page.
 *
 * When the fragment carries a recovery session the visitor is sent to
 * `/admin/reset-password` with the fragment intact. Without the fragment the
 * browser client cannot pick the session up, so it is passed along unchanged.
 */
export function RecoveryRedirect() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/admin/reset-password") return;

    const hash = window.location.hash;
    if (!hash || !hash.includes("access_token")) return;

    const type = new URLSearchParams(hash.slice(1)).get("type");
    if (type !== "recovery") return;

    router.replace(`/admin/reset-password${hash}`);
  }, [pathname, router]);

  return null;
}
