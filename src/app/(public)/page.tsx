import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, BookOpen, Download, Users } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { DepartmentCard } from "@/components/department-card";
import { SectionTitle } from "@/components/ui";
import { getDepartments, getNoteCountsByDepartment, getRecentNotes } from "@/lib/data";
import { SITE, formatCount, formatDate } from "@/lib/constants";

export const metadata = {
  title: `${SITE.name} — ${SITE.tagline}`,
  description: SITE.description,
};

/**
 * The homepage renders on demand.
 *
 * It shows live note counts per department and a list of recent uploads, so
 * a build-time snapshot would show stale figures. The underlying data reads
 * remain cached, so the page still renders quickly.
 */
export const instant = false;

/**
 * Homepage: hero + global search, then the grid of departments
 * (12 seeded departments plus the Non-Departmental category).
 */
export default async function HomePage() {
  await connection();

  const [departments, counts, recentNotes] = await Promise.all([
    getDepartments(),
    getNoteCountsByDepartment(),
    getRecentNotes(6),
  ]);

  const totalNotes = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return (
    <>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden border-b border-border-soft bg-surface">
        {/* Soft brand-blue glow behind the logo, echoing the logo's accent. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-blue/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <Image
            src="/logo.png"
            alt={`${SITE.name} logo`}
            width={132}
            height={132}
            priority
            className="mx-auto mb-6 h-28 w-28 object-contain sm:h-32 sm:w-32"
          />

          <h1 className="text-3xl font-bold tracking-tight text-brand-black sm:text-4xl">
            {SITE.name}{" "}
            <span className="text-brand-blue">Notes</span>
          </h1>
          <p className="mx-auto mt-2 max-w-md text-base text-muted sm:text-lg">
            {SITE.tagline}
          </p>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">
            Lecture notes, lab sheets and exam materials for every department of
            the Diploma in Engineering programme — free for every student.
          </p>

          <div className="mx-auto mt-8 max-w-xl">
            <GlobalSearch variant="hero" />
          </div>

          {/* Quick stats */}
          <dl className="mx-auto mt-10 grid max-w-lg grid-cols-3 gap-3 sm:gap-6">
            <div className="rounded-xl border border-border-soft bg-white px-3 py-3 shadow-sm">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                Departments
              </dt>
              <dd className="mt-0.5 text-xl font-bold text-brand-black">
                {departments.length}
              </dd>
            </div>
            <div className="rounded-xl border border-border-soft bg-white px-3 py-3 shadow-sm">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                Notes
              </dt>
              <dd className="mt-0.5 text-xl font-bold text-brand-black">
                {formatCount(totalNotes)}
              </dd>
            </div>
            <div className="rounded-xl border border-border-soft bg-white px-3 py-3 shadow-sm">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                Semesters
              </dt>
              <dd className="mt-0.5 text-xl font-bold text-brand-black">8</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------- Departments */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <SectionTitle
          title="Browse by Department"
          subtitle="Pick your department to find subjects and notes for every semester."
          action={
            <Link
              href="/departments"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark"
            >
              View all
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((department) => (
            <DepartmentCard
              key={department.id}
              department={department}
              count={counts[department.id] ?? 0}
            />
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------- Recent notes */}
      {recentNotes.length > 0 ? (
        <section className="border-t border-border-soft bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <SectionTitle
              title="Recently Added"
              subtitle="The newest notes uploaded across all departments."
              action={
                <Link
                  href="/search"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark"
                >
                  Browse all
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              }
            />

            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentNotes.map((note) => (
                <li key={note.id}>
                  <Link
                    href={`/notes/${note.id}`}
                    className="group flex h-full flex-col rounded-[14px] border border-border-soft bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-blue/40 hover:shadow-md"
                  >
                    <div className="mb-2 flex items-center gap-2 text-xs text-muted">
                      <span className="rounded-md bg-brand-blue-soft px-2 py-0.5 font-semibold text-brand-blue">
                        Sem {note.subject?.semester}
                      </span>
                      <span className="truncate">{note.subject?.name}</span>
                    </div>
                    <p className="font-semibold leading-snug text-brand-black group-hover:text-brand-blue">
                      {note.title}
                    </p>
                    <div className="mt-auto flex items-center gap-4 pt-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Download aria-hidden="true" className="h-3.5 w-3.5" />
                        {formatCount(note.download_count)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                        {formatCount(note.view_count)}
                      </span>
                      <span className="ml-auto">{formatDate(note.created_at)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* ----------------------------------------------------------- How it works */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <SectionTitle
          title="How MIU Notes works"
          subtitle="Three steps and the material is yours."
        />
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: <Users aria-hidden="true" className="h-5 w-5" />,
              title: "Pick your department",
              body: "Civil, CSE, Electrical, Mechanical and 10 more — including shared Non-Departmental subjects.",
            },
            {
              icon: <BookOpen aria-hidden="true" className="h-5 w-5" />,
              title: "Choose a semester",
              body: "Subjects are organised across semesters 1 to 8 so you always find the right syllabus.",
            },
            {
              icon: <Download aria-hidden="true" className="h-5 w-5" />,
              title: "Read or download",
              body: "Preview any PDF right in the browser, or download the file and keep it for offline study.",
            },
          ].map((step, index) => (
            <div
              key={step.title}
              className="rounded-[14px] border border-border-soft bg-white p-6 shadow-sm"
            >
              <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blue-soft text-brand-blue">
                {step.icon}
              </span>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-brand-blue">
                Step {index + 1}
              </p>
              <h3 className="font-semibold text-brand-black">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
