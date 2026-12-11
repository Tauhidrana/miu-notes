"use client";

import { useCallback } from "react";

/**
 * Counts a download.
 *
 * The file itself is served straight from the Supabase Storage CDN, so the
 * counter cannot be bumped by the response that carries the bytes. Instead
 * the click fires a small request to the counting endpoint, which runs the
 * SECURITY DEFINER `increment_download` RPC. The download itself is never
 * blocked by this request — it runs in the background.
 */
export function DownloadCounter({
  noteId,
  children,
}: {
  noteId: string;
  children: React.ReactNode;
}) {
  const count = useCallback(() => {
    // `keepalive` lets the request survive the page navigating away.
    void fetch(`/api/notes/${noteId}/download`, {
      method: "POST",
      keepalive: true,
    }).catch(() => {
      // A failed counter must never break the download.
    });
  }, [noteId]);

  return (
    <span onClick={count} onAuxClick={count}>
      {children}
    </span>
  );
}
