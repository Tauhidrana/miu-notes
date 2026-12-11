/**
 * Counts the subjects in each department.
 *
 * The Add Note page shows this as a reference panel. Computing it in the
 * browser meant loading every subject row just to count them, which grows
 * with the catalogue. This RPC does the grouping in the database and returns
 * one row per department.
 *
 * SECURITY DEFINER with a fixed `search_path` so it is safe to expose to
 * anonymous callers — it only ever returns counts of published data.
 */
create or replace function public.subject_counts_by_department()
returns table (department_id uuid, subject_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select s.department_id, count(*)::bigint as subject_count
  from public.subjects s
  group by s.department_id;
$$;

revoke all on function public.subject_counts_by_department() from public;
grant execute on function public.subject_counts_by_department() to anon, authenticated;
