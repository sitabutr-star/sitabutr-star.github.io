-- Migration 007: Wave 2B - Work Attendance (Face/RFID) & Task Assignment
-- Protected with RLS + REVOKE ALL (accessed via service_role Edge Functions)

CREATE TABLE IF NOT EXISTS public.work_attendance_logs (
  id TEXT PRIMARY KEY,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  log_time TEXT NOT NULL DEFAULT '',
  person_id TEXT NOT NULL DEFAULT '',
  person_name TEXT NOT NULL DEFAULT '',
  person_type TEXT NOT NULL DEFAULT 'staff',
  room_or_dept TEXT NOT NULL DEFAULT '',
  direction TEXT NOT NULL DEFAULT 'IN',
  method TEXT NOT NULL DEFAULT 'face',
  status TEXT NOT NULL DEFAULT 'ปกติ',
  photo_url TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_work_att_date ON public.work_attendance_logs (log_date DESC);
CREATE INDEX IF NOT EXISTS idx_work_att_person ON public.work_attendance_logs (person_id);

CREATE TABLE IF NOT EXISTS public.face_vectors (
  person_id TEXT PRIMARY KEY,
  person_name TEXT NOT NULL DEFAULT '',
  person_type TEXT NOT NULL DEFAULT 'student',
  room_or_dept TEXT NOT NULL DEFAULT '',
  descriptor_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  photo_url TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.work_schedule_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  guidance TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'ปกติ',
  due_date TEXT NOT NULL DEFAULT '',
  assigned_to_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_submissions (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL DEFAULT '',
  teacher_id TEXT NOT NULL DEFAULT '',
  teacher_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ส่งงานแล้ว',
  note TEXT NOT NULL DEFAULT '',
  file_url TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL DEFAULT '',
  review_note TEXT NOT NULL DEFAULT '',
  reviewed_by TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_task_sub_task ON public.task_submissions (task_id);
CREATE INDEX IF NOT EXISTS idx_task_sub_teacher ON public.task_submissions (teacher_id);

ALTER TABLE public.work_attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.face_vectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_schedule_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.work_attendance_logs FROM anon, authenticated;
REVOKE ALL ON TABLE public.face_vectors FROM anon, authenticated;
REVOKE ALL ON TABLE public.work_schedule_settings FROM anon, authenticated;
REVOKE ALL ON TABLE public.tasks FROM anon, authenticated;
REVOKE ALL ON TABLE public.task_submissions FROM anon, authenticated;
