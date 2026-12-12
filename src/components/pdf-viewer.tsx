"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Maximize2, Minimize2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * In-browser PDF reader.
 *
 * Uses the native browser PDF plugin inside an `<object>` tag so the file is
 * rendered by the device's own viewer — this works on mobile browsers and
 * avoids shipping a heavy JS PDF renderer. A fullscreen toggle is provided
 * for phone users, and a download fallback sits behind the toolbar.
 */
export function PdfViewer({
  url,
  downloadHref,
  fileName,
}: {
  url: string;
  downloadHref?: string;
  fileName: string;
}) {
  const [fullscreen, setFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Track fullscreen changes (including the browser's own Esc key handling).
  useEffect(() => {
    function onChange() {
      setFullscreen(document.fullscreenElement === containerRef.current);
    }
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleFullscreen() {
    const element = containerRef.current;
    if (!element) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await element.requestFullscreen();
      }
    } catch {
      // Fullscreen can be blocked on iOS Safari — fall back to the CSS
      // "fixed overlay" presentation so the reader still expands.
      setFullscreen((value) => !value);
    }
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        fullscreen
          ? "fixed inset-0 z-[100] flex flex-col bg-ink"
          : "flex flex-col overflow-hidden rounded-xl border border-line bg-bg-raised shadow-xs",
      )}
    >
      {/* Toolbar */}
      <div className="flex items-center gap-2 border-b border-line bg-bg-raised px-3 py-2.5 sm:gap-3 sm:px-4">
        <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
          {fileName}
        </p>

        <a
          href={downloadHref ?? url}
          download={downloadHref ? fileName : undefined}
          // The label is hidden on a phone, where the icon is the only visible
          // content, so the link needs an explicit name to stay accessible.
          aria-label={`Download ${fileName}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-bg-raised px-3 text-xs font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
        >
          <Download aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          <span className="hidden sm:inline">Download</span>
        </a>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover"
        >
          {fullscreen ? (
            <Minimize2 aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          ) : (
            <Maximize2 aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          )}
          <span className="hidden sm:inline">
            {fullscreen ? "Exit" : "Fullscreen"}
          </span>
        </button>

        {fullscreen ? (
          <button
            type="button"
            onClick={() => {
              setFullscreen(false);
              if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
            }}
            aria-label="Close reader"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:bg-bg-inset hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
        ) : null}
      </div>

      {/* Viewer */}
      <div className="min-h-0 flex-1 bg-bg-inset">
        {failed ? (
          <div className="flex h-full min-h-96 flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="font-semibold text-ink">
              Your browser could not display this PDF inline
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              This happens when the mobile browser has no built-in PDF viewer.
              Download the file and open it with any PDF reader.
            </p>
            <a
              href={downloadHref ?? url}
              download={downloadHref ? fileName : undefined}
              className="mt-2 inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Download file
            </a>
          </div>
        ) : (
          <object
            data={`${url}#view=FitH&toolbar=1`}
            type="application/pdf"
            className="h-[70vh] min-h-96 w-full"
            aria-label={`PDF preview of ${fileName}`}
            onError={() => setFailed(true)}
          >
            {/* Shown by browsers that cannot render the object at all. */}
            <div className="flex h-full min-h-96 flex-col items-center justify-center gap-3 p-8 text-center">
              <p className="font-semibold text-ink">
                Inline preview is unavailable
              </p>
              <a
                href={downloadHref ?? url}
                download={downloadHref ? fileName : undefined}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
              >
                <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
                Download the file
              </a>
            </div>
          </object>
        )}
      </div>
    </div>
  );
}
