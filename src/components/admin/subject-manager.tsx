"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { createSubject, deleteSubject, updateSubject } from "@/app/admin/actions";
import { Badge, Card, EmptyState } from "@/components/ui";
import { SEMESTERS } from "@/lib/constants";
import type { Department, Subject } from "@/lib/types";

/**
 * Subject manager: create, edit and delete subjects.
 * Subjects are grouped by department, with a filter for quick navigation.
 */
export function SubjectManager({
  departments,
  subjects,
  noteCounts = {},
}: {
  departments: Department[];
  subjects: Subject[];
  /** Published + draft note count per subject id. */
  noteCounts?: Record<string, number>;
}) {
  const router = useRouter();
  const [filterDepartment, setFilterDepartment] = useState("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    department_id: "",
    name: "",
    code: "",
    semester: 1,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState<Subject | null>(null);

  const departmentName = useMemo(() => {
    const map = new Map<string, string>();
    departments.forEach((department) => map.set(department.id, department.name));
    return map;
  }, [departments]);

  const visibleSubjects = useMemo(
    () =>
      filterDepartment === "all"
        ? subjects
        : subjects.filter(
            (subject) => subject.department_id === filterDepartment,
          ),
    [subjects, filterDepartment],
  );

  function reset() {
    setEditing(null);
    setCreating(false);
    setForm({ department_id: "", name: "", code: "", semester: 1 });
    setError("");
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    startTransition(async () => {
      const result = editing
        ? await updateSubject(editing, form)
        : await createSubject(form);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setSuccess(editing ? "Subject updated." : "Subject created.");
      reset();
      router.refresh();
    });
  }

  function remove(subject: Subject) {
    setError("");
    setSuccess("");

    startTransition(async () => {
      const result = await deleteSubject(subject.id);
      if (!result.ok) {
        setError(result.error);
        setConfirmDelete(null);
        return;
      }
      setSuccess("Subject deleted.");
      setConfirmDelete(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-black">
            Subjects
          </h1>
          <p className="mt-1 text-sm text-muted">
            {subjects.length} subjects across {departments.length} departments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setCreating(true);
            setForm({
              department_id: filterDepartment !== "all" ? filterDepartment : "",
              name: "",
              code: "",
              semester: 1,
            });
            setError("");
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-blue/20 transition-colors hover:bg-brand-blue-dark"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          New Subject
        </button>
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

      {/* Create form */}
      {creating ? (
        <Card className="p-5">
          <form onSubmit={submit} className="space-y-4">
            <h2 className="font-semibold text-brand-black">New subject</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <label
                  htmlFor="subject-dept"
                  className="mb-1.5 block text-sm font-medium text-brand-black"
                >
                  Department
                </label>
                <select
                  id="subject-dept"
                  required
                  value={form.department_id}
                  onChange={(event) =>
                    setForm({ ...form, department_id: event.target.value })
                  }
                  className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                >
                  <option value="">Select a department…</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="subject-name"
                  className="mb-1.5 block text-sm font-medium text-brand-black"
                >
                  Subject name
                </label>
                <input
                  id="subject-name"
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="e.g. Engineering Mathematics"
                  className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                />
              </div>
              <div>
                <label
                  htmlFor="subject-code"
                  className="mb-1.5 block text-sm font-medium text-brand-black"
                >
                  Code (optional)
                </label>
                <input
                  id="subject-code"
                  value={form.code}
                  onChange={(event) =>
                    setForm({ ...form, code: event.target.value })
                  }
                  placeholder="e.g. MATH101"
                  className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="subject-semester"
                  className="mb-1.5 block text-sm font-medium text-brand-black"
                >
                  Semester
                </label>
                <select
                  id="subject-semester"
                  value={form.semester}
                  onChange={(event) =>
                    setForm({ ...form, semester: Number(event.target.value) })
                  }
                  className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 sm:w-40"
                >
                  {SEMESTERS.map((semester) => (
                    <option key={semester} value={semester}>
                      Semester {semester}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={pending}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:opacity-60"
              >
                {pending ? (
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                ) : null}
                Create subject
              </button>
              <button
                type="button"
                onClick={reset}
                className="rounded-xl border border-border-soft px-4 py-2.5 text-sm font-semibold text-brand-black transition-colors hover:bg-surface"
              >
                Cancel
              </button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Department filter */}
      <div className="thin-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setFilterDepartment("all")}
          className={`shrink-0 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors ${
            filterDepartment === "all"
              ? "bg-brand-blue text-white"
              : "border border-border-soft bg-white text-brand-black/70 hover:border-brand-blue/40"
          }`}
        >
          All
        </button>
        {departments.map((department) => (
          <button
            key={department.id}
            type="button"
            onClick={() => setFilterDepartment(department.id)}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors ${
              filterDepartment === department.id
                ? "bg-brand-blue text-white"
                : "border border-border-soft bg-white text-brand-black/70 hover:border-brand-blue/40"
            }`}
          >
            {department.name}
          </button>
        ))}
      </div>

      {/* Subject list */}
      {visibleSubjects.length === 0 ? (
        <EmptyState
          title="No subjects yet"
          message="Add a subject so notes can be attached to it."
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border-soft">
            {visibleSubjects.map((subject) => (
              <li key={subject.id} className="p-4">
                {editing === subject.id ? (
                  <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-4">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`s-name-${subject.id}`}
                          className="mb-1.5 block text-sm font-medium text-brand-black"
                        >
                          Name
                        </label>
                        <input
                          id={`s-name-${subject.id}`}
                          required
                          value={form.name}
                          onChange={(event) =>
                            setForm({ ...form, name: event.target.value })
                          }
                          className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`s-code-${subject.id}`}
                          className="mb-1.5 block text-sm font-medium text-brand-black"
                        >
                          Code
                        </label>
                        <input
                          id={`s-code-${subject.id}`}
                          value={form.code}
                          onChange={(event) =>
                            setForm({ ...form, code: event.target.value })
                          }
                          className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`s-sem-${subject.id}`}
                          className="mb-1.5 block text-sm font-medium text-brand-black"
                        >
                          Semester
                        </label>
                        <select
                          id={`s-sem-${subject.id}`}
                          value={form.semester}
                          onChange={(event) =>
                            setForm({ ...form, semester: Number(event.target.value) })
                          }
                          className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                        >
                          {SEMESTERS.map((semester) => (
                            <option key={semester} value={semester}>
                              Sem {semester}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor={`s-dept-${subject.id}`}
                        className="mb-1.5 block text-sm font-medium text-brand-black"
                      >
                        Department
                      </label>
                      <select
                        id={`s-dept-${subject.id}`}
                        value={form.department_id}
                        onChange={(event) =>
                          setForm({ ...form, department_id: event.target.value })
                        }
                        className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 sm:w-72"
                      >
                        {departments.map((department) => (
                          <option key={department.id} value={department.id}>
                            {department.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={pending}
                        className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:opacity-60"
                      >
                        {pending ? (
                          <Loader2
                            aria-hidden="true"
                            className="h-4 w-4 animate-spin"
                          />
                        ) : null}
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={reset}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border-soft px-4 py-2.5 text-sm font-semibold text-brand-black transition-colors hover:bg-surface"
                      >
                        <X aria-hidden="true" className="h-4 w-4" />
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-brand-black">{subject.name}</p>
                        {subject.code ? (
                          <span className="rounded-md bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted">
                            {subject.code}
                          </span>
                        ) : null}
                        <Badge tone="blue">Sem {subject.semester}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {departmentName.get(subject.department_id) ?? "—"}
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCreating(false);
                          setEditing(subject.id);
                          setForm({
                            department_id: subject.department_id,
                            name: subject.name,
                            code: subject.code ?? "",
                            semester: subject.semester,
                          });
                          setError("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border-soft px-3 py-2 text-xs font-semibold text-brand-black transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(subject)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border-soft px-3 py-2 text-xs font-semibold text-brand-black transition-colors hover:border-red-200 hover:text-red-600"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                )}

                {confirmDelete?.id === subject.id ? (
                  <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4">
                    {(() => {
                      const noteCount = noteCounts[subject.id] ?? 0;
                      return (
                        <>
                    <p className="text-sm font-medium text-red-800">
                      Delete “{subject.name}”?
                    </p>
                    <p className="mt-1 text-xs text-red-700">
                      {noteCount > 0 ? (
                        <>
                          This subject still has {noteCount} note
                          {noteCount === 1 ? "" : "s"}. Move or delete{" "}
                          {noteCount === 1 ? "it" : "them"} first — deleting the
                          subject is blocked while notes are attached.
                        </>
                      ) : (
                        <>
                          This subject has no notes, so deleting it is safe.
                          This cannot be undone.
                        </>
                      )}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => remove(subject)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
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
                        className="rounded-xl border border-border-soft bg-white px-3.5 py-2 text-xs font-semibold text-brand-black transition-colors hover:bg-surface"
                      >
                        Cancel
                      </button>
                    </div>
                        </>
                      );
                    })()}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
