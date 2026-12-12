"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { createClientBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

/**
 * The Google "G" mark.
 *
 * It is drawn inline rather than shipped as an image so it stays sharp on
 * every screen density and inherits the brand colours exactly.
 */
function GoogleMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.59-5.17 3.59-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.94-2.91l-3.88-3.01c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.95H1.26v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.61H1.26a12 12 0 0 0 0 10.78l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.61l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

/**
 * Starts the Google OAuth sign-in.
 *
 * The browser client is used rather than a server action so the PKCE
 * verifier and the provider redirect are handled by the Supabase client
 * itself. The code comes back to `/auth/callback`, which exchanges it for a
 * session and checks the address against the admin allowlist.
 */
export function GoogleSignInButton() {
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setError("");
    setPending(true);

    try {
      const supabase = createClientBrowser();

      // Only ever come back to a path inside the admin area.
      const next = searchParams.get("next");
      const redirectTo =
        next && next.startsWith("/admin") && !next.startsWith("//")
          ? next
          : "/admin";

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`,
          // Ask for the address so the allowlist check can read it.
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (oauthError) {
        setError(oauthError.message);
        setPending(false);
        return;
      }

      // The browser is redirected to Google, so nothing else runs here.
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not start Google sign-in.",
      );
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        onClick={handleClick}
        loading={pending}
        className="w-full"
      >
        {!pending ? <GoogleMark className="size-4" /> : null}
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
