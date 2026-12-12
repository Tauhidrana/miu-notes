/**
 * Shared application constants: branding, navigation and domain enums.
 * Keeping these in one place avoids magic strings scattered across components.
 */

export const SITE = {
  name: "MIU",
  fullName: "MIU Notes",
  tagline: "The Divine Light Guides Us.",
  description:
    "MIU Notes — a free notes-sharing platform for Bangladeshi Diploma in Engineering students. Read and download lecture notes, lab sheets and exam materials department-wise.",
} as const;

/**
 * Copyright year rendered in the footer.
 *
 * The value is injected at build time by `next.config.ts` (see the `env`
 * block) so it is a plain literal in the bundle. Calling `new Date()` here
 * instead would make the year differ between the prerender worker and the
 * render worker, which Next.js's Cache Components check flags as an unstable
 * value and can fail the build intermittently.
 */
export const SITE_COPY_YEAR = Number(process.env.NEXT_PUBLIC_SITE_COPY_YEAR);

/** Main navigation shown in the header. Admin lives in the footer only. */
export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/departments", label: "Departments" },
  { href: "/non-departmental", label: "Non-Departmental" },
  { href: "/search", label: "Search" },
] as const;

/** Slug reserved for the cross-department "Non-Departmental" category. */
export const NON_DEPARTMENTAL_SLUG = "non-departmental";

/**
 * The only accounts allowed to administer the platform.
 *
 * This is the allowlist enforced on every sign-in path — password and Google
 * OAuth alike. An address that is not listed here is denied admin access even
 * if it holds a valid session and even if its `profiles.is_admin` flag says
 * otherwise.
 *
 * It is deliberately a small, explicit list rather than a domain rule, so a
 * new account on the same Gmail domain cannot silently gain admin rights.
 */
export const ADMIN_EMAILS = [
  "tauhidrana00@gmail.com",
  "mdjah90@gmail.com",
] as const;

/** True when the address is on the admin allowlist. */
export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (ADMIN_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

/** Semesters run from 1 to 8 across every diploma programme. */
export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type Semester = (typeof SEMESTERS)[number];

/**
 * File types accepted by the admin uploader.
 *
 * This list must stay in step with the `allowed_mime_types` of the `notes`
 * bucket, which is set in `supabase/migrations/`. A type allowed here but
 * rejected by the bucket would fail at upload time with a confusing message.
 */
export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

/**
 * The largest file the uploader accepts, in bytes.
 *
 * The Storage bucket enforces the same limit. The client checks it before
 * the upload starts so an oversized file is refused immediately rather than
 * after a long transfer.
 */
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

/** The `accept` attribute for the file input. */
export const FILE_ACCEPT_ATTR =
  ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp";

/** Human-readable labels for the file extensions we support. */
export const FILE_TYPE_LABEL: Record<string, string> = {
  pdf: "PDF",
  doc: "DOC",
  docx: "DOCX",
  ppt: "PPT",
  pptx: "PPTX",
  xls: "XLS",
  xlsx: "XLSX",
  png: "PNG",
  jpg: "JPG",
  jpeg: "JPG",
  webp: "WEBP",
};

/** Converts a stored file path into a short, friendly extension label. */
export function fileExtension(path: string): string {
  const ext = path.split(".").pop();
  return ext ? ext.toLowerCase() : "";
}

/** Formats a byte count for display, e.g. 1536 -> "1.5 KB". */
export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

/** Formats an ISO timestamp as a readable date, e.g. "12 Mar 2026". */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Compact number formatting for counters, e.g. 1200 -> "1.2K". */
export function formatCount(value: number | null | undefined): string {
  const n = value ?? 0;
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}
