-- =====================================================================
-- MIU Notes — Row Level Security
--
-- Public (anon) can SELECT published notes, all subjects and all departments.
-- Only admins can INSERT / UPDATE / DELETE anything.
-- Counters are updated exclusively through SECURITY DEFINER RPCs.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Helper: is the given user an admin?
-- SECURITY DEFINER avoids infinite recursion between policies and profiles.
-- ---------------------------------------------------------------------
create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = check_user_id
      and is_admin = true
  );
$$;

revoke all on function public.is_admin(uuid) from public;
grant execute on function public.is_admin(uuid) to authenticated, anon;

-- ---------------------------------------------------------------------
-- Auto-create a profile row whenever a new auth user signs up.
-- New users are never admins by default; an admin must promote them.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Enable RLS on every table
-- ---------------------------------------------------------------------
alter table public.profiles   enable row level security;
alter table public.departments enable row level security;
alter table public.subjects    enable row level security;
alter table public.notes       enable row level security;

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------
-- departments: world-readable, admin-writable
-- ---------------------------------------------------------------------
drop policy if exists "departments_public_read" on public.departments;
create policy "departments_public_read" on public.departments
  for select to anon, authenticated
  using (true);

drop policy if exists "departments_admin_insert" on public.departments;
create policy "departments_admin_insert" on public.departments
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "departments_admin_update" on public.departments;
create policy "departments_admin_update" on public.departments
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "departments_admin_delete" on public.departments;
create policy "departments_admin_delete" on public.departments
  for delete to authenticated
  using (public.is_admin() and is_seeded = false);

-- ---------------------------------------------------------------------
-- subjects: world-readable, admin-writable
-- ---------------------------------------------------------------------
drop policy if exists "subjects_public_read" on public.subjects;
create policy "subjects_public_read" on public.subjects
  for select to anon, authenticated
  using (true);

drop policy if exists "subjects_admin_insert" on public.subjects;
create policy "subjects_admin_insert" on public.subjects
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "subjects_admin_update" on public.subjects;
create policy "subjects_admin_update" on public.subjects
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "subjects_admin_delete" on public.subjects;
create policy "subjects_admin_delete" on public.subjects
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- notes: anonymous users see ONLY published notes.
-- Admins can see everything.
-- ---------------------------------------------------------------------
drop policy if exists "notes_public_read_published" on public.notes;
create policy "notes_public_read_published" on public.notes
  for select to anon, authenticated
  using (
    is_published = true
    or public.is_admin()
  );

drop policy if exists "notes_admin_insert" on public.notes;
create policy "notes_admin_insert" on public.notes
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "notes_admin_update" on public.notes;
create policy "notes_admin_update" on public.notes
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "notes_admin_delete" on public.notes;
create policy "notes_admin_delete" on public.notes
  for delete to authenticated
  using (public.is_admin());
