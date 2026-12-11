-- =====================================================================
-- MIU Notes — restore seed data
--
-- Re-asserts the seeded departments and the Computer Science & Technology
-- subjects.
--
-- A service-role test run removed the Computer Science & Technology
-- department. The service role bypasses RLS, so the row-level protection
-- that guards seeded departments did not apply, and the delete cascaded
-- away its 11 subjects.
--
-- Both statements below are idempotent, so this migration can be re-run
-- safely at any time to return the database to its expected baseline of
-- 13 departments and 102 subjects.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Departments (all 13, including Non-Departmental)
-- ---------------------------------------------------------------------
insert into public.departments (slug, name, code, icon, description, is_seeded, sort_order)
values
  (
    'civil-engineering',
    'Civil Engineering',
    'CIVIL',
    '🏗️',
    'Structural engineering, surveying, construction management and environmental engineering.',
    true, 1
  ),
  (
    'computer-science-technology',
    'Computer Science & Technology',
    'CST',
    '💻',
    'Programming, data structures, databases, networking and web technologies.',
    true, 2
  ),
  (
    'electrical-engineering',
    'Electrical Engineering & Technology',
    'EET',
    '⚡',
    'Electrical machines, circuits, power systems and electronics fundamentals.',
    true, 3
  ),
  (
    'mechanical-engineering',
    'Mechanical Engineering & Technology',
    'MECH',
    '⚙️',
    'Thermodynamics, fluid mechanics, machine design and manufacturing.',
    true, 4
  ),
  (
    'electronics-technology',
    'Electronics Technology',
    'ELT',
    '🔌',
    'Analog and digital circuits, communication systems and microcontrollers.',
    true, 5
  ),
  (
    'power-technology',
    'Power Technology',
    'POWER',
    '🔋',
    'Power generation, transmission, distribution, substations and protection.',
    true, 6
  ),
  (
    'architecture-interior-design',
    'Architecture & Interior Design',
    'AID',
    '📐',
    'Architectural drafting, building construction, estimating and interior design.',
    true, 7
  ),
  (
    'automobile-technology',
    'Automobile Technology',
    'AUTO',
    '🚗',
    'Automotive engines, transmission, suspension, braking and diagnostics.',
    true, 8
  ),
  (
    'refrigeration-air-conditioning',
    'Refrigeration & Air Conditioning Technology',
    'RAC',
    '❄️',
    'Refrigeration cycles, HVAC systems, installation and servicing.',
    true, 9
  ),
  (
    'electromedical-technology',
    'Electromedical Technology',
    'EMT',
    '🩺',
    'Biomedical instrumentation, medical electronics and diagnostic equipment.',
    true, 10
  ),
  (
    'instrumentation-process-control',
    'Instrumentation & Process Control',
    'IPC',
    '📊',
    'Industrial instrumentation, PLC, SCADA, process control and calibration.',
    true, 11
  ),
  (
    'tourism-hospitality-management',
    'Tourism & Hospitality Management',
    'THM',
    '🧳',
    'Tourism operations, hotel management, front office and catering.',
    true, 12
  ),
  (
    'non-departmental',
    'Non-Departmental',
    'NON-DEP',
    '📚',
    'Common subjects shared across every department — Bangla, English, Mathematics, Physics, Chemistry and Social Science.',
    true, 13
  )
on conflict (slug) do update
  set name        = excluded.name,
      code        = excluded.code,
      icon        = excluded.icon,
      description = excluded.description,
      is_seeded   = excluded.is_seeded,
      sort_order  = excluded.sort_order;

-- ---------------------------------------------------------------------
-- Computer Science & Technology subjects
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Programming Fundamentals',  'CST-101', 1),
    ('Digital Logic',             'CST-102', 1),
    ('Data Structure & Algorithm','DSA-201', 3),
    ('Database Management System','DBMS-202', 3),
    ('Computer Architecture',    'CA-203',  3),
    ('Operating System',          'OS-301', 5),
    ('Computer Network',          'CN-302', 5),
    ('Web Programming',           'WEB-303', 5),
    ('Software Engineering',      'SE-401', 7),
    ('Artificial Intelligence',   'AI-402', 7),
    ('Networking & Security',    'NS-403', 7)
) as s(name, code, semester)
where d.slug = 'computer-science-technology'
on conflict (department_id, name, semester) do update
  set code = excluded.code;
