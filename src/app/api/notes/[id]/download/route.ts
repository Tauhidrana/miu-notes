import { NextResponse } from "next/server";
import { createClientServer } from "@/lib/supabase/server";

/**
 * GET /api/notes/:id/download
 *
 * Streams the note file from Storage and increments the download counter via
 * the SECURITY DEFINER `increment_download` RPC. The counter is bumped only
 * when a published note is actually served.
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

  if (error) {
    return NextResponse.json(
      { error: "Could not load the note." },
      { status: 500 },
    );
  }

  if (!note) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  // Fetch the file bytes from the public storage bucket.
  const { data: file, error: fileError } = await supabase.storage
    .from("notes")
    .download(note.file_path);

  if (fileError || !file) {
    return NextResponse.json(
      { error: "The file is temporarily unavailable." },
      { status: 404 },
    );
  }

  // Increment the download counter through the safe RPC.
  await supabase.rpc("increment_download", { note_id: note.id });

  const buffer = await file.arrayBuffer();

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": note.mime_type ?? "application/octet-stream",
      "Content-Length": String(buffer.byteLength),
      "Content-Disposition": `attachment; filename="${encodeURIComponent(
        note.file_name,
      )}"`,
      "Cache-Control": "private, max-age=0, must-revalidate",
    },
  });
}
