-- Migration 006: Wave 2A - Public Relations (pr), Leave Requests (leave), HR (hr)
-- Protected with RLS + REVOKE ALL (accessed via service_role Edge Functions)

CREATE TABLE IF NOT EXISTS public.pr_announcements (
  id TEXT PRIMARY KEY,
  news_code TEXT UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  target_type TEXT NOT NULL DEFAULT 'all',
  target_value TEXT NOT NULL DEFAULT '',
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'active',
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  attachments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  author TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pr_status ON public.pr_announcements (status);

CREATE TABLE IF NOT EXISTS public.leave_requests (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL DEFAULT '',
  staff_name TEXT NOT NULL DEFAULT '',
  position TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  leave_type TEXT NOT NULL DEFAULT '',
  start_date DATE,
  end_date DATE,
  total_days NUMERIC DEFAULT 1,
  reason TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'รออนุมัติ',
  approver TEXT NOT NULL DEFAULT '',
  approval_note TEXT NOT NULL DEFAULT '',
  signature_url TEXT NOT NULL DEFAULT '',
  attachment_url TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_leave_staff ON public.leave_requests (staff_id);
CREATE INDEX IF NOT EXISTS idx_leave_status ON public.leave_requests (status);

CREATE TABLE IF NOT EXISTS public.leave_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.leave_settings (key, value) VALUES
  ('ADMIN_PASSWORD', 'cake1729')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.hr_job_applications (
  id TEXT PRIMARY KEY,
  applicant_name TEXT NOT NULL DEFAULT '',
  position_applied TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'รอพิจารณา',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.hr_staff_documents (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL DEFAULT '',
  doc_type TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL DEFAULT '',
  file_url TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hr_docs_staff ON public.hr_staff_documents (staff_id);

ALTER TABLE public.pr_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_staff_documents ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.pr_announcements FROM anon, authenticated;
REVOKE ALL ON TABLE public.leave_requests FROM anon, authenticated;
REVOKE ALL ON TABLE public.leave_settings FROM anon, authenticated;
REVOKE ALL ON TABLE public.hr_job_applications FROM anon, authenticated;
REVOKE ALL ON TABLE public.hr_staff_documents FROM anon, authenticated;
