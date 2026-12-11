import { NextResponse } from "next/server";
import { createClientServer } from "@/lib/supabase/server";

/**
 * GET / POST /api/notes/:id/download
 *
 * Counts a download for a published note.
 *
 * The file bytes themselves are NOT served from here. They come straight from
 * the Supabase Storage CDN, because a Vercel function cannot carry a response
 * body above ~4.5 MB and a large lecture PDF would simply fail to download.
 *
 * This route exists so the counter can still be incremented: the public note
 * page fires a request when the student clicks Download, and this handler
 * runs the SECURITY DEFINER `increment_download` RPC.
 */
async function countDownload(noteId: string) {
  const supabase = await createClientServer();

  const { data: note, error } = await supabase
    .from("notes")
    .select("id")
    .eq("id", noteId)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !note) {
    return { ok: false as const, status: 404, message: "Note not found." };
  }

  // The counter is incremented through the safe RPC.
  const { data, error: rpcError } = await supabase.rpc("increment_download", {
    note_id: note.id,
  });

  if (rpcError) {
    return {
      ok: false as const,
      status: 500,
      message: "Could not record the download.",
    };
  }

  return { ok: true as const, status: 200, downloads: data ?? 0 };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const result = await countDownload(id);

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message },
      { status: result.status },
    );
  }

  return NextResponse.json({ downloads: result.downloads });
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const result = await countDownload(id);

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message },
      { status: result.status },
    );
  }

  return NextResponse.json({ downloads: result.downloads });
}
