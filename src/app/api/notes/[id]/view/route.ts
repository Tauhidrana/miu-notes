import { NextResponse } from "next/server";
import { createClientServer } from "@/lib/supabase/server";

/**
 * POST /api/notes/:id/view
 *
 * Increments the view counter for a published note. Uses the SECURITY DEFINER
 * `increment_view` RPC so anonymous visitors never need write access to notes.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClientServer();

  const { data: note, error } = await supabase
    .from("notes")
    .select("id")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !note) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  const { data: views, error: rpcError } = await supabase.rpc("increment_view", {
    note_id: note.id,
  });

  if (rpcError) {
    return NextResponse.json(
      { error: "Could not record the view." },
      { status: 500 },
    );
  }

  return NextResponse.json({ views: views ?? 0 });
}
