-- 015: Replace seed test account SB020 with real staff 00118 (นายนฤเบศร์ แก้วกันจร) while keeping System Admin rights
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.teachers WHERE teacher_id = 'SB020' AND source = 'seed') THEN
    RAISE EXCEPTION 'Seed account SB020 not found';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.teachers WHERE teacher_id = '00118') THEN
    RAISE EXCEPTION 'Real staff 00118 not found';
  END IF;
END $$;

DELETE FROM public.teachers
WHERE teacher_id = 'SB020' AND source = 'seed' AND first_name = 'ทดสอบ';

UPDATE public.teachers
SET teacher_id = 'SB020',
    extra_json = COALESCE(extra_json, '{}'::jsonb) || jsonb_build_object('legacy_id', '00118', 'staffId', 'SB020'),
    updated_at = now()
WHERE teacher_id = '00118';

UPDATE public.exams SET teacher_id = 'SB020' WHERE teacher_id = '00118';
UPDATE public.question_bank SET teacher_id = 'SB020' WHERE teacher_id = '00118';
UPDATE public.subjects SET teacher_id = 'SB020' WHERE teacher_id = '00118';
UPDATE public.task_submissions SET teacher_id = 'SB020' WHERE teacher_id = '00118';
UPDATE public.tasks SET created_by = 'SB020' WHERE created_by = '00118';
UPDATE public.hr_staff_documents SET staff_id = 'SB020' WHERE staff_id = '00118';
UPDATE public.leave_requests SET staff_id = 'SB020' WHERE staff_id = '00118';
UPDATE public.nurse_personnel_health SET staff_id = 'SB020' WHERE staff_id = '00118';
UPDATE public.duty_logs SET staff_id = 'SB020' WHERE staff_id = '00118';
UPDATE public.exam_sessions SET user_id = 'SB020' WHERE user_id = '00118';

DELETE FROM public.portal_user_role_overrides WHERE user_id = '00118';

INSERT INTO public.portal_user_role_overrides (user_id, is_system_admin, extra_apps, denied_apps)
VALUES ('SB020', true, '["exam:admin"]'::jsonb, '[]'::jsonb)
ON CONFLICT (user_id) DO UPDATE
SET is_system_admin = true,
    updated_at = now();

DELETE FROM public.portal_sessions WHERE user_id IN ('00118', 'SB020');

COMMIT;
