-- Migration 010: Wave 4 - ID Card, Welfare Shop, Topup, Kindergarten
-- Protected with RLS + REVOKE ALL (accessed via service_role Edge Functions)

CREATE TABLE IF NOT EXISTS public.id_card_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  template_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.welfare_shops (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  owner_name TEXT NOT NULL DEFAULT '',
  qr_code TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.welfare_products (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL DEFAULT '',
  sku TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  price NUMERIC NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL DEFAULT '',
  account_type TEXT NOT NULL DEFAULT 'student',
  account_name TEXT NOT NULL DEFAULT '',
  tx_type TEXT NOT NULL DEFAULT 'topup',
  amount NUMERIC NOT NULL DEFAULT 0,
  balance_before NUMERIC NOT NULL DEFAULT 0,
  balance_after NUMERIC NOT NULL DEFAULT 0,
  shop_id TEXT NOT NULL DEFAULT '',
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  operator TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'SUCCESS',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_acc ON public.wallet_transactions (account_id);

CREATE TABLE IF NOT EXISTS public.kindergarten_assessments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL DEFAULT '',
  student_name TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '',
  academic_year TEXT NOT NULL DEFAULT '2569',
  term TEXT NOT NULL DEFAULT '1',
  assessment_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary_text TEXT NOT NULL DEFAULT '',
  assessor TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_kg_assess_stu ON public.kindergarten_assessments (student_id);

ALTER TABLE public.id_card_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.welfare_shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.welfare_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kindergarten_assessments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.id_card_templates FROM anon, authenticated;
REVOKE ALL ON TABLE public.welfare_shops FROM anon, authenticated;
REVOKE ALL ON TABLE public.welfare_products FROM anon, authenticated;
REVOKE ALL ON TABLE public.wallet_transactions FROM anon, authenticated;
REVOKE ALL ON TABLE public.kindergarten_assessments FROM anon, authenticated;
