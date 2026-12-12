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
import { Badge, Card } from "@/components/ui/surface";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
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
      Icon: FileText,
      accent: "bg-accent-soft text-accent",
    },
    {
      label: "Downloads",
      value: formatCount(stats.sum_downloads ?? 0),
      detail: `${formatCount(stats.sum_views ?? 0)} views`,
      Icon: Download,
      accent: "bg-success-soft text-success",
    },
    {
      label: "Subjects",
      value: formatCount(stats.total_subjects ?? 0),
      detail: "across all semesters",
      Icon: BookOpen,
      accent: "bg-warning-soft text-warning",
    },
    {
      label: "Departments",
      value: formatCount(stats.total_departments ?? 0),
      detail: "including non-departmental",
      Icon: Building2,
      accent: "bg-info-soft text-info",
    },
    {
      label: "Storage used",
      value: formatBytes(stats.total_storage_bytes ?? 0),
      detail: "of uploaded files",
      Icon: HardDrive,
      accent: "bg-accent-soft text-accent",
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
          <h1 className="text-2xl font-bold tracking-tight text-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            An overview of everything published on MIU Notes.
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/notes/new">
            <Plus aria-hidden="true" />
            Add Note
          </Link>
        </Button>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {metrics.map((metric) => {
          const Icon = metric.Icon;

          return (
            <Card key={metric.label} className="p-4">
              <span
                className={`mb-3 flex size-9 items-center justify-center rounded-lg ${metric.accent}`}
              >
                <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                {metric.label}
              </p>
              <p className="tabular mt-0.5 text-xl font-bold text-ink">
                {metric.value}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{metric.detail}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Notes per department */}
        <Card className="min-w-0 p-5">
          <h2 className="mb-4 font-semibold text-ink">Notes per department</h2>
          {departmentRows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No departments yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {departmentRows.map((row) => (
                <li key={row.department_id} className="min-w-0">
                  <div className="mb-1.5 flex min-w-0 items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium text-ink">
                      {row.department_name}
                    </span>
                    <span className="tabular shrink-0 text-xs text-muted">
                      {row.note_count} notes · {formatCount(row.total_downloads)} dl
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-bg-inset">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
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
            <h2 className="font-semibold text-ink">Recent uploads</h2>
            <Link
              href="/admin/notes"
              className="text-xs font-semibold text-accent transition-colors hover:text-accent-hover"
            >
              View all
            </Link>
          </div>

          {!recent || recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No notes uploaded yet.
            </p>
          ) : (
            <ul className="divide-y divide-line">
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
                        <p className="truncate text-sm font-medium text-ink transition-colors group-hover:text-accent">
                          {note.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {department?.name ?? "—"}
                          {subject ? ` · Sem ${subject.semester}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {note.is_published ? (
                          <Badge tone="success">Live</Badge>
                        ) : (
                          <Badge tone="warning">Draft</Badge>
                        )}
                        <span className="tabular inline-flex items-center gap-1 text-xs text-muted">
                          <Eye aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                          {formatCount(note.view_count)}
                        </span>
                      </div>
                    </Link>
                    <p className="tabular mt-1 text-[11px] text-muted">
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
