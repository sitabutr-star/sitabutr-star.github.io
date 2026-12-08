-- Sitabutr Bamrung Core & Online Exam Schema (PostgreSQL / Supabase)
-- Project: sitabutr-school (gpnbwowqvbwevxcooqte)

-- 1. Shared Core Tables
CREATE TABLE IF NOT EXISTS public.students (
  id BIGSERIAL PRIMARY KEY,
  seq_no INTEGER,
  room TEXT NOT NULL DEFAULT '',
  seat_no TEXT NOT NULL DEFAULT '',
  student_id TEXT NOT NULL UNIQUE,
  prefix TEXT NOT NULL DEFAULT '',
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_students_room ON public.students (room);

CREATE TABLE IF NOT EXISTS public.teachers (
  id BIGSERIAL PRIMARY KEY,
  seq_no INTEGER,
  teacher_id TEXT NOT NULL UNIQUE,
  prefix TEXT NOT NULL DEFAULT '',
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'staff',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admins (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT 'ผู้ดูแลระบบ',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  subject_id TEXT PRIMARY KEY,
  subject_name TEXT NOT NULL,
  rooms TEXT NOT NULL DEFAULT '',
  teacher_id TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subjects_teacher_id ON public.subjects (teacher_id);

-- 2. Online Exam Tables
CREATE TABLE IF NOT EXISTS public.exams (
  exam_id TEXT PRIMARY KEY,
  exam_name TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  teacher_name TEXT NOT NULL DEFAULT '',
  subject_id TEXT NOT NULL DEFAULT '',
  term TEXT NOT NULL DEFAULT '',
  exam_type TEXT NOT NULL DEFAULT '',
  time_limit INTEGER NOT NULL DEFAULT 60,
  rooms TEXT NOT NULL DEFAULT '',
  questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  exam_pin TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_exams_teacher_id ON public.exams (teacher_id);
CREATE INDEX IF NOT EXISTS idx_exams_subject_id ON public.exams (subject_id);

CREATE TABLE IF NOT EXISTS public.question_bank (
  qb_id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  subject_id TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  question_text TEXT NOT NULL DEFAULT '',
  question_type TEXT NOT NULL DEFAULT '',
  question_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_question_bank_teacher_id ON public.question_bank (teacher_id);

CREATE TABLE IF NOT EXISTS public.exam_reports (
  id BIGSERIAL PRIMARY KEY,
  seat_no TEXT NOT NULL DEFAULT '-',
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '' ,
  subject_name TEXT NOT NULL DEFAULT '',
  score NUMERIC(8,2) NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  exam_id TEXT NOT NULL,
  answers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  violations INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT uq_exam_reports_student_exam UNIQUE (exam_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_exam_reports_exam_id ON public.exam_reports (exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_reports_student_id ON public.exam_reports (student_id);
CREATE INDEX IF NOT EXISTS idx_exam_reports_room ON public.exam_reports (room);

CREATE TABLE IF NOT EXISTS public.exam_sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  room TEXT NOT NULL DEFAULT '',
  user_name TEXT NOT NULL DEFAULT '',
  extra_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_role ON public.exam_sessions (user_id, role);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_expires_at ON public.exam_sessions (expires_at);

CREATE TABLE IF NOT EXISTS public.exam_active_timers (
  id BIGSERIAL PRIMARY KEY,
  student_id TEXT NOT NULL,
  exam_id TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  duration_min INTEGER NOT NULL DEFAULT 60,
  violation_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_exam_active_timers_student_exam UNIQUE (student_id, exam_id)
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id BIGSERIAL PRIMARY KEY,
  role TEXT NOT NULL DEFAULT '',
  user_id TEXT NOT NULL DEFAULT '',
  user_name TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs (created_at DESC);

-- 3. Enable Row Level Security & Revoke Direct Public Privileges (Defense in Depth)
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_active_timers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.students,
  public.teachers,
  public.admins,
  public.subjects,
  public.exams,
  public.question_bank,
  public.exam_reports,
  public.exam_sessions,
  public.exam_active_timers,
  public.activity_logs
FROM anon, authenticated;

-- 4. Storage Bucket for Exam Media Assets
INSERT INTO storage.buckets (id, name, public)
VALUES ('exam-assets', 'exam-assets', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public read exam-assets'
  ) THEN
    CREATE POLICY "Public read exam-assets"
      ON storage.objects FOR SELECT
      TO anon, authenticated
      USING (bucket_id = 'exam-assets');
  END IF;
END $$;
