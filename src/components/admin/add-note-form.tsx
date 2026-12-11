"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CloudUpload,
  FileText,
  Loader2,
  X,
} from "lucide-react";
import { createNote } from "@/app/admin/actions";
import { Card } from "@/components/ui";
import {
  FILE_ACCEPT_ATTR,
  MAX_FILE_SIZE_BYTES,
  SEMESTERS,
  formatBytes,
} from "@/lib/constants";
import type { Department, Subject } from "@/lib/types";

/**
 * Add-note form.
 *
 * The department -> semester fields are dependent, and the previous selection
 * is intentionally preserved after a successful upload so that many notes can
 * be added quickly in a row.
 *
 * The subject is a free-text field: the admin types the subject name and the
 * server matches it case-insensitively against the subjects already in that
 * department + semester, creating it when it is new. The suggestion chips
 * below the field only help with typing — they never restrict what can be
 * entered.
 */
export function AddNoteForm({
  departments,
  subjects,
}: {
  departments: Department[];
  subjects: Subject[];
}) {
  const router = useRouter();
  const [departmentId, setDepartmentId] = useState("");
  const [semester, setSemester] = useState<string>("");
  const [subjectName, setSubjectName] = useState("");
  const [subjectCode, setSubjectCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const subjectInputRef = useRef<HTMLInputElement>(null);

  // Subjects already created for the selected department + semester.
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

  // Clear the subject name when the department or semester changes so a
  // subject belonging to another department can never be submitted.
  useEffect(() => {
    setSubjectName("");
    setSubjectCode("");
  }, [departmentId, semester]);

  function acceptFile(candidate: File | undefined) {
    if (!candidate) return;
    setError("");

    if (candidate.size > MAX_FILE_SIZE_BYTES) {
      setError("File is larger than the 50 MB limit.");
      return;
    }

    setFile(candidate);

    // Pre-fill the title from the file name when it is still empty.
    if (!title) {
      setTitle(
        candidate.name
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .trim(),
      );
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!file) {
      setError("Please choose a file to upload.");
      return;
    }
    if (!departmentId) {
      setError("Please choose a department.");
      return;
    }
    if (!semester) {
      setError("Please choose a semester.");
      return;
    }
    if (!subjectName.trim()) {
      setError("Please type the subject name.");
      return;
    }

    startTransition(async () => {
      const result = await createNote({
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
        file,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setSuccess(`“${title}” added successfully.`);

      // Keep department / semester / subject filled in for fast bulk entry.
      setTitle("");
      setDescription("");
      setTags("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      router.refresh();
    });
  }

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={submit} className="space-y-5">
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
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
            <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        ) : null}

        {/* Title + description */}
        <div>
          <label
            htmlFor="note-title"
            className="mb-1.5 block text-sm font-medium text-brand-black"
          >
            Title <span className="text-red-500">*</span>
          </label>
          <input
            id="note-title"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Engineering Mathematics — Lecture 03"
            className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
          />
        </div>

        <div>
          <label
            htmlFor="note-description"
            className="mb-1.5 block text-sm font-medium text-brand-black"
          >
            Description <span className="text-muted">(optional)</span>
          </label>
          <textarea
            id="note-description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Short summary of what this note covers"
            className="w-full resize-y rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
          />
        </div>

        {/* Dependent dropdowns */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="note-department"
              className="mb-1.5 block text-sm font-medium text-brand-black"
            >
              Department <span className="text-red-500">*</span>
            </label>
            <select
              id="note-department"
              required
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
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
              htmlFor="note-semester"
              className="mb-1.5 block text-sm font-medium text-brand-black"
            >
              Semester <span className="text-red-500">*</span>
            </label>
            <select
              id="note-semester"
              required
              value={semester}
              onChange={(event) => setSemester(event.target.value)}
              disabled={!departmentId}
              className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
            >
              <option value="">Select…</option>
              {SEMESTERS.map((value) => (
                <option key={value} value={value}>
                  Semester {value}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Free-text subject name with suggestions from existing subjects. */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="note-subject"
              className="mb-1.5 block text-sm font-medium text-brand-black"
            >
              Subject name <span className="text-red-500">*</span>
            </label>
            <input
              id="note-subject"
              ref={subjectInputRef}
              required
              value={subjectName}
              onChange={(event) => setSubjectName(event.target.value)}
              placeholder="e.g. Engineering Mathematics"
              disabled={!departmentId || !semester}
              autoComplete="off"
              className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted"
            />
            <p className="mt-1.5 text-xs text-muted">
              Type the subject name. If it already exists in this department
              and semester it is reused; otherwise it is created automatically.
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
              htmlFor="note-subject-code"
              className="mb-1.5 block text-sm font-medium text-brand-black"
            >
              Subject code <span className="text-muted">(optional)</span>
            </label>
            <input
              id="note-subject-code"
              value={subjectCode}
              onChange={(event) => setSubjectCode(event.target.value)}
              placeholder="e.g. MATH101"
              disabled={!departmentId || !semester}
              className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted"
            />
          </div>
        </div>

        {/* Drag and drop file upload */}
        <div>
          <label
            htmlFor="note-file"
            className="mb-1.5 block text-sm font-medium text-brand-black"
          >
            File <span className="text-red-500">*</span>
          </label>
          <input
            ref={fileInputRef}
            id="note-file"
            type="file"
            accept={FILE_ACCEPT_ATTR}
            onChange={(event) => acceptFile(event.target.files?.[0])}
            className="sr-only"
          />

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              acceptFile(event.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed px-6 py-8 text-center transition-colors ${
              dragging
                ? "border-brand-blue bg-brand-blue-soft"
                : "border-border-soft bg-surface/60 hover:border-brand-blue/50"
            }`}
          >
            {file ? (
              <>
                <span
                  aria-hidden="true"
                  className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-blue shadow-sm"
                >
                  <FileText className="h-5 w-5" />
                </span>
                <p className="max-w-full truncate text-sm font-medium text-brand-black">
                  {file.name}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {formatBytes(file.size)} · click to change
                </p>
              </>
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-blue shadow-sm"
                >
                  <CloudUpload className="h-5 w-5" />
                </span>
                <p className="text-sm font-medium text-brand-black">
                  Drag &amp; drop a file here, or click to browse
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  PDF, DOCX, PPTX, PNG or JPG · up to 50 MB
                </p>
              </>
            )}
          </div>

          {file ? (
            <button
              type="button"
              onClick={() => {
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-red-600"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
              Remove file
            </button>
          ) : null}
        </div>

        {/* Tags + publish toggle */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="note-tags"
              className="mb-1.5 block text-sm font-medium text-brand-black"
            >
              Tags <span className="text-muted">(comma separated)</span>
            </label>
            <input
              id="note-tags"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="e.g. important, midterm"
              className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
            />
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border-soft px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(event) => setIsPublished(event.target.checked)}
                className="h-4 w-4 shrink-0 rounded border-border-soft text-brand-blue focus:ring-brand-blue/30"
              />
              <span className="text-sm font-medium text-brand-black">
                Publish immediately
              </span>
              <span className="ml-auto text-xs text-muted">
                {isPublished ? "Visible to students" : "Saved as draft"}
              </span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border-soft pt-5">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-blue/20 transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                Uploading…
              </>
            ) : (
              "Add Note"
            )}
          </button>
          <p className="text-xs text-muted">
            The department, semester and subject stay selected after upload so
            you can add many notes in a row.
          </p>
        </div>
      </form>
    </Card>
  );
}
