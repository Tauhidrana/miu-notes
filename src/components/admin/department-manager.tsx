"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, Lock, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  createDepartment,
  deleteDepartment,
  updateDepartment,
} from "@/app/admin/actions";
import { Card } from "@/components/ui";
import type { Department } from "@/lib/types";

type DepartmentRow = Department & {
  subjectCount: number;
  noteCount: number;
};

const BLANK = { name: "", code: "", icon: "📘", description: "" };

/**
 * Department manager: list, edit and create departments.
 * Seeded rows are marked and cannot be deleted.
 */
export function DepartmentManager({
  departments,
}: {
  departments: DepartmentRow[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState<DepartmentRow | null>(null);

  function reset() {
    setEditing(null);
    setCreating(false);
    setForm(BLANK);
    setError("");
  }

  function startEdit(department: DepartmentRow) {
    setCreating(false);
    setEditing(department.id);
    setForm({
      name: department.name,
      code: department.code ?? "",
      icon: department.icon ?? "📘",
      description: department.description ?? "",
    });
    setError("");
    setSuccess("");
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    startTransition(async () => {
      const result = editing
        ? await updateDepartment(editing, form)
        : await createDepartment(form);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setSuccess(editing ? "Department updated." : "Department created.");
      reset();
      router.refresh();
    });
  }

  function remove(department: DepartmentRow) {
    setError("");
    setSuccess("");

    startTransition(async () => {
      const result = await deleteDepartment(department.id);
      if (!result.ok) {
        setError(result.error);
        setConfirmDelete(null);
        return;
      }
      setSuccess("Department deleted.");
      setConfirmDelete(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-black">
            Departments
          </h1>
          <p className="mt-1 text-sm text-muted">
            {departments.length} departments · seeded departments cannot be
            deleted.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setCreating(true);
            setForm(BLANK);
            setError("");
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-blue/20 transition-colors hover:bg-brand-blue-dark"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          New Department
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
            <h2 className="font-semibold text-brand-black">New department</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dept-name"
                  className="mb-1.5 block text-sm font-medium text-brand-black"
                >
                  Name
                </label>
                <input
                  id="dept-name"
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="dept-icon"
                    className="mb-1.5 block text-sm font-medium text-brand-black"
                  >
                    Icon
                  </label>
                  <input
                    id="dept-icon"
                    value={form.icon}
                    onChange={(event) =>
                      setForm({ ...form, icon: event.target.value })
                    }
                    className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                  />
                </div>
                <div>
                  <label
                    htmlFor="dept-code"
                    className="mb-1.5 block text-sm font-medium text-brand-black"
                  >
                    Code
                  </label>
                  <input
                    id="dept-code"
                    value={form.code}
                    onChange={(event) =>
                      setForm({ ...form, code: event.target.value })
                    }
                    placeholder="e.g. CIVIL"
                    className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                  />
                </div>
              </div>
            </div>
            <div>
              <label
                htmlFor="dept-desc"
                className="mb-1.5 block text-sm font-medium text-brand-black"
              >
                Description
              </label>
              <textarea
                id="dept-desc"
                rows={2}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                className="w-full resize-y rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
              />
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
                Create department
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

      {/* Department list */}
      <ul className="space-y-3">
        {departments.map((department) => (
          <li key={department.id}>
            <Card className="p-4">
              {editing === department.id ? (
                <form onSubmit={submit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`name-${department.id}`}
                        className="mb-1.5 block text-sm font-medium text-brand-black"
                      >
                        Name
                      </label>
                      <input
                        id={`name-${department.id}`}
                        required
                        value={form.name}
                        onChange={(event) =>
                          setForm({ ...form, name: event.target.value })
                        }
                        className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor={`icon-${department.id}`}
                          className="mb-1.5 block text-sm font-medium text-brand-black"
                        >
                          Icon
                        </label>
                        <input
                          id={`icon-${department.id}`}
                          value={form.icon}
                          onChange={(event) =>
                            setForm({ ...form, icon: event.target.value })
                          }
                          className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-blue focus:ring-4 focus:ring-brand-blue/10"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`code-${department.id}`}
                          className="mb-1.5 block text-sm font-medium text-brand-black"
                        >
                          Code
                        </label>
                        <input
                          id={`code-${department.id}`}
                          value={form.code}
                          onChange={(event) =>
                            setForm({ ...form, code: event.target.value })
                          }
                          className="w-full rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`desc-${department.id}`}
                      className="mb-1.5 block text-sm font-medium text-brand-black"
                    >
                      Description
                    </label>
                    <textarea
                      id={`desc-${department.id}`}
                      rows={2}
                      value={form.description}
                      onChange={(event) =>
                        setForm({ ...form, description: event.target.value })
                      }
                      className="w-full resize-y rounded-xl border border-border-soft px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10"
                    />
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
                      Save changes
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
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-blue-soft text-xl"
                  >
                    {department.icon ?? "📘"}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-brand-black">
                        {department.name}
                      </p>
                      {department.code ? (
                        <span className="rounded-md bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted">
                          {department.code}
                        </span>
                      ) : null}
                      {department.is_seeded ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-surface px-2 py-0.5 text-[11px] font-medium text-muted">
                          <Lock aria-hidden="true" className="h-3 w-3" />
                          Seeded
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {department.subjectCount} subjects ·{" "}
                      {department.noteCount} notes
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(department)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border-soft px-3 py-2 text-xs font-semibold text-brand-black transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
                    >
                      <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={department.is_seeded}
                      onClick={() => setConfirmDelete(department)}
                      title={
                        department.is_seeded
                          ? "Seeded departments cannot be deleted"
                          : "Delete department"
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border-soft px-3 py-2 text-xs font-semibold text-brand-black transition-colors hover:border-red-200 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border-soft disabled:hover:text-brand-black"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </Card>

            {/* Delete confirmation */}
            {confirmDelete?.id === department.id ? (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-medium text-red-800">
                  Delete “{department.name}”?
                </p>
                <p className="mt-1 text-xs text-red-700">
                  This also removes its {department.subjectCount} subjects and{" "}
                  {department.noteCount} notes. This cannot be undone.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => remove(department)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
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
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
