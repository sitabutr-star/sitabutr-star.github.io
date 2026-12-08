-- Migration 008: Wave 3A - Election, Curriculum, Schedule
-- Protected with RLS + REVOKE ALL (accessed via service_role Edge Functions)

CREATE TABLE IF NOT EXISTS public.election_candidates (
  id TEXT PRIMARY KEY,
  candidate_no INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL DEFAULT '',
  party_name TEXT NOT NULL DEFAULT '',
  slogan TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  policies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.election_votes (
  id TEXT PRIMARY KEY,
  student_id TEXT UNIQUE NOT NULL,
  student_name TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '',
  candidate_id TEXT NOT NULL DEFAULT '',
  vote_type TEXT NOT NULL DEFAULT 'candidate',
  round_id TEXT NOT NULL DEFAULT '1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.election_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.election_settings (key, value) VALUES
  ('ADMIN_PIN', '1729'),
  ('CURRENT_ROUND', '1')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.curriculums (
  id TEXT PRIMARY KEY,
  grade_level TEXT NOT NULL DEFAULT '',
  program_name TEXT NOT NULL DEFAULT '',
  academic_year TEXT NOT NULL DEFAULT '2569',
  status TEXT NOT NULL DEFAULT 'Active',
  details_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_curriculums (
  student_id TEXT PRIMARY KEY,
  curriculum_id TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.schedule_periods (
  id TEXT PRIMARY KEY,
  period_no INTEGER NOT NULL DEFAULT 1,
  start_time TEXT NOT NULL DEFAULT '',
  end_time TEXT NOT NULL DEFAULT '',
  activity TEXT NOT NULL DEFAULT '',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.schedule_results (
  id TEXT PRIMARY KEY,
  room TEXT NOT NULL DEFAULT '',
  result_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.schedule_homerooms (
  room TEXT PRIMARY KEY,
  teacher_name TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.election_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.election_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.election_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_curriculums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_homerooms ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.election_candidates FROM anon, authenticated;
REVOKE ALL ON TABLE public.election_votes FROM anon, authenticated;
REVOKE ALL ON TABLE public.election_settings FROM anon, authenticated;
REVOKE ALL ON TABLE public.curriculums FROM anon, authenticated;
REVOKE ALL ON TABLE public.student_curriculums FROM anon, authenticated;
REVOKE ALL ON TABLE public.schedule_periods FROM anon, authenticated;
REVOKE ALL ON TABLE public.schedule_results FROM anon, authenticated;
REVOKE ALL ON TABLE public.schedule_homerooms FROM anon, authenticated;
