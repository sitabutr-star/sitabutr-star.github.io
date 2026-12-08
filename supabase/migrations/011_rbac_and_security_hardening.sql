-- Migration 011: Unified RBAC (8 Real School Groups), Sessions, Menu Permissions, and Postgres Security Hardening

-- 1. Fix Supabase Security Advisor WARNs on rls_auto_enable
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'rls_auto_enable'
  ) THEN
    REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
    ALTER FUNCTION public.rls_auto_enable() SET search_path = public, pg_temp;
  END IF;
END $$;

-- 2. Portal Sessions (Signed HMAC + DB backing for revocation & expiry)
CREATE TABLE IF NOT EXISTS public.portal_sessions (
  token_hash text PRIMARY KEY,
  user_id text NOT NULL,
  display_name text NOT NULL,
  role_group text NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  allowed_apps jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_portal_sessions_user ON public.portal_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_portal_sessions_exp ON public.portal_sessions (expires_at);

-- 3. Menu Permissions Matrix (20 apps x 7 groups; Admin always has all apps)
CREATE TABLE IF NOT EXISTS public.portal_menu_permissions (
  role_group text NOT NULL,
  app_id text NOT NULL,
  allowed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_group, app_id)
);

-- 4. Per-User Role & App Overrides (for specialized staff e.g. nurse, accountant)
CREATE TABLE IF NOT EXISTS public.portal_user_role_overrides (
  user_id text PRIMARY KEY,
  role_group text,
  extra_apps jsonb NOT NULL DEFAULT '[]'::jsonb,
  denied_apps jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Lock down all RBAC tables with RLS + REVOKE ALL
ALTER TABLE public.portal_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_menu_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_user_role_overrides ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.portal_sessions FROM anon, authenticated;
REVOKE ALL ON TABLE public.portal_menu_permissions FROM anon, authenticated;
REVOKE ALL ON TABLE public.portal_user_role_overrides FROM anon, authenticated;

-- 6. Seed Default Permissions for all 7 non-admin groups across 20 apps
INSERT INTO public.portal_menu_permissions (role_group, app_id, allowed)
SELECT g.role_group, a.app_id,
  CASE
    WHEN g.role_group = 'ผู้บริหาร' THEN true
    WHEN g.role_group = 'ครูและบุคลากรทางการศึกษา' AND a.app_id IN (
      'exam','schedule','supervision','curriculum','documents','admission',
      'roster','tasks','election','attendance','leave','work-attendance',
      'duty-log','pr','kindergarten'
    ) THEN true
    WHEN g.role_group = 'ชมรมนักร้องส่งเสริมศิลปิน' AND a.app_id IN ('work-attendance','leave','pr') THEN true
    WHEN g.role_group = 'Oriental Culture Academy' AND a.app_id IN ('work-attendance','leave','pr') THEN true
    WHEN g.role_group = 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ' AND a.app_id IN ('work-attendance','leave','duty-log','pr') THEN true
    WHEN g.role_group = 'ร้านอาหารโรงเรียน' AND a.app_id IN ('welfare-shop','work-attendance','leave','pr') THEN true
    WHEN g.role_group = 'นักเรียน' AND a.app_id IN ('exam','election','admission','pr') THEN true
    ELSE false
  END AS allowed
FROM (
  VALUES
    ('ผู้บริหาร'),
    ('ครูและบุคลากรทางการศึกษา'),
    ('ชมรมนักร้องส่งเสริมศิลปิน'),
    ('Oriental Culture Academy'),
    ('คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ'),
    ('ร้านอาหารโรงเรียน'),
    ('นักเรียน')
) AS g(role_group)
CROSS JOIN (
  VALUES
    ('exam'),('schedule'),('supervision'),('curriculum'),('documents'),
    ('admission'),('roster'),('tasks'),('election'),('attendance'),
    ('hr'),('leave'),('work-attendance'),('duty-log'),('pr'),
    ('id-card'),('welfare-shop'),('nurse'),('topup'),('kindergarten')
) AS a(app_id)
ON CONFLICT (role_group, app_id) DO NOTHING;
