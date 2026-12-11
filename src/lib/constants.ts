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
 * Resolved once at module load so the value is stable across prerenders —
 * calling `new Date()` inside a Server Component trips Next.js's
 * "unstable value" prerender check.
 */
export const SITE_COPY_YEAR = new Date().getFullYear();

/** Main navigation shown in the header. Admin lives in the footer only. */
export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/departments", label: "Departments" },
  { href: "/non-departmental", label: "Non-Departmental" },
  { href: "/search", label: "Search" },
] as const;

/** Slug reserved for the cross-department "Non-Departmental" category. */
export const NON_DEPARTMENTAL_SLUG = "non-departmental";

/** Semesters run from 1 to 8 across every diploma programme. */
export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type Semester = (typeof SEMESTERS)[number];

/** File types accepted by the admin uploader and the storage bucket. */
export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/png",
  "image/jpeg",
] as const;

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const FILE_ACCEPT_ATTR = ".pdf,.docx,.pptx,.png,.jpg,.jpeg";

/** Human-readable labels for the file extensions we support. */
export const FILE_TYPE_LABEL: Record<string, string> = {
  pdf: "PDF",
  docx: "DOCX",
  pptx: "PPTX",
  png: "PNG",
  jpg: "JPG",
  jpeg: "JPG",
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
