-- Upgrade public.activity_logs for Central 90-Day Audit Log System
ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS app_slug TEXT NOT NULL DEFAULT '';
ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS module_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS target_id TEXT NOT NULL DEFAULT '';
ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_activity_logs_app_created ON public.activity_logs (app_slug, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON public.activity_logs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action_created ON public.activity_logs (action, created_at DESC);

UPDATE public.activity_logs
SET app_slug = 'portal', module_name = 'ระบบยืนยันตัวตน'
WHERE app_slug = '' AND action IN ('LOGIN', 'LOGOUT', 'RBAC_UPDATE', 'ADMIN_RBAC');

-- Prune any records older than 90 days
DELETE FROM public.activity_logs
WHERE created_at < (now() - INTERVAL '90 days');
