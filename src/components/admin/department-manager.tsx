"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Lock, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  createDepartment,
  deleteDepartment,
  updateDepartment,
} from "@/app/admin/actions";
import { Card } from "@/components/ui/surface";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { getDepartmentIcon } from "@/lib/department-icons";
import { cn } from "@/lib/utils";
import type { Department } from "@/lib/types";

type DepartmentRow = Department & {
  subjectCount: number;
  noteCount: number;
};

const BLANK = { name: "", code: "", description: "" };

/**
 * Department manager: list, edit and create departments.
 *
 * Seeded rows are marked and cannot be deleted.
 *
 * There is no icon picker: the icon for a department is derived from its slug
 * by the shared department-icon map, so every department gets a consistent
 * Lucide glyph and the admin cannot accidentally introduce an emoji.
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

  /** The shared create / edit form. */
  const departmentForm = (idPrefix: string) => (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            id={`${idPrefix}-name`}
            required
            label="Name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="e.g. Civil Engineering"
          />
        </div>

        <Input
          id={`${idPrefix}-code`}
          label="Code"
          value={form.code}
          onChange={(event) => setForm({ ...form, code: event.target.value })}
          placeholder="e.g. CIVIL"
        />
      </div>

      <Textarea
        id={`${idPrefix}-desc`}
        label="Description"
        rows={2}
        value={form.description}
        onChange={(event) =>
          setForm({ ...form, description: event.target.value })
        }
        placeholder="One line about what this department covers"
      />

      <div className="flex gap-2">
        <Button type="submit" loading={pending}>
          {editing ? "Save changes" : "Create department"}
        </Button>
        <Button type="button" variant="ghost" onClick={reset}>
          <X aria-hidden="true" />
          Cancel
        </Button>
      </div>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Departments
          </h1>
          <p className="tabular mt-1 text-sm text-muted">
            {departments.length} departments · seeded departments cannot be
            deleted.
          </p>
        </div>
        <Button
          type="button"
          className="w-full sm:w-auto"
          onClick={() => {
            setEditing(null);
            setCreating(true);
            setForm(BLANK);
            setError("");
          }}
        >
          <Plus aria-hidden="true" />
          New Department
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

      {/* Create form */}
      {creating ? (
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-ink">New department</h2>
          {departmentForm("dept-create")}
        </Card>
      ) : null}

      {/* Department list */}
      <ul className="space-y-3">
        {departments.map((department) => {
          const { icon: Icon, tint, color } = getDepartmentIcon(
            department.slug,
            department.name,
          );

          return (
            <li key={department.id}>
              <Card className="p-4">
                {editing === department.id ? (
                  departmentForm(`dept-${department.id}`)
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl",
                        tint,
                        color,
                      )}
                    >
                      <Icon className="size-[22px]" strokeWidth={1.75} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-ink">{department.name}</p>
                        {department.code ? (
                          <span className="rounded-md bg-bg-inset px-2 py-0.5 text-[11px] font-semibold text-muted">
                            {department.code}
                          </span>
                        ) : null}
                        {department.is_seeded ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-bg-inset px-2 py-0.5 text-[11px] font-medium text-muted">
                            <Lock aria-hidden="true" className="size-3" strokeWidth={2} />
                            Seeded
                          </span>
                        ) : null}
                      </div>
                      <p className="tabular mt-0.5 text-xs text-muted">
                        {department.subjectCount} subjects ·{" "}
                        {department.noteCount} notes
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => startEdit(department)}
                      >
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={department.is_seeded}
                        title={
                          department.is_seeded
                            ? "Seeded departments cannot be deleted"
                            : "Delete department"
                        }
                        aria-label={`Delete ${department.name}`}
                        onClick={() => setConfirmDelete(department)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>

      {/* Delete confirmation */}
      <Dialog
        open={confirmDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <DialogContent
          title="Delete this department?"
          description={
            confirmDelete
              ? `“${confirmDelete.name}”, its ${confirmDelete.subjectCount} subjects and its ${confirmDelete.noteCount} notes will be removed. This cannot be undone.`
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
              Delete department
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
