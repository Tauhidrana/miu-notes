-- =====================================================================
-- MIU Notes — admin-managed subjects
--
-- Two changes:
--
-- 1. Purge every seeded subject and note. Subjects are now created only by
--    admins through the admin panel, so the database must not carry the
--    starter subject set. Departments (12 + Non-Departmental) stay: they
--    are fixed reference data.
--
-- 2. Make subject identity case-insensitive inside a department + semester.
--    The admin types a subject name by hand; "Physics" and "physics" must
--    resolve to the same subject row rather than creating a duplicate.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Remove the starter subjects (and their notes, by cascade).
--
-- Storage objects for the removed notes are not removed here: the bucket
-- holds only files that were uploaded through the admin panel, and the
-- seeded notes never had real files attached.
-- ---------------------------------------------------------------------
delete from public.subjects;

-- ---------------------------------------------------------------------
-- 2. Case-insensitive subject identity.
--
-- A unique index on lower(name) per department + semester enforces the
-- rule at the database level, so two admins racing to create the same
-- subject cannot produce duplicates. The plain unique constraint on
-- (department_id, name, semester) is replaced by this expression index.
-- ---------------------------------------------------------------------
alter table public.subjects drop constraint if exists subjects_department_id_name_semester_key;

create unique index if not exists subjects_unique_department_name_semester_idx
  on public.subjects (department_id, lower(btrim(name)), semester);

-- Keep the lookup index in step with the new uniqueness rule.
drop index if exists public.subjects_department_id_name_semester_key;
