import { NextResponse } from "next/server";
import { createClientServer } from "@/lib/supabase/server";

/**
 * GET /api/notes/:id/file
 *
 * Streams a note file inline (Content-Disposition: inline) so it can be
 * rendered by the in-browser PDF viewer. Unlike /download this does NOT
 * increment the download counter — that only happens on an explicit
 * download action.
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

  const { data: file, error: fileError } = await supabase.storage
    .from("notes")
    .download(note.file_path);

  if (fileError || !file) {
    return NextResponse.json(
      { error: "The file is temporarily unavailable." },
      { status: 404 },
    );
  }

  const buffer = await file.arrayBuffer();

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": note.mime_type ?? "application/octet-stream",
      "Content-Length": String(buffer.byteLength),
      "Content-Disposition": `inline; filename="${encodeURIComponent(
        note.file_name,
      )}"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
