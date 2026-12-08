-- Migration 005: Daily Duty Log System (บันทึกเวรประจำวัน)
-- Protected with RLS + REVOKE ALL (accessed via service_role Edge Function duty-api)

CREATE TABLE IF NOT EXISTS public.duty_logs (
  id TEXT PRIMARY KEY,
  duty_date DATE NOT NULL DEFAULT CURRENT_DATE,
  duty_time TEXT NOT NULL DEFAULT '',
  duty_type TEXT NOT NULL DEFAULT 'เวรประจำวัน',
  staff_id TEXT NOT NULL DEFAULT '',
  staff_name TEXT NOT NULL DEFAULT '',
  position TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ปกติ',
  note TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  lat NUMERIC,
  lng NUMERIC,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_duty_logs_date ON public.duty_logs (duty_date DESC);
CREATE INDEX IF NOT EXISTS idx_duty_logs_staff ON public.duty_logs (staff_id);

CREATE TABLE IF NOT EXISTS public.duty_monthly_signatures (
  month_key TEXT PRIMARY KEY,
  signature_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.duty_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.duty_settings (key, value) VALUES
  ('ADMIN_PIN', '1729')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.duty_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.duty_monthly_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.duty_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.duty_logs FROM anon, authenticated;
REVOKE ALL ON TABLE public.duty_monthly_signatures FROM anon, authenticated;
REVOKE ALL ON TABLE public.duty_settings FROM anon, authenticated;
