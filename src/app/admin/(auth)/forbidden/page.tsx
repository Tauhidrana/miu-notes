import Link from "next/link";
import { ShieldAlert } from "lucide-react";

/**
 * Shown when a signed-in user tries to reach /admin without the admin flag.
 */
export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-10 text-center">
      <span
        aria-hidden="true"
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600"
      >
        <ShieldAlert className="h-7 w-7" />
      </span>
      <h1 className="text-2xl font-bold tracking-tight text-brand-black">
        Admin access required
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        This account is signed in but it is not flagged as an administrator, so
        the admin panel is not available. Ask the site owner to promote your
        account.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
      >
        Back to the website
      </Link>
    </div>
  );
}
