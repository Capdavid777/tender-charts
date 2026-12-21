CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN EXISTS (
    SELECT 1
    FROM auth.sessions s
    WHERE s.id = NULLIF(auth.jwt() ->> 'session_id', '')::uuid
      AND s.user_id = auth.uid()
      AND s.created_at >= COALESCE((
        SELECT max(a.updated_at)
        FROM public.app_settings a
        WHERE a.setting_key = CASE r.app_role
          WHEN 'admin' THEN 'shared_password'
          WHEN 'viewer' THEN 'staff_password'
        END
      ), '-infinity'::timestamptz)
  ) THEN r.app_role END
  FROM (SELECT auth.jwt() -> 'app_metadata' ->> 'app_role' AS app_role) r
  WHERE r.app_role IN ('admin', 'viewer');
$$;

COMMENT ON FUNCTION public.current_app_role() IS
  'Role of the calling session, or NULL when the session predates the last change of that role''s shared password.';

REVOKE ALL ON FUNCTION public.current_app_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_app_role() TO authenticated, service_role;

DO $$
DECLARE
  p record;
  admin_expr text := '((SELECT public.current_app_role()) = ''admin'')';
  staff_expr text := '((SELECT public.current_app_role()) IN (''admin'', ''viewer''))';
  expr text;
  stmt text;
BEGIN
  FOR p IN
    SELECT tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (qual LIKE '%app_role%' OR with_check LIKE '%app_role%')
  LOOP
    IF coalesce(p.qual, p.with_check) LIKE '%viewer%' THEN
      expr := staff_expr;
    ELSE
      expr := admin_expr;
    END IF;
    stmt := format('ALTER POLICY %I ON public.%I', p.policyname, p.tablename);
    IF p.qual IS NOT NULL THEN
      stmt := stmt || ' USING ' || expr;
    END IF;
    IF p.with_check IS NOT NULL THEN
      stmt := stmt || ' WITH CHECK ' || expr;
    END IF;
    EXECUTE stmt;
  END LOOP;
END $$;