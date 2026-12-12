"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { createSubject, deleteSubject, updateSubject } from "@/app/admin/actions";
import { Badge, Card } from "@/components/ui/surface";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { SEMESTERS } from "@/lib/constants";
import type { Department, Subject } from "@/lib/types";

/**
 * Subject manager: create, edit and delete subjects.
 *
 * Subjects are grouped by department, with a chip filter for quick
 * navigation. The create and edit forms share one form component so the
 * fields and their validation can never drift apart.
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

  /** The shared create / edit form. */
  const subjectForm = (idPrefix: string) => (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <Select
            id={`${idPrefix}-dept`}
            required
            label="Department"
            value={form.department_id}
            onChange={(event) =>
              setForm({ ...form, department_id: event.target.value })
            }
          >
            <option value="">Select a department…</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="sm:col-span-2">
          <Input
            id={`${idPrefix}-name`}
            required
            label="Subject name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="e.g. Engineering Mathematics"
          />
        </div>

        <Input
          id={`${idPrefix}-code`}
          label="Code (optional)"
          value={form.code}
          onChange={(event) => setForm({ ...form, code: event.target.value })}
          placeholder="e.g. MATH101"
        />

        <Select
          id={`${idPrefix}-sem`}
          label="Semester"
          value={String(form.semester)}
          onChange={(event) =>
            setForm({ ...form, semester: Number(event.target.value) })
          }
        >
          {SEMESTERS.map((semester) => (
            <option key={semester} value={semester}>
              Semester {semester}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex gap-2">
        <Button type="submit" loading={pending}>
          {editing ? "Save changes" : "Create subject"}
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
          <h1 className="text-2xl font-bold tracking-tight text-ink">Subjects</h1>
          <p className="tabular mt-1 text-sm text-muted">
            {subjects.length} subject{subjects.length === 1 ? "" : "s"} across{" "}
            {departments.length} departments.
          </p>
        </div>
        <Button
          type="button"
          className="w-full sm:w-auto"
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
        >
          <Plus aria-hidden="true" />
          New Subject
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
          <h2 className="mb-4 font-semibold text-ink">New subject</h2>
          {subjectForm("subject-create")}
        </Card>
      ) : null}

      {/* Department filter */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => setFilterDepartment("all")}
          aria-pressed={filterDepartment === "all"}
          className={`h-9 shrink-0 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
            filterDepartment === "all"
              ? "bg-ink text-bg-raised"
              : "border border-line bg-bg-raised text-muted hover:border-line-strong hover:text-ink"
          }`}
        >
          All
        </button>
        {departments.map((department) => (
          <button
            key={department.id}
            type="button"
            onClick={() => setFilterDepartment(department.id)}
            aria-pressed={filterDepartment === department.id}
            className={`h-9 shrink-0 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
              filterDepartment === department.id
                ? "bg-ink text-bg-raised"
                : "border border-line bg-bg-raised text-muted hover:border-line-strong hover:text-ink"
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
          action={
            <Button
              type="button"
              onClick={() => {
                setCreating(true);
                setEditing(null);
                setForm({
                  department_id:
                    filterDepartment !== "all" ? filterDepartment : "",
                  name: "",
                  code: "",
                  semester: 1,
                });
              }}
            >
              <Plus aria-hidden="true" />
              New Subject
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line">
            {visibleSubjects.map((subject) => (
              <li key={subject.id} className="p-4">
                {editing === subject.id ? (
                  subjectForm(`subject-${subject.id}`)
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-ink">{subject.name}</p>
                        {subject.code ? (
                          <span className="rounded-md bg-bg-inset px-2 py-0.5 text-[11px] font-semibold text-muted">
                            {subject.code}
                          </span>
                        ) : null}
                        <Badge tone="accent">Sem {subject.semester}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {departmentName.get(subject.department_id) ?? "—"} ·{" "}
                        {noteCounts[subject.id] ?? 0} note
                        {noteCounts[subject.id] === 1 ? "" : "s"}
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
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
                      >
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${subject.name}`}
                        onClick={() => setConfirmDelete(subject)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Delete confirmation */}
      <Dialog
        open={confirmDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <DialogContent
          title="Delete this subject?"
          description={
            confirmDelete
              ? (noteCounts[confirmDelete.id] ?? 0) > 0
                ? `“${confirmDelete.name}” still has notes attached. Move or delete them first — deleting a subject with notes is blocked.`
                : `“${confirmDelete.name}” has no notes, so deleting it is safe. This cannot be undone.`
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
              Delete subject
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
