import Link from "next/link";
import { Lock } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export const metadata = {
  title: "Temporarily unavailable",
  robots: { index: false, follow: false },
};

export default function AdminUnavailablePage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg items-center justify-center px-4">
      <div className="w-full rounded-xl border border-line bg-bg-raised p-6 text-center shadow-xs sm:p-8">
        <Logo variant="full" className="mx-auto h-20 w-auto" sizes="200px" />
        <span className="mx-auto mt-5 flex size-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <Lock aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-ink">Temporarily unavailable</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The admin panel is unavailable while the site runs in static mode.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-accent-hover"
        >
          Back to MIU Notes
        </Link>
      </div>
    </div>
  );
}
