"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CloudUpload,
  FileText,
  RefreshCw,
  Save,
  X,
} from "lucide-react";
import {
  replaceNoteFile,
  setNotePublished,
  updateNote,
} from "@/app/admin/actions";
import { Card } from "@/components/ui/surface";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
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
import type { DepartmentOption, NoteWithRelations } from "@/lib/types";

/** The shape of a subject suggestion returned by the suggestions endpoint. */
type SubjectSuggestion = {
  id: string;
  name: string;
  code: string | null;
};

/**
 * Edit an existing note: metadata, publishing state and file replacement.
 */
export function EditNoteForm({
  note,
  departments,
}: {
  note: NoteWithRelations;
  departments: DepartmentOption[];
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
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [suggestionCache, setSuggestionCache] = useState<
    Record<string, SubjectSuggestion[]>
  >({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  /**
   * Loads the subjects that already exist for the chosen department and
   * semester.
   *
   * They are fetched on demand rather than shipped with the page, so opening
   * the edit form does not download the whole `subjects` table.
   *
   * The result is stored under the department + semester it belongs to, so
   * the suggestions are derived rather than reset — the effect never has to
   * clear state synchronously.
   */
  useEffect(() => {
    if (!departmentId || !semester) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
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
        // A failed suggestion lookup must not block the form.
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

  /**
   * Uploads the replacement file and points the note at it.
   *
   * The bytes go straight from the browser to Supabase Storage; only the
   * resulting path travels through the server action. The previous file is
   * removed by the server once the new path is recorded.
   */
  async function uploadReplacement() {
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
      await uploadNoteFile(
        file,
        path,
        (next) => setProgress(next),
        controller.signal,
      );
      uploaded = true;

      const result = await replaceNoteFile(note.id, {
        path,
        name: file.name,
        size: file.size,
        mime_type: file.type || null,
      });

      if (!result.ok) {
        await removeUploadedFile(path);
        uploaded = false;
        setError(result.error);
        setCanRetry(true);
        setProgress(null);
        return;
      }

      setSuccess("File replaced.");
      setProgress(null);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
    } catch (caught) {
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

  /** Cancels an upload that is currently running. */
  function cancelUpload() {
    abortRef.current?.abort();
    abortRef.current = null;
    setUploading(false);
    setProgress(null);
    setError("Upload cancelled. You can start it again.");
    setCanRetry(true);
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
          className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="flex-1">{error}</span>
          {canRetry && file ? (
            <button
              type="button"
              onClick={() => void uploadReplacement()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-danger px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:brightness-110"
            >
              <RefreshCw aria-hidden="true" className="size-3.5" />
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-success/20 bg-success-soft px-3.5 py-2.5 text-sm text-success"
        >
          <Check aria-hidden="true" className="size-4 shrink-0" />
          {success}
        </div>
      ) : null}

      {/* --------------------------------------------------------- Metadata */}
      <Card className="p-5 sm:p-6">
        <form onSubmit={saveMetadata} className="space-y-5">
          <fieldset>
            <legend className="mb-4 text-[13px] font-bold uppercase tracking-wide text-muted">
              Note details
            </legend>

            <div className="space-y-4">
              <Input
                id="edit-title"
                required
                label="Title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />

              <Textarea
                id="edit-description"
                label="Description"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-4 text-[13px] font-bold uppercase tracking-wide text-muted">
              Placement
            </legend>

            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                id="edit-department"
                required
                label="Department"
                value={departmentId}
                onChange={(event) => {
                  setDepartmentId(event.target.value);
                  setSubjectName("");
                  setSubjectCode("");
                }}
              >
                <option value="">Select…</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </Select>

              <Select
                id="edit-semester"
                required
                label="Semester"
                value={semester}
                onChange={(event) => {
                  setSemester(event.target.value);
                  setSubjectName("");
                  setSubjectCode("");
                }}
              >
                <option value="">Select…</option>
                {SEMESTERS.map((value) => (
                  <option key={value} value={value}>
                    Semester {value}
                  </option>
                ))}
              </Select>

              <Input
                id="edit-subject-code"
                label="Subject code"
                value={subjectCode}
                onChange={(event) => setSubjectCode(event.target.value)}
                placeholder="e.g. MATH101"
              />

              <div className="sm:col-span-3">
                <Input
                  id="edit-subject"
                  required
                  label="Subject name"
                  value={subjectName}
                  onChange={(event) => setSubjectName(event.target.value)}
                  placeholder="e.g. Engineering Mathematics"
                  autoComplete="off"
                  hint="Typing an existing subject name (in any case) reuses it; a new name creates the subject."
                />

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
                        className="rounded-lg border border-line bg-bg-inset px-2.5 py-1 text-xs font-medium text-ink/80 transition-colors hover:border-accent/40 hover:text-accent"
                      >
                        {subject.name}
                        {subject.code ? ` · ${subject.code}` : ""}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-4 text-[13px] font-bold uppercase tracking-wide text-muted">
              Visibility
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="edit-tags"
                label="Tags (comma separated)"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
              />

              <div className="flex items-end">
                <Button
                  type="button"
                  variant={isPublished ? "secondary" : "primary"}
                  className="w-full"
                  disabled={pending}
                  onClick={togglePublish}
                >
                  {isPublished ? "Unpublish note" : "Publish note"}
                </Button>
              </div>
            </div>
          </fieldset>

          <div className="border-t border-line pt-5">
            <Button type="submit" loading={pending}>
              <Save aria-hidden="true" />
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </Card>

      {/* ------------------------------------------------- File replacement */}
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold text-ink">Replace file</h2>
        <p className="tabular mt-1 text-sm text-muted">
          Current file: {note.file_name} ({formatBytes(note.file_size)})
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept={FILE_ACCEPT_ATTR}
          onChange={(event) => {
            const candidate = event.target.files?.[0];
            if (!candidate) return;
            const invalid = validateFile(candidate);
            if (invalid) {
              setError(invalid.message);
              setCanRetry(false);
              setProgress(null);
              return;
            }
            setError("");
            setCanRetry(false);
            setProgress(null);
            setFile(candidate);
          }}
          className="mt-4 block w-full text-sm text-muted file:mr-3 file:rounded-xl file:border-0 file:bg-accent-soft file:px-4 file:py-2 file:text-sm file:font-semibold file:text-accent hover:file:bg-accent-soft-strong"
        />

        {file ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-xl bg-bg-inset px-3 py-2 text-sm text-ink">
              <FileText aria-hidden="true" className="size-4 text-accent" strokeWidth={1.75} />
              {file.name} · {formatBytes(file.size)}
            </span>
            <Button
              type="button"
              onClick={() => void uploadReplacement()}
              disabled={uploading}
            >
              <CloudUpload aria-hidden="true" />
              Upload replacement
            </Button>
            <button
              type="button"
              onClick={() => {
                cancelUpload();
                setFile(null);
                setProgress(null);
                setCanRetry(false);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-danger"
            >
              <X aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              Cancel
            </button>
          </div>
        ) : null}

        {/* Upload progress */}
        {uploading && progress ? (
          <div className="mt-3 rounded-xl border border-line bg-bg-subtle p-3">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-medium text-ink">
                Uploading… {progress.percent}%
              </span>
              <span className="tabular text-muted">
                {formatBytes(progress.loaded)} / {formatBytes(progress.total)}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2 h-2 overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-200"
                style={{ width: `${Math.max(2, progress.percent)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={cancelUpload}
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-danger"
            >
              <X aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              Cancel upload
            </button>
          </div>
        ) : null}

        <p className="mt-3 text-xs text-muted">
          The replacement is limited to {formatBytes(MAX_FILE_SIZE_BYTES)}. The
          previous file is removed once the new one is in place.
        </p>
      </Card>
    </div>
  );
}
