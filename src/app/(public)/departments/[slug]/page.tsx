import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { FileText } from "lucide-react";
import { Suspense } from "react";
import { Breadcrumb } from "@/components/breadcrumb";
import { EmptyState, SectionTitle } from "@/components/ui";
import {
  getDepartmentBySlug,
  getNoteCountsByDepartment,
  getNotesByDepartment,
  getSubjects,
} from "@/lib/data";
import { SEMESTERS, formatCount } from "@/lib/constants";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ semester?: string }>;
};

/**
 * The department page renders on demand.
 *
 * It is deliberately NOT pre-rendered with `generateStaticParams`: the page
 * shows live note counts, and a build-time snapshot would show zero notes
 * until the next deployment.
 *
 * The subject list lives behind a `<Suspense>` boundary so it streams in at
 * request time. Under Cache Components the rest of the route still prerenders
 * as a static shell, and a shell that contained the subject list would serve
 * stale content: subjects and notes are created by admins, so a freshly
 * published note has to appear on the very next request rather than when the
 * cached entry happened to expire.
 */
export const instant = false;

/** Department detail page: semester tabs + subject list for the selection. */
export default async function DepartmentPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { semester: semesterParam } = await searchParams;

  const department = await getDepartmentBySlug(slug);
  if (!department) notFound();

  const parsedSemester = Number(semesterParam);
  const semester = SEMESTERS.includes(parsedSemester as never)
    ? parsedSemester
    : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Breadcrumb
        items={[{ label: "Departments", href: "/departments" }, { label: department.name }]}
      />

      {/* Department header */}
      <header className="mb-8 flex flex-col gap-4 rounded-[16px] border border-border-soft bg-gradient-to-br from-brand-blue-soft to-white p-6 sm:flex-row sm:items-center sm:p-8">
        <span
          aria-hidden="true"
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm"
        >
          {department.icon ?? "📘"}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-brand-black sm:text-3xl">
              {department.name}
            </h1>
            {department.code ? (
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold tracking-wide text-brand-blue shadow-sm">
                {department.code}
              </span>
            ) : null}
          </div>
          {department.description ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
              {department.description}
            </p>
          ) : null}
          <Suspense fallback={null}>
            <DepartmentNoteCount departmentId={department.id} />
          </Suspense>
        </div>
      </header>

      {/* Semester tabs */}
      <div className="mb-8">
        <p className="mb-3 text-sm font-semibold text-brand-black">Semester</p>
        <div className="thin-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Link
            href={`/departments/${department.slug}`}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              semester === undefined
                ? "bg-brand-blue text-white shadow-sm shadow-brand-blue/20"
                : "border border-border-soft bg-white text-brand-black/70 hover:border-brand-blue/40 hover:text-brand-black"
            }`}
          >
            All
          </Link>
          {SEMESTERS.map((value) => (
            <Link
              key={value}
              href={`/departments/${department.slug}?semester=${value}`}
              className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                semester === value
                  ? "bg-brand-blue text-white shadow-sm shadow-brand-blue/20"
                  : "border border-border-soft bg-white text-brand-black/70 hover:border-brand-blue/40 hover:text-brand-black"
              }`}
            >
              Semester {value}
            </Link>
          ))}
        </div>
      </div>

      {/* The subject list streams in at request time so newly published
          notes show up immediately. */}
      <Suspense fallback={<SubjectListSkeleton />}>
        <SubjectList
          departmentId={department.id}
          departmentSlug={department.slug}
          semester={semester}
        />
      </Suspense>
    </div>
  );
}

/**
 * The number of published notes in a department.
 *
 * Streamed at request time so the count reflects notes the admin has just
 * published rather than a prerendered snapshot.
 */
async function DepartmentNoteCount({ departmentId }: { departmentId: string }) {
  await connection();

  const counts = await getNoteCountsByDepartment();
  const total = counts[departmentId] ?? 0;

  return (
    <p className="mt-2 text-xs font-medium text-muted">
      {formatCount(total)} notes available in this department
    </p>
  );
}

/** Placeholder shown while the subject list streams in. */
function SubjectListSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mb-3 h-5 w-48 animate-pulse rounded-md bg-surface" />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <li
            key={index}
            className="h-24 animate-pulse rounded-[14px] border border-border-soft bg-surface/70"
          />
        ))}
      </ul>
    </div>
  );
}

/**
 * The subjects of a department, with the published notes under each one.
 *
 * Runs at request time — `connection()` keeps it out of the prerendered
 * shell so the listing always reflects the current database.
 */
async function SubjectList({
  departmentId,
  departmentSlug,
  semester,
}: {
  departmentId: string;
  departmentSlug: string;
  semester?: number;
}) {
  await connection();

  const [subjects, notes] = await Promise.all([
    getSubjects(departmentId, semester),
    getNotesByDepartment(departmentId, semester),
  ]);

  // Group the department's notes by subject so each subject card can show the
  // notes it contains without the student needing another click.
  const notesBySubject = new Map<string, typeof notes>();
  notes.forEach((note) => {
    const bucket = notesBySubject.get(note.subject_id);
    if (bucket) {
      bucket.push(note);
    } else {
      notesBySubject.set(note.subject_id, [note]);
    }
  });

  return (
    <>
      <SectionTitle
        title={semester ? `Semester ${semester} Subjects` : "All Subjects"}
        subtitle={
          semester
            ? `${subjects.length} subject${subjects.length === 1 ? "" : "s"} in this semester.`
            : "All subjects offered in this department."
        }
      />

      {subjects.length === 0 ? (
        <EmptyState
          title={semester ? `No subjects for semester ${semester} yet` : "No subjects yet"}
          message={
            semester
              ? "Subjects for this semester have not been added yet. Try another semester."
              : "Subjects for this department have not been added yet. Check back soon."
          }
          action={
            <Link
              href="/departments"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
            >
              Browse departments
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => {
            const subjectNotes = notesBySubject.get(subject.id) ?? [];
            const count = subjectNotes.length;
            return (
              <li key={subject.id}>
                <Link
                  href={`/departments/${departmentSlug}/subjects/${subject.id}`}
                  className="group flex h-full flex-col rounded-[14px] border border-border-soft bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-blue/40 hover:shadow-md"
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <span className="rounded-md bg-brand-blue-soft px-2 py-0.5 text-[11px] font-semibold text-brand-blue">
                      Sem {subject.semester}
                    </span>
                    {subject.code ? (
                      <span className="text-[11px] font-medium text-muted">
                        {subject.code}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-semibold leading-snug text-brand-black group-hover:text-brand-blue">
                    {subject.name}
                  </h3>
                  <p className="mt-auto flex items-center gap-1.5 pt-3 text-xs text-muted">
                    <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                    {count} {count === 1 ? "note" : "notes"}
                  </p>
                </Link>

                {/* Notes published under this subject, listed for quick access. */}
                {subjectNotes.length > 0 ? (
                  <ul className="mt-2 space-y-1.5 border-t border-border-soft pt-2">
                    {subjectNotes.map((note) => (
                      <li key={note.id}>
                        <Link
                          href={`/notes/${note.id}`}
                          className="block truncate rounded-lg px-2 py-1.5 text-sm text-brand-black/80 transition-colors hover:bg-surface hover:text-brand-blue"
                        >
                          {note.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
