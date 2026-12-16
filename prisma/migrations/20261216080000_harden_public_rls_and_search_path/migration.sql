-- 1. Enable Row-Level Security (deny-all for non-bypass roles) on every table in public
--    (covers all Prisma tables plus _prisma_migrations).
DO $$
DECLARE
  tbl record;
BEGIN
  FOR tbl IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl.tablename);
  END LOOP;
END
$$;

-- 2. Revoke direct public-schema privileges from Supabase Data API / GraphQL roles when present
--    and update default privileges for future tables created by the migration role.
DO $$
DECLARE
  role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', role_name);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', role_name);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', role_name);
      EXECUTE format(
        'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM %I',
        current_user,
        role_name
      );
      EXECUTE format(
        'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I',
        current_user,
        role_name
      );
      EXECUTE format(
        'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I',
        current_user,
        role_name
      );
    END IF;
  END LOOP;
END
$$;

-- 3. Fix function_search_path_mutable on public.normalize_search(text) without rebuilding functional indexes
--    and revoke PUBLIC execute privilege.
REVOKE ALL ON FUNCTION public.normalize_search(text) FROM PUBLIC;
ALTER FUNCTION public.normalize_search(text) SET search_path = pg_catalog;
