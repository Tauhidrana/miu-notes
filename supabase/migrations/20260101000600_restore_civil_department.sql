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

-- Re-attach the Civil subjects (the row delete cascaded them away).
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Engineering Drawing',   'CED-101', 1),
    ('Engineering Surveying', 'CED-102', 1),
    ('Civil Engineering Materials', 'CEM-201', 3),
    ('Engineering Geology',   'CEG-202', 3),
    ('Hydraulics',            'HYD-203', 3),
    ('Structural Mechanics',  'SM-301',  5),
    ('Concrete Technology',   'CT-302',  5),
    ('Soil Mechanics',        'SM-303',  5),
    ('Transportation Engineering', 'TE-401', 7),
    ('Environmental Engineering','EE-402', 7),
    ('Estimating & Costing',  'EC-403',  7),
    ('Construction Management','CM-404', 7)
) as s(name, code, semester)
where d.slug = 'civil-engineering'
on conflict (department_id, name, semester) do update
  set code = excluded.code;
