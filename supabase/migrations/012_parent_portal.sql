-- Migration 012: Parent Portal PWA Tables linked to Central Students & Wallet

CREATE TABLE IF NOT EXISTS public.parent_sessions (
  token_hash text PRIMARY KEY,
  student_id text NOT NULL,
  device_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_parent_sessions_stu ON public.parent_sessions (student_id);

CREATE TABLE IF NOT EXISTS public.parent_active_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL,
  device_id text NOT NULL,
  device_name text,
  platform text,
  last_active_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, device_id)
);

CREATE TABLE IF NOT EXISTS public.parent_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no text UNIQUE NOT NULL,
  student_id text NOT NULL,
  title text NOT NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  due_date text,
  status text NOT NULL DEFAULT 'pending',
  slip_note text,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_parent_invoices_stu ON public.parent_invoices (student_id);

CREATE TABLE IF NOT EXISTS public.parent_doc_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_no text UNIQUE NOT NULL,
  student_id text NOT NULL,
  doc_type text NOT NULL,
  purpose text,
  copies integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_parent_doc_stu ON public.parent_doc_requests (student_id);

CREATE TABLE IF NOT EXISTS public.parent_resignations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_no text UNIQUE NOT NULL,
  student_id text NOT NULL,
  request_type text NOT NULL DEFAULT 'resign',
  reason text,
  target_school text,
  parent_name text,
  parent_phone text,
  status text NOT NULL DEFAULT 'submitted',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_parent_resign_stu ON public.parent_resignations (student_id);

CREATE TABLE IF NOT EXISTS public.parent_sdq_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL,
  term_year text NOT NULL DEFAULT '2569',
  evaluator_type text NOT NULL DEFAULT 'parent',
  scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_score integer NOT NULL DEFAULT 0,
  summary text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_parent_sdq_stu ON public.parent_sdq_records (student_id);

-- Lock down all Parent Portal tables with RLS + REVOKE ALL
ALTER TABLE public.parent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_active_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_doc_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_resignations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_sdq_records ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.parent_sessions FROM anon, authenticated;
REVOKE ALL ON TABLE public.parent_active_devices FROM anon, authenticated;
REVOKE ALL ON TABLE public.parent_invoices FROM anon, authenticated;
REVOKE ALL ON TABLE public.parent_doc_requests FROM anon, authenticated;
REVOKE ALL ON TABLE public.parent_resignations FROM anon, authenticated;
REVOKE ALL ON TABLE public.parent_sdq_records FROM anon, authenticated;
