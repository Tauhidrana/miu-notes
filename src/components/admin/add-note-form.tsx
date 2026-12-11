"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CloudUpload,
  FileText,
  Loader2,
  RefreshCw,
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
import {
  UploadError,
  buildStoragePath,
  removeUploadedFile,
  uploadNoteFile,
  validateFile,
  type UploadProgress,
} from "@/lib/upload";
import type { DepartmentOption } from "@/lib/types";

/** The shape of a subject suggestion returned by the suggestions endpoint. */
type SubjectSuggestion = {
  id: string;
  name: string;
  code: string | null;
};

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
 *
 * The file is uploaded straight from the browser to Supabase Storage. It
 * never passes through a Vercel function, so a 40 MB PDF behaves exactly
 * like a 40 KB one. The server action only records where the file landed.
 */
export function AddNoteForm({
  departments,
}: {
  departments: DepartmentOption[];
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
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [suggestionCache, setSuggestionCache] = useState<
    Record<string, SubjectSuggestion[]>
  >({});
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  /**
   * Loads the subjects that already exist for the chosen department and
   * semester.
   *
   * They are fetched on demand rather than shipped with the page: the whole
   * `subjects` table would have to be downloaded on every visit to this
   * form, and it grows with every subject the admin creates.
   *
   * The result is stored under the department + semester it belongs to, so
   * the suggestions are derived rather than reset — the effect never has to
   * clear state synchronously.
   */
  useEffect(() => {
    if (!departmentId || !semester) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const params = new URLSearchParams({
          department_id: departmentId,
          semester,
        });
        const response = await fetch(`/api/subjects/suggestions?${params}`, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const body = (await response.json()) as { subjects: SubjectSuggestion[] };
        setSuggestionCache((current) => ({
          ...current,
          [`${departmentId}:${semester}`]: body.subjects ?? [],
        }));
      } catch {
        // A failed suggestion lookup must not block the form — the admin can
        // always type a subject name by hand.
      } finally {
        setLoadingSuggestions(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [departmentId, semester]);

  // The suggestions for the department + semester that are currently chosen.
  const suggestions = useMemo(
    () =>
      departmentId && semester
        ? (suggestionCache[`${departmentId}:${semester}`] ?? [])
        : [],
    [suggestionCache, departmentId, semester],
  );

  // Only the suggestions that match what has been typed so far are offered.
  const matchingSuggestions = useMemo(() => {
    const typed = subjectName.trim().toLowerCase();
    if (!typed) return suggestions.slice(0, 6);
    return suggestions
      .filter((subject) => subject.name.toLowerCase().includes(typed))
      .slice(0, 6);
  }, [suggestions, subjectName]);

  // Abort an in-flight upload if the admin navigates away.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function acceptFile(candidate: File | undefined) {
    if (!candidate) return;
    setError("");
    setSuccess("");
    setCanRetry(false);
    setProgress(null);

    const invalid = validateFile(candidate);
    if (invalid) {
      setError(invalid.message);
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

  /** Cancels an upload that is currently running. */
  function cancelUpload() {
    abortRef.current?.abort();
    abortRef.current = null;
    setUploading(false);
    setProgress(null);
    setError("Upload cancelled. You can start it again.");
    setCanRetry(true);
  }

  /**
   * Uploads the file and then saves the note.
   *
   * The two steps are separate on purpose: if the database write fails the
   * uploaded object is removed again, so a failed attempt never leaves an
   * orphan file in the bucket.
   */
  async function runUpload() {
    if (!file) return;

    setError("");
    setSuccess("");
    setCanRetry(false);
    setUploading(true);
    setProgress({ loaded: 0, total: file.size, percent: 0 });

    const controller = new AbortController();
    abortRef.current = controller;

    const path = buildStoragePath(file.name);
    let uploaded = false;

    try {
      // Step 1 — the bytes go straight to Supabase Storage.
      await uploadNoteFile(
        file,
        path,
        (next) => setProgress(next),
        controller.signal,
      );
      uploaded = true;

      // Step 2 — the database row. The body is small, so it always arrives.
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
        file: {
          path,
          name: file.name,
          size: file.size,
          mime_type: file.type || null,
        },
      });

      if (!result.ok) {
        // The file landed but the row did not — clean the object up.
        await removeUploadedFile(path);
        uploaded = false;
        setError(result.error);
        setCanRetry(true);
        return;
      }

      setSuccess(`“${title}” added successfully.`);
      setProgress(null);

      // Keep department / semester / subject filled in for fast bulk entry.
      setTitle("");
      setDescription("");
      setTags("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      router.refresh();
    } catch (caught) {
      // The upload itself failed, or the database step threw. Either way the
      // object must not be left behind.
      if (uploaded) {
        await removeUploadedFile(path);
      }
      setError(
        caught instanceof UploadError
          ? caught.message
          : "The upload failed. Please try again.",
      );
      setCanRetry(true);
      setProgress(null);
    } finally {
      abortRef.current = null;
      setUploading(false);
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

    void runUpload();
  }

  const busy = uploading;

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={submit} className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1">{error}</span>
            {canRetry && file ? (
              <button
                type="button"
                onClick={() => void runUpload()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-red-700"
              >
                <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                Retry
              </button>
            ) : null}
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
              onChange={(event) => {
                setDepartmentId(event.target.value);
                // A subject belongs to one department and semester, so
                // clearing the typed name here stops a subject from another
                // department being submitted.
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
              htmlFor="note-semester"
              className="mb-1.5 block text-sm font-medium text-brand-black"
            >
              Semester <span className="text-red-500">*</span>
            </label>
            <select
              id="note-semester"
              required
              value={semester}
              onChange={(event) => {
                setSemester(event.target.value);
                setSubjectName("");
                setSubjectCode("");
              }}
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

            {matchingSuggestions.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {matchingSuggestions.map((subject) => (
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
              className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted"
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
            disabled={busy}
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
            onClick={() => {
              if (!busy) fileInputRef.current?.click();
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (!busy) fileInputRef.current?.click();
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

          {/* Upload progress */}
          {uploading && progress ? (
            <div className="mt-3 rounded-xl border border-border-soft bg-surface/60 p-3">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-brand-black">
                  Uploading… {progress.percent}%
                </span>
                <span className="text-muted">
                  {formatBytes(progress.loaded)} / {formatBytes(progress.total)}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={progress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2 h-2 overflow-hidden rounded-full bg-border-soft"
              >
                <div
                  className="h-full rounded-full bg-brand-blue transition-[width] duration-200"
                  style={{ width: `${Math.max(2, progress.percent)}%` }}
                />
              </div>
              <button
                type="button"
                onClick={cancelUpload}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-red-600"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                Cancel upload
              </button>
            </div>
          ) : null}

          {file && !uploading ? (
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setProgress(null);
                setCanRetry(false);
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
              className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
            />
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border-soft bg-white px-3.5 py-2.5">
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
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-blue/20 transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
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
