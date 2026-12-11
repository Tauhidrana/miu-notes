"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CloudUpload,
  FileText,
  Loader2,
  Save,
  X,
} from "lucide-react";
import {
  replaceNoteFile,
  setNotePublished,
  updateNote,
} from "@/app/admin/actions";
import { Card } from "@/components/ui";
import {
  FILE_ACCEPT_ATTR,
  MAX_FILE_SIZE_BYTES,
  SEMESTERS,
  formatBytes,
} from "@/lib/constants";
import type { Department, NoteWithRelations, Subject } from "@/lib/types";

/**
 * Edit an existing note: metadata, publishing state and file replacement.
 */
export function EditNoteForm({
  note,
  departments,
  subjects,
}: {
  note: NoteWithRelations;
  departments: Department[];
  subjects: Subject[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(note.title);
  const [description, setDescription] = useState(note.description ?? "");
  const [tags, setTags] = useState((note.tags ?? []).join(", "));
  const [departmentId, setDepartmentId] = useState(
    note.department?.id ?? note.subject?.department?.id ?? "",
  );
  const [semester, setSemester] = useState(String(note.subject?.semester ?? ""));
  const [subjectName, setSubjectName] = useState(note.subject?.name ?? "");
  const [subjectCode, setSubjectCode] = useState(note.subject?.code ?? "");
  const [isPublished, setIsPublished] = useState(note.is_published);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredSubjects = useMemo(
    () =>
      subjects.filter(
        (subject) =>
          subject.department_id === departmentId &&
          (semester === "" || subject.semester === Number(semester)),
      ),
    [subjects, departmentId, semester],
  );

  // Suggestions are filtered by what has been typed so far, case-insensitively.
  const suggestions = useMemo(() => {
    const typed = subjectName.trim().toLowerCase();
    if (!typed) return filteredSubjects.slice(0, 6);
    return filteredSubjects
      .filter((subject) => subject.name.toLowerCase().includes(typed))
      .slice(0, 6);
  }, [filteredSubjects, subjectName]);

  function saveMetadata(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    startTransition(async () => {
      const result = await updateNote(note.id, {
        title,
        description,
        subject: {
          department_id: departmentId,
          name: subjectName,
          code: subjectCode,
          semester: Number(semester),
        },
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        is_published: isPublished,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess("Note updated.");
      router.refresh();
    });
  }

  function uploadReplacement() {
    if (!file) return;
    setError("");
    setSuccess("");

    startTransition(async () => {
      const result = await replaceNoteFile(note.id, file);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess("File replaced.");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
    });
  }

  function togglePublish() {
    setError("");
    setSuccess("");

    startTransition(async () => {
      const result = await setNotePublished(note.id, !isPublished);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setIsPublished(!isPublished);
      setSuccess(!isPublished ? "Note published." : "Note unpublished.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
          <Check aria-hidden="true" className="h-4 w-4" />
          {success}
        </div>
      ) : null}

      <Card className="p-5 sm:p-6">
        <form onSubmit={saveMetadata} className="space-y-5">
          <div>
            <label
              htmlFor="edit-title"
              className="mb-1.5 block text-sm font-medium text-brand-black"
            >
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="edit-title"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
            />
          </div>

          <div>
            <label
              htmlFor="edit-description"
              className="mb-1.5 block text-sm font-medium text-brand-black"
            >
              Description
            </label>
            <textarea
              id="edit-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="w-full resize-y rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="edit-department"
                className="mb-1.5 block text-sm font-medium text-brand-black"
              >
                Department
              </label>
              <select
                id="edit-department"
                required
                value={departmentId}
                onChange={(event) => {
                  setDepartmentId(event.target.value);
                  setSubjectName("");
                  setSubjectCode("");
                }}
                className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
              >
                <option value="">Select…</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-semester"
                className="mb-1.5 block text-sm font-medium text-brand-black"
              >
                Semester
              </label>
              <select
                id="edit-semester"
                required
                value={semester}
                onChange={(event) => {
                  setSemester(event.target.value);
                  setSubjectName("");
                  setSubjectCode("");
                }}
                className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
              >
                <option value="">Select…</option>
                {SEMESTERS.map((value) => (
                  <option key={value} value={value}>
                    Semester {value}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="edit-subject"
                className="mb-1.5 block text-sm font-medium text-brand-black"
              >
                Subject name
              </label>
              <input
                id="edit-subject"
                required
                value={subjectName}
                onChange={(event) => setSubjectName(event.target.value)}
                placeholder="e.g. Engineering Mathematics"
                autoComplete="off"
                className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
              />
              <p className="mt-1.5 text-xs text-muted">
                Typing an existing subject name (in any case) reuses it; a new
                name creates the subject.
              </p>

              {suggestions.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {suggestions.map((subject) => (
                    <button
                      key={subject.id}
                      type="button"
                      onClick={() => {
                        setSubjectName(subject.name);
                        setSubjectCode(subject.code ?? "");
                      }}
                      className="rounded-lg border border-border-soft bg-surface px-2.5 py-1 text-xs font-medium text-brand-black/80 transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
                    >
                      {subject.name}
                      {subject.code ? ` · ${subject.code}` : ""}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="edit-subject-code"
                className="mb-1.5 block text-sm font-medium text-brand-black"
              >
                Subject code
              </label>
              <input
                id="edit-subject-code"
                value={subjectCode}
                onChange={(event) => setSubjectCode(event.target.value)}
                placeholder="e.g. MATH101"
                className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-tags"
                className="mb-1.5 block text-sm font-medium text-brand-black"
              >
                Tags <span className="text-muted">(comma separated)</span>
              </label>
              <input
                id="edit-tags"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={togglePublish}
                disabled={pending}
                className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                  isPublished
                    ? "border border-border-soft bg-white text-amber-700 hover:border-amber-300"
                    : "bg-brand-blue text-white hover:bg-brand-blue-dark"
                }`}
              >
                {isPublished ? "Unpublish note" : "Publish note"}
              </button>
            </div>
          </div>

          <div className="border-t border-border-soft pt-5">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-blue/20 transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <Save aria-hidden="true" className="h-4 w-4" />
              )}
              Save changes
            </button>
          </div>
        </form>
      </Card>

      {/* File replacement */}
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold text-brand-black">Replace file</h2>
        <p className="mt-1 text-sm text-muted">
          Current file: {note.file_name} ({formatBytes(note.file_size)})
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept={FILE_ACCEPT_ATTR}
          onChange={(event) => {
            const candidate = event.target.files?.[0];
            if (!candidate) return;
            if (candidate.size > MAX_FILE_SIZE_BYTES) {
              setError("File is larger than the 50 MB limit.");
              return;
            }
            setError("");
            setFile(candidate);
          }}
          className="mt-4 block w-full text-sm text-muted file:mr-3 file:rounded-xl file:border-0 file:bg-brand-blue-soft file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-blue hover:file:bg-brand-blue/15"
        />

        {file ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm text-brand-black">
              <FileText aria-hidden="true" className="h-4 w-4 text-brand-blue" />
              {file.name} · {formatBytes(file.size)}
            </span>
            <button
              type="button"
              onClick={uploadReplacement}
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:opacity-60"
            >
              {pending ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload aria-hidden="true" className="h-4 w-4" />
              )}
              Upload replacement
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-red-600"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
              Cancel
            </button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
