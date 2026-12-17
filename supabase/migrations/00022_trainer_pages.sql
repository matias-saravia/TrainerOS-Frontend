-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Each trainer's own public page, built from blocks
-- traineros.com.ar/<slug> shows it; /<slug>/login is the student access.
-- ═══════════════════════════════════════════════════════════════════════

-- ─── 1. Slugs that would hide an app route ────────────────────────────
-- The page lives at the root of the site, so a slug may not be a route or a
-- folder of public/. Keep in step with RESERVED_SLUGS in src/lib/constants.ts.
CREATE OR REPLACE FUNCTION private.reserved_slugs()
RETURNS TEXT[] LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT ARRAY[
    'admin', 'alumno', 'api', 'app', 'assets', 'auth', 'ayuda', 'blog', 'brand',
    'contacto', 'demo', 'login', 'manual', 'og', 'precios', 'privacidad',
    'registro', 'restablecer-contrasena', 'soporte', 'static', 't', 'terminos',
    'traineros', 'vista-alumno'
  ]::TEXT[];
$$;

-- Same as before, skipping reserved names.
CREATE OR REPLACE FUNCTION private.generate_trainer_slug(p_nombre TEXT, p_apellido TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  base TEXT;
  candidate TEXT;
BEGIN
  base := lower(translate(
    coalesce(p_nombre, '') || ' ' || coalesce(p_apellido, ''),
    'ÁÉÍÓÚÜÑáéíóúüñ',
    'AEIOUUNaeiouun'
  ));
  base := trim(BOTH '-' FROM regexp_replace(base, '[^a-z0-9]+', '-', 'g'));
  IF length(base) < 3 THEN
    base := 'entrenador';
  END IF;

  candidate := base;
  WHILE candidate = ANY (private.reserved_slugs())
     OR EXISTS (SELECT 1 FROM public.profiles WHERE slug = candidate) LOOP
    candidate := base || '-' || substr(md5(gen_random_uuid()::text), 1, 5);
  END LOOP;

  RETURN candidate;
END;
$$;

REVOKE ALL ON FUNCTION private.generate_trainer_slug(TEXT, TEXT) FROM PUBLIC;

-- A trainer who already got a reserved name gets a new one (it never happens
-- with real names, but the constraint below must hold before it is added).
UPDATE public.profiles
SET slug = private.generate_trainer_slug(nombre, apellido)
WHERE slug = ANY (private.reserved_slugs());

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_slug_not_reserved;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_slug_not_reserved
  CHECK (slug IS NULL OR NOT (slug = ANY (private.reserved_slugs())));

-- ─── 2. The page ──────────────────────────────────────────────────────
-- draft: what the editor saves as the trainer types.
-- published: the copy visitors see. NULL = not published.
-- Both are { "theme": ..., "accent": ..., "blocks": [...] }. The app checks
-- each block when it reads them, so the database only bounds shape and size.
CREATE TABLE IF NOT EXISTS public.trainer_pages (
  trainer_id   UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  draft        JSONB NOT NULL DEFAULT '{}'::jsonb,
  published    JSONB,
  published_at TIMESTAMPTZ,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT trainer_pages_draft_shape
    CHECK (jsonb_typeof(draft) = 'object' AND octet_length(draft::text) <= 200000),
  CONSTRAINT trainer_pages_published_shape
    CHECK (published IS NULL OR (jsonb_typeof(published) = 'object' AND octet_length(published::text) <= 200000))
);

-- updated_at on every save; published_at whenever the published copy changes.
CREATE OR REPLACE FUNCTION private.touch_trainer_page()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at := now();
  IF TG_OP = 'INSERT' OR NEW.published IS DISTINCT FROM OLD.published THEN
    NEW.published_at := CASE WHEN NEW.published IS NULL THEN NULL ELSE now() END;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_trainer_page ON public.trainer_pages;
CREATE TRIGGER touch_trainer_page
  BEFORE INSERT OR UPDATE ON public.trainer_pages
  FOR EACH ROW EXECUTE FUNCTION private.touch_trainer_page();

ALTER TABLE public.trainer_pages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.trainer_pages FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trainer_pages TO authenticated;
GRANT ALL ON public.trainer_pages TO service_role;

DROP POLICY IF EXISTS trainer_pages_select_own ON public.trainer_pages;
DROP POLICY IF EXISTS trainer_pages_insert_own ON public.trainer_pages;
DROP POLICY IF EXISTS trainer_pages_update_own ON public.trainer_pages;
DROP POLICY IF EXISTS trainer_pages_delete_own ON public.trainer_pages;

CREATE POLICY trainer_pages_select_own ON public.trainer_pages
  FOR SELECT TO authenticated
  USING (trainer_id = (SELECT auth.uid()));

CREATE POLICY trainer_pages_insert_own ON public.trainer_pages
  FOR INSERT TO authenticated
  WITH CHECK (trainer_id = (SELECT auth.uid()) AND (SELECT private.is_trainer()));

CREATE POLICY trainer_pages_update_own ON public.trainer_pages
  FOR UPDATE TO authenticated
  USING (trainer_id = (SELECT auth.uid()))
  WITH CHECK (trainer_id = (SELECT auth.uid()));

CREATE POLICY trainer_pages_delete_own ON public.trainer_pages
  FOR DELETE TO authenticated
  USING (trainer_id = (SELECT auth.uid()));

-- ─── 3. What a visitor reads ──────────────────────────────────────────
-- Name, photo and the published copy. Never the draft, email or phone.
-- page is NULL while the trainer has not published.
CREATE OR REPLACE FUNCTION public.get_trainer_page(p_slug TEXT)
RETURNS TABLE (nombre TEXT, apellido TEXT, avatar_url TEXT, page JSONB)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.nombre, p.apellido, p.avatar_url, tp.published
  FROM public.profiles p
  LEFT JOIN public.trainer_pages tp ON tp.trainer_id = p.id
  WHERE p.slug = lower(p_slug) AND p.role = 'trainer';
$$;

REVOKE ALL ON FUNCTION public.get_trainer_page(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_trainer_page(TEXT) TO anon, authenticated;

-- ─── 4. Photos ────────────────────────────────────────────────────────
-- Public bucket: anyone can see a photo by its URL. Each trainer writes only
-- inside a folder named after their user id: landing/<uid>/<file>.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('landing', 'landing', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- How many photos the calling trainer keeps. A ceiling, so the bucket cannot
-- be used as free storage.
CREATE OR REPLACE FUNCTION private.landing_file_count()
RETURNS INT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT count(*)::INT FROM storage.objects
  WHERE bucket_id = 'landing' AND name LIKE (SELECT auth.uid())::TEXT || '/%';
$$;

REVOKE ALL ON FUNCTION private.landing_file_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.landing_file_count() TO authenticated;

DROP POLICY IF EXISTS landing_select_own ON storage.objects;
DROP POLICY IF EXISTS landing_insert_own ON storage.objects;
DROP POLICY IF EXISTS landing_update_own ON storage.objects;
DROP POLICY IF EXISTS landing_delete_own ON storage.objects;

-- Listing is only for the owner (the editor cleans up unused photos).
CREATE POLICY landing_select_own ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'landing' AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT);

CREATE POLICY landing_insert_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'landing'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
    AND (SELECT private.is_trainer())
    AND (SELECT private.landing_file_count()) < 150
  );

CREATE POLICY landing_update_own ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'landing' AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT)
  WITH CHECK (bucket_id = 'landing' AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT);

CREATE POLICY landing_delete_own ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'landing' AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT);
