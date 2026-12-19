-- SEO public et prérendu : src/data/seoPages.json.
-- Aucune écriture de contenu. Seule la lecture est restreinte.
-- Le rôle technique et les règles d'écriture existantes restent inchangés.
DO $seo$
BEGIN
  SET LOCAL lock_timeout = '4s';
  ALTER TABLE public.seo_overrides ENABLE ROW LEVEL SECURITY;
  DROP POLICY IF EXISTS "Anyone can read seo overrides" ON public.seo_overrides;
  DROP POLICY IF EXISTS "Admins can read seo overrides" ON public.seo_overrides;
  CREATE POLICY "Admins can read seo overrides" ON public.seo_overrides FOR SELECT TO authenticated USING (private.has_role((SELECT auth.uid()), 'admin'::public.app_role));
  REVOKE SELECT ON TABLE public.seo_overrides FROM PUBLIC, anon;
  IF has_any_column_privilege('anon','public.seo_overrides','SELECT') OR NOT has_table_privilege('authenticated','public.seo_overrides','SELECT') THEN
    RAISE EXCEPTION 'Unexpected grants on seo_overrides';
  END IF;
END
$seo$;
