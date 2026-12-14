import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, BookOpen, Download, Users } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { DepartmentCard } from "@/components/department-card";
import { NoteRow } from "@/components/note-row";
import { SectionTitle } from "@/components/ui/surface";
import { Logo } from "@/components/ui/logo";
import { getDepartments, getNoteCountsByDepartment, getRecentNotes } from "@/lib/data";
import { formatCount } from "@/lib/constants";

export const metadata = {
  title: "MIU Notes — Free Lecture Notes for Every Department",
  description:
    "Read and download lecture notes, lab sheets and exam materials for every department of the Diploma in Engineering programme. Free for every student.",
  alternates: { canonical: "/" },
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
      <section className="relative overflow-hidden border-b border-line bg-bg-subtle">
        {/*
          Two soft washes of the brand colour behind the content. The logo
          is the loudest element on the screen, so the background stays
          quiet — this only adds depth.
        */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-56 h-[36rem] bg-[radial-gradient(55%_60%_at_50%_0%,var(--accent-soft)_0%,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-40 h-80 bg-[radial-gradient(45%_100%_at_50%_100%,var(--accent-soft)_0%,transparent_70%)] opacity-70"
        />

        <div className="relative mx-auto max-w-3xl px-4 pb-12 pt-10 text-center sm:px-6 sm:pb-16 sm:pt-14">
          {/*
            The full logo, with its tagline. The hero is the one place with
            room for the whole lockup.
          */}
          <div className="mx-auto mb-6 flex w-fit items-center justify-center">
            <Logo variant="full" priority className="h-24 w-auto sm:h-28" sizes="(max-width: 640px) 220px, 280px" />
          </div>

          <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
            Every note you need, in one place
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-muted sm:text-lg">
            Lecture notes, lab sheets and exam materials for every department
            of the Diploma in Engineering programme — free for every student.
          </p>

          <div className="mx-auto mt-7 max-w-xl">
            <GlobalSearch variant="hero" />
          </div>

          {/* Quick stats */}
          <dl className="mx-auto mt-9 grid max-w-lg grid-cols-3 gap-2.5 sm:gap-4">
            {[
              { label: "Departments", value: String(departments.length) },
              { label: "Notes", value: formatCount(totalNotes) },
              { label: "Semesters", value: "8" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-line bg-bg-raised px-3 py-3 shadow-xs"
              >
                <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  {stat.label}
                </dt>
                <dd className="tabular mt-0.5 text-xl font-bold text-ink">
                  {stat.value}
                </dd>
              </div>
            ))}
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
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-colors hover:text-accent-hover"
            >
              View all
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Link>
          }
        />

        {/*
          Two columns from 380px upward, so a phone shows a pair of cards
          rather than a single narrow column. The breakpoint is set in
          pixels because the card needs a readable minimum width.
        */}
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
        <section className="border-t border-line bg-bg-subtle">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <SectionTitle
              title="Recently Added"
              subtitle="The newest notes uploaded across all departments."
              action={
                <Link
                  href="/recent"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-colors hover:text-accent-hover"
                >
                  Browse all
                  <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
                </Link>
              }
            />

            <ul className="grid gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3">
              {recentNotes.map((note) => (
                <li key={note.id}>
                  <NoteRow note={note} className="h-full" />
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
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: Users,
              title: "Pick your department",
              body: "Civil, CSE, Electrical, Mechanical and 10 more — including shared Non-Departmental subjects.",
            },
            {
              icon: BookOpen,
              title: "Choose a semester",
              body: "Subjects are organised across semesters 1 to 8 so you always find the right syllabus.",
            },
            {
              icon: Download,
              title: "Read or download",
              body: "Preview any PDF right in the browser, or download the file and keep it for offline study.",
            },
          ].map((step, index) => {
            const Icon = step.icon;

            return (
              <div
                key={step.title}
                className="rounded-xl border border-line bg-bg-raised p-5 shadow-xs sm:p-6"
              >
                <span
                  aria-hidden="true"
                  className="mb-4 flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent"
                >
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-accent">
                  Step {index + 1}
                </p>
                <h3 className="font-semibold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
