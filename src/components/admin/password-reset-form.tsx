"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { createClientBrowser } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Password reset screen.
 *
 * Supabase sends the recovery link to `/auth/v1/verify`, which redirects back
 * to this page with the session tokens in the URL fragment. The browser client
 * picks them up automatically (`detectSessionInUrl`), so this component only
 * has to wait for the session and then let the admin choose a new password.
 *
 * The reset is completed with `supabase.auth.updateUser`, which changes the
 * password of the signed-in user — the recovery link has already proved the
 * owner of the mailbox.
 */
export function PasswordResetForm() {
  const router = useRouter();

  const [state, setState] = useState<"checking" | "ready" | "done" | "error">(
    "checking",
  );
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const supabase = createClientBrowser();

    /*
     * The recovery link carries the session in the URL fragment.
     *
     * Supabase's client picks that fragment up on creation, but the
     * exchange is asynchronous. Calling `getSession()` straight away
     * races that exchange and resolves *before* the session exists, which
     * made a perfectly good link report itself as invalid.
     *
     * So the fragment is handled explicitly here: the tokens are read
     * from the URL, handed to `setSession`, and the form waits for that
     * to finish before it decides whether the link is usable.
     */
    async function establishSession() {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      const type = hash.get("type");

      // A provider error arrives as an error in the fragment.
      const errorDescription = hash.get("error_description");
      if (errorDescription) {
        setState("error");
        setMessage(errorDescription);
        return;
      }

      if (accessToken && refreshToken) {
        const { error: setError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (setError) {
          setState("error");
          setMessage(
            "This reset link is invalid or has expired. Please request a new one.",
          );
          return;
        }

        setState("ready");
        return;
      }

      // No fragment to read: fall back to whatever session the client
      // already holds.
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) {
        setState("error");
        setMessage(
          type
            ? "This reset link is invalid or has expired. Please request a new one."
            : "This page is only reached from a password reset email.",
        );
        return;
      }

      setState("ready");
    }

    establishSession();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) setState("ready");
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setMessage("The two passwords do not match.");
      return;
    }

    setPending(true);
    const supabase = createClientBrowser();
    const { error } = await supabase.auth.updateUser({ password });

    setPending(false);

    if (error) {
      setState("error");
      setMessage(error.message);
      return;
    }

    setState("done");
    setMessage("Your password has been updated. Redirecting to the admin panel…");
    router.push("/admin");
    router.refresh();
  }

  if (state === "checking") {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-8 text-sm text-muted"
      >
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        Checking your reset link…
      </div>
    );
  }

  if (state === "done") {
    return (
      <div
        role="status"
        className="flex items-start gap-2 rounded-xl border border-success/20 bg-success-soft px-3.5 py-2.5 text-sm text-success"
      >
        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>{message}</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {state === "error" ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{message}</span>
        </div>
      ) : null}

      <Input
        id="new-password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        label="New password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="At least 8 characters"
        hint="Use at least 8 characters."
      />

      <Input
        id="confirm-password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        label="Confirm new password"
        value={confirm}
        onChange={(event) => setConfirm(event.target.value)}
        placeholder="Type it again"
        error={confirm && password !== confirm ? "The two passwords do not match." : undefined}
      />

      {message && state !== "error" ? (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {message}
        </p>
      ) : null}

      <Button
        type="submit"
        loading={pending}
        disabled={state === "error"}
        className="w-full"
      >
        {pending ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
