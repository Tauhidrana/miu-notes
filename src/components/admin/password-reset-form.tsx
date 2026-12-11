"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { createClientBrowser } from "@/lib/supabase/client";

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

    // The hash is read by the client on creation, so the session may already
    // be there. If it is not, the recovery link is still being processed.
    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data.session) {
        setState("error");
        setMessage(
          "This reset link is invalid or has expired. Please request a new one.",
        );
        return;
      }
      setState("ready");
    });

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
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        Checking your reset link…
      </div>
    );
  }

  if (state === "done") {
    return (
      <div
        role="status"
        className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
      >
        <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {state === "error" ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="new-password"
          className="mb-1.5 block text-sm font-medium text-brand-black"
        >
          New password
        </label>
        <input
          id="new-password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="At least 8 characters"
          className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
        />
      </div>

      <div>
        <label
          htmlFor="confirm-password"
          className="mb-1.5 block text-sm font-medium text-brand-black"
        >
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          placeholder="Type it again"
          className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
        />
      </div>

      {message && state !== "error" ? (
        <p role="alert" className="text-sm text-red-600">
          {message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || state === "error"}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <>
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            Saving…
          </>
        ) : (
          "Set new password"
        )}
      </button>
    </form>
  );
}
