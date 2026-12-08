-- 016: Remove 33 numeric-only staff records not present in any tab of the master Google Sheet
BEGIN;

DELETE FROM public.portal_sessions
WHERE user_id IN ('00077','00078','00079','00083','00129','002','010120','00012','00021','00024','00028','00032','00037','00038','00039','00052','00054','00055','00122','00128','00132','00133','00134','00135','00136','00137','00138','00002','00033','00085','00086','00087','00088');

DELETE FROM public.portal_user_role_overrides
WHERE user_id IN ('00077','00078','00079','00083','00129','002','010120','00012','00021','00024','00028','00032','00037','00038','00039','00052','00054','00055','00122','00128','00132','00133','00134','00135','00136','00137','00138','00002','00033','00085','00086','00087','00088');

WITH deleted AS (
  DELETE FROM public.teachers
  WHERE teacher_id IN ('00077','00078','00079','00083','00129','002','010120','00012','00021','00024','00028','00032','00037','00038','00039','00052','00054','00055','00122','00128','00132','00133','00134','00135','00136','00137','00138','00002','00033','00085','00086','00087','00088')
  RETURNING teacher_id
)
SELECT count(*) AS deleted_count FROM deleted;

DO $$
DECLARE rem_cnt int;
BEGIN
  SELECT count(*) INTO rem_cnt FROM public.teachers;
  IF rem_cnt <> 283 THEN
    RAISE EXCEPTION 'Expected 283 teachers after deleting 33, got %', rem_cnt;
  END IF;
END $$;

COMMIT;
