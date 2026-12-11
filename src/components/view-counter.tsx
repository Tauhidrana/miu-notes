"use client";

import { useEffect, useRef } from "react";

/**
 * Fires the view-count RPC once per mount.
 * Used by the note page so the counter reflects actual reads.
 */
export function ViewCounter({ noteId }: { noteId: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;

    fetch(`/api/notes/${noteId}/view`, { method: "POST" }).catch(() => {
      // Counting is best-effort; never block the reader on it.
    });
  }, [noteId]);

  return null;
}
