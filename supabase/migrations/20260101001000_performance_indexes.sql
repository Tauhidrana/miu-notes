-- =====================================================================
-- MIU Notes — performance indexes and storage tuning
--
-- The admin panel and the public pages filter and sort notes and subjects
-- on the same handful of columns. These indexes turn the table scans that
-- showed up in the slow query log into index scans.
-- =====================================================================

-- ---------------------------------------------------------------------
-- notes
--
-- The admin notes listing filters by department (through the subject),
-- semester, publishing state and subject, then sorts by creation time.
-- The public listing filters by publishing state and sorts by creation
-- time, which `notes_published_idx` already covers.
-- ---------------------------------------------------------------------
create index if not exists notes_subject_published_created_idx
  on public.notes (subject_id, is_published, created_at desc);

-- Supports the "notes for a subject, newest first" listing used by the
-- subject page and by the admin subject filter.
create index if not exists notes_subject_created_idx
  on public.notes (subject_id, created_at desc);

-- Supports the admin listing when it is filtered by publishing state alone.
create index if not exists notes_published_created_idx
  on public.notes (is_published, created_at desc);

-- ---------------------------------------------------------------------
-- subjects
--
-- The subject lookup that the admin form performs on every keystroke
-- filters on department + semester and matches the name case-insensitively.
-- The trigram index makes that a fast search instead of a scan.
-- ---------------------------------------------------------------------
create index if not exists subjects_department_semester_idx
  on public.subjects (department_id, semester);

-- The case-insensitive uniqueness rule for subjects is already enforced by
-- the expression index created in 20260101000800_admin_managed_subjects.sql:
--
--   subjects_unique_department_name_semester_idx
--     on public.subjects (department_id, lower(btrim(name)), semester)
--
-- It is listed here only as a reminder of the ordering the application
-- relies on — the index is not created again here.

-- Trigram index over the trimmed, lower-cased name, matching how the
-- application compares subject names. The existing index over the raw name
-- does not help a case-insensitive search, so this one is added alongside.
create index if not exists subjects_name_lower_trgm_idx
  on public.subjects using gin (lower(btrim(name)) gin_trgm_ops);

-- ---------------------------------------------------------------------
-- profiles
--
-- The admin gate is checked on every admin request. The primary key
-- already covers `id`, but the login lookup is by email.
-- ---------------------------------------------------------------------
create index if not exists profiles_email_idx
  on public.profiles (email);

-- ---------------------------------------------------------------------
-- Storage
--
-- The bucket accepts the document types the admin panel advertises.
-- The MIME list must match `ALLOWED_MIME_TYPES` in src/lib/constants.ts.
-- ---------------------------------------------------------------------
update storage.buckets
   set allowed_mime_types = array[
         'application/pdf',
         'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
         'application/vnd.ms-powerpoint',
         'application/vnd.openxmlformats-officedocument.presentationml.presentation',
         'application/vnd.ms-excel',
         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'image/png',
         'image/jpeg',
         'image/webp'
       ],
       file_size_limit = 52428800
 where id = 'notes';
