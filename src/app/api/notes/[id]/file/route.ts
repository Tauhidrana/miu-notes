import { NextResponse } from "next/server";
import { createClientServer } from "@/lib/supabase/server";
import { inlineFileUrl } from "@/lib/storage-url";

/**
 * GET /api/notes/:id/file
 *
 * Redirects to the file on the Supabase Storage CDN.
 *
 * The bytes are deliberately not proxied through this route. Vercel rejects
 * a response body above ~4.5 MB, so streaming a large lecture PDF from here
 * would break the download. A redirect lets the CDN deliver the file
 * directly, which is faster and has no size ceiling.
 *
 * Only published notes are served. The route still checks the database
 * rather than redirecting blindly, so a draft note's URL cannot be used to
 * discover its storage path.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClientServer();

  const { data: note, error } = await supabase
    .from("notes")
    .select("id, file_path, file_name, mime_type, is_published")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !note) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  return NextResponse.redirect(inlineFileUrl(note.file_path), {
    status: 302,
    headers: {
      // The redirect target changes only when the file is replaced, so it can
      // be cached for a short while.
      "Cache-Control": "private, max-age=300",
    },
  });
}
