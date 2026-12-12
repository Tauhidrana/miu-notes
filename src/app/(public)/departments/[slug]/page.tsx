import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { FileText } from "lucide-react";
import { Suspense } from "react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { EmptyState } from "@/components/ui/states";
import { SectionTitle, SkeletonList } from "@/components/ui/surface";
import { Badge } from "@/components/ui/surface";
import {
  getDepartmentBySlug,
  getNoteCountsByDepartment,
  getNotesByDepartment,
  getSubjects,
} from "@/lib/data";
import { SEMESTERS, formatCount } from "@/lib/constants";
import { getDepartmentIcon } from "@/lib/department-icons";
import { cn } from "@/lib/utils";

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

/** Generates the page title for a department. */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const department = await getDepartmentBySlug(slug);
  if (!department) return { title: "Department not found" };

  return {
    title: department.name,
    description:
      department.description ??
      `Browse ${department.name} subjects and download lecture notes for every semester on MIU Notes.`,
    alternates: { canonical: `/departments/${slug}` },
  };
}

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

  const { icon: Icon, tint, color } = getDepartmentIcon(
    department.slug,
    department.name,
  );

  const semesterItems = [
    {
      label: "All",
      href: `/departments/${department.slug}`,
      value: semester === undefined ? "all" : undefined,
    },
    ...SEMESTERS.map((value) => ({
      label: `Sem ${value}`,
      href: `/departments/${department.slug}?semester=${value}`,
      value: semester === value ? String(value) : undefined,
    })),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <Breadcrumb
        items={[{ label: "Departments", href: "/departments" }, { label: department.name }]}
      />

      {/* Department header */}
      <header className="mt-4 flex flex-col gap-4 rounded-xl border border-line bg-bg-raised p-5 shadow-xs sm:flex-row sm:items-center sm:p-7">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-xl sm:size-16",
            tint,
            color,
          )}
        >
          <Icon className="size-7 sm:size-8" strokeWidth={1.75} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {department.name}
            </h1>
            {department.code ? (
              <Badge tone="accent">{department.code}</Badge>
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

      {/* Semester selector */}
      <div className="mt-7">
        <h2 className="mb-2.5 text-sm font-bold text-ink">Semester</h2>
        <SegmentedControl items={semesterItems} />
      </div>

      {/* The subject list streams in at request time so newly published
          notes show up immediately. */}
      <div className="mt-8">
        <Suspense fallback={<SubjectListSkeleton />}>
          <SubjectList
            departmentId={department.id}
            departmentSlug={department.slug}
            semester={semester}
          />
        </Suspense>
      </div>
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
    <p className="tabular mt-2 text-xs font-medium text-muted">
      {formatCount(total)} {total === 1 ? "note" : "notes"} available
    </p>
  );
}

/** Placeholder shown while the subject list streams in. */
function SubjectListSkeleton() {
  return <SkeletonList count={6} />;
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
        title={semester ? `Semester ${semester} subjects` : "All subjects"}
        subtitle={
          semester
            ? `${subjects.length} subject${subjects.length === 1 ? "" : "s"} in this semester.`
            : "Every subject offered in this department."
        }
      />

      {subjects.length === 0 ? (
        <EmptyState
          icon={<FileText />}
          title={
            semester ? `No subjects for semester ${semester} yet` : "No subjects yet"
          }
          message={
            semester
              ? "Subjects for this semester have not been added yet. Try another semester."
              : "Subjects for this department have not been added yet. Check back soon."
          }
          action={
            <Link
              href="/departments"
              className="inline-flex h-11 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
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
                  className="group flex h-full flex-col rounded-xl border border-line bg-bg-raised p-4 shadow-xs transition-all duration-[var(--duration-base)] hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md"
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <Badge tone="neutral">Sem {subject.semester}</Badge>
                    {subject.code ? (
                      <span className="text-[11px] font-semibold tracking-wide text-muted">
                        {subject.code}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                    {subject.name}
                  </h3>

                  <p className="tabular mt-auto flex items-center gap-1.5 pt-3 text-xs text-muted">
                    <FileText aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                    {count} {count === 1 ? "note" : "notes"}
                  </p>
                </Link>

                {/* Notes published under this subject, listed for quick access. */}
                {subjectNotes.length > 0 ? (
                  <ul className="mt-2 space-y-0.5 border-t border-line pt-2">
                    {subjectNotes.map((note) => (
                      <li key={note.id}>
                        <Link
                          href={`/notes/${note.id}`}
                          className="block truncate rounded-lg px-2 py-1.5 text-sm text-ink/80 transition-colors hover:bg-bg-inset hover:text-accent"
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
