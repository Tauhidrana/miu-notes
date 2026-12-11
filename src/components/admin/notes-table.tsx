"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Download,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  deleteNote,
  setNotePublished,
} from "@/app/admin/actions";
import { Badge, Card, EmptyState } from "@/components/ui";
import {
  SEMESTERS,
  formatBytes,
  formatCount,
  formatDate,
} from "@/lib/constants";
import type { Department, NoteWithRelations, Subject } from "@/lib/types";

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
 * query can be shared.
 */
export function NotesTable({
  notes,
  departments,
  subjects,
  total,
  page,
  totalPages,
  filters,
}: {
  notes: NoteWithRelations[];
  departments: Department[];
  subjects: Subject[];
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

    startTransition(async () => {
      const result = await setNotePublished(note.id, !note.is_published);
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
          <h1 className="text-2xl font-bold tracking-tight text-brand-black">
            Notes
          </h1>
          <p className="mt-1 text-sm text-muted">
            {formatCount(total)} note{total === 1 ? "" : "s"} in total.
          </p>
        </div>
        <Link
          href="/admin/notes/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-blue/20 transition-colors hover:bg-brand-blue-dark"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Add Note
        </Link>
      </div>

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

      {/* Filters */}
      <Card className="p-4">
        <form
          onSubmit={applyFilters}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="relative lg:col-span-2">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title…"
              aria-label="Search notes by title"
              className="w-full rounded-xl border border-border-soft py-2.5 pl-10 pr-3.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
            />
          </div>

          <select
            value={filters.department}
            onChange={(event) =>
              router.push(buildHref({ department: event.target.value }))
            }
            aria-label="Filter by department"
            className="rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
          >
            <option value="">All departments</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>

          <select
            value={filters.semester}
            onChange={(event) =>
              router.push(buildHref({ semester: event.target.value }))
            }
            aria-label="Filter by semester"
            className="rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
          >
            <option value="">All semesters</option>
            {SEMESTERS.map((semester) => (
              <option key={semester} value={semester}>
                Semester {semester}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(event) =>
              router.push(buildHref({ status: event.target.value }))
            }
            aria-label="Filter by status"
            className="rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              className="rounded-xl bg-brand-black px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black"
            >
              Apply
            </button>
            <Link
              href="/admin/notes"
              className="rounded-xl border border-border-soft px-4 py-2.5 text-sm font-semibold text-brand-black transition-colors hover:bg-white"
            >
              Reset
            </Link>
          </div>
        </form>
      </Card>

      {/* Table */}
      {notes.length === 0 ? (
        <EmptyState
          title="No notes found"
          message="No notes match the current filters. Try clearing the search or adding a new note."
          action={
            <Link
              href="/admin/notes/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Add Note
            </Link>
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden lg:block">
            <div className="thin-scrollbar overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border-soft bg-surface/60 text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Title</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Sem</th>
                    <th className="px-4 py-3 font-medium">Subject</th>
                    <th className="px-4 py-3 font-medium">Size</th>
                    <th className="px-4 py-3 font-medium">Stats</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Uploaded</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-soft">
                  {notes.map((note) => (
                    <tr key={note.id} className="transition-colors hover:bg-surface/50">
                      <td className="max-w-xs px-4 py-3">
                        <Link
                          href={`/admin/notes/${note.id}`}
                          className="block truncate font-medium text-brand-black transition-colors hover:text-brand-blue"
                        >
                          {note.title}
                        </Link>
                        <p className="truncate text-xs text-muted">
                          {note.file_name}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-brand-black/70">
                        {note.department?.icon} {note.department?.name ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-brand-black/70">
                        {note.subject?.semester ?? "—"}
                      </td>
                      <td className="max-w-[10rem] truncate px-4 py-3 text-brand-black/70">
                        {note.subject?.name ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted">
                        {formatBytes(note.file_size)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Download aria-hidden="true" className="h-3.5 w-3.5" />
                          {formatCount(note.download_count)}
                        </span>
                        <span className="ml-2 inline-flex items-center gap-1">
                          <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                          {formatCount(note.view_count)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {note.is_published ? (
                          <Badge tone="green">Published</Badge>
                        ) : (
                          <Badge tone="amber">Draft</Badge>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted">
                        {formatDate(note.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Link
                            href={`/admin/notes/${note.id}`}
                            title="Edit note"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft text-brand-black/70 transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
                          >
                            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => togglePublished(note)}
                            disabled={pending}
                            title={
                              note.is_published
                                ? "Unpublish note"
                                : "Publish note"
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft text-brand-black/70 transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                          >
                            {pending ? (
                              <Loader2
                                aria-hidden="true"
                                className="h-3.5 w-3.5 animate-spin"
                              />
                            ) : note.is_published ? (
                              <span aria-hidden="true" className="text-xs">
                                ◉
                              </span>
                            ) : (
                              <span aria-hidden="true" className="text-xs">
                                ○
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(note)}
                            title="Delete note"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-soft text-brand-black/70 transition-colors hover:border-red-200 hover:text-red-600"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <ul className="space-y-3 lg:hidden">
            {notes.map((note) => (
              <li key={note.id}>
                <Card className="p-4">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <Link
                      href={`/admin/notes/${note.id}`}
                      className="font-medium text-brand-black transition-colors hover:text-brand-blue"
                    >
                      {note.title}
                    </Link>
                    {note.is_published ? (
                      <Badge tone="green">Published</Badge>
                    ) : (
                      <Badge tone="amber">Draft</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    {note.department?.icon} {note.department?.name} · Sem{" "}
                    {note.subject?.semester} · {note.subject?.name}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {note.file_name} · {formatBytes(note.file_size)} ·{" "}
                    {formatDate(note.created_at)}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Link
                      href={`/admin/notes/${note.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border-soft px-3 py-2 text-xs font-semibold text-brand-black transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
                    >
                      <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => togglePublished(note)}
                      disabled={pending}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border-soft px-3 py-2 text-xs font-semibold text-brand-black transition-colors hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                    >
                      {note.is_published ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(note)}
                      className="inline-flex items-center justify-center rounded-xl border border-border-soft px-3 py-2 text-xs font-semibold text-brand-black transition-colors hover:border-red-200 hover:text-red-600"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {confirmDelete?.id === note.id ? (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                      <p className="text-xs font-medium text-red-800">
                        Delete “{note.title}” permanently?
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => remove(note)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                        >
                          {pending ? (
                            <Loader2
                              aria-hidden="true"
                              className="h-3.5 w-3.5 animate-spin"
                            />
                          ) : null}
                          Yes, delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          className="rounded-lg border border-border-soft bg-white px-3 py-1.5 text-xs font-semibold text-brand-black transition-colors hover:bg-surface"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>

          {/* Desktop delete confirmation */}
          {confirmDelete ? (
            <div className="hidden rounded-[14px] border border-red-200 bg-red-50 p-4 lg:block">
              <p className="text-sm font-medium text-red-800">
                Delete “{confirmDelete.title}”?
              </p>
              <p className="mt-1 text-xs text-red-700">
                The note and its uploaded file will be removed permanently.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(confirmDelete)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                >
                  {pending ? (
                    <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Yes, delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="rounded-xl border border-border-soft bg-white px-3.5 py-2 text-xs font-semibold text-brand-black transition-colors hover:bg-surface"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}

          {/* Pagination */}
          {totalPages > 1 ? (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between gap-3 pt-1"
            >
              <p className="text-xs text-muted">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Link
                  href={buildHref({}, Math.max(1, page - 1))}
                  aria-disabled={page <= 1}
                  className={`rounded-xl border border-border-soft bg-white px-3.5 py-2 text-sm font-semibold text-brand-black transition-colors ${
                    page <= 1
                      ? "pointer-events-none opacity-40"
                      : "hover:border-brand-blue/40 hover:text-brand-blue"
                  }`}
                >
                  Previous
                </Link>
                <Link
                  href={buildHref({}, Math.min(totalPages, page + 1))}
                  aria-disabled={page >= totalPages}
                  className={`rounded-xl border border-border-soft bg-white px-3.5 py-2 text-sm font-semibold text-brand-black transition-colors ${
                    page >= totalPages
                      ? "pointer-events-none opacity-40"
                      : "hover:border-brand-blue/40 hover:text-brand-blue"
                  }`}
                >
                  Next
                </Link>
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
