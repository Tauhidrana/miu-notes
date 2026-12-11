-- =====================================================================
-- MIU Notes — SECURITY DEFINER functions
--
-- Public visitors cannot UPDATE the notes table directly (that would let
-- them forge counters or unpublish content). Instead these RPCs perform
-- narrowly-scoped, atomic counter updates and are callable by anon.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Increment the download counter for a published note.
-- ---------------------------------------------------------------------
create or replace function public.increment_download(note_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  update public.notes
     set download_count = download_count + 1
   where id = note_id
     and is_published = true
  returning download_count into new_count;

  return coalesce(new_count, 0);
end;
$$;

revoke all on function public.increment_download(uuid) from public;
grant execute on function public.increment_download(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Increment the view counter for a published note.
-- ---------------------------------------------------------------------
create or replace function public.increment_view(note_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  update public.notes
     set view_count = view_count + 1
   where id = note_id
     and is_published = true
  returning view_count into new_count;

  return coalesce(new_count, 0);
end;
$$;

revoke all on function public.increment_download(uuid) from public;
grant execute on function public.increment_view(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Published note counts per department (drives homepage counters).
-- ---------------------------------------------------------------------
create or replace function public.department_note_counts()
returns table (department_id uuid, note_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    d.id as department_id,
    count(n.id) as note_count
  from public.departments d
  left join public.subjects s on s.department_id = d.id
  left join public.notes n
    on n.subject_id = s.id
   and n.is_published = true
  group by d.id;
$$;

revoke all on function public.department_note_counts() from public;
grant execute on function public.department_note_counts() to anon, authenticated;

-- ---------------------------------------------------------------------
-- Global search across note titles, descriptions, subjects and departments.
--
-- Uses Postgres full-text search (websearch_to_tsquery) as the primary
-- matcher and falls back to trigram similarity for typos / partial words.
-- ---------------------------------------------------------------------
create or replace function public.search_notes(
  search_query text,
  match_limit integer default 40
)
returns table (
  id uuid,
  title text,
  description text,
  subject_id uuid,
  file_path text,
  file_name text,
  file_size bigint,
  mime_type text,
  download_count integer,
  view_count integer,
  tags text[],
  is_published boolean,
  created_at timestamptz,
  updated_at timestamptz,
  subject jsonb,
  department jsonb,
  rank real
)
language sql
stable
security definer
set search_path = public
as $$
  with query as (
    select
      nullif(trim(search_query), '') as raw,
      websearch_to_tsquery('simple', coalesce(search_query, '')) as tsq
  )
  select
    n.id,
    n.title,
    n.description,
    n.subject_id,
    n.file_path,
    n.file_name,
    n.file_size,
    n.mime_type,
    n.download_count,
    n.view_count,
    n.tags,
    n.is_published,
    n.created_at,
    n.updated_at,
    jsonb_build_object('id', s.id, 'name', s.name, 'code', s.code, 'semester', s.semester) as subject,
    jsonb_build_object('id', d.id, 'slug', d.slug, 'name', d.name, 'code', d.code, 'icon', d.icon) as department,
    greatest(
      ts_rank(
        to_tsvector('simple', coalesce(n.title, '') || ' ' || coalesce(n.description, '')),
        q.tsq
      ),
      similarity(n.title, coalesce(q.raw, ''))
    )::real as rank
  from public.notes n
  join public.subjects s on s.id = n.subject_id
  join public.departments d on d.id = s.department_id
  cross join query q
  where n.is_published = true
    and (
      to_tsvector('simple', coalesce(n.title, '') || ' ' || coalesce(n.description, '')) @@ q.tsq
      or s.name ilike '%' || q.raw || '%'
      or d.name ilike '%' || q.raw || '%'
      or coalesce(s.code, '') ilike '%' || q.raw || '%'
      or exists (
        select 1 from unnest(coalesce(n.tags, '{}')) as tag
        where tag ilike '%' || q.raw || '%'
      )
      or similarity(n.title, coalesce(q.raw, '')) > 0.25
    )
  order by rank desc, n.download_count desc, n.created_at desc
  limit greatest(1, least(coalesce(match_limit, 40), 200));
$$;

revoke all on function public.search_notes(text, integer) from public;
grant execute on function public.search_notes(text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Admin dashboard aggregates (admin-only).
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  stats jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin privileges required';
  end if;

  select jsonb_build_object(
    'total_notes',        (select count(*) from public.notes),
    'published_notes',    (select count(*) from public.notes where is_published = true),
    'total_downloads',    (select count(*) from public.notes where is_published = true),
    'sum_downloads',      (select coalesce(sum(download_count), 0) from public.notes),
    'sum_views',          (select coalesce(sum(view_count), 0) from public.notes),
    'total_subjects',     (select count(*) from public.subjects),
    'total_departments',  (select count(*) from public.departments),
    'total_storage_bytes',(select coalesce(sum(file_size), 0) from public.notes)
  ) into stats;

  return stats;
end;
$$;

revoke all on function public.admin_dashboard_stats() from public;
grant execute on function public.admin_dashboard_stats() to authenticated;

-- ---------------------------------------------------------------------
-- Notes per department for the dashboard chart.
-- ---------------------------------------------------------------------
create or replace function public.admin_notes_per_department()
returns table (department_id uuid, department_name text, note_count bigint, total_downloads bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    d.id as department_id,
    d.name as department_name,
    count(n.id) as note_count,
    coalesce(sum(n.download_count), 0) as total_downloads
  from public.departments d
  left join public.subjects s on s.department_id = d.id
  left join public.notes n on n.subject_id = s.id
  group by d.id, d.name
  order by note_count desc, d.name asc;
$$;

revoke all on function public.admin_notes_per_department() from public;
grant execute on function public.admin_notes_per_department() to authenticated;
