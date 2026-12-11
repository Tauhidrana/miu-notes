-- =====================================================================
-- MIU Notes — seed data
-- The 12 diploma departments + the Non-Departmental common-subject category.
-- Idempotent: safe to re-run.
-- =====================================================================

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
