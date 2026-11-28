-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Students sign up from the trainer's link and keep their own data
-- ═══════════════════════════════════════════════════════════════════════

-- ─── 1. Students who joined on their own ─────────────────────────────
-- The trainer sees them marked as new until opening their page.
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS nuevo BOOLEAN NOT NULL DEFAULT false;

-- ─── 2. Joining a trainer by signing in from the link ────────────────
-- A student account that signs in from a trainer's link it is not on yet joins
-- that trainer: the account was proven by its password or the email link, and
-- the trainer's link is public on purpose. Trainer accounts never join. Personal
-- data comes from the student's row with another trainer, when there is one.
CREATE OR REPLACE FUNCTION public.claim_client_access(p_slug TEXT)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_trainer UUID;
  v_client public.clients%ROWTYPE;
  v_new UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT lower(email) INTO v_email
  FROM auth.users
  WHERE id = v_uid AND email_confirmed_at IS NOT NULL;

  SELECT c.* INTO v_client
  FROM public.clients c
  JOIN public.profiles t ON t.id = c.trainer_id
  WHERE t.slug = lower(p_slug) AND lower(c.email) = v_email
  FOR UPDATE OF c;

  IF NOT FOUND THEN
    SELECT t.id INTO v_trainer FROM public.profiles t WHERE t.slug = lower(p_slug) AND t.role = 'trainer';

    IF v_trainer IS NULL OR v_email IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = v_uid AND p.role = 'client'
    ) THEN
      RAISE EXCEPTION 'not_invited' USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO public.clients (
      trainer_id, user_id, email, nombre, apellido, telefono, fecha_nacimiento,
      altura, peso_inicial, grasa_corporal, nuevo
    )
    SELECT
      v_trainer, v_uid, v_email,
      coalesce(nullif(prev.nombre, ''), nullif(p.nombre, ''), split_part(v_email, '@', 1)),
      coalesce(prev.apellido, p.apellido, ''),
      prev.telefono, prev.fecha_nacimiento, prev.altura, prev.peso_inicial, prev.grasa_corporal,
      true
    FROM public.profiles p
    LEFT JOIN LATERAL (
      SELECT * FROM public.clients c
      WHERE c.user_id = v_uid
      ORDER BY c.created_at DESC
      LIMIT 1
    ) prev ON true
    WHERE p.id = v_uid
    RETURNING id INTO v_new;

    RETURN v_new;
  END IF;

  IF v_client.user_id IS NOT NULL AND v_client.user_id <> v_uid THEN
    RAISE EXCEPTION 'already_linked' USING ERRCODE = 'P0001';
  END IF;

  IF v_client.user_id IS NULL THEN
    UPDATE public.clients SET user_id = v_uid WHERE id = v_client.id;
  END IF;

  RETURN v_client.id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_client_access(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_client_access(TEXT) TO authenticated;

-- ─── 3. The student edits their own data ─────────────────────────────
-- Students only read their client rows, so the edit goes through here. It
-- updates the row with every trainer they have, and their profile name.
CREATE OR REPLACE FUNCTION public.update_my_profile(
  p_nombre TEXT,
  p_apellido TEXT,
  p_telefono TEXT,
  p_fecha_nacimiento DATE,
  p_altura NUMERIC,
  p_grasa_corporal NUMERIC
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_nombre TEXT := trim(coalesce(p_nombre, ''));
  v_apellido TEXT := trim(coalesce(p_apellido, ''));
  v_telefono TEXT := nullif(trim(coalesce(p_telefono, '')), '');
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.clients WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'not_a_student' USING ERRCODE = '42501';
  END IF;

  IF v_nombre = '' OR char_length(v_nombre) > 60 OR char_length(v_apellido) > 60 THEN
    RAISE EXCEPTION 'invalid_name' USING ERRCODE = '22023';
  END IF;
  IF char_length(coalesce(v_telefono, '')) > 30 THEN
    RAISE EXCEPTION 'invalid_phone' USING ERRCODE = '22023';
  END IF;
  IF p_fecha_nacimiento IS NOT NULL
    AND (p_fecha_nacimiento < DATE '1920-01-01' OR p_fecha_nacimiento > CURRENT_DATE - INTERVAL '10 years') THEN
    RAISE EXCEPTION 'invalid_birth_date' USING ERRCODE = '22023';
  END IF;
  IF p_altura IS NOT NULL AND (p_altura < 80 OR p_altura > 250) THEN
    RAISE EXCEPTION 'invalid_height' USING ERRCODE = '22023';
  END IF;
  IF p_grasa_corporal IS NOT NULL AND (p_grasa_corporal < 2 OR p_grasa_corporal > 60) THEN
    RAISE EXCEPTION 'invalid_body_fat' USING ERRCODE = '22023';
  END IF;

  UPDATE public.clients
  SET nombre = v_nombre,
      apellido = v_apellido,
      telefono = v_telefono,
      fecha_nacimiento = p_fecha_nacimiento,
      altura = p_altura,
      grasa_corporal = p_grasa_corporal
  WHERE user_id = v_uid;

  UPDATE public.profiles SET nombre = v_nombre, apellido = v_apellido WHERE id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.update_my_profile(TEXT, TEXT, TEXT, DATE, NUMERIC, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_profile(TEXT, TEXT, TEXT, DATE, NUMERIC, NUMERIC) TO authenticated;

-- ─── 4. Body weight log ──────────────────────────────────────────────
-- One weight a day. The student writes it through the functions below; the
-- student and their trainers read it.
CREATE TABLE IF NOT EXISTS public.body_weights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  fecha DATE NOT NULL,
  kg NUMERIC(5, 2) NOT NULL CHECK (kg BETWEEN 20 AND 350),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, fecha)
);

ALTER TABLE public.body_weights ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS body_weights_select ON public.body_weights;
CREATE POLICY body_weights_select ON public.body_weights
  FOR SELECT TO authenticated
  USING (
    private.owns_client(client_id)
    OR client_id IN (SELECT private.my_client_ids())
  );

REVOKE ALL ON public.body_weights FROM anon;
GRANT SELECT ON public.body_weights TO authenticated;

-- Saves today's weight (or another day's), for every trainer the student has.
-- The day comes from the student's phone, so it may run one day ahead of UTC.
CREATE OR REPLACE FUNCTION public.log_body_weight(p_kg NUMERIC, p_fecha DATE)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.clients WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'not_a_student' USING ERRCODE = '42501';
  END IF;
  IF p_kg IS NULL OR p_kg < 20 OR p_kg > 350 THEN
    RAISE EXCEPTION 'invalid_weight' USING ERRCODE = '22023';
  END IF;
  IF p_fecha IS NULL OR p_fecha > CURRENT_DATE + 1 OR p_fecha < CURRENT_DATE - 366 THEN
    RAISE EXCEPTION 'invalid_date' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.body_weights (client_id, fecha, kg)
  SELECT c.id, p_fecha, round(p_kg, 2)
  FROM public.clients c
  WHERE c.user_id = v_uid
  ON CONFLICT (client_id, fecha) DO UPDATE SET kg = EXCLUDED.kg, created_at = NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.log_body_weight(NUMERIC, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_body_weight(NUMERIC, DATE) TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_body_weight(p_fecha DATE)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.body_weights
  WHERE fecha = p_fecha
    AND client_id IN (SELECT c.id FROM public.clients c WHERE c.user_id = (SELECT auth.uid()));
$$;

REVOKE ALL ON FUNCTION public.delete_body_weight(DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_body_weight(DATE) TO authenticated;
