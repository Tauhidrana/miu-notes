/**
 * Public file access for published notes.
 *
 * The `notes` bucket is public and served straight from Supabase Storage's
 * CDN. A published note's file is therefore reachable at:
 *
 *   <supabase>/storage/v1/object/public/notes/<path>
 *
 * Serving the bytes directly — rather than proxying them through a Vercel
 * route — matters for two reasons:
 *
 *   1. Vercel rejects request/response bodies above ~4.5 MB, so a large
 *      lecture PDF proxied through the app would fail to download. The
 *      Storage CDN has no such limit.
 *   2. The CDN caches the object, so repeated downloads cost nothing and are
 *      much faster.
 *
 * Draft and unpublished notes are never linked from the public UI, and the
 * database RLS policies keep their rows unreadable to anonymous visitors.
 * The bucket itself is public because the file key is a random UUID — the
 * only way to guess it is to already know it, and knowing it means you
 * already had the link.
 */

/** The bucket that holds the note files. */
export const NOTES_BUCKET = "notes";

/** The public Storage base URL, derived from the project URL. */
export function storagePublicBase(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return "";
  return `${url.replace(/\/+$/, "")}/storage/v1/object/public`;
}

/**
 * The direct public URL of a stored note file.
 *
 * The path is slugified on upload, so it only ever contains `[a-z0-9._-]`
 * and needs no further encoding.
 */
export function publicFileUrl(filePath: string): string {
  return `${storagePublicBase()}/${NOTES_BUCKET}/${filePath}`;
}

/**
 * The direct public URL that forces a download with the original filename.
 *
 * Supabase Storage honours the `download` query parameter: it streams the
 * object with `Content-Disposition: attachment` and uses the supplied name.
 */
export function downloadUrl(filePath: string, fileName: string): string {
  const name = encodeURIComponent(fileName);
  return `${publicFileUrl(filePath)}?download=${name}`;
}

/**
 * The direct public URL that renders the file inline.
 *
 * Used for the in-browser PDF viewer.
 */
export function inlineFileUrl(filePath: string): string {
  return publicFileUrl(filePath);
}
