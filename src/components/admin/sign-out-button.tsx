"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/admin/actions";

/**
 * Sign-out control shown in the admin header.
 *
 * The label is hidden on the narrowest screens, where the icon alone carries
 * the meaning and the button still has an accessible name.
 */
export function SignOutButton() {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => void signOut())}
      title="Sign out"
      aria-label="Sign out"
      className="inline-flex size-10 items-center justify-center rounded-xl border border-line text-muted transition-colors hover:border-danger/40 hover:text-danger disabled:opacity-50 sm:w-auto sm:gap-1.5 sm:px-3"
    >
      <LogOut aria-hidden="true" className="size-4" strokeWidth={1.75} />
      <span className="hidden text-sm font-semibold sm:inline">Sign out</span>
    </button>
  );
}
