import { Download, ExternalLink } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { Logo } from "@/components/ui/logo";
import { SectionTitle } from "@/components/ui/surface";
import { getAllStaticNotes } from "@/lib/data";

export const metadata = {
  title: "MIU Notes — Free Lecture Notes",
  description: "Search and download lecture notes for MIU students.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const notes = getAllStaticNotes();

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-bg-subtle">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-56 h-[36rem] bg-[radial-gradient(55%_60%_at_50%_0%,var(--accent-soft)_0%,transparent_70%)]"
        />
        <div className="relative mx-auto max-w-3xl px-4 pb-12 pt-10 text-center sm:px-6 sm:pb-16 sm:pt-14">
          <div className="mx-auto mb-6 flex w-fit items-center justify-center">
            <Logo variant="full" priority className="h-24 w-auto sm:h-28" sizes="(max-width: 640px) 220px, 280px" />
          </div>
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
            Every note you need, in one place
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-muted sm:text-lg">
            Read or download the available MIU Notes materials free for every student.
          </p>
          <div className="mx-auto mt-7 max-w-xl">
            <GlobalSearch variant="hero" />
          </div>
          <dl className="mx-auto mt-9 grid max-w-sm grid-cols-1 gap-2.5 sm:gap-4">
            <div className="rounded-xl border border-line bg-bg-raised px-3 py-3 shadow-xs">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Subjects</dt>
              <dd className="tabular mt-0.5 text-xl font-bold text-ink">{notes.length}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <SectionTitle
          title="All Subjects"
          subtitle="Browse all available subjects. No department or semester mapping is assigned."
        />
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {notes.map((note) => (
            <article key={note.id} className="min-w-0 rounded-xl border border-line bg-bg-raised p-4 shadow-xs">
              <h2 className="min-h-12 text-base font-semibold leading-snug text-ink">{note.title}</h2>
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
      </section>
    </>
  );
}
