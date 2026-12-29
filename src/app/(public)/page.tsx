import { ArrowRight, BookOpen, Download, ExternalLink, Search, Sparkles } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { Logo } from "@/components/ui/logo";
import { getAllStaticNotes } from "@/lib/data";

export const metadata = {
  title: "MIU Notes — Free Lecture Notes",
  description: "Search and download free MIU lecture notes.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const notes = getAllStaticNotes();

  return (
    <>
      <section className="home-grid-bg relative isolate overflow-hidden border-b border-line">
        <div aria-hidden="true" className="absolute -left-32 top-20 size-72 rounded-full bg-accent/8 blur-3xl" />
        <div aria-hidden="true" className="absolute -right-28 bottom-0 size-80 rounded-full bg-blue-200/35 blur-3xl" />

        <div className="mx-auto grid min-h-[620px] max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:min-h-[680px] lg:grid-cols-[1.08fr_.92fr] lg:gap-14 lg:py-20">
          <div className="relative z-10 max-w-2xl text-center lg:text-left">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-accent/15 bg-bg-raised/90 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-accent shadow-sm backdrop-blur sm:text-[13px] lg:mx-0">
              <Sparkles aria-hidden="true" className="size-3.5" strokeWidth={2} />
              {notes.length} subjects, one place
            </div>

            <h1 className="mt-6 text-[44px] font-bold leading-[0.98] tracking-[-0.055em] text-ink sm:text-6xl lg:text-[72px]">
              Study smarter.
              <span className="mt-2 block text-accent">Learn with clarity.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg lg:mx-0">
              Free, organized study materials for diploma engineering students.
              Find a subject, open the note, and keep learning.
            </p>

            <div className="mx-auto mt-8 max-w-xl lg:mx-0">
              <GlobalSearch variant="hero" />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-muted sm:text-sm lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen aria-hidden="true" className="size-4 text-accent" strokeWidth={1.75} />
                {notes.length} subject notes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Download aria-hidden="true" className="size-4 text-accent" strokeWidth={1.75} />
                Direct downloads
              </span>
            </div>
          </div>

          <div className="study-scene relative mx-auto h-[360px] w-full max-w-[480px] sm:h-[430px]" aria-label="Three-dimensional collection of study notes">
            <div className="study-glow absolute inset-[12%] rounded-full" />
            <div className="study-orbit study-orbit-one" />
            <div className="study-orbit study-orbit-two" />

            <div className="note-stack absolute left-1/2 top-1/2">
              <div className="stack-sheet stack-sheet-back">
                <span>02</span>
              </div>
              <div className="stack-sheet stack-sheet-middle">
                <span>01</span>
              </div>
              <article className="stack-sheet stack-sheet-front">
                <div className="flex items-center justify-between">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-accent text-on-accent shadow-brand">
                    <BookOpen aria-hidden="true" className="size-5" strokeWidth={1.75} />
                  </div>
                  <Logo variant="wordmark" className="h-6 w-auto" sizes="74px" />
                </div>
                <div className="mt-7">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">Study library</p>
                  <h2 className="mt-2 text-xl font-bold leading-tight text-ink sm:text-2xl">Diploma Engineering Notes</h2>
                </div>
                <div className="mt-6 space-y-2.5">
                  {[72, 58, 82].map((width) => (
                    <div key={width} className="h-2 rounded-full bg-bg-inset" style={{ width: `${width}%` }} />
                  ))}
                </div>
                <div className="mt-7 flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-success" />
                  <span className="text-xs font-semibold text-muted">Ready to learn</span>
                </div>
              </article>
            </div>

            <div className="floating-chip floating-chip-search">
              <Search aria-hidden="true" className="size-4" strokeWidth={2} />
              Smart search
            </div>
            <div className="floating-chip floating-chip-free">
              <Sparkles aria-hidden="true" className="size-4" strokeWidth={2} />
              Free access
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Subject library</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">All Subjects</h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-muted sm:text-right">
            No department or semester mapping is assigned. Browse the complete collection below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {notes.map((note, index) => (
            <article
              key={note.id}
              className="book-card group min-w-0 rounded-2xl border border-line bg-bg-raised p-4 shadow-xs"
            >
              <div className="book-stage" aria-hidden="true">
                <div className="book-shadow" />
                <div className="book-3d">
                  <div className="book-spine">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="book-pages" />
                  <div className="book-cover">
                    <div className="flex items-center justify-between">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-bg-raised/95 text-accent shadow-sm">
                        <BookOpen className="size-4" strokeWidth={2} />
                      </span>
                      <span className="text-[9px] font-black tracking-[0.16em] text-on-accent/80">MIU</span>
                    </div>
                    <div className="mt-auto">
                      <span className="block h-1 w-9 rounded-full bg-on-accent/70" />
                      <span className="mt-3 block max-w-[12ch] text-sm font-black leading-tight text-on-accent">
                        {note.title}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <h3 className="mt-4 min-h-12 text-[15px] font-bold leading-snug text-ink sm:text-base">{note.title}</h3>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={note.driveLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
                  aria-label={`Read ${note.title} in a new tab`}
                >
                  <ExternalLink aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  Read
                </a>
                <a
                  href={note.downloadLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
                  aria-label={`Download ${note.title} in a new tab`}
                >
                  <Download aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  Download
                </a>
              </div>
            </article>
          ))}
        </div>

        <a
          href="/search"
          className="mx-auto mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-bg-raised px-5 text-sm font-bold text-ink shadow-xs transition-colors hover:border-accent/40 hover:text-accent"
        >
          Search the full library
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </a>
      </section>
    </>
  );
}
