"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { requestPasswordReset, signIn } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleSignInButton } from "@/components/admin/google-sign-in-button";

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
      <Input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="username"
        label="Email address"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="admin@miu.edu.bd"
      />

      <Input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        label="Password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="••••••••"
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {resetSent ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-success/20 bg-success-soft px-3.5 py-2.5 text-sm text-success"
        >
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            If that address has an account, a reset link is on its way. Open it
            on this device to choose a new password.
          </span>
        </div>
      ) : null}

      <Button type="submit" loading={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>

      {!resetSent ? (
        <button
          type="button"
          onClick={handleReset}
          disabled={resetPending || email.trim() === ""}
          className="w-full text-center text-sm font-medium text-accent transition-colors hover:text-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {resetPending ? "Sending…" : "Forgot your password?"}
        </button>
      ) : null}

      <div className="relative py-1">
        <div aria-hidden="true" className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-line" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-bg-subtle px-3 text-xs font-medium uppercase tracking-wider text-muted">
            or
          </span>
        </div>
      </div>

      <GoogleSignInButton />
    </form>
  );
}
