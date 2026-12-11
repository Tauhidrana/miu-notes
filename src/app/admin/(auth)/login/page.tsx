import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { SITE } from "@/lib/constants";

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Image
            src="/logo.png"
            alt={`${SITE.name} logo`}
            width={72}
            height={72}
            priority
            className="mx-auto mb-4 h-16 w-16 object-contain"
          />
          <h1 className="text-xl font-bold tracking-tight text-brand-black">
            MIU Admin
          </h1>
          <p className="mt-1 text-sm text-muted">{SITE.tagline}</p>
        </div>

        <div className="rounded-[16px] border border-border-soft bg-white p-6 shadow-sm">
          {/* The form reads the ?next= parameter, so it streams in a
              Suspense boundary to keep this route prerenderable. */}
          <Suspense
            fallback={
              <div className="space-y-4">
                <div className="skeleton h-10 rounded-xl" />
                <div className="skeleton h-10 rounded-xl" />
                <div className="skeleton h-10 rounded-xl" />
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          <Link href="/" className="transition-colors hover:text-brand-blue">
            ← Back to the website
          </Link>
        </p>
      </div>
    </div>
  );
}
