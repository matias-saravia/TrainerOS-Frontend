-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Per-trainer customization of preloaded (global) exercises
-- A trainer can edit any global exercise (e.g. add a YouTube video link or
-- adjust technique) without modifying the shared catalog for other trainers.
-- On first edit of a global exercise, a trainer-owned copy is created with
-- base_exercise_id pointing to the global row, and that trainer's routines,
-- sessions, and student weight entries are migrated to the new copy.
-- RLS hides the global original for that trainer so no duplicates appear.
-- ═══════════════════════════════════════════════════════════════════════

-- ─── 1. Track which global exercise a trainer customized ──────────────
ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS base_exercise_id UUID REFERENCES public.exercises(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_exercises_trainer_base
  ON public.exercises(trainer_id, base_exercise_id)
  WHERE trainer_id IS NOT NULL AND base_exercise_id IS NOT NULL;

-- ─── 2. RLS helpers ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION private.my_overridden_exercise_ids()
RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT base_exercise_id
  FROM public.exercises
  WHERE trainer_id = (SELECT auth.uid())
    AND base_exercise_id IS NOT NULL;
$$;

CREATE OR REPLACE FUNCTION private.is_global_exercise(p_exercise_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.exercises
    WHERE id = p_exercise_id AND trainer_id IS NULL
  );
$$;

REVOKE ALL ON FUNCTION private.my_overridden_exercise_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.my_overridden_exercise_ids() TO authenticated;

REVOKE ALL ON FUNCTION private.is_global_exercise(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_global_exercise(UUID) TO authenticated;

-- ─── 3. Update RLS policies on public.exercises ───────────────────────
DROP POLICY IF EXISTS exercises_select ON public.exercises;
CREATE POLICY exercises_select ON public.exercises
  FOR SELECT TO authenticated
  USING (
    (trainer_id IS NULL AND id NOT IN (SELECT private.my_overridden_exercise_ids()))
    OR trainer_id = (SELECT auth.uid())
    OR trainer_id IN (SELECT private.my_trainer_ids())
  );

DROP POLICY IF EXISTS exercises_trainer_insert ON public.exercises;
CREATE POLICY exercises_trainer_insert ON public.exercises
  FOR INSERT TO authenticated
  WITH CHECK (
    trainer_id = (SELECT auth.uid())
    AND (SELECT private.is_trainer())
    AND (base_exercise_id IS NULL OR private.is_global_exercise(base_exercise_id))
  );

DROP POLICY IF EXISTS exercises_trainer_update ON public.exercises;
CREATE POLICY exercises_trainer_update ON public.exercises
  FOR UPDATE TO authenticated
  USING (trainer_id = (SELECT auth.uid()))
  WITH CHECK (
    trainer_id = (SELECT auth.uid())
    AND (base_exercise_id IS NULL OR private.is_global_exercise(base_exercise_id))
  );

-- ─── 4. RPC: save edits to a trainer's own or preloaded exercise ──────
CREATE OR REPLACE FUNCTION public.save_trainer_exercise(
  p_exercise_id UUID,
  p_nombre TEXT,
  p_grupo_muscular public.muscle_group,
  p_dificultad public.exercise_difficulty,
  p_instrucciones TEXT[],
  p_video_url TEXT DEFAULT NULL
)
RETURNS public.exercises
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_trainer_id UUID := auth.uid();
  v_source public.exercises%ROWTYPE;
  v_saved public.exercises%ROWTYPE;
  v_nombre TEXT := trim(coalesce(p_nombre, ''));
  v_video TEXT := NULLIF(trim(coalesce(p_video_url, '')), '');
BEGIN
  IF v_trainer_id IS NULL OR NOT private.is_trainer() THEN
    RAISE EXCEPTION 'not_a_trainer' USING ERRCODE = '42501';
  END IF;

  IF length(v_nombre) < 3 THEN
    RAISE EXCEPTION 'invalid_name' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_source
  FROM public.exercises
  WHERE id = p_exercise_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'exercise_not_found' USING ERRCODE = '42501';
  END IF;

  IF v_source.trainer_id IS NOT NULL AND v_source.trainer_id <> v_trainer_id THEN
    RAISE EXCEPTION 'exercise_not_available' USING ERRCODE = '42501';
  END IF;

  -- Trainer already owns this exercise: update in place
  IF v_source.trainer_id = v_trainer_id THEN
    UPDATE public.exercises
    SET nombre = v_nombre,
        grupo_muscular = p_grupo_muscular,
        dificultad = p_dificultad,
        instrucciones = coalesce(p_instrucciones, '{}'),
        video_url = v_video
    WHERE id = v_source.id
    RETURNING * INTO v_saved;

    RETURN v_saved;
  END IF;

  -- Global preloaded exercise: create or update this trainer's customized copy
  INSERT INTO public.exercises (
    trainer_id,
    base_exercise_id,
    nombre,
    grupo_muscular,
    grupos_secundarios,
    dificultad,
    instrucciones,
    video_url,
    imagen_url,
    series_default,
    duracion_estimada
  )
  VALUES (
    v_trainer_id,
    v_source.id,
    v_nombre,
    p_grupo_muscular,
    v_source.grupos_secundarios,
    p_dificultad,
    coalesce(p_instrucciones, '{}'),
    v_video,
    v_source.imagen_url,
    v_source.series_default,
    v_source.duracion_estimada
  )
  ON CONFLICT (trainer_id, base_exercise_id)
    WHERE trainer_id IS NOT NULL AND base_exercise_id IS NOT NULL
  DO UPDATE SET
    nombre = EXCLUDED.nombre,
    grupo_muscular = EXCLUDED.grupo_muscular,
    dificultad = EXCLUDED.dificultad,
    instrucciones = EXCLUDED.instrucciones,
    video_url = EXCLUDED.video_url
  RETURNING * INTO v_saved;

  -- Re-point this trainer's routines so they use the customized copy
  UPDATE public.routine_block_exercises rbe
  SET exercise_id = v_saved.id
  FROM public.routine_blocks rb
  JOIN public.routines r ON r.id = rb.routine_id
  WHERE rbe.block_id = rb.id
    AND r.trainer_id = v_trainer_id
    AND rbe.exercise_id = v_source.id;

  -- Re-point this trainer's sessions so students immediately see the video/edits
  UPDATE public.session_exercises se
  SET exercise_id = v_saved.id
  FROM public.workout_sessions ws
  WHERE se.session_id = ws.id
    AND ws.trainer_id = v_trainer_id
    AND se.exercise_id = v_source.id;

  -- Keep weight progression continuous for this trainer's students
  UPDATE public.weight_entries we
  SET exercise_id = v_saved.id
  FROM public.clients c
  WHERE we.client_id = c.id
    AND c.trainer_id = v_trainer_id
    AND we.exercise_id = v_source.id;

  RETURN v_saved;
END;
$$;

REVOKE ALL ON FUNCTION public.save_trainer_exercise(UUID, TEXT, public.muscle_group, public.exercise_difficulty, TEXT[], TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_trainer_exercise(UUID, TEXT, public.muscle_group, public.exercise_difficulty, TEXT[], TEXT) TO authenticated;
