-- Migration 003: Attendance, Room Subjects, Grades, PP5 Evaluations & Student Comments
-- All tables protected with RLS + REVOKE ALL (accessed via service_role Edge Functions)

CREATE TABLE IF NOT EXISTS public.room_subjects (
  id BIGSERIAL PRIMARY KEY,
  room TEXT NOT NULL,
  subject_code TEXT NOT NULL DEFAULT '',
  subject_name TEXT NOT NULL,
  teacher_name TEXT NOT NULL DEFAULT '',
  periods_per_week INTEGER NOT NULL DEFAULT 1,
  category TEXT NOT NULL DEFAULT 'พื้นฐาน',
  academic_year TEXT NOT NULL DEFAULT '2569',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_room_subjects_room_code_name
  ON public.room_subjects (room, subject_code, subject_name);
CREATE INDEX IF NOT EXISTS idx_room_subjects_room ON public.room_subjects (room);

CREATE TABLE IF NOT EXISTS public.attendance_records (
  id BIGSERIAL PRIMARY KEY,
  record_date DATE NOT NULL,
  record_time TEXT NOT NULL DEFAULT '',
  mode TEXT NOT NULL DEFAULT 'homeroom',
  subject TEXT NOT NULL DEFAULT 'โฮมรูม',
  teacher TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_no INTEGER NOT NULL DEFAULT 0,
  student_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'มา',
  note TEXT NOT NULL DEFAULT '',
  period TEXT NOT NULL DEFAULT '',
  lesson_topic TEXT NOT NULL DEFAULT '',
  academic_year TEXT NOT NULL DEFAULT '2569',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_attendance_room_date ON public.attendance_records (room, record_date);
CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON public.attendance_records (student_id, record_date);

CREATE TABLE IF NOT EXISTS public.student_grades (
  id BIGSERIAL PRIMARY KEY,
  academic_year TEXT NOT NULL,
  room TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  grade_level TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'พื้นฐาน',
  student_id TEXT NOT NULL,
  scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_score NUMERIC,
  grade_result TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_student_grades_key
  ON public.student_grades (academic_year, room, subject_code, category, student_id);

CREATE TABLE IF NOT EXISTS public.pp5_evaluations (
  id BIGSERIAL PRIMARY KEY,
  room TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  term TEXT NOT NULL,
  eval_type TEXT NOT NULL DEFAULT 'all',
  student_id TEXT NOT NULL,
  eval_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pp5_eval_key
  ON public.pp5_evaluations (room, subject_code, term, eval_type, student_id);

CREATE TABLE IF NOT EXISTS public.student_comments (
  id BIGSERIAL PRIMARY KEY,
  room TEXT NOT NULL,
  term TEXT NOT NULL,
  student_id TEXT NOT NULL,
  teacher_comment JSONB NOT NULL DEFAULT '{}'::jsonb,
  parent_comment JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_student_comments_key
  ON public.student_comments (room, term, student_id);

CREATE TABLE IF NOT EXISTS public.attendance_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS & Least Privilege
ALTER TABLE public.room_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pp5_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.room_subjects FROM anon, authenticated;
REVOKE ALL ON TABLE public.attendance_records FROM anon, authenticated;
REVOKE ALL ON TABLE public.student_grades FROM anon, authenticated;
REVOKE ALL ON TABLE public.pp5_evaluations FROM anon, authenticated;
REVOKE ALL ON TABLE public.student_comments FROM anon, authenticated;
REVOKE ALL ON TABLE public.attendance_settings FROM anon, authenticated;
