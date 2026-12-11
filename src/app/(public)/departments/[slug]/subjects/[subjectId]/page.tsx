import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Breadcrumb } from "@/components/breadcrumb";
import { NoteCard } from "@/components/note-card";
import { EmptyState } from "@/components/ui";
import { getNotesBySubject, getSubjectById } from "@/lib/data";
import { fileExtension } from "@/lib/constants";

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
  const { subjectId } = await params;
  const subject = await getSubjectById(subjectId);
  if (!subject) return { title: "Subject not found" };

  return {
    title: subject.name,
    description: `Download ${subject.name} notes for semester ${subject.semester}${
      subject.department ? ` — ${subject.department.name}` : ""
    } on MIU Notes.`,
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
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

      <header className="mb-8 rounded-[16px] border border-border-soft bg-surface p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-brand-blue-soft px-2.5 py-1 text-xs font-semibold text-brand-blue">
            Semester {subject.semester}
          </span>
          {subject.code ? (
            <span className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold tracking-wide text-muted">
              {subject.code}
            </span>
          ) : null}
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-brand-black sm:text-3xl">
          {subject.name}
        </h1>
        {department ? (
          <p className="mt-1 text-sm text-muted">
            {department.icon} {department.name}
          </p>
        ) : null}
        <p className="mt-3 text-sm font-medium text-muted">
          {notes.length} {notes.length === 1 ? "note" : "notes"} available
        </p>
      </header>

      {notes.length === 0 ? (
        <EmptyState
          title="No notes yet for this subject"
          message="This subject does not have any published notes right now. Check back later — new materials are added regularly."
        />
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => (
            <li key={note.id}>
              <NoteCard note={note} isPdf={fileExtension(note.file_name) === "pdf"} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
