import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  Building2,
  Download,
  Eye,
  FileText,
  HardDrive,
  Plus,
} from "lucide-react";
import { createClientServer } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";
import { Badge, Card, EmptyState } from "@/components/ui";
import { formatBytes, formatCount, formatDate } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Dashboard",
};

/**
 * The admin panel is session-scoped: it reads the signed-in user cookie,
 * so it is rendered on demand rather than prerendered.
 */
export const instant = false;

type DashboardStats = {
  total_notes: number;
  published_notes: number;
  sum_downloads: number;
  sum_views: number;
  total_subjects: number;
  total_departments: number;
  total_storage_bytes: number;
};

/**
 * Admin dashboard: headline counters, notes per department and recent uploads.
 */
export default async function AdminDashboardPage() {
  const admin = await isAdmin();
  if (!admin) {
    return (
      <EmptyState title="Not authorised" message="Please sign in as an administrator." />
    );
  }

  const supabase = await createClientServer();

  const [{ data: statsRaw }, { data: perDepartment }, { data: recent }] =
    await Promise.all([
      supabase.rpc("admin_dashboard_stats"),
      supabase.rpc("admin_notes_per_department"),
      supabase
        .from("notes")
        .select(
          "id, title, file_name, is_published, download_count, view_count, created_at, subject:subjects!notes_subject_id_fkey ( name, semester, department:departments!subjects_department_id_fkey ( name ) )",
        )
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  const stats = (statsRaw ?? {}) as unknown as DashboardStats;

  const metrics = [
    {
      label: "Total notes",
      value: formatCount(stats.total_notes ?? 0),
      detail: `${formatCount(stats.published_notes ?? 0)} published`,
      icon: FileText,
      accent: "bg-brand-blue-soft text-brand-blue",
    },
    {
      label: "Total downloads",
      value: formatCount(stats.sum_downloads ?? 0),
      detail: `${formatCount(stats.sum_views ?? 0)} views`,
      icon: Download,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Subjects",
      value: formatCount(stats.total_subjects ?? 0),
      detail: "across all semesters",
      icon: BookOpen,
      accent: "bg-amber-50 text-amber-600",
    },
    {
      label: "Departments",
      value: formatCount(stats.total_departments ?? 0),
      detail: "including non-departmental",
      icon: Building2,
      accent: "bg-violet-50 text-violet-600",
    },
    {
      label: "Storage used",
      value: formatBytes(stats.total_storage_bytes ?? 0),
      detail: "of uploaded files",
      icon: HardDrive,
      accent: "bg-sky-50 text-sky-600",
    },
  ];

  const departmentRows = (perDepartment ?? []) as {
    department_id: string;
    department_name: string;
    note_count: number;
    total_downloads: number;
  }[];

  const maxNotes = Math.max(1, ...departmentRows.map((row) => row.note_count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-black">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            An overview of everything published on MIU Notes.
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

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="p-4">
              <span
                className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${metric.accent}`}
              >
                <Icon aria-hidden="true" className="h-4.5 w-4.5" />
              </span>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                {metric.label}
              </p>
              <p className="mt-0.5 text-xl font-bold text-brand-black">
                {metric.value}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{metric.detail}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Notes per department */}
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-brand-black">
            Notes per department
          </h2>
          {departmentRows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No departments yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {departmentRows.map((row) => (
                <li key={row.department_id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-brand-black">
                      {row.department_name}
                    </span>
                    <span className="shrink-0 text-xs text-muted">
                      {row.note_count} notes ·{" "}
                      {formatCount(row.total_downloads)} downloads
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-brand-blue transition-all"
                      style={{
                        width: `${Math.max(2, (row.note_count / maxNotes) * 100)}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Recent uploads */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold text-brand-black">Recent uploads</h2>
            <Link
              href="/admin/notes"
              className="text-xs font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark"
            >
              View all
            </Link>
          </div>

          {!recent || recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No notes uploaded yet.
            </p>
          ) : (
            <ul className="divide-y divide-border-soft">
              {recent.map((note) => {
                const subject = Array.isArray(note.subject)
                  ? note.subject[0]
                  : note.subject;
                const department = subject?.department
                  ? Array.isArray(subject.department)
                    ? subject.department[0]
                    : subject.department
                  : null;

                return (
                  <li key={note.id} className="py-3">
                    <Link
                      href={`/admin/notes/${note.id}`}
                      className="group flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-brand-black group-hover:text-brand-blue">
                          {note.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {department?.name ?? "—"}
                          {subject ? ` · Sem ${subject.semester}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {note.is_published ? (
                          <Badge tone="green">Live</Badge>
                        ) : (
                          <Badge tone="amber">Draft</Badge>
                        )}
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                          {formatCount(note.view_count)}
                        </span>
                      </div>
                    </Link>
                    <p className="mt-1 text-[11px] text-muted">
                      {formatDate(note.created_at)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
