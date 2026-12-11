"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { requestPasswordReset, signIn } from "@/app/admin/actions";

/**
 * Admin sign-in form.
 *
 * Calls the `signIn` server action, which verifies the credentials AND checks
 * the `is_admin` flag before allowing access.
 */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [resetSent, setResetSent] = useState(false);
  const [resetPending, startResetTransition] = useTransition();

  function handleReset(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    startResetTransition(async () => {
      const result = await requestPasswordReset(email);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setResetSent(true);
    });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    startTransition(async () => {
      const result = await signIn(email, password);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      // Send the admin back to wherever they were heading.
      const next = searchParams.get("next");
      router.push(next && next.startsWith("/admin") ? next : "/admin");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-medium text-brand-black"
        >
          Email address
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@miu.edu.bd"
          className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-medium text-brand-black"
        >
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {resetSent ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
        >
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            If that address has an account, a reset link is on its way. Open it
            on this device to choose a new password.
          </span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <>
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </button>

      {!resetSent ? (
        <button
          type="button"
          onClick={handleReset}
          disabled={resetPending || email.trim() === ""}
          className="w-full text-center text-sm font-medium text-brand-blue transition-colors hover:text-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {resetPending ? "Sending…" : "Forgot your password?"}
        </button>
      ) : null}
    </form>
  );
}
