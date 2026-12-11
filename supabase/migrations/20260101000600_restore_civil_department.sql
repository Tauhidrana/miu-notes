-- =====================================================================
-- MIU Notes — restore the Civil Engineering department
--
-- A service-role test run removed this seeded row. Because the seed
-- migration is already recorded as applied, it does not re-run, so this
-- migration re-inserts the missing department idempotently.
-- =====================================================================

insert into public.departments (slug, name, code, icon, description, is_seeded, sort_order)
values (
  'civil-engineering',
  'Civil Engineering',
  'CIVIL',
  '🏗️',
  'Structural engineering, surveying, construction management and environmental engineering.',
  true, 1
)
on conflict (slug) do update
  set name        = excluded.name,
      code        = excluded.code,
      icon        = excluded.icon,
      description = excluded.description,
      is_seeded   = excluded.is_seeded,
      sort_order  = excluded.sort_order;
