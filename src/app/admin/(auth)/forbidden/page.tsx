import Link from "next/link";
import { ShieldAlert } from "lucide-react";

/**
 * Shown when a signed-in user tries to reach /admin without the admin flag.
 */
export default function ForbiddenPage() {
  return (
    <div className="flex w-full max-w-md flex-col items-center px-4 text-center">
      <span
        aria-hidden="true"
        className="mb-4 flex size-14 items-center justify-center rounded-xl bg-danger-soft text-danger"
      >
        <ShieldAlert className="size-7" strokeWidth={1.75} />
      </span>
      <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
        Admin access required
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
        This account is signed in but it is not flagged as an administrator, so
        the admin panel is not available. Ask the site owner to promote your
        account.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
      >
        Back to the website
      </Link>
    </div>
  );
}
