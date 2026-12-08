-- Migration 009: Wave 3B - Supervision, Documents, Admission
-- Protected with RLS + REVOKE ALL (accessed via service_role Edge Functions)

CREATE TABLE IF NOT EXISTS public.supervision_supervisors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  position TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.supervision_plans (
  id TEXT PRIMARY KEY,
  teacher_name TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '',
  plan_title TEXT NOT NULL DEFAULT '',
  file_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'รอตรวจ',
  review_note TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.supervision_events (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL DEFAULT '',
  teacher_name TEXT NOT NULL DEFAULT '',
  supervisor_name TEXT NOT NULL DEFAULT '',
  event_date TEXT NOT NULL DEFAULT '',
  event_time TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'รอนิเทศ',
  evaluation_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.document_pp1_summaries (
  student_id TEXT PRIMARY KEY,
  summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.document_transfer_curriculums (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '',
  subjects_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admission_applications (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  grade_applied TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'รอตรวจสอบ',
  academic_year TEXT NOT NULL DEFAULT '2569',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admission_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.admission_settings (key, value) VALUES
  ('ADMIN_PASSWORD', 'cake1729')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.supervision_supervisors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supervision_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supervision_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_pp1_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_transfer_curriculums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.supervision_supervisors FROM anon, authenticated;
REVOKE ALL ON TABLE public.supervision_plans FROM anon, authenticated;
REVOKE ALL ON TABLE public.supervision_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.document_pp1_summaries FROM anon, authenticated;
REVOKE ALL ON TABLE public.document_transfer_curriculums FROM anon, authenticated;
REVOKE ALL ON TABLE public.admission_applications FROM anon, authenticated;
REVOKE ALL ON TABLE public.admission_settings FROM anon, authenticated;
