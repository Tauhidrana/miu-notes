"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/admin/actions";

/** Sign-out control shown in the admin header. */
export function SignOutButton() {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => void signOut())}
      title="Sign out"
      className="inline-flex items-center gap-1.5 rounded-lg border border-border-soft px-2.5 py-2 text-sm font-medium text-brand-black/70 transition-colors hover:border-red-200 hover:text-red-600 disabled:opacity-50"
    >
      <LogOut aria-hidden="true" className="h-4 w-4" />
      <span className="hidden sm:inline">Sign out</span>
    </button>
  );
}
