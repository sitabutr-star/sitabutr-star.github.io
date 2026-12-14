-- Backfill historical app_slug and module_name in public.activity_logs
UPDATE public.activity_logs
SET app_slug = 'exam', module_name = 'ระบบสอบ Online'
WHERE (app_slug = '' OR app_slug = 'portal')
  AND (action ILIKE '%ข้อสอบ%' OR action ILIKE '%คะแนน%' OR action ILIKE '%วิชา%' OR action ILIKE '%ทุจริต%' OR action ILIKE '%ผลสอบ%');

UPDATE public.activity_logs
SET app_slug = 'roster', module_name = 'ใบรายชื่อนักเรียน'
WHERE (app_slug = '' OR app_slug = 'portal')
  AND (action IN ('createStudent', 'deleteStudent', 'SYNC_STUDENTS') OR action ILIKE '%นักเรียน%');

UPDATE public.activity_logs
SET app_slug = 'hr', module_name = 'ฝ่ายบุคลากร'
WHERE (app_slug = '' OR app_slug = 'portal')
  AND (action IN ('SYNC_TEACHERS') OR action ILIKE '%ครูผู้สอน%' OR action ILIKE '%บุคลากร%');

UPDATE public.activity_logs
SET app_slug = 'portal', module_name = 'Portal / ระบบยืนยันตัวตน'
WHERE app_slug = '';
