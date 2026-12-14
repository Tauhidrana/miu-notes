"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileWarning,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The in-browser PDF reader.
 *
 * The previous implementation embedded the file in an `<object>` tag and
 * relied on the browser's own PDF plugin. That plugin does not exist on
 * Android Chrome, on iOS Safari before iOS 14, or inside most in-app
 * browsers — so on a phone the reader showed an empty box. This reader
 * draws the document itself with PDF.js, so it works everywhere.
 *
 * How it stays fast on a phone:
 *
 *   - The document is fetched once and held in memory; the bytes are never
 *     re-requested per page.
 *   - Only the pages near the viewport are rendered to a canvas. The rest
 *     are placeholders that keep their exact height, so the scrollbar never
 *     jumps and the page never reflows.
 *   - A canvas is released as soon as its page scrolls out of range, which
 *     keeps the memory ceiling low on a low-end device.
 *   - The canvas resolution is capped, so a phone with a 3x pixel ratio
 *     does not try to allocate a canvas several times larger than the
 *     screen for a single page.
 *
 * The worker is self-hosted at `/pdfjs/pdf.worker.min.mjs`. Nothing is
 * fetched from a third-party CDN, which keeps the reader working offline
 * and avoids leaking a visitor's IP to another host.
 */

/** How far outside the viewport a page may be before it is rendered. */
const RENDER_MARGIN = "800px";

/**
 * The largest canvas dimension, in device pixels.
 *
 * A 390px-wide phone at a 3x pixel ratio asks for a 1170px canvas. A
 * letter-sized page at that scale would be roughly 3500px tall, and a
 * handful of those live in memory at once. Capping the longest edge keeps
 * a page legible while staying inside the memory budget of a modest phone.
 */
const MAX_CANVAS_EDGE = 2000;

/** The zoom levels the toolbar steps through. */
const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3] as const;

type PdfDocument = import("pdfjs-dist").PDFDocumentProxy;
type PdfLoadingTask = import("pdfjs-dist").PDFDocumentLoadingTask;

export function PdfViewer({
  url,
  downloadHref,
  fileName,
}: {
  url: string;
  downloadHref?: string;
  fileName: string;
}) {
  const [pdf, setPdf] = useState<PdfDocument | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [fitWidth, setFitWidth] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<PdfDocument | null>(null);
  const taskRef = useRef<PdfLoadingTask | null>(null);
  /*
   * The width the pages are drawn at when they fit the reader.
   *
   * It lives here rather than inside the document view because the
   * measurement needs the scroll container, which is only mounted once the
   * document has loaded. The document view reports its measured width
   * upwards, and the pages are re-laid-out when it changes.
   */
  const [readerWidth, setReaderWidth] = useState(0);

  // --- Load the document ------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setStatus("loading");
      setErrorMessage(null);
      setProgress(0);

      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";

        const task = pdfjs.getDocument({
          url,
          // Streaming with range requests keeps the first page visible
          // before the whole file has downloaded.
          disableAutoFetch: false,
          disableStream: false,
          /*
           * The standard fonts and the character maps are self-hosted too.
           *
           * By default PDF.js fetches these from a Mozilla CDN. A document
           * that uses one of the standard 14 fonts would otherwise show
           * blank or garbled text, and the reader would depend on a
           * third-party host being reachable.
           */
          standardFontDataUrl: "/pdfjs/standard_fonts/",
          cMapUrl: "/pdfjs/cmaps/",
          cMapPacked: true,
        });

        taskRef.current = task;

        // The progress callback lives on the loading task rather than in
        // the init parameters, and it drives the loading bar.
        task.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
          if (cancelled) return;
          setProgress(total > 0 ? Math.min(100, (loaded / total) * 100) : 0);
        };

        const doc = await task.promise;

        if (cancelled) {
          void task.destroy();
          return;
        }

        docRef.current = doc;
        setPdf(doc);
        setPageCount(doc.numPages);
        setStatus("ready");
      } catch (error) {
        if (cancelled) return;
        if (error instanceof DOMException && error.name === "AbortError") return;

        setStatus("error");
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "The file could not be opened.",
        );
      }
    }

    void load();

    return () => {
      cancelled = true;
      // Destroying the loading task aborts the download and tears down the
      // worker, which is what frees the memory on a phone.
      const task = taskRef.current;
      taskRef.current = null;
      docRef.current = null;
      if (task) void task.destroy();
    };
  }, [url]);

  // --- Track the visible page ------------------------------------------

  const handleScroll = useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    /*
     * The visible page is the one that covers the middle of the viewport.
     *
     * The positions are measured with `getBoundingClientRect` rather than
     * `offsetTop`: the pages sit inside a padded, centred column, so their
     * `offsetTop` is measured from that column and not from the scroller.
     * Comparing those two coordinate systems would report the wrong page.
     */
    const scrollerBox = scroller.getBoundingClientRect();
    const anchor = scrollerBox.top + scrollerBox.height / 2;

    const pages = scroller.querySelectorAll<HTMLElement>("[data-page-number]");
    let visible = 1;

    for (const page of pages) {
      const box = page.getBoundingClientRect();

      // The page has not been reached yet once its bottom edge is still
      // below the anchor.
      if (box.bottom > anchor) break;

      visible = Number(page.dataset.pageNumber);
    }

    setCurrentPage(visible);
  }, []);

  // --- Zoom -------------------------------------------------------------

  /**
   * The width a page is drawn at.
   *
   * In fit-width mode it is the width of the reader; otherwise it is the
   * natural page width multiplied by the zoom factor.
   */
  const baseWidth = fitWidth
    ? readerWidth
    : Math.round((readerWidth > 0 ? readerWidth : 960) * zoom);

  const changeZoom = useCallback(
    (direction: 1 | -1) => {
      setFitWidth(false);
      setZoom((previous) => {
        const currentIndex = ZOOM_STEPS.findIndex((step) => step >= previous);
        const index =
          direction === 1
            ? Math.min(ZOOM_STEPS.length - 1, (currentIndex === -1 ? ZOOM_STEPS.length - 1 : currentIndex) + 1)
            : Math.max(0, (currentIndex === -1 ? 0 : currentIndex) - 1);
        return ZOOM_STEPS[index];
      });
    },
    [],
  );

  const goToPage = useCallback((page: number) => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const target = scroller.querySelector<HTMLElement>(
      `[data-page-number="${page}"]`,
    );
    if (!target) return;

    /*
     * The reader is scrolled directly rather than with `scrollIntoView`.
     *
     * `scrollIntoView` scrolls every scrollable ancestor, which on a phone
     * also scrolls the page behind the reader — the reader would jump to
     * the top of the document instead of to the requested page. The offset
     * is measured against the reader, so the page lands at its top.
     */
    const scrollerBox = scroller.getBoundingClientRect();
    const targetBox = target.getBoundingClientRect();
    const offset = targetBox.top - scrollerBox.top + scroller.scrollTop;

    scroller.scrollTo({ top: offset, behavior: "smooth" });
  }, []);

  // --- Fullscreen -------------------------------------------------------

  useEffect(() => {
    function onChange() {
      setFullscreen(document.fullscreenElement === containerRef.current);
    }
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const element = containerRef.current;
    if (!element) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await element.requestFullscreen();
      }
    } catch {
      // iOS Safari does not support the Fullscreen API on a div, so the
      // reader falls back to a CSS overlay that covers the viewport.
      setFullscreen((value) => !value);
    }
  }, []);

  const downloadTarget = downloadHref ?? url;

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-line bg-bg-inset shadow-xs",
        fullscreen && "fixed inset-0 z-[100] rounded-none border-0",
      )}
    >
      {/* --- Toolbar ------------------------------------------------- */}
      <div className="flex items-center gap-1.5 border-b border-line bg-bg-raised px-2 py-2 sm:gap-2 sm:px-3">
        <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
          {fileName}
        </p>

        {/* Page navigation */}
        <div className="flex shrink-0 items-center gap-0.5">
          <IconButton
            label="Previous page"
            onClick={() => goToPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
          >
            <ChevronLeft aria-hidden="true" />
          </IconButton>

          <span className="tabular min-w-[4.5rem] text-center text-[12px] font-semibold text-muted">
            {status === "ready" ? `${currentPage} / ${pageCount}` : "— / —"}
          </span>

          <IconButton
            label="Next page"
            onClick={() => goToPage(Math.min(pageCount, currentPage + 1))}
            disabled={status !== "ready" || currentPage >= pageCount}
          >
            <ChevronRight aria-hidden="true" />
          </IconButton>
        </div>

        {/* Zoom */}
        <div className="hidden shrink-0 items-center gap-0.5 sm:flex">
          <IconButton label="Zoom out" onClick={() => changeZoom(-1)}>
            <Minus aria-hidden="true" />
          </IconButton>

          <button
            type="button"
            onClick={() => {
              setFitWidth(true);
              setZoom(1);
            }}
            // The visible text is the current zoom level, so the accessible
            // name carries the meaning instead of the bare number.
            aria-label={
              fitWidth ? "Fit to width — reset zoom" : `Zoom ${Math.round(zoom * 100)}% — reset zoom`
            }
            title="Reset zoom"
            className="tabular h-9 min-w-[3.25rem] rounded-lg px-1.5 text-[12px] font-semibold text-muted transition-colors hover:bg-bg-inset hover:text-ink"
          >
            {fitWidth ? "Fit" : `${Math.round(zoom * 100)}%`}
          </button>

          <IconButton label="Zoom in" onClick={() => changeZoom(1)}>
            <Plus aria-hidden="true" />
          </IconButton>
        </div>

        <a
          href={downloadTarget}
          download={downloadHref ? fileName : undefined}
          aria-label={`Download ${fileName}`}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-bg-raised text-ink transition-colors hover:border-accent/40 hover:text-accent"
        >
          <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </a>

        <IconButton
          label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          onClick={() => void toggleFullscreen()}
        >
          {fullscreen ? (
            <Minimize2 aria-hidden="true" />
          ) : (
            <Maximize2 aria-hidden="true" />
          )}
        </IconButton>

        {fullscreen ? (
          <IconButton
            label="Close reader"
            onClick={() => {
              setFullscreen(false);
              if (document.fullscreenElement) void document.exitFullscreen();
            }}
          >
            <X aria-hidden="true" />
          </IconButton>
        ) : null}
      </div>

      {/* --- Document ------------------------------------------------ */}
      {status === "loading" ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-8 text-center">
          <Loader2
            aria-hidden="true"
            className="size-7 animate-spin text-accent"
            strokeWidth={1.75}
          />
          <p className="text-sm font-medium text-muted">
            {progress > 0
              ? `Loading the file — ${Math.round(progress)}%`
              : "Preparing the reader…"}
          </p>
          <div className="h-1 w-40 overflow-hidden rounded-full bg-bg-inset">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-200"
              style={{
                width: progress > 0 ? `${progress}%` : "35%",
                opacity: progress > 0 ? 1 : 0.6,
              }}
            />
          </div>
        </div>
      ) : status === "error" ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <span
            aria-hidden="true"
            className="flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger"
          >
            <FileWarning className="size-7" strokeWidth={1.75} />
          </span>
          <div>
            <p className="font-semibold text-ink">This PDF could not be shown</p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
              The reader hit a problem opening the file. You can still download
              it and open it in any PDF app.
            </p>
            {errorMessage ? (
              <p className="mx-auto mt-2 max-w-sm break-words text-xs text-subtle">
                {errorMessage}
              </p>
            ) : null}
          </div>
          <a
            href={downloadTarget}
            download={downloadHref ? fileName : undefined}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
          >
            <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Download PDF
          </a>
        </div>
      ) : (
        <PdfDocumentView
          pdf={pdf}
          scrollRef={scrollRef}
          onScroll={handleScroll}
          onWidthChange={setReaderWidth}
          baseWidth={baseWidth}
          fileName={fileName}
        />
      )}
    </div>
  );
}

/**
 * An icon-only toolbar button.
 *
 * The label is only rendered as a tooltip, so the button carries an
 * explicit `aria-label` and is never announced as an unlabelled control.
 */
function IconButton({
  label,
  children,
  onClick,
  disabled,
}: {
  label: string;
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-bg-inset hover:text-ink disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4"
    >
      {children}
    </button>
  );
}

/**
 * The scrolling document.
 *
 * Every page is represented by a placeholder of its real size, so the
 * scroll height is correct before anything is drawn. The pages near the
 * viewport draw themselves and release their canvas when they scroll away.
 */
function PdfDocumentView({
  pdf,
  scrollRef,
  onScroll,
  onWidthChange,
  baseWidth,
  fileName,
}: {
  pdf: PdfDocument | null;
  scrollRef: RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  onWidthChange: (width: number) => void;
  baseWidth: number;
  fileName: string;
}) {
  const [sizes, setSizes] = useState<Record<number, { width: number; height: number }>>({});
  const [visible, setVisible] = useState<Set<number>>(new Set());

  // Measure every page once, so the placeholders have the right size and
  // the scrollbar is accurate from the first frame.
  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;

    async function measure() {
      const measured: Record<number, { width: number; height: number }> = {};

      for (let number = 1; number <= pdf!.numPages; number++) {
        const page = await pdf!.getPage(number);
        const viewport = page.getViewport({ scale: 1 });
        measured[number] = {
          width: Math.ceil(viewport.width),
          height: Math.ceil(viewport.height),
        };
        page.cleanup();

        if (cancelled) return;
      }

      if (!cancelled) setSizes(measured);
    }

    void measure();
    return () => {
      cancelled = true;
    };
  }, [pdf]);

  // Decide which pages to render, using an IntersectionObserver so the
  // work happens off the main scroll path.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !pdf) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setVisible((previous) => {
          const next = new Set(previous);

          for (const entry of entries) {
            const number = Number(
              (entry.target as HTMLElement).dataset.pageNumber,
            );
            if (entry.isIntersecting) next.add(number);
            else next.delete(number);
          }

          return next.size === previous.size &&
            [...next].every((value) => previous.has(value))
            ? previous
            : next;
        });
      },
      {
        root: scroller,
        rootMargin: RENDER_MARGIN,
        threshold: 0,
      },
    );

    const placeholders = scroller.querySelectorAll("[data-page-number]");
    placeholders.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [pdf, scrollRef, sizes]);

  const pages = useMemo(
    () => Array.from({ length: pdf?.numPages ?? 0 }, (_, index) => index + 1),
    [pdf],
  );

  /*
   * The width available to a page.
   *
   * It is measured from the scroll container rather than the window,
   * because the reader is narrower than the page on a phone and inside the
   * fullscreen overlay. The measurement is reported upwards so the parent
   * can re-lay-out the pages.
   */
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    // The narrowed element is captured in a local so the type survives
    // into the nested measure function.
    const element = scroller;

    function measure() {
      // The padding around the page column is subtracted so the page fits
      // between the edges of the reader.
      const available = element.clientWidth - 24;
      if (available > 0) onWidthChange(available);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [scrollRef, onWidthChange]);

  if (!pdf) return null;

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      className="h-[70vh] min-h-[28rem] overflow-auto overscroll-contain bg-bg-inset"
      tabIndex={0}
      role="region"
      aria-label={`PDF document: ${fileName}`}
    >
      <div className="flex flex-col items-center gap-4 p-3 sm:gap-5 sm:p-5">
        {pages.map((number) => {
          const size = sizes[number];
          /*
           * The page keeps its own proportions: the width comes from the
           * reader and the height is derived from the page's aspect ratio.
           */
          const width = baseWidth > 0 ? baseWidth : 0;
          const height =
            size && width > 0 ? (size.height / size.width) * width : 0;

          return (
            <div
              key={number}
              data-page-number={number}
              className="relative shrink-0 overflow-hidden rounded-lg bg-white shadow-md"
              style={
                size
                  ? { width: `${width}px`, height: `${height}px` }
                  : { width: "100%", maxWidth: "820px", aspectRatio: "1 / 1.414" }
              }
            >
              {visible.has(number) && size ? (
                <PdfPageCanvas
                  pdf={pdf}
                  pageNumber={number}
                  width={width}
                  height={height}
                />
              ) : (
                <div
                  aria-label={`Page ${number} of ${pdf.numPages}`}
                  className="flex size-full items-center justify-center bg-white"
                >
                  {size ? (
                    <span className="tabular text-xs font-medium text-slate-400">
                      {number}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-300">Loading…</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * One page, drawn onto a canvas.
 *
 * The canvas is sized in device pixels but capped, so a high-density
 * screen does not allocate a canvas several times larger than the page it
 * displays. The CSS size stays at the logical size, which keeps the text
 * crisp without the memory cost of a full 3x buffer.
 */
function PdfPageCanvas({
  pdf,
  pageNumber,
  width,
  height,
}: {
  pdf: PdfDocument;
  pageNumber: number;
  width: number;
  height: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return;

    // The narrowed element is captured in a local so the type survives
    // into the nested render function and the cleanup closure.
    const canvas: HTMLCanvasElement = element;

    let cancelled = false;
    let renderTask: import("pdfjs-dist").RenderTask | null = null;

    async function draw() {
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;

        /*
         * The page is drawn once, at one scale.
         *
         * `cssScale` turns the page's own points into the CSS pixels the
         * reader has laid out, and `pixelScale` turns those CSS pixels
         * into device pixels. Multiplying them gives the single scale the
         * canvas is rendered at.
         *
         * The device pixel ratio is capped at 2 and the longest edge of the
         * canvas is capped as well, so a phone with a 3x screen does not
         * try to allocate a canvas several times larger than the page it
         * is showing.
         */
        const baseViewport = page.getViewport({ scale: 1 });
        const cssScale = width / baseViewport.width;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const cssHeight = baseViewport.height * cssScale;
        const longestEdge = Math.max(width, cssHeight);
        const pixelScale = Math.min(
          ratio,
          MAX_CANVAS_EDGE / Math.max(longestEdge, 1),
        );

        const viewport = page.getViewport({ scale: cssScale * pixelScale });

        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const context = canvas.getContext("2d");
        if (!context) return;

        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
        });

        await renderTask.promise;
        page.cleanup();
      } catch (error) {
        // A failed page render leaves the placeholder in place. The
        // surrounding reader keeps working, so there is nothing to do
        // here beyond not throwing.
        console.error("[pdf-viewer] page render failed", error);
      }
    }

    void draw();

    return () => {
      cancelled = true;
      renderTask?.cancel();

      // Release the backing store so the memory goes back to the system
      // as soon as the page leaves the viewport.
      const context = canvas.getContext("2d");
      context?.clearRect(0, 0, canvas.width, canvas.height);
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [pdf, pageNumber, width, height]);

  return (
    <canvas
      ref={canvasRef}
      className="block bg-white"
      aria-label={`Page ${pageNumber}`}
    />
  );
}
