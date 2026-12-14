-- Central Master Data Hub: school_settings & classrooms
CREATE TABLE IF NOT EXISTS public.school_settings (
  key text PRIMARY KEY,
  academic_year text DEFAULT '2569',
  current_term text DEFAULT '1',
  term1_start text DEFAULT '2026-05-16',
  term1_end text DEFAULT '2026-10-10',
  term2_start text DEFAULT '2026-11-01',
  term2_end text DEFAULT '2027-03-31',
  school_name text DEFAULT 'โรงเรียนสีตบุตรบำรุง',
  director_name text DEFAULT '',
  director_title text DEFAULT 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง',
  deputy_academic_name text DEFAULT '',
  head_academic_name text DEFAULT '',
  holidays_json jsonb DEFAULT '[]'::jsonb,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.classrooms (
  room text PRIMARY KEY,
  grade_level text DEFAULT '',
  academic_year text DEFAULT '2569',
  homeroom_teacher_1_id text DEFAULT '',
  homeroom_teacher_1_name text DEFAULT '',
  homeroom_teacher_2_id text DEFAULT '',
  homeroom_teacher_2_name text DEFAULT '',
  curriculum_id text DEFAULT '',
  building_room text DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classrooms ENABLE ROW LEVEL SECURITY;

INSERT INTO public.school_settings (key, academic_year, current_term)
VALUES ('MAIN', '2569', '1')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.classrooms (room, grade_level, homeroom_teacher_1_name)
SELECT DISTINCT
  s.room,
  regexp_replace(s.room, '/.*$', ''),
  COALESCE(sh.teacher_name, '')
FROM public.students s
LEFT JOIN public.schedule_homerooms sh ON sh.room = s.room
WHERE COALESCE(TRIM(s.room), '') <> ''
ON CONFLICT (room) DO NOTHING;
