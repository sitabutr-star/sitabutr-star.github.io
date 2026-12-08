-- 014: migrate staff IDs to new Google Sheet codes (generated; legacy id kept in extra_json.legacy_id)
BEGIN;
CREATE TEMP TABLE staff_id_map(old_id text PRIMARY KEY,new_id text UNIQUE,new_group text) ON COMMIT DROP;
INSERT INTO staff_id_map VALUES
    ('00005','SBS09','ครูและบุคลากรทางการศึกษา'),
    ('00007','SBS01','ครูและบุคลากรทางการศึกษา'),
    ('00010','SBS11','ครูและบุคลากรทางการศึกษา'),
    ('00126','SB002','ครูและบุคลากรทางการศึกษา'),
    ('00009','SB019','ครูและบุคลากรทางการศึกษา'),
    ('00015','SBK06','ครูและบุคลากรทางการศึกษา'),
    ('00019','SBK07','ครูและบุคลากรทางการศึกษา'),
    ('00020','SBK03','ครูและบุคลากรทางการศึกษา'),
    ('00022','SBK02','ครูและบุคลากรทางการศึกษา'),
    ('00023','SBK04','ครูและบุคลากรทางการศึกษา'),
    ('00026','SBK05','ครูและบุคลากรทางการศึกษา'),
    ('00047','SB015','ครูและบุคลากรทางการศึกษา'),
    ('00017','SB026','ครูและบุคลากรทางการศึกษา'),
    ('00042','SB025','ครูและบุคลากรทางการศึกษา'),
    ('00130','SB028','ครูและบุคลากรทางการศึกษา'),
    ('00131','SB027','ครูและบุคลากรทางการศึกษา'),
    ('00018','SB004','ครูและบุคลากรทางการศึกษา'),
    ('00025','SB006','ครูและบุคลากรทางการศึกษา'),
    ('00027','SB005','ครูและบุคลากรทางการศึกษา'),
    ('00034','SBS08','ครูและบุคลากรทางการศึกษา'),
    ('00140','SB008','ครูและบุคลากรทางการศึกษา'),
    ('00029','SB003','ครูและบุคลากรทางการศึกษา'),
    ('00035','SB016','ครูและบุคลากรทางการศึกษา'),
    ('00059','SB018','ครูและบุคลากรทางการศึกษา'),
    ('00061','SB017','ครูและบุคลากรทางการศึกษา'),
    ('00030','SBS10','ครูและบุคลากรทางการศึกษา'),
    ('00049','SBS05','ครูและบุคลากรทางการศึกษา'),
    ('00041','SB011','ครูและบุคลากรทางการศึกษา'),
    ('00123','SB012','ครูและบุคลากรทางการศึกษา'),
    ('00036','SB010','ครูและบุคลากรทางการศึกษา'),
    ('00046','SB009','ครูและบุคลากรทางการศึกษา'),
    ('00127','SB007','ครูและบุคลากรทางการศึกษา'),
    ('00040','SBS07','ครูและบุคลากรทางการศึกษา'),
    ('00050','SB032','ครูและบุคลากรทางการศึกษา'),
    ('00051','SB031','ครูและบุคลากรทางการศึกษา'),
    ('00031','SB021','ครูและบุคลากรทางการศึกษา'),
    ('00044','SBK01','ครูและบุคลากรทางการศึกษา'),
    ('00048','SB022','ครูและบุคลากรทางการศึกษา'),
    ('00053','SB024','ครูและบุคลากรทางการศึกษา'),
    ('00084','SB001','ครูและบุคลากรทางการศึกษา'),
    ('00124','SB013','ครูและบุคลากรทางการศึกษา'),
    ('00056','SB014','ครูและบุคลากรทางการศึกษา'),
    ('00045','SB023','ครูและบุคลากรทางการศึกษา'),
    ('00120','FD002','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00004','FD009','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00006','FD007','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00013','FD008','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00008','FD010','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00014','FD005','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00109','FD004','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00001','FD001','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00119','FD006','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00003','FD003','มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม'),
    ('00072','OCA03','Oriental Culture Academy'),
    ('00073','OCA04','Oriental Culture Academy'),
    ('00082','OCA01','Oriental Culture Academy'),
    ('00110','OCA08','Oriental Culture Academy'),
    ('00111','OCA06','Oriental Culture Academy'),
    ('00113','OCA07','Oriental Culture Academy'),
    ('00115','OCA05','Oriental Culture Academy'),
    ('OCA00011','OCA02','Oriental Culture Academy'),
    ('OCA00069','OCA10','Oriental Culture Academy'),
    ('00016','OCA09','Oriental Culture Academy'),
    ('00011','OCA11','Oriental Culture Academy');
DO $$ BEGIN
  IF (SELECT count(*) FROM staff_id_map m JOIN public.teachers t ON t.teacher_id=m.old_id)<>(SELECT count(*) FROM staff_id_map) THEN RAISE EXCEPTION 'map old ids missing in teachers'; END IF;
  IF EXISTS (SELECT 1 FROM staff_id_map m JOIN public.teachers t ON t.teacher_id=m.new_id WHERE m.new_id NOT IN (SELECT old_id FROM staff_id_map)) THEN RAISE EXCEPTION 'new id collides with existing teacher'; END IF;
  PERFORM set_config('app.n_before', (SELECT count(*) FROM public.teachers)::text, true);
END $$;
UPDATE public.teachers t SET extra_json = COALESCE(t.extra_json,'{}'::jsonb) || jsonb_build_object('legacy_id', t.teacher_id) FROM staff_id_map m WHERE t.teacher_id=m.old_id AND m.old_id<>m.new_id AND NOT (COALESCE(t.extra_json,'{}'::jsonb) ? 'legacy_id');
UPDATE public.teachers t SET teacher_id='TMP_'||m.new_id FROM staff_id_map m WHERE t.teacher_id=m.old_id;
UPDATE public.teachers t SET teacher_id=m.new_id, staff_type=m.new_group, extra_json=COALESCE(t.extra_json,'{}'::jsonb)||jsonb_build_object('staffId',m.new_id,'department',m.new_group) FROM staff_id_map m WHERE t.teacher_id='TMP_'||m.new_id;
UPDATE public.exams x SET teacher_id=m.new_id FROM staff_id_map m WHERE x.teacher_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.question_bank x SET teacher_id=m.new_id FROM staff_id_map m WHERE x.teacher_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.subjects x SET teacher_id=m.new_id FROM staff_id_map m WHERE x.teacher_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.task_submissions x SET teacher_id=m.new_id FROM staff_id_map m WHERE x.teacher_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.tasks x SET created_by=m.new_id FROM staff_id_map m WHERE x.created_by=m.old_id AND m.old_id<>m.new_id;
UPDATE public.hr_staff_documents x SET staff_id=m.new_id FROM staff_id_map m WHERE x.staff_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.leave_requests x SET staff_id=m.new_id FROM staff_id_map m WHERE x.staff_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.nurse_personnel_health x SET staff_id=m.new_id FROM staff_id_map m WHERE x.staff_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.duty_logs x SET staff_id=m.new_id FROM staff_id_map m WHERE x.staff_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.portal_user_role_overrides x SET user_id=m.new_id FROM staff_id_map m WHERE x.user_id=m.old_id AND m.old_id<>m.new_id;
UPDATE public.exam_sessions x SET user_id=m.new_id FROM staff_id_map m WHERE x.user_id=m.old_id AND m.old_id<>m.new_id;
DELETE FROM public.portal_sessions WHERE user_id IN (SELECT old_id FROM staff_id_map);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.teachers)<>current_setting('app.n_before')::int THEN RAISE EXCEPTION 'teacher count changed'; END IF;
  IF EXISTS (SELECT 1 FROM public.teachers WHERE teacher_id LIKE 'TMP\_%') THEN RAISE EXCEPTION 'TMP ids remain'; END IF;
END $$;
COMMIT;
