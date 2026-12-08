-- Migration 013: Dynamic Menu Registry, System Admin per Staff ID & Sub-Menu RBAC
-- Protected with RLS + REVOKE ALL (accessed via service_role Edge Functions)

CREATE TABLE IF NOT EXISTS public.portal_menu_registry (
  menu_key TEXT PRIMARY KEY,
  parent_app_id TEXT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  icon TEXT NOT NULL DEFAULT 'fa-cube',
  color_class TEXT NOT NULL DEFAULT 'ic-blue',
  route_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_menu_registry_cat ON public.portal_menu_registry (category, sort_order);

ALTER TABLE public.portal_menu_registry ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.portal_menu_registry FROM anon, authenticated;

ALTER TABLE public.portal_user_role_overrides
  ADD COLUMN IF NOT EXISTS is_system_admin BOOLEAN NOT NULL DEFAULT false;

-- Seed all 20 main apps + sub-menu exam:admin
INSERT INTO public.portal_menu_registry (menu_key, parent_app_id, title, category, icon, color_class, route_url, sort_order) VALUES
  ('exam', NULL, 'ระบบสอบ Online', 'academic', 'fa-laptop-code', 'ic-blue', './apps/exam/index.html', 10),
  ('exam:admin', 'exam', 'ควบคุมระบบสอบ (Admin)', 'control', 'fa-user-shield', 'ic-indigo', './apps/exam/index.html?mode=admin', 15),
  ('schedule', NULL, 'ระบบจัดตารางสอน', 'academic', 'fa-calendar-alt', 'ic-indigo', './apps/schedule/index.html', 20),
  ('supervision', NULL, 'ระบบนิเทศการสอน', 'academic', 'fa-chalkboard-teacher', 'ic-emerald', './apps/supervision/index.html', 30),
  ('curriculum', NULL, 'ระบบหลักสูตร', 'academic', 'fa-book-open', 'ic-violet', './apps/curriculum/index.html', 40),
  ('documents', NULL, 'ระบบเอกสารสำคัญ', 'academic', 'fa-file-alt', 'ic-slate', './apps/documents/index.html', 50),
  ('admission', NULL, 'ลงทะเบียนนักเรียนใหม่', 'academic', 'fa-user-plus', 'ic-orange', './apps/admission/index.html', 60),
  ('roster', NULL, 'ใบรายชื่อนักเรียน', 'academic', 'fa-list-ol', 'ic-teal', './apps/roster/index.html', 70),
  ('tasks', NULL, 'ระบบมอบหมายงาน', 'academic', 'fa-tasks', 'ic-blue', './apps/tasks/index.html', 80),
  ('election', NULL, 'เลือกตั้งสภานักเรียน', 'student', 'fa-vote-yea', 'ic-indigo', './apps/election/index.html', 90),
  ('attendance', NULL, 'ระบบเช็คชื่อนักเรียน', 'student', 'fa-user-check', 'ic-emerald', './apps/attendance/index.html', 100),
  ('hr', NULL, 'ข้อมูลบุคลากร', 'budget', 'fa-id-badge', 'ic-slate', './apps/hr/index.html', 110),
  ('leave', NULL, 'ระบบลางาน', 'budget', 'fa-calendar-minus', 'ic-violet', './apps/leave/index.html', 120),
  ('work-attendance', NULL, 'ระบบเข้างาน', 'budget', 'fa-clock', 'ic-teal', './apps/work-attendance/index.html', 130),
  ('duty-log', NULL, 'บันทึกเวรประจำวัน', 'general', 'fa-shield-alt', 'ic-slate', './apps/duty-log/index.html', 140),
  ('pr', NULL, 'ประชาสัมพันธ์', 'general', 'fa-bullhorn', 'ic-blue', './apps/pr/index.html', 150),
  ('id-card', NULL, 'บัตรประจำตัว', 'general', 'fa-id-card', 'ic-indigo', './apps/id-card/index.html', 160),
  ('welfare-shop', NULL, 'ร้านค้าสวัสดิการ', 'welfare', 'fa-store', 'ic-rose', './apps/welfare-shop/index.html', 170),
  ('nurse', NULL, 'ห้องพยาบาล', 'welfare', 'fa-first-aid', 'ic-emerald', './apps/nurse/index.html', 180),
  ('topup', NULL, 'ระบบเติมเงิน', 'welfare', 'fa-credit-card', 'ic-rose', './apps/topup/index.html', 190),
  ('kindergarten', NULL, 'พัฒนาการปฐมวัย', 'kindergarten', 'fa-child', 'ic-orange', './apps/kindergarten/index.html', 200)
ON CONFLICT (menu_key) DO UPDATE SET
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  route_url = EXCLUDED.route_url,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

-- Appoint Staff ID SB020 as initial System Admin
INSERT INTO public.portal_user_role_overrides (user_id, role_group, extra_apps, denied_apps, is_system_admin, updated_at)
VALUES ('SB020', NULL, '["exam:admin"]'::jsonb, '[]'::jsonb, true, now())
ON CONFLICT (user_id) DO UPDATE SET
  is_system_admin = true,
  extra_apps = COALESCE(public.portal_user_role_overrides.extra_apps, '[]'::jsonb) || '["exam:admin"]'::jsonb,
  updated_at = now();
