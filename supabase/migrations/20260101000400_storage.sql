-- =====================================================================
-- MIU Notes — Storage
-- Public bucket "notes" holds the uploaded note files.
-- Only admins may upload or delete objects; anyone may read them.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'notes',
  'notes',
  true,
  52428800, -- 50 MB
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/png',
    'image/jpeg'
  ]
)
on conflict (id) do update
  set public              = excluded.public,
      file_size_limit     = excluded.file_size_limit,
      allowed_mime_types  = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------
-- Storage RLS policies.
-- Path convention: notes/<note-uuid>/<file-name>
-- ---------------------------------------------------------------------
drop policy if exists "notes_bucket_public_read" on storage.objects;
create policy "notes_bucket_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'notes');

drop policy if exists "notes_bucket_admin_insert" on storage.objects;
create policy "notes_bucket_admin_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'notes'
    and public.is_admin()
  );

drop policy if exists "notes_bucket_admin_update" on storage.objects;
create policy "notes_bucket_admin_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'notes'
    and public.is_admin()
  )
  with check (
    bucket_id = 'notes'
    and public.is_admin()
  );

drop policy if exists "notes_bucket_admin_delete" on storage.objects;
create policy "notes_bucket_admin_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'notes'
    and public.is_admin()
  );
