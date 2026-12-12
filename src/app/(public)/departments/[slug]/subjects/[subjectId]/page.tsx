import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FileText } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { NoteRow } from "@/components/note-row";
import { EmptyState } from "@/components/ui/states";
import { Badge } from "@/components/ui/surface";
import { getNotesBySubject, getSubjectById } from "@/lib/data";
import { formatCount } from "@/lib/constants";
import { getDepartmentIcon } from "@/lib/department-icons";
import { cn } from "@/lib/utils";

type PageProps = {
  params: Promise<{ slug: string; subjectId: string }>;
};

/**
 * Renders on demand. The route resolves its subject from the database and
 * also depends on runtime params, so it cannot be fully prerendered.
 */
export const instant = false;

/** Subject page: lists every published note with Read + Download actions. */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug, subjectId } = await params;
  const subject = await getSubjectById(subjectId);
  if (!subject) return { title: "Subject not found" };

  return {
    title: subject.name,
    description: `Download ${subject.name} notes for semester ${subject.semester}${
      subject.department ? ` — ${subject.department.name}` : ""
    } on MIU Notes.`,
    alternates: { canonical: `/departments/${slug}/subjects/${subjectId}` },
  };
}

export default async function SubjectPage({ params }: PageProps) {
  await connection();

  const { slug, subjectId } = await params;

  const subject = await getSubjectById(subjectId);
  if (!subject) notFound();

  // Guard against a subject id belonging to a different department slug.
  if (subject.department && subject.department.slug !== slug) notFound();

  const notes = await getNotesBySubject(subject.id);
  const department = subject.department;

  const { icon: Icon, tint, color } = getDepartmentIcon(
    department?.slug,
    department?.name,
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <Breadcrumb
        items={[
          { label: "Departments", href: "/departments" },
          ...(department
            ? [
                {
                  label: department.name,
                  href: `/departments/${department.slug}`,
                },
              ]
            : []),
          { label: subject.name },
        ]}
      />

      <header className="mt-4 rounded-xl border border-line bg-bg-raised p-5 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="accent">Semester {subject.semester}</Badge>
          {subject.code ? <Badge tone="outline">{subject.code}</Badge> : null}
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {subject.name}
        </h1>

        {department ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-lg",
                tint,
                color,
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} />
            </span>
            {department.name}
          </p>
        ) : null}

        <p className="tabular mt-3 text-sm font-medium text-muted">
          {formatCount(notes.length)} {notes.length === 1 ? "note" : "notes"}{" "}
          available
        </p>
      </header>

      <div className="mt-8">
        {notes.length === 0 ? (
          <EmptyState
            icon={<FileText />}
            title="No notes yet for this subject"
            message="This subject does not have any published notes right now. Check back later — new materials are added regularly."
          />
        ) : (
          <ul className="space-y-3">
            {notes.map((note) => (
              <li key={note.id}>
                <NoteRow note={note} headingLevel={2} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
