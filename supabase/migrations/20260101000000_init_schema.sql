-- =====================================================================
-- MIU Notes — core schema
-- Departments -> Semesters -> Subjects -> Notes, plus admin profiles.
-- =====================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";
create extension if not exists "unaccent";

-- ---------------------------------------------------------------------
-- profiles: one row per auth user, carries the is_admin flag.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is
  'Mirrors auth.users. is_admin grants full write access through RLS.';

-- ---------------------------------------------------------------------
-- departments: 12 seeded departments + the Non-Departmental category.
-- ---------------------------------------------------------------------
create table if not exists public.departments (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  code        text,
  icon        text,
  description text,
  is_seeded   boolean not null default false,
  sort_order  integer not null default 100,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on column public.departments.is_seeded is
  'Seeded departments cannot be deleted from the admin panel.';

-- ---------------------------------------------------------------------
-- subjects: a subject belongs to a department and a semester (1..8).
-- ---------------------------------------------------------------------
create table if not exists public.subjects (
  id            uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments (id) on delete cascade,
  name          text not null,
  code          text,
  semester      integer not null check (semester between 1 and 8),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (department_id, name, semester)
);

create index if not exists subjects_department_id_idx
  on public.subjects (department_id);
create index if not exists subjects_semester_idx
  on public.subjects (semester);
create index if not exists subjects_name_trgm_idx
  on public.subjects using gin (name gin_trgm_ops);

-- ---------------------------------------------------------------------
-- notes: the actual uploaded files with counters and publishing state.
-- ---------------------------------------------------------------------
create table if not exists public.notes (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  description    text,
  subject_id     uuid not null references public.subjects (id) on delete cascade,
  file_path      text not null,
  file_name      text not null,
  file_size      bigint,
  mime_type      text,
  download_count integer not null default 0,
  view_count     integer not null default 0,
  tags           text[] default '{}',
  is_published   boolean not null default false,
  created_by     uuid references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists notes_subject_id_idx on public.notes (subject_id);
create index if not exists notes_published_idx
  on public.notes (is_published, created_at desc);
create index if not exists notes_download_count_idx
  on public.notes (download_count desc);
create index if not exists notes_title_trgm_idx
  on public.notes using gin (title gin_trgm_ops);
create index if not exists notes_tags_gin_idx
  on public.notes using gin (tags);
-- Full-text search over the note title + description.
create index if not exists notes_search_idx
  on public.notes using gin (
    to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(description, ''))
  );

-- ---------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_departments_updated_at on public.departments;
create trigger trg_departments_updated_at
  before update on public.departments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_subjects_updated_at on public.subjects;
create trigger trg_subjects_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
