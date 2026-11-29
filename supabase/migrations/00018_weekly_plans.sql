-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — A routine is a weekly plan: each weekday holds its own blocks
-- ═══════════════════════════════════════════════════════════════════════

-- por_dias: the routine is split by weekday. Routines made before stay as
-- they are (por_dias = false): one set of blocks for any day.
-- dias_titulos: an optional title per day, keyed "0" (Monday) to "6" (Sunday).
ALTER TABLE public.routines ADD COLUMN IF NOT EXISTS por_dias BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.routines ADD COLUMN IF NOT EXISTS dias_titulos JSONB NOT NULL DEFAULT '{}'::jsonb;

-- The weekday a block belongs to, 0 = Monday. NULL in routines without days.
ALTER TABLE public.routine_blocks ADD COLUMN IF NOT EXISTS dia SMALLINT;
ALTER TABLE public.routine_blocks DROP CONSTRAINT IF EXISTS routine_blocks_dia_range;
ALTER TABLE public.routine_blocks ADD CONSTRAINT routine_blocks_dia_range CHECK (dia IS NULL OR dia BETWEEN 0 AND 6);

-- The day of the plan a session trains. NULL for routines without days.
ALTER TABLE public.workout_sessions ADD COLUMN IF NOT EXISTS dia SMALLINT;
ALTER TABLE public.workout_sessions DROP CONSTRAINT IF EXISTS workout_sessions_dia_range;
ALTER TABLE public.workout_sessions ADD CONSTRAINT workout_sessions_dia_range CHECK (dia IS NULL OR dia BETWEEN 0 AND 6);

-- One open session per routine and day of the plan
DROP INDEX IF EXISTS public.idx_sessions_one_open;
CREATE UNIQUE INDEX IF NOT EXISTS idx_sessions_one_open
  ON public.workout_sessions(client_id, routine_id, coalesce(dia, -1))
  WHERE status = 'in-progress';

-- ─── Saving a routine ────────────────────────────────────────────────
-- Same as before, plus: each block may carry its day ("dia" in the block),
-- p_por_dias marks the routine as split by day and p_dias_titulos keeps the
-- titles. NULL in those keeps what the routine had, so an older caller does
-- not undo a plan.
DROP FUNCTION IF EXISTS public.save_routine(UUID, TEXT, TEXT, JSONB, TEXT);

CREATE OR REPLACE FUNCTION public.save_routine(
  p_routine_id UUID,
  p_nombre TEXT,
  p_descripcion TEXT,
  p_blocks JSONB,
  p_dia TEXT DEFAULT NULL,
  p_por_dias BOOLEAN DEFAULT NULL,
  p_dias_titulos JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_routine_id UUID := p_routine_id;
  v_block JSONB;
  v_exercise JSONB;
  v_block_id UUID;
  v_block_index INT := 0;
  v_exercise_index INT;
  v_titulos JSONB;
BEGIN
  -- Only "0".."6" keys with short, non-empty texts
  IF p_dias_titulos IS NOT NULL THEN
    SELECT coalesce(jsonb_object_agg(key, left(trim(value #>> '{}'), 60)), '{}'::jsonb)
    INTO v_titulos
    FROM jsonb_each(p_dias_titulos)
    WHERE key ~ '^[0-6]$' AND jsonb_typeof(value) = 'string' AND trim(value #>> '{}') <> '';
  END IF;

  IF v_routine_id IS NULL THEN
    INSERT INTO public.routines (trainer_id, nombre, descripcion, dia, por_dias, dias_titulos)
    VALUES (
      (SELECT auth.uid()), p_nombre, p_descripcion, NULLIF(trim(p_dia), ''),
      coalesce(p_por_dias, false), coalesce(v_titulos, '{}'::jsonb)
    )
    RETURNING id INTO v_routine_id;
  ELSE
    UPDATE public.routines
    SET nombre = p_nombre,
        descripcion = p_descripcion,
        dia = CASE WHEN p_dia IS NULL THEN dia ELSE NULLIF(trim(p_dia), '') END,
        por_dias = coalesce(p_por_dias, por_dias),
        dias_titulos = coalesce(v_titulos, dias_titulos)
    WHERE id = v_routine_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'routine_not_available' USING ERRCODE = '42501';
    END IF;

    DELETE FROM public.routine_blocks WHERE routine_id = v_routine_id;
  END IF;

  FOR v_block IN SELECT value FROM jsonb_array_elements(p_blocks) LOOP
    INSERT INTO public.routine_blocks (routine_id, label, type, order_index, dia)
    VALUES (
      v_routine_id,
      v_block ->> 'label',
      (v_block ->> 'type')::public.block_type,
      v_block_index,
      (v_block ->> 'dia')::SMALLINT
    )
    RETURNING id INTO v_block_id;

    v_exercise_index := 0;
    FOR v_exercise IN SELECT value FROM jsonb_array_elements(v_block -> 'exercises') LOOP
      INSERT INTO public.routine_block_exercises
        (block_id, exercise_id, sets, reps, tempo, rest_seconds, notes, order_index)
      VALUES (
        v_block_id,
        (v_exercise ->> 'exercise_id')::UUID,
        (v_exercise ->> 'sets')::INT,
        v_exercise ->> 'reps',
        NULLIF(v_exercise ->> 'tempo', ''),
        coalesce((v_exercise ->> 'rest_seconds')::INT, 90),
        NULLIF(v_exercise ->> 'notes', ''),
        v_exercise_index
      );
      v_exercise_index := v_exercise_index + 1;
    END LOOP;

    v_block_index := v_block_index + 1;
  END LOOP;

  RETURN v_routine_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_routine(UUID, TEXT, TEXT, JSONB, TEXT, BOOLEAN, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_routine(UUID, TEXT, TEXT, JSONB, TEXT, BOOLEAN, JSONB) TO authenticated;

-- ─── Starting a session ──────────────────────────────────────────────
-- p_dia picks the day of a plan: only its blocks are copied, and the session
-- is named after the routine and the day ("Plan fuerza · Lunes: Pecho").
-- Routines without days ignore it, as before.
DROP FUNCTION IF EXISTS public.start_workout_session(UUID, DATE);

CREATE OR REPLACE FUNCTION public.start_workout_session(
  p_routine_id UUID,
  p_fecha DATE DEFAULT CURRENT_DATE,
  p_dia SMALLINT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_client_id UUID;
  v_trainer_id UUID;
  v_nombre TEXT;
  v_por_dias BOOLEAN;
  v_titulos JSONB;
  v_dia SMALLINT;
  v_session_id UUID;
  v_days CONSTANT TEXT[] := ARRAY['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
BEGIN
  SELECT c.id, c.trainer_id, r.nombre, r.por_dias, r.dias_titulos
  INTO v_client_id, v_trainer_id, v_nombre, v_por_dias, v_titulos
  FROM public.client_routines cr
  JOIN public.clients c ON c.id = cr.client_id
  JOIN public.routines r ON r.id = cr.routine_id
  WHERE cr.routine_id = p_routine_id AND c.user_id = (SELECT auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'routine_not_assigned' USING ERRCODE = '42501';
  END IF;

  IF v_por_dias THEN
    IF p_dia IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.routine_blocks b WHERE b.routine_id = p_routine_id AND b.dia = p_dia
    ) THEN
      RAISE EXCEPTION 'day_not_in_plan' USING ERRCODE = 'P0001';
    END IF;
    v_dia := p_dia;
    v_nombre := v_nombre || ' · ' || v_days[p_dia + 1]
      || coalesce(': ' || nullif(v_titulos ->> p_dia::TEXT, ''), '');
  END IF;

  -- An open session from an earlier day is closed as it was left, or removed
  -- if no set was logged
  DELETE FROM public.workout_sessions ws
  WHERE ws.client_id = v_client_id
    AND ws.routine_id = p_routine_id
    AND ws.status = 'in-progress'
    AND ws.fecha < p_fecha
    AND NOT EXISTS (
      SELECT 1 FROM public.session_exercises se
      WHERE se.session_id = ws.id AND se.sets_completados > 0
    );

  UPDATE public.workout_sessions
  SET status = 'completed', completed_at = NOW()
  WHERE client_id = v_client_id
    AND routine_id = p_routine_id
    AND status = 'in-progress'
    AND fecha < p_fecha;

  INSERT INTO public.workout_sessions
    (client_id, routine_id, trainer_id, nombre, fecha, status, started_at, dia)
  VALUES
    (v_client_id, p_routine_id, v_trainer_id, v_nombre, p_fecha, 'in-progress', NOW(), v_dia)
  ON CONFLICT (client_id, routine_id, coalesce(dia, -1)) WHERE status = 'in-progress' DO NOTHING
  RETURNING id INTO v_session_id;

  IF v_session_id IS NULL THEN
    SELECT id INTO v_session_id
    FROM public.workout_sessions
    WHERE client_id = v_client_id AND routine_id = p_routine_id AND status = 'in-progress'
      AND coalesce(dia, -1) = coalesce(v_dia, -1);
    RETURN v_session_id;
  END IF;

  INSERT INTO public.session_exercises
    (session_id, exercise_id, order_index, categoria, series, reps, descanso, notes)
  SELECT
    v_session_id,
    rbe.exercise_id,
    row_number() OVER (ORDER BY b.order_index, rbe.order_index) - 1,
    NULL,
    rbe.sets,
    rbe.reps,
    coalesce(rbe.rest_seconds, 90),
    rbe.notes
  FROM public.routine_blocks b
  JOIN public.routine_block_exercises rbe ON rbe.block_id = b.id
  WHERE b.routine_id = p_routine_id
    AND (v_dia IS NULL OR b.dia = v_dia);

  RETURN v_session_id;
END;
$$;

REVOKE ALL ON FUNCTION public.start_workout_session(UUID, DATE, SMALLINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_workout_session(UUID, DATE, SMALLINT) TO authenticated;
