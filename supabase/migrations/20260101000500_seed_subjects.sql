-- =====================================================================
-- MIU Notes — starter subjects
--
-- A practical starting set of subjects for every department and for the
-- Non-Departmental category, covering semesters 1-4 where the core
-- shared subjects live. Admins can add or edit any of these freely.
-- Idempotent: safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Non-Departmental (common subjects across every department)
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Bangla',            'BAN',   1),
    ('English',           'ENG',   1),
    ('Mathematics',       'MATH',  1),
    ('Physics',           'PHY',   1),
    ('Chemistry',         'CHEM',  1),
    ('Social Science',    'SOC',   1),
    ('Computer Application', 'CA', 1),
    ('Physical Education','PED',  1),
    ('Bangla (Higher)',   'BAN2',  3),
    ('English (Communicative)', 'ENG2', 3),
    ('Engineering Mathematics', 'EMATH', 3),
    ('Engineering Physics','EPHY', 3),
    ('Engineering Chemistry','ECHEM', 3)
) as s(name, code, semester)
where d.slug = 'non-departmental'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Civil Engineering
-- ---------------------------------------------------------------------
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

-- ---------------------------------------------------------------------
-- Computer Science & Technology
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Programming Fundamentals', 'CST-101', 1),
    ('Digital Logic',             'CST-102', 1),
    ('Data Structure & Algorithm','DSA-201', 3),
    ('Database Management System','DBMS-202', 3),
    ('Computer Architecture',    'CA-203',  3),
    ('Operating System',          'OS-301',  5),
    ('Computer Network',          'CN-302',  5),
    ('Web Programming',           'WEB-303', 5),
    ('Software Engineering',      'SE-401',  7),
    ('Artificial Intelligence',   'AI-402',  7),
    ('Networking & Security',    'NS-403',  7)
) as s(name, code, semester)
where d.slug = 'computer-science-technology'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Electrical Engineering & Technology
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Electrical Circuit Theory', 'EET-101', 1),
    ('Electrical Machine',        'EM-201',  3),
    ('Electrical Wiring & Installation','EWI-202', 3),
    ('Power System',               'PS-301',  5),
    ('Electrical Measurements',   'EM-302',  5),
    ('Switchgear & Protection',   'SP-401',  7),
    ('Renewable Energy',           'RE-402',  7)
) as s(name, code, semester)
where d.slug = 'electrical-engineering'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Mechanical Engineering & Technology
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Engineering Drawing',        'MECH-101', 1),
    ('Engineering Thermodynamics', 'ET-201',   3),
    ('Fluid Mechanics',            'FM-202',   3),
    ('Engineering Materials',      'EM-203',   3),
    ('Machine Design',             'MD-301',   5),
    ('Manufacturing Process',     'MP-302',   5),
    ('Heat & Mass Transfer',       'HMT-401',  7),
    ('Automobile Engineering',     'AE-402',   7)
) as s(name, code, semester)
where d.slug = 'mechanical-engineering'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Electronics Technology
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Basic Electronics',        'ELT-101', 1),
    ('Analog Electronics',       'AE-201',  3),
    ('Digital Electronics',      'DE-202',  3),
    ('Communication System',     'CS-301',  5),
    ('Microcontroller & Embedded System', 'MES-302', 5),
    ('Industrial Electronics',  'IE-401',  7)
) as s(name, code, semester)
where d.slug = 'electronics-technology'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Power Technology
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Electrical Engineering Fundamental','PT-101', 1),
    ('Power Plant Engineering',  'PPE-201',  3),
    ('Power Transmission & Distribution','PTD-301', 5),
    ('Substation & Distribution', 'SD-302',  5),
    ('High Voltage Engineering', 'HVE-401',  7),
    ('Energy Conservation & Management','ECM-402', 7)
) as s(name, code, semester)
where d.slug = 'power-technology'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Architecture & Interior Design
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Architectural Drawing',   'AID-101', 1),
    ('Building Construction',   'BC-201',   3),
    ('Building Materials',      'BM-202',   3),
    ('Estimating & Costing',    'EC-301',   5),
    ('Interior Design',         'ID-302',   5),
    ('Landscape Architecture',  'LA-401',   7),
    ('Urban Planning',          'UP-402',   7)
) as s(name, code, semester)
where d.slug = 'architecture-interior-design'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Automobile Technology
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Automobile Drawing',          'AUTO-101', 1),
    ('Automobile Engine',           'AE-201',   3),
    ('Automobile Electrical System','AES-202',   3),
    ('Transmission System',         'TS-301',   5),
    ('Suspension & Braking System', 'SBS-302',   5),
    ('Automobile Diagnostics',     'AD-401',   7)
) as s(name, code, semester)
where d.slug = 'automobile-technology'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Refrigeration & Air Conditioning
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Thermal Engineering',     'RAC-101', 1),
    ('Refrigeration Cycle',     'RC-201',   3),
    ('Psychrometrics',          'PSY-202',  3),
    ('Air Conditioning System', 'ACS-301',  5),
    ('Refrigeration Equipment', 'RE-302',   5),
    ('Installation & Servicing','IS-401',   7)
) as s(name, code, semester)
where d.slug = 'refrigeration-air-conditioning'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Electromedical Technology
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Basic Electronics',        'EMT-101', 1),
    ('Human Anatomy & Physiology','HAP-201', 3),
    ('Biomedical Instrumentation','BI-202',  3),
    ('Medical Electronics',      'ME-301',   5),
    ('Diagnostic Equipment',    'DE-302',   5),
    ('Biomedical Signal Processing','BSP-401',7)
) as s(name, code, semester)
where d.slug = 'electromedical-technology'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Instrumentation & Process Control
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Industrial Instrumentation','II-101', 1),
    ('Process Control',            'PC-201',  3),
    ('Control System Design',      'CSD-202', 3),
    ('PLC & SCADA',                'PS-301',  5),
    ('Instrumentation & Calibration','IC-302', 5),
    ('Measurement & Data Acquisition','MDA-401', 7)
) as s(name, code, semester)
where d.slug = 'instrumentation-process-control'
on conflict (department_id, name, semester) do update
  set code = excluded.code;

-- ---------------------------------------------------------------------
-- Tourism & Hospitality Management
-- ---------------------------------------------------------------------
insert into public.subjects (department_id, name, code, semester)
select d.id, s.name, s.code, s.semester
from public.departments d
cross join (
  values
    ('Tourism Fundamentals',  'TF-101', 1),
    ('Hotel Management',       'HM-201', 3),
    ('Front Office Management','FOM-202',3),
    ('Food & Beverage Service','FBS-301', 5),
    ('Tour Operations',        'TO-302',  5),
    ('Catering Management',    'CM-401',  7),
    ('E-tourism & Digital Marketing','EDM-402', 7)
) as s(name, code, semester)
where d.slug = 'tourism-hospitality-management'
on conflict (department_id, name, semester) do update
  set code = excluded.code;
