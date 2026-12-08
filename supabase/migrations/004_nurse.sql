-- Migration 004: Nurse & Infirmary System (ห้องพยาบาล)
-- Protected with RLS + REVOKE ALL (accessed via service_role Edge Function nurse-api)

CREATE TABLE IF NOT EXISTS public.nurse_medicines (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT 'เม็ด',
  stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.nurse_infirmary_visits (
  id TEXT PRIMARY KEY,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  visit_time TEXT NOT NULL DEFAULT '',
  patient_type TEXT NOT NULL DEFAULT 'นักเรียน',
  student_id TEXT NOT NULL DEFAULT '',
  patient_name TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '',
  symptoms TEXT NOT NULL DEFAULT '',
  treatment TEXT NOT NULL DEFAULT '',
  medicines_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  disposition TEXT NOT NULL DEFAULT '',
  staff_name TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_nurse_visits_date ON public.nurse_infirmary_visits (visit_date DESC);
CREATE INDEX IF NOT EXISTS idx_nurse_visits_student ON public.nurse_infirmary_visits (student_id);

CREATE TABLE IF NOT EXISTS public.nurse_bmi_records (
  id TEXT PRIMARY KEY,
  academic_year TEXT NOT NULL DEFAULT '2569',
  term TEXT NOT NULL DEFAULT '1',
  measure_date DATE NOT NULL DEFAULT CURRENT_DATE,
  student_id TEXT NOT NULL DEFAULT '',
  student_name TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT '',
  age_months INTEGER,
  weight_kg NUMERIC,
  height_cm NUMERIC,
  bmi NUMERIC,
  nutrition_status TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_nurse_bmi_student ON public.nurse_bmi_records (student_id);
CREATE INDEX IF NOT EXISTS idx_nurse_bmi_room ON public.nurse_bmi_records (room);

CREATE TABLE IF NOT EXISTS public.nurse_student_health (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL DEFAULT '',
  student_name TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '',
  record_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_nurse_stu_health_sid ON public.nurse_student_health (student_id);

CREATE TABLE IF NOT EXISTS public.nurse_personnel_health (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL DEFAULT '',
  staff_name TEXT NOT NULL DEFAULT '',
  record_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.nurse_student_advice (
  student_id TEXT PRIMARY KEY,
  advice TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.nurse_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.nurse_medicines (id, name, category, stock, unit, min_stock) VALUES
  ('MED001', 'พาราเซตามอล 500mg', 'ยาลดไข้แก้ปวด', 500, 'เม็ด', 100),
  ('MED002', 'คลอร์เฟนิรามีน 4mg', 'ยาลดน้ำมูกแก้แพ้', 300, 'เม็ด', 50),
  ('MED003', 'ยาธาตุน้ำขาว ตรากระต่ายบิน', 'ยาแก้ปวดท้อง', 20, 'ขวด', 5),
  ('MED004', 'เกลือแร่ ORS', 'ชดเชยน้ำและเกลือแร่', 100, 'ซอง', 30),
  ('MED005', 'เบตาดีนล้างแผล 15ml', 'ยาใส่แผลสด', 15, 'ขวด', 5),
  ('MED006', 'แอลกอฮอล์ 70% 450ml', 'น้ำยาฆ่าเชื้อ', 10, 'ขวด', 3),
  ('MED007', 'พลาสเตอร์ปิดแผล', 'เวชภัณฑ์ทำแผล', 400, 'แผ่น', 100),
  ('MED008', 'ผ้าก๊อซทำแผล 2x2', 'เวชภัณฑ์ทำแผล', 200, 'ซอง', 50)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.nurse_medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_infirmary_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_bmi_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_student_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_personnel_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_student_advice ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.nurse_medicines FROM anon, authenticated;
REVOKE ALL ON TABLE public.nurse_infirmary_visits FROM anon, authenticated;
REVOKE ALL ON TABLE public.nurse_bmi_records FROM anon, authenticated;
REVOKE ALL ON TABLE public.nurse_student_health FROM anon, authenticated;
REVOKE ALL ON TABLE public.nurse_personnel_health FROM anon, authenticated;
REVOKE ALL ON TABLE public.nurse_student_advice FROM anon, authenticated;
REVOKE ALL ON TABLE public.nurse_settings FROM anon, authenticated;
