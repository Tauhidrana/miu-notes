import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PasswordResetForm } from "@/components/admin/password-reset-form";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

/**
 * Password reset screen.
 *
 * The recovery link from Supabase redirects here with the session tokens in
 * the URL fragment. The page lives outside the protected layout so it renders
 * for an anonymous visitor who is not signed in yet.
 */
export default function ResetPasswordPage() {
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
            className="mx-auto mb-4 h-16 w-16 rounded-md object-contain"
          />
          <h1 className="text-xl font-bold tracking-tight text-brand-black">
            Choose a new password
          </h1>
          <p className="mt-1 text-sm text-muted">
            Pick something you have not used anywhere else.
          </p>
        </div>

        <div className="rounded-[16px] border border-border-soft bg-white p-6 shadow-sm">
          <PasswordResetForm />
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
