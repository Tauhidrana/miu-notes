"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Download,
  Eye,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { deleteNote, setNotePublished } from "@/app/admin/actions";
import { Badge, Card } from "@/components/ui/surface";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  Dialog,
  DialogClose,
  DialogContent,
} from "@/components/ui/dialog";
import {
  SEMESTERS,
  formatBytes,
  formatCount,
  formatDate,
} from "@/lib/constants";
import type { Department, NoteWithRelations } from "@/lib/types";

type Filters = {
  q: string;
  department: string;
  semester: string;
  status: string;
};

/**
 * Notes table with search, filters, pagination and row actions.
 *
 * Filters are applied through the URL so the state survives a refresh and the
 * query can be shared. Below the `lg` breakpoint the table becomes a list of
 * cards, because a nine-column table cannot be read on a phone.
 */
export function NotesTable({
  notes,
  departments,
  total,
  page,
  totalPages,
  filters,
}: {
  notes: NoteWithRelations[];
  departments: Department[];
  total: number;
  page: number;
  totalPages: number;
  filters: Filters;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(filters.q);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<NoteWithRelations | null>(
    null,
  );

  /** Builds the query string for the current filter state. */
  function buildHref(next: Partial<Filters>, nextPage = 1) {
    const params = new URLSearchParams();
    const merged = { ...filters, ...next };

    if (merged.q) params.set("q", merged.q);
    if (merged.department) params.set("department", merged.department);
    if (merged.semester) params.set("semester", merged.semester);
    if (merged.status) params.set("status", merged.status);
    if (nextPage > 1) params.set("page", String(nextPage));

    const query = params.toString();
    return query ? `/admin/notes?${query}` : "/admin/notes";
  }

  function applyFilters(event: React.FormEvent) {
    event.preventDefault();
    router.push(buildHref({ q: search.trim() }));
  }

  function togglePublished(note: NoteWithRelations) {
    setError("");
    setSuccess("");
    setPendingId(note.id);

    startTransition(async () => {
      const result = await setNotePublished(note.id, !note.is_published);
      setPendingId(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess(
        note.is_published
          ? `“${note.title}” unpublished.`
          : `“${note.title}” published.`,
      );
      router.refresh();
    });
  }

  function remove(note: NoteWithRelations) {
    setError("");
    setSuccess("");

    startTransition(async () => {
      const result = await deleteNote(note.id);
      if (!result.ok) {
        setError(result.error);
        setConfirmDelete(null);
        return;
      }
      setSuccess(`“${note.title}” deleted.`);
      setConfirmDelete(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Notes</h1>
          <p className="tabular mt-1 text-sm text-muted">
            {formatCount(total)} note{total === 1 ? "" : "s"} in total.
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/notes/new">
            <Plus aria-hidden="true" />
            Add Note
          </Link>
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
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

      {/* Filters */}
      <Card className="p-4">
        <form
          onSubmit={applyFilters}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="relative lg:col-span-2">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title…"
              aria-label="Search notes by title"
              className="h-11 w-full rounded-xl border border-line bg-bg-raised pl-10 pr-3.5 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-accent focus:ring-4 focus:ring-accent/12"
            />
          </div>

          <Select
            aria-label="Filter by department"
            value={filters.department}
            onChange={(event) =>
              router.push(buildHref({ department: event.target.value }))
            }
          >
            <option value="">All departments</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by semester"
            value={filters.semester}
            onChange={(event) =>
              router.push(buildHref({ semester: event.target.value }))
            }
          >
            <option value="">All semesters</option>
            {SEMESTERS.map((semester) => (
              <option key={semester} value={semester}>
                Semester {semester}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(event) =>
              router.push(buildHref({ status: event.target.value }))
            }
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </Select>

          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="submit" variant="secondary">
              Apply
            </Button>
            <Button asChild variant="ghost">
              <Link href="/admin/notes">Reset</Link>
            </Button>
          </div>
        </form>
      </Card>

      {notes.length === 0 ? (
        <EmptyState
          icon={<FileText />}
          title="No notes found"
          message="No notes match the current filters. Try clearing the search or adding a new note."
          action={
            <Button asChild>
              <Link href="/admin/notes/new">
                <Plus aria-hidden="true" />
                Add Note
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-bg-subtle text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Title</th>
                    <th scope="col" className="px-4 py-3 font-medium">Department</th>
                    <th scope="col" className="px-4 py-3 font-medium">Sem</th>
                    <th scope="col" className="px-4 py-3 font-medium">Subject</th>
                    <th scope="col" className="px-4 py-3 font-medium">Size</th>
                    <th scope="col" className="px-4 py-3 font-medium">Stats</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Uploaded</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {notes.map((note) => (
                    <tr
                      key={note.id}
                      className="transition-colors hover:bg-bg-subtle"
                    >
                      <td className="max-w-xs px-4 py-3">
                        <Link
                          href={`/admin/notes/${note.id}`}
                          className="block truncate font-medium text-ink transition-colors hover:text-accent"
                        >
                          {note.title}
                        </Link>
                        <p className="truncate text-xs text-muted">
                          {note.file_name}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink/70">
                        {note.department?.name ?? "—"}
                      </td>
                      <td className="tabular whitespace-nowrap px-4 py-3 text-ink/70">
                        {note.subject?.semester ?? "—"}
                      </td>
                      <td className="max-w-[10rem] truncate px-4 py-3 text-ink/70">
                        {note.subject?.name ?? "—"}
                      </td>
                      <td className="tabular whitespace-nowrap px-4 py-3 text-muted">
                        {formatBytes(note.file_size)}
                      </td>
                      <td className="tabular whitespace-nowrap px-4 py-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Download aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                          {formatCount(note.download_count)}
                        </span>
                        <span className="ml-2 inline-flex items-center gap-1">
                          <Eye aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                          {formatCount(note.view_count)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {note.is_published ? (
                          <Badge tone="success">Published</Badge>
                        ) : (
                          <Badge tone="warning">Draft</Badge>
                        )}
                      </td>
                      <td className="tabular whitespace-nowrap px-4 py-3 text-muted">
                        {formatDate(note.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Link
                            href={`/admin/notes/${note.id}`}
                            aria-label={`Edit ${note.title}`}
                            title="Edit note"
                            className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-ink/70 transition-colors hover:border-accent/40 hover:text-accent"
                          >
                            <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => togglePublished(note)}
                            disabled={pending && pendingId === note.id}
                            aria-label={
                              note.is_published
                                ? `Unpublish ${note.title}`
                                : `Publish ${note.title}`
                            }
                            title={note.is_published ? "Unpublish note" : "Publish note"}
                            className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-ink/70 transition-colors hover:border-success/40 hover:text-success disabled:opacity-50"
                          >
                            {pending && pendingId === note.id ? (
                              <span
                                aria-hidden="true"
                                className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className={`size-2.5 rounded-full ${
                                  note.is_published
                                    ? "bg-success"
                                    : "border-2 border-current"
                                }`}
                              />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(note)}
                            aria-label={`Delete ${note.title}`}
                            title="Delete note"
                            className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-ink/70 transition-colors hover:border-danger/40 hover:text-danger"
                          >
                            <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile / tablet card list */}
          <ul className="space-y-3 lg:hidden">
            {notes.map((note) => (
              <li key={note.id}>
                <Card className="p-4">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <Link
                      href={`/admin/notes/${note.id}`}
                      className="font-medium text-ink transition-colors hover:text-accent"
                    >
                      {note.title}
                    </Link>
                    {note.is_published ? (
                      <Badge tone="success">Published</Badge>
                    ) : (
                      <Badge tone="warning">Draft</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    {note.department?.name} · Sem {note.subject?.semester} ·{" "}
                    {note.subject?.name}
                  </p>
                  <p className="tabular mt-1 text-xs text-muted">
                    {note.file_name} · {formatBytes(note.file_size)} ·{" "}
                    {formatDate(note.created_at)}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      asChild
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                    >
                      <Link href={`/admin/notes/${note.id}`}>
                        <Pencil aria-hidden="true" />
                        Edit
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      disabled={pending && pendingId === note.id}
                      onClick={() => togglePublished(note)}
                    >
                      {note.is_published ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${note.title}`}
                      onClick={() => setConfirmDelete(note)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          <Pagination
            page={page}
            totalPages={totalPages}
            buildHref={(next) => buildHref({}, next)}
          />
        </>
      )}

      {/* Delete confirmation */}
      <Dialog
        open={confirmDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <DialogContent
          title="Delete this note?"
          description={
            confirmDelete
              ? `“${confirmDelete.title}” and its uploaded file will be removed permanently. This cannot be undone.`
              : undefined
          }
        >
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              loading={pending}
              onClick={() => {
                if (confirmDelete) remove(confirmDelete);
              }}
            >
              Delete permanently
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
