import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

/**
 * Admin login screen.
 * Lives outside the protected layout so it renders for anonymous visitors.
 */
export default function AdminLoginPage() {
  return (
    <div className="w-full max-w-sm">
      <div className="mb-7 text-center">
        {/* The full lockup, with its tagline — there is room for it here. */}
        <Logo variant="full" priority className="mx-auto h-20 w-auto" sizes="200px" />
        <h1 className="mt-5 text-xl font-bold tracking-tight text-ink">
          MIU Admin
        </h1>
        <p className="mt-1.5 text-sm text-muted">Sign in to manage the library</p>
      </div>

      <div className="rounded-xl border border-line bg-bg-raised p-6 shadow-xs">
        <div className="mb-5 flex items-center gap-2 text-muted">
          <Lock aria-hidden="true" className="size-4" strokeWidth={1.75} />
          <p className="text-[13px] font-medium">
            Sign in to manage notes and subjects.
          </p>
        </div>

        {/* The form reads the ?next= parameter, so it streams in a
            Suspense boundary to keep this route prerenderable. */}
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="skeleton h-[68px] rounded-xl" />
              <div className="skeleton h-[68px] rounded-xl" />
              <div className="skeleton h-11 rounded-xl" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>

      <p className="mt-6 text-center text-sm">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-medium text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
          Back to the website
        </Link>
      </p>
    </div>
  );
}
