-- ============================================================================
-- Phase 2: SSOT Curriculum -> Many-to-Many Teachers -> Exam/Grades/PP/Parent
-- Strictly Additive & Zero-Data-Loss (preserves all 106 exams, 699 reports, 107 subjects, 13 curriculums)
-- ============================================================================

-- 1. room_subjects: support semester, credits, hours_per_year, teacher_id, learning_area, co-teaching
ALTER TABLE public.room_subjects
  ADD COLUMN IF NOT EXISTS term text DEFAULT '1',
  ADD COLUMN IF NOT EXISTS credits numeric(4,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS hours_per_year integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS teacher_id text,
  ADD COLUMN IF NOT EXISTS learning_area text,
  ADD COLUMN IF NOT EXISTS is_co_teacher boolean DEFAULT false;

-- Replace legacy unique constraint/index if needed with Many-to-Many key, keeping backward safety
DROP INDEX IF EXISTS idx_room_subjects_unique_key;
DROP INDEX IF EXISTS room_subjects_room_subject_code_subject_name_key;
ALTER TABLE public.room_subjects DROP CONSTRAINT IF EXISTS room_subjects_room_subject_code_subject_name_key;
CREATE UNIQUE INDEX IF NOT EXISTS idx_room_subjects_ssot_m2m
  ON public.room_subjects (
    COALESCE(academic_year, '2569'),
    COALESCE(term, '1'),
    COALESCE(room, ''),
    COALESCE(NULLIF(trim(subject_code), ''), trim(subject_name), ''),
    COALESCE(NULLIF(trim(teacher_id), ''), trim(teacher_name), '')
  );

-- 2. schedule_workloads: add teacher_id, credits, learning_area
ALTER TABLE public.schedule_workloads
  ADD COLUMN IF NOT EXISTS teacher_id text,
  ADD COLUMN IF NOT EXISTS credits numeric(4,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS learning_area text;

-- 3. exams & exam_reports: add subject_code, academic_year, target_rooms, share_mode, created_by_teacher_id
ALTER TABLE public.exams
  ADD COLUMN IF NOT EXISTS subject_code text,
  ADD COLUMN IF NOT EXISTS academic_year text,
  ADD COLUMN IF NOT EXISTS target_rooms text[],
  ADD COLUMN IF NOT EXISTS share_mode text DEFAULT 'MY_ROOMS',
  ADD COLUMN IF NOT EXISTS created_by_teacher_id text;

ALTER TABLE public.exam_reports
  ADD COLUMN IF NOT EXISTS subject_code text,
  ADD COLUMN IF NOT EXISTS academic_year text,
  ADD COLUMN IF NOT EXISTS term text;

-- Safe non-destructive backfill: extract clean subject_code (e.g. 'ค16101(1)' -> 'ค16101') without touching subject_id
UPDATE public.exams
SET subject_code = NULLIF(regexp_replace(trim(subject_id), '\([0-9]+\)$', ''), '')
WHERE subject_code IS NULL AND subject_id IS NOT NULL AND trim(subject_id) <> '';

UPDATE public.exam_reports r
SET subject_code = COALESCE(
  NULLIF(regexp_replace(split_part(trim(r.subject_name), ' - ', 1), '\([0-9]+\)$', ''), ''),
  (SELECT e.subject_code FROM public.exams e WHERE e.exam_id = r.exam_id LIMIT 1)
)
WHERE r.subject_code IS NULL;

CREATE INDEX IF NOT EXISTS idx_exams_subject_code ON public.exams (subject_code);
CREATE INDEX IF NOT EXISTS idx_exam_reports_subject_code ON public.exam_reports (subject_code, room);

-- 4. attendance_records & supervision_plans: link to curriculum subject_code
ALTER TABLE public.attendance_records
  ADD COLUMN IF NOT EXISTS subject_code text;

ALTER TABLE public.supervision_plans
  ADD COLUMN IF NOT EXISTS subject_code text;

-- 5. staff_notifications: strict per-teacher isolation column + index
ALTER TABLE public.staff_notifications
  ADD COLUMN IF NOT EXISTS target_teacher_id text;

UPDATE public.staff_notifications
SET target_teacher_id = user_id
WHERE target_teacher_id IS NULL AND user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_staff_notifications_teacher_created
  ON public.staff_notifications (target_teacher_id, created_at DESC);
