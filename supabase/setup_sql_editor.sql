-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Setup completo para el SQL Editor de Supabase
--
-- ⚠ BORRA TODO lo que hay en el esquema public y TODOS los usuarios de Auth.
--   No se puede deshacer. Corré esto solo en el proyecto de TrainerOS.
--
-- Pegá el archivo entero y ejecutalo una sola vez.
-- La base queda vacía, sin ejercicios ni datos de ejemplo. Para cargar la
-- biblioteca de ejercicios generales, corré después migrations/00020.
-- Generado desde supabase/migrations.
-- ═══════════════════════════════════════════════════════════════════════

-- ─── RESET ────────────────────────────────────────────────────────────
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.relname, c.relkind
    FROM pg_class c
    WHERE c.relnamespace = 'public'::regnamespace
      AND c.relkind IN ('v', 'm')
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend d
        WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e'
      )
  LOOP
    EXECUTE format(
      'DROP %s IF EXISTS public.%I CASCADE',
      CASE r.relkind WHEN 'm' THEN 'MATERIALIZED VIEW' ELSE 'VIEW' END,
      r.relname
    );
  END LOOP;

  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('DROP TABLE public.%I CASCADE', r.tablename);
  END LOOP;

  -- Also removes triggers on auth.users that were created by hand.
  -- Functions and types owned by extensions are left alone.
  FOR r IN
    SELECT p.oid::regprocedure AS fn
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend d
        WHERE d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e'
      )
  LOOP
    EXECUTE format('DROP FUNCTION %s CASCADE', r.fn);
  END LOOP;

  FOR r IN
    SELECT t.typname
    FROM pg_type t
    WHERE t.typnamespace = 'public'::regnamespace
      AND t.typtype = 'e'
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend d
        WHERE d.classid = 'pg_type'::regclass AND d.objid = t.oid AND d.deptype = 'e'
      )
  LOOP
    EXECUTE format('DROP TYPE public.%I CASCADE', r.typname);
  END LOOP;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP SCHEMA IF EXISTS private CASCADE;
DELETE FROM auth.users;


-- ▼▼▼ 00001_init_schema.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Initial Schema Migration
-- ═══════════════════════════════════════════════════════════════════════

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── 1. Enums ────────────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('trainer', 'client');
CREATE TYPE muscle_group AS ENUM (
  'Pecho', 'Espalda', 'Piernas', 'Hombros', 'Bíceps', 'Tríceps', 'Core', 'Glúteos',
  'Pantorrillas', 'Antebrazos', 'Cuerpo completo', 'Cardio', 'Movilidad'
);
CREATE TYPE exercise_difficulty AS ENUM ('Principiante', 'Intermedio', 'Avanzado');
CREATE TYPE block_type AS ENUM ('single', 'superset');
CREATE TYPE session_status AS ENUM ('pending', 'in-progress', 'completed');
CREATE TYPE client_status AS ENUM ('aldia', 'vence', 'pendiente');
CREATE TYPE plan_tier AS ENUM ('basico', 'estandar', 'premium', 'personalizado');

-- ─── 2. Profiles (Extends auth.users) ─────────────────────────────────
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'client',
  nombre TEXT NOT NULL,
  apellido TEXT NOT NULL,
  avatar_url TEXT,
  telefono TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── 3. Clients (Trainer-Client relationship) ─────────────────────────
CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  nombre TEXT NOT NULL,
  apellido TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  telefono TEXT,
  fecha_nacimiento DATE,
  plan_tier plan_tier NOT NULL DEFAULT 'basico',
  status client_status NOT NULL DEFAULT 'aldia',
  fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
  estado_pago TEXT NOT NULL DEFAULT 'pagado',

  -- Physical profile
  peso_inicial NUMERIC(5, 2),
  altura NUMERIC(5, 2),
  grasa_corporal NUMERIC(4, 1),
  experiencia exercise_difficulty NOT NULL DEFAULT 'Principiante',
  objetivo TEXT,
  historial_medico TEXT,
  consideraciones TEXT,

  semana_actual INT NOT NULL DEFAULT 1,
  total_semanas INT NOT NULL DEFAULT 12,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_trainer ON public.clients(trainer_id);
CREATE INDEX idx_clients_user ON public.clients(user_id);

-- ─── 4. Exercises (Global bank + Custom per trainer) ──────────────────
CREATE TABLE public.exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  grupo_muscular muscle_group NOT NULL,
  grupos_secundarios muscle_group[] DEFAULT '{}',
  dificultad exercise_difficulty NOT NULL DEFAULT 'Principiante',
  instrucciones TEXT[] NOT NULL DEFAULT '{}',
  video_url TEXT,
  imagen_url TEXT,
  series_default INT DEFAULT 3,
  duracion_estimada INT DEFAULT 45,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exercises_trainer ON public.exercises(trainer_id);
CREATE INDEX idx_exercises_muscle ON public.exercises(grupo_muscular);

-- ─── 5. Routines ──────────────────────────────────────────────────────
CREATE TABLE public.routines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  dia TEXT,
  descripcion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_routines_trainer ON public.routines(trainer_id);

-- ─── 6. Routine Blocks ───────────────────────────────────────────────
CREATE TABLE public.routine_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  routine_id UUID NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  type block_type NOT NULL DEFAULT 'single',
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_routine_blocks_routine ON public.routine_blocks(routine_id);

-- ─── 7. Routine Block Exercises ───────────────────────────────────────
CREATE TABLE public.routine_block_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id UUID NOT NULL REFERENCES public.routine_blocks(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  sets INT NOT NULL DEFAULT 3,
  reps TEXT NOT NULL DEFAULT '10-12',
  tempo TEXT DEFAULT '2-0-1-0',
  rest_seconds INT DEFAULT 90,
  notes TEXT,
  order_index INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_block_exercises_block ON public.routine_block_exercises(block_id);
CREATE INDEX idx_block_exercises_exercise ON public.routine_block_exercises(exercise_id);

-- ─── 8. Workout Sessions (Assigned to clients) ───────────────────────
CREATE TABLE public.workout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  routine_id UUID REFERENCES public.routines(id) ON DELETE SET NULL,
  trainer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  status session_status NOT NULL DEFAULT 'pending',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_client ON public.workout_sessions(client_id);
CREATE INDEX idx_sessions_trainer ON public.workout_sessions(trainer_id);
CREATE INDEX idx_sessions_fecha ON public.workout_sessions(fecha);

-- ─── 9. Session Exercises ─────────────────────────────────────────────
CREATE TABLE public.session_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  order_index INT NOT NULL DEFAULT 0,
  categoria TEXT DEFAULT 'Hipertrofia',
  series INT NOT NULL DEFAULT 3,
  reps TEXT NOT NULL DEFAULT '10-12',
  descanso INT NOT NULL DEFAULT 90,
  peso_objetivo NUMERIC(5, 2),
  sets_completados INT NOT NULL DEFAULT 0,
  peso_registrado NUMERIC(5, 2),
  notes TEXT
);

CREATE INDEX idx_session_exercises_session ON public.session_exercises(session_id);

-- ─── 10. Weight Entries (Historical progression logs) ─────────────────
CREATE TABLE public.weight_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.workout_sessions(id) ON DELETE SET NULL,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  kg NUMERIC(5, 2) NOT NULL,
  reps INT,
  rpe NUMERIC(3, 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_weight_entries_client_exercise ON public.weight_entries(client_id, exercise_id);
CREATE INDEX idx_weight_entries_fecha ON public.weight_entries(fecha DESC);

-- ─── Updated_at trigger function ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_routines_updated_at
  BEFORE UPDATE ON public.routines
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ▼▼▼ 00002_profiles_and_schema_alignment.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Schema alignment, automatic profiles and trainer slugs
-- Safe to run on a database where client_routines was created by hand.
-- ═══════════════════════════════════════════════════════════════════════

-- Internal helpers live outside the schema exposed by the API.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

-- ─── 1. client_routines (was created outside the migrations) ──────────
CREATE TABLE IF NOT EXISTS public.client_routines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  routine_id UUID NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep the oldest assignment if the same routine was assigned twice.
DELETE FROM public.client_routines newer
USING public.client_routines older
WHERE newer.client_id = older.client_id
  AND newer.routine_id = older.routine_id
  AND (newer.assigned_at, newer.id) > (older.assigned_at, older.id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_client_routines_unique
  ON public.client_routines(client_id, routine_id);
CREATE INDEX IF NOT EXISTS idx_client_routines_routine
  ON public.client_routines(routine_id);

-- ─── 2. Trainer slugs ─────────────────────────────────────────────────
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS slug TEXT;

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
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE slug = candidate) LOOP
    candidate := base || '-' || substr(md5(gen_random_uuid()::text), 1, 5);
  END LOOP;

  RETURN candidate;
END;
$$;

REVOKE ALL ON FUNCTION private.generate_trainer_slug(TEXT, TEXT) FROM PUBLIC;

-- ─── 3. Profile created by the database on every signup ───────────────
-- Only 'trainer' can be requested at signup. Anything else becomes 'client',
-- which grants nothing until a trainer's client row is linked to the account.
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role public.user_role;
  v_nombre TEXT := coalesce(trim(NEW.raw_user_meta_data ->> 'nombre'), '');
  v_apellido TEXT := coalesce(trim(NEW.raw_user_meta_data ->> 'apellido'), '');
BEGIN
  v_role := CASE
    WHEN NEW.raw_user_meta_data ->> 'role' = 'trainer' THEN 'trainer'::public.user_role
    ELSE 'client'::public.user_role
  END;

  INSERT INTO public.profiles (id, role, nombre, apellido, slug)
  VALUES (
    NEW.id,
    v_role,
    v_nombre,
    v_apellido,
    CASE WHEN v_role = 'trainer' THEN private.generate_trainer_slug(v_nombre, v_apellido) END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- ─── 4. Backfill existing accounts ────────────────────────────────────
INSERT INTO public.profiles (id, role, nombre, apellido)
SELECT
  u.id,
  CASE WHEN u.raw_user_meta_data ->> 'role' = 'trainer'
    THEN 'trainer'::public.user_role
    ELSE 'client'::public.user_role
  END,
  coalesce(trim(u.raw_user_meta_data ->> 'nombre'), ''),
  coalesce(trim(u.raw_user_meta_data ->> 'apellido'), '')
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT id, nombre, apellido FROM public.profiles
    WHERE role = 'trainer' AND slug IS NULL
    ORDER BY created_at
  LOOP
    UPDATE public.profiles
    SET slug = private.generate_trainer_slug(r.nombre, r.apellido)
    WHERE id = r.id;
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_slug ON public.profiles(slug);

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_slug_format;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_slug_format
  CHECK (slug IS NULL OR slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- ─── 5. One client per email inside each trainer ──────────────────────
-- Fails loudly on real duplicates: those need a human decision, not a guess.
UPDATE public.clients
SET email = lower(trim(email))
WHERE email <> lower(trim(email));

CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_trainer_email
  ON public.clients(trainer_id, lower(email));

-- ▼▼▼ 00003_row_level_security.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Row Level Security
-- Trainers reach only their own data. Clients reach only what is theirs.
-- Anonymous visitors reach nothing through the tables.
--
-- WARNING: this ends the anonymous /alumno/:id links. Deploy together with
-- the client login (00004 and the frontend routes).
-- ═══════════════════════════════════════════════════════════════════════

-- ─── 1. Helpers ───────────────────────────────────────────────────────
-- SECURITY DEFINER avoids recursion between policies that read each other's
-- tables. Each helper only answers about the calling user. They need EXECUTE
-- for authenticated because policies run as the querying role.
CREATE OR REPLACE FUNCTION private.is_trainer()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role = 'trainer'
  );
$$;

CREATE OR REPLACE FUNCTION private.my_client_ids()
RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT id FROM public.clients WHERE user_id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.my_trainer_ids()
RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT trainer_id FROM public.clients WHERE user_id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.owns_client(p_client_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.clients
    WHERE id = p_client_id AND trainer_id = (SELECT auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION private.owns_routine(p_routine_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.routines
    WHERE id = p_routine_id AND trainer_id = (SELECT auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION private.is_assigned_routine(p_routine_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.client_routines cr
    JOIN public.clients c ON c.id = cr.client_id
    WHERE cr.routine_id = p_routine_id AND c.user_id = (SELECT auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION private.block_routine_id(p_block_id UUID)
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT routine_id FROM public.routine_blocks WHERE id = p_block_id;
$$;

CREATE OR REPLACE FUNCTION private.session_client_id(p_session_id UUID)
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT client_id FROM public.workout_sessions WHERE id = p_session_id;
$$;

-- An exercise a trainer may use: global, or their own.
CREATE OR REPLACE FUNCTION private.can_use_exercise(p_exercise_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.exercises
    WHERE id = p_exercise_id
      AND (trainer_id IS NULL OR trainer_id = (SELECT auth.uid()))
  );
$$;

DO $$
DECLARE
  fn TEXT;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'private.is_trainer()',
    'private.my_client_ids()',
    'private.my_trainer_ids()',
    'private.owns_client(uuid)',
    'private.owns_routine(uuid)',
    'private.is_assigned_routine(uuid)',
    'private.block_routine_id(uuid)',
    'private.session_client_id(uuid)',
    'private.can_use_exercise(uuid)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', fn);
  END LOOP;
END $$;

-- ─── 2. Enable RLS and close anonymous access ─────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_block_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weight_entries ENABLE ROW LEVEL SECURITY;

-- Explicit, because a project can be set not to expose new tables by default.
-- RLS decides which rows; these grants only let the roles reach the tables.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Drop anything that was created by hand in the dashboard: a single leftover
-- permissive policy would silently undo the isolation below.
DO $$
DECLARE
  p RECORD;
BEGIN
  FOR p IN SELECT schemaname, tablename, policyname FROM pg_policies WHERE schemaname = 'public' LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END $$;

-- ─── 3. Profiles ──────────────────────────────────────────────────────
-- Rows are created by the signup trigger. Role and slug cannot be edited.
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
GRANT UPDATE (nombre, apellido, avatar_url, telefono) ON public.profiles TO authenticated;

CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- ─── 4. Clients ───────────────────────────────────────────────────────
CREATE POLICY clients_trainer_all ON public.clients
  FOR ALL TO authenticated
  USING (trainer_id = (SELECT auth.uid()))
  WITH CHECK (trainer_id = (SELECT auth.uid()) AND (SELECT private.is_trainer()));

CREATE POLICY clients_student_select ON public.clients
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- A trainer must not attach an arbitrary account to a client row, nor hand a
-- client over to another trainer. Linking only happens through the claim RPC,
-- whose SECURITY DEFINER context is not 'authenticated'.
CREATE OR REPLACE FUNCTION private.protect_client_link()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' AND NEW.user_id IS NOT NULL THEN
      RAISE EXCEPTION 'user_id cannot be set directly' USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'UPDATE' AND (
      NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.trainer_id IS DISTINCT FROM OLD.trainer_id
    ) THEN
      RAISE EXCEPTION 'user_id and trainer_id cannot be changed directly' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_client_link ON public.clients;
CREATE TRIGGER protect_client_link
  BEFORE INSERT OR UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION private.protect_client_link();

GRANT EXECUTE ON FUNCTION private.protect_client_link() TO authenticated;

-- ─── 5. Exercises ─────────────────────────────────────────────────────
CREATE POLICY exercises_select ON public.exercises
  FOR SELECT TO authenticated
  USING (
    trainer_id IS NULL
    OR trainer_id = (SELECT auth.uid())
    OR trainer_id IN (SELECT private.my_trainer_ids())
  );

CREATE POLICY exercises_trainer_insert ON public.exercises
  FOR INSERT TO authenticated
  WITH CHECK (trainer_id = (SELECT auth.uid()) AND (SELECT private.is_trainer()));

CREATE POLICY exercises_trainer_update ON public.exercises
  FOR UPDATE TO authenticated
  USING (trainer_id = (SELECT auth.uid()))
  WITH CHECK (trainer_id = (SELECT auth.uid()));

CREATE POLICY exercises_trainer_delete ON public.exercises
  FOR DELETE TO authenticated
  USING (trainer_id = (SELECT auth.uid()));

-- ─── 6. Routines ──────────────────────────────────────────────────────
CREATE POLICY routines_trainer_all ON public.routines
  FOR ALL TO authenticated
  USING (trainer_id = (SELECT auth.uid()))
  WITH CHECK (trainer_id = (SELECT auth.uid()) AND (SELECT private.is_trainer()));

CREATE POLICY routines_student_select ON public.routines
  FOR SELECT TO authenticated
  USING (private.is_assigned_routine(id));

CREATE POLICY routine_blocks_trainer_all ON public.routine_blocks
  FOR ALL TO authenticated
  USING (private.owns_routine(routine_id))
  WITH CHECK (private.owns_routine(routine_id));

CREATE POLICY routine_blocks_student_select ON public.routine_blocks
  FOR SELECT TO authenticated
  USING (private.is_assigned_routine(routine_id));

CREATE POLICY block_exercises_trainer_all ON public.routine_block_exercises
  FOR ALL TO authenticated
  USING (private.owns_routine(private.block_routine_id(block_id)))
  WITH CHECK (
    private.owns_routine(private.block_routine_id(block_id))
    AND private.can_use_exercise(exercise_id)
  );

CREATE POLICY block_exercises_student_select ON public.routine_block_exercises
  FOR SELECT TO authenticated
  USING (private.is_assigned_routine(private.block_routine_id(block_id)));

-- ─── 7. Assignments ───────────────────────────────────────────────────
CREATE POLICY client_routines_trainer_all ON public.client_routines
  FOR ALL TO authenticated
  USING (private.owns_client(client_id))
  WITH CHECK (private.owns_client(client_id) AND private.owns_routine(routine_id));

CREATE POLICY client_routines_student_select ON public.client_routines
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT private.my_client_ids()));

-- ─── 8. Sessions and progress ─────────────────────────────────────────
-- Sessions are read-only through the API: writes go through RPCs.
REVOKE INSERT, UPDATE, DELETE ON public.workout_sessions FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.session_exercises FROM authenticated;

CREATE POLICY sessions_select ON public.workout_sessions
  FOR SELECT TO authenticated
  USING (
    trainer_id = (SELECT auth.uid())
    OR client_id IN (SELECT private.my_client_ids())
  );

CREATE POLICY session_exercises_select ON public.session_exercises
  FOR SELECT TO authenticated
  USING (
    private.owns_client(private.session_client_id(session_id))
    OR private.session_client_id(session_id) IN (SELECT private.my_client_ids())
  );

CREATE POLICY weight_entries_select ON public.weight_entries
  FOR SELECT TO authenticated
  USING (
    private.owns_client(client_id)
    OR client_id IN (SELECT private.my_client_ids())
  );

CREATE POLICY weight_entries_student_insert ON public.weight_entries
  FOR INSERT TO authenticated
  WITH CHECK (
    client_id IN (SELECT private.my_client_ids())
    AND (session_id IS NULL OR private.session_client_id(session_id) = client_id)
  );

-- ▼▼▼ 00004_client_access.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Client access through the trainer's public link (/t/:slug)
-- ═══════════════════════════════════════════════════════════════════════

-- Only what the public page needs to show. Never email, phone or client data.
CREATE OR REPLACE FUNCTION public.get_trainer_public(p_slug TEXT)
RETURNS TABLE (nombre TEXT, apellido TEXT, avatar_url TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.nombre, p.apellido, p.avatar_url
  FROM public.profiles p
  WHERE p.slug = lower(p_slug) AND p.role = 'trainer';
$$;

REVOKE ALL ON FUNCTION public.get_trainer_public(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_trainer_public(TEXT) TO anon, authenticated;

-- Links the signed-in account to the client row its trainer created for that
-- email. The email comes from auth.users, so it was proven by the login link.
CREATE OR REPLACE FUNCTION public.claim_client_access(p_slug TEXT)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_client public.clients%ROWTYPE;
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
    RAISE EXCEPTION 'not_invited' USING ERRCODE = 'P0001';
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

-- ▼▼▼ 00005_workout_session_rpcs.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Workout sessions: the only write path for student progress
-- ═══════════════════════════════════════════════════════════════════════

-- At most one open session per client and routine, even with concurrent starts.
CREATE UNIQUE INDEX IF NOT EXISTS idx_sessions_one_open
  ON public.workout_sessions(client_id, routine_id)
  WHERE status = 'in-progress';

-- The routine may change later: a session keeps its own copy of the exercises.
-- p_fecha comes from the device, so a late session lands on the student's day.
CREATE OR REPLACE FUNCTION public.start_workout_session(
  p_routine_id UUID,
  p_fecha DATE DEFAULT CURRENT_DATE
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_client_id UUID;
  v_trainer_id UUID;
  v_nombre TEXT;
  v_session_id UUID;
BEGIN
  SELECT c.id, c.trainer_id, r.nombre INTO v_client_id, v_trainer_id, v_nombre
  FROM public.client_routines cr
  JOIN public.clients c ON c.id = cr.client_id
  JOIN public.routines r ON r.id = cr.routine_id
  WHERE cr.routine_id = p_routine_id AND c.user_id = (SELECT auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'routine_not_assigned' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.workout_sessions
    (client_id, routine_id, trainer_id, nombre, fecha, status, started_at)
  VALUES
    (v_client_id, p_routine_id, v_trainer_id, v_nombre, p_fecha, 'in-progress', NOW())
  ON CONFLICT (client_id, routine_id) WHERE status = 'in-progress' DO NOTHING
  RETURNING id INTO v_session_id;

  IF v_session_id IS NULL THEN
    SELECT id INTO v_session_id
    FROM public.workout_sessions
    WHERE client_id = v_client_id AND routine_id = p_routine_id AND status = 'in-progress';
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
  WHERE b.routine_id = p_routine_id;

  RETURN v_session_id;
END;
$$;

-- Counts one finished set and records its weight. Ignored once all sets are done.
CREATE OR REPLACE FUNCTION public.log_workout_set(
  p_session_exercise_id UUID,
  p_kg NUMERIC DEFAULT NULL
)
RETURNS public.session_exercises
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.session_exercises%ROWTYPE;
  v_client_id UUID;
  v_fecha DATE;
BEGIN
  IF p_kg IS NOT NULL AND (p_kg < 0 OR p_kg > 999) THEN
    RAISE EXCEPTION 'invalid_weight' USING ERRCODE = '22023';
  END IF;

  SELECT se.* INTO v_row
  FROM public.session_exercises se
  JOIN public.workout_sessions ws ON ws.id = se.session_id
  JOIN public.clients c ON c.id = ws.client_id
  WHERE se.id = p_session_exercise_id
    AND c.user_id = (SELECT auth.uid())
    AND ws.status = 'in-progress'
  FOR UPDATE OF se;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'session_exercise_not_available' USING ERRCODE = '42501';
  END IF;

  IF v_row.sets_completados >= v_row.series THEN
    RETURN v_row;
  END IF;

  SELECT client_id, fecha INTO v_client_id, v_fecha
  FROM public.workout_sessions
  WHERE id = v_row.session_id;

  UPDATE public.session_exercises
  SET sets_completados = sets_completados + 1,
      peso_registrado = coalesce(p_kg, peso_registrado)
  WHERE id = p_session_exercise_id
  RETURNING * INTO v_row;

  IF p_kg IS NOT NULL THEN
    INSERT INTO public.weight_entries (client_id, exercise_id, session_id, fecha, kg)
    VALUES (v_client_id, v_row.exercise_id, v_row.session_id, v_fecha, p_kg);
  END IF;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_workout_session(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.workout_sessions ws
  SET status = 'completed', completed_at = coalesce(ws.completed_at, NOW())
  FROM public.clients c
  WHERE ws.id = p_session_id
    AND c.id = ws.client_id
    AND c.user_id = (SELECT auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'session_not_available' USING ERRCODE = '42501';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.start_workout_session(UUID, DATE) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.log_workout_set(UUID, NUMERIC) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.complete_workout_session(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_workout_session(UUID, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_workout_set(UUID, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_workout_session(UUID) TO authenticated;

-- ▼▼▼ 00006_save_routine.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Create or replace a routine in a single transaction
-- Runs as the caller, so RLS still decides what can be written.
-- Past sessions are not affected: they keep their own session_exercises.
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.save_routine(
  p_routine_id UUID,
  p_nombre TEXT,
  p_descripcion TEXT,
  p_blocks JSONB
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
BEGIN
  IF v_routine_id IS NULL THEN
    INSERT INTO public.routines (trainer_id, nombre, descripcion)
    VALUES ((SELECT auth.uid()), p_nombre, p_descripcion)
    RETURNING id INTO v_routine_id;
  ELSE
    UPDATE public.routines
    SET nombre = p_nombre, descripcion = p_descripcion
    WHERE id = v_routine_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'routine_not_available' USING ERRCODE = '42501';
    END IF;

    DELETE FROM public.routine_blocks WHERE routine_id = v_routine_id;
  END IF;

  FOR v_block IN SELECT value FROM jsonb_array_elements(p_blocks) LOOP
    INSERT INTO public.routine_blocks (routine_id, label, type, order_index)
    VALUES (
      v_routine_id,
      v_block ->> 'label',
      (v_block ->> 'type')::public.block_type,
      v_block_index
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

REVOKE ALL ON FUNCTION public.save_routine(UUID, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_routine(UUID, TEXT, TEXT, JSONB) TO authenticated;

-- ▼▼▼ 00007_access_rate_limit.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Attempt limit for the public student access form
-- ═══════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS private.access_attempts (
  key TEXT PRIMARY KEY,
  attempts INT NOT NULL,
  window_started_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_access_attempts_window
  ON private.access_attempts(window_started_at);

-- Counts one attempt and says whether it is still within the limit. Atomic, so
-- concurrent requests cannot slip past it. Old rows are cleared along the way.
CREATE OR REPLACE FUNCTION public.register_access_attempt(
  p_key TEXT,
  p_limit INT,
  p_window_seconds INT
)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_attempts INT;
BEGIN
  DELETE FROM private.access_attempts
  WHERE window_started_at < NOW() - INTERVAL '1 day';

  INSERT INTO private.access_attempts AS a (key, attempts, window_started_at)
  VALUES (p_key, 1, NOW())
  ON CONFLICT (key) DO UPDATE
  SET attempts = CASE
        WHEN a.window_started_at < NOW() - make_interval(secs => p_window_seconds) THEN 1
        ELSE a.attempts + 1
      END,
      window_started_at = CASE
        WHEN a.window_started_at < NOW() - make_interval(secs => p_window_seconds) THEN NOW()
        ELSE a.window_started_at
      END
  RETURNING attempts INTO v_attempts;

  RETURN v_attempts <= p_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.register_access_attempt(TEXT, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_access_attempt(TEXT, INT, INT) TO service_role;

-- ▼▼▼ 00008_finance_movements.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Finance: each trainer's daily ledger
-- ═══════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.finance_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'salida')),
  fecha DATE NOT NULL,
  concepto TEXT NOT NULL CHECK (length(trim(concepto)) > 0),
  metodo_pago TEXT NOT NULL DEFAULT 'Efectivo',
  monto NUMERIC(12, 2) NOT NULL CHECK (monto > 0),
  -- A ledger keeps its history: movements are voided with a reason, never deleted
  anulado_at TIMESTAMPTZ,
  anulado_motivo TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (anulado_at IS NULL OR length(trim(coalesce(anulado_motivo, ''))) > 0)
);

-- Also covers a database where an earlier draft of this script already ran
ALTER TABLE public.finance_movements DROP COLUMN IF EXISTS categoria;

CREATE INDEX IF NOT EXISTS idx_finance_trainer_fecha
  ON public.finance_movements(trainer_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_finance_client
  ON public.finance_movements(client_id);

DROP TRIGGER IF EXISTS finance_movements_updated_at ON public.finance_movements;
CREATE TRIGGER finance_movements_updated_at
  BEFORE UPDATE ON public.finance_movements
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.finance_movements ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.finance_movements FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.finance_movements TO authenticated;
GRANT ALL ON public.finance_movements TO service_role;

DROP POLICY IF EXISTS finance_trainer_select ON public.finance_movements;
CREATE POLICY finance_trainer_select ON public.finance_movements
  FOR SELECT TO authenticated
  USING (trainer_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS finance_trainer_insert ON public.finance_movements;
CREATE POLICY finance_trainer_insert ON public.finance_movements
  FOR INSERT TO authenticated
  WITH CHECK (
    trainer_id = (SELECT auth.uid())
    AND (SELECT private.is_trainer())
    AND (client_id IS NULL OR private.owns_client(client_id))
  );

DROP POLICY IF EXISTS finance_trainer_update ON public.finance_movements;
CREATE POLICY finance_trainer_update ON public.finance_movements
  FOR UPDATE TO authenticated
  USING (trainer_id = (SELECT auth.uid()))
  WITH CHECK (
    trainer_id = (SELECT auth.uid())
    AND (client_id IS NULL OR private.owns_client(client_id))
  );

-- Totals are added up here so the summary stays right however many movements exist.
-- SECURITY INVOKER: RLS limits it to the caller's own movements.
DROP FUNCTION IF EXISTS public.finance_year_summary(INT);
CREATE FUNCTION public.finance_year_summary(p_year INT)
RETURNS TABLE (mes INT, tipo TEXT, total NUMERIC, movimientos BIGINT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT
    extract(month FROM m.fecha)::INT,
    m.tipo,
    sum(m.monto),
    count(*)
  FROM public.finance_movements m
  WHERE m.fecha >= make_date(p_year, 1, 1)
    AND m.fecha < make_date(p_year + 1, 1, 1)
    AND m.anulado_at IS NULL
  GROUP BY 1, 2;
$$;

REVOKE ALL ON FUNCTION public.finance_year_summary(INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finance_year_summary(INT) TO authenticated;

-- ▼▼▼ 00009_undo_workout_set.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Undo the last set, for a set marked by mistake
-- ═══════════════════════════════════════════════════════════════════════

-- Only while the session is open. A set logged without weight left no
-- history entry, so an entry is removed only when there are more entries
-- than sets left.
CREATE OR REPLACE FUNCTION public.undo_workout_set(p_session_exercise_id UUID)
RETURNS public.session_exercises
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.session_exercises%ROWTYPE;
  v_entries INT;
BEGIN
  SELECT se.* INTO v_row
  FROM public.session_exercises se
  JOIN public.workout_sessions ws ON ws.id = se.session_id
  JOIN public.clients c ON c.id = ws.client_id
  WHERE se.id = p_session_exercise_id
    AND c.user_id = (SELECT auth.uid())
    AND ws.status = 'in-progress'
  FOR UPDATE OF se;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'session_exercise_not_available' USING ERRCODE = '42501';
  END IF;

  IF v_row.sets_completados = 0 THEN
    RETURN v_row;
  END IF;

  SELECT count(*) INTO v_entries
  FROM public.weight_entries
  WHERE session_id = v_row.session_id AND exercise_id = v_row.exercise_id;

  IF v_entries > v_row.sets_completados - 1 THEN
    DELETE FROM public.weight_entries
    WHERE id = (
      SELECT id FROM public.weight_entries
      WHERE session_id = v_row.session_id AND exercise_id = v_row.exercise_id
      ORDER BY created_at DESC, id DESC
      LIMIT 1
    );
  END IF;

  UPDATE public.session_exercises se
  SET sets_completados = se.sets_completados - 1,
      peso_registrado = coalesce(
        (SELECT w.kg FROM public.weight_entries w
         WHERE w.session_id = se.session_id AND w.exercise_id = se.exercise_id
         ORDER BY w.created_at DESC, w.id DESC
         LIMIT 1),
        se.peso_registrado
      )
  WHERE se.id = p_session_exercise_id
  RETURNING se.* INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.undo_workout_set(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.undo_workout_set(UUID) TO authenticated;

-- ▼▼▼ 00010_google_sign_in.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Trainer sign-up with Google
-- ═══════════════════════════════════════════════════════════════════════

-- Google is offered only on the trainer login: students enter from their
-- trainer's link with just an email, which never creates a Google account.
-- So a new Google account is a trainer, named after its Google profile.
-- An existing account that later uses Google keeps its role: Supabase links
-- it instead of creating a new user, so this trigger does not run.
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role public.user_role;
  v_full_name TEXT := trim(coalesce(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    ''
  ));
  v_nombre TEXT := coalesce(trim(NEW.raw_user_meta_data ->> 'nombre'), '');
  v_apellido TEXT := coalesce(trim(NEW.raw_user_meta_data ->> 'apellido'), '');
BEGIN
  v_role := CASE
    WHEN NEW.raw_user_meta_data ->> 'role' = 'trainer' THEN 'trainer'::public.user_role
    WHEN NEW.raw_app_meta_data ->> 'provider' = 'google' THEN 'trainer'::public.user_role
    ELSE 'client'::public.user_role
  END;

  -- Google sends one full name: the first word is the name, the rest the surname
  IF v_nombre = '' AND v_full_name <> '' THEN
    v_nombre := split_part(v_full_name, ' ', 1);
    v_apellido := trim(substr(v_full_name, length(v_nombre) + 1));
  END IF;

  INSERT INTO public.profiles (id, role, nombre, apellido, slug)
  VALUES (
    NEW.id,
    v_role,
    v_nombre,
    v_apellido,
    CASE WHEN v_role = 'trainer' THEN private.generate_trainer_slug(v_nombre, v_apellido) END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC;

-- ▼▼▼ 00011_close_stale_sessions.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — A session left open on an earlier day does not carry over
-- ═══════════════════════════════════════════════════════════════════════

-- Starting a routine used to resume any open session of it, even from last
-- week. Now an open session from an earlier day is closed as it was left,
-- or removed if no set was logged, and a new one starts for today.
CREATE OR REPLACE FUNCTION public.start_workout_session(
  p_routine_id UUID,
  p_fecha DATE DEFAULT CURRENT_DATE
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_client_id UUID;
  v_trainer_id UUID;
  v_nombre TEXT;
  v_session_id UUID;
BEGIN
  SELECT c.id, c.trainer_id, r.nombre INTO v_client_id, v_trainer_id, v_nombre
  FROM public.client_routines cr
  JOIN public.clients c ON c.id = cr.client_id
  JOIN public.routines r ON r.id = cr.routine_id
  WHERE cr.routine_id = p_routine_id AND c.user_id = (SELECT auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'routine_not_assigned' USING ERRCODE = '42501';
  END IF;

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
    (client_id, routine_id, trainer_id, nombre, fecha, status, started_at)
  VALUES
    (v_client_id, p_routine_id, v_trainer_id, v_nombre, p_fecha, 'in-progress', NOW())
  ON CONFLICT (client_id, routine_id) WHERE status = 'in-progress' DO NOTHING
  RETURNING id INTO v_session_id;

  IF v_session_id IS NULL THEN
    SELECT id INTO v_session_id
    FROM public.workout_sessions
    WHERE client_id = v_client_id AND routine_id = p_routine_id AND status = 'in-progress';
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
  WHERE b.routine_id = p_routine_id;

  RETURN v_session_id;
END;
$$;

-- ▼▼▼ 00012_routine_day.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Routines keep the day they are trained
-- ═══════════════════════════════════════════════════════════════════════

-- routines.dia existed but nothing could set it. The student home uses it
-- to show today's routine. The signature changes, so the old one goes first.
DROP FUNCTION IF EXISTS public.save_routine(UUID, TEXT, TEXT, JSONB);

CREATE OR REPLACE FUNCTION public.save_routine(
  p_routine_id UUID,
  p_nombre TEXT,
  p_descripcion TEXT,
  p_blocks JSONB,
  p_dia TEXT DEFAULT NULL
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
BEGIN
  IF v_routine_id IS NULL THEN
    INSERT INTO public.routines (trainer_id, nombre, descripcion, dia)
    VALUES ((SELECT auth.uid()), p_nombre, p_descripcion, NULLIF(trim(p_dia), ''))
    RETURNING id INTO v_routine_id;
  ELSE
    UPDATE public.routines
    SET nombre = p_nombre, descripcion = p_descripcion, dia = NULLIF(trim(p_dia), '')
    WHERE id = v_routine_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'routine_not_available' USING ERRCODE = '42501';
    END IF;

    DELETE FROM public.routine_blocks WHERE routine_id = v_routine_id;
  END IF;

  FOR v_block IN SELECT value FROM jsonb_array_elements(p_blocks) LOOP
    INSERT INTO public.routine_blocks (routine_id, label, type, order_index)
    VALUES (
      v_routine_id,
      v_block ->> 'label',
      (v_block ->> 'type')::public.block_type,
      v_block_index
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

REVOKE ALL ON FUNCTION public.save_routine(UUID, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_routine(UUID, TEXT, TEXT, JSONB, TEXT) TO authenticated;

-- ▼▼▼ 00013_session_feedback.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — The student rates the effort and leaves a comment on finishing
-- ═══════════════════════════════════════════════════════════════════════

-- Effort on the RPE scale: 1 is very easy, 10 is all out. The comment goes in
-- the existing notes column. Both are optional and the trainer reads them.
ALTER TABLE public.workout_sessions ADD COLUMN IF NOT EXISTS esfuerzo SMALLINT;

ALTER TABLE public.workout_sessions DROP CONSTRAINT IF EXISTS workout_sessions_esfuerzo_range;
ALTER TABLE public.workout_sessions ADD CONSTRAINT workout_sessions_esfuerzo_range
  CHECK (esfuerzo IS NULL OR esfuerzo BETWEEN 1 AND 10);

ALTER TABLE public.workout_sessions DROP CONSTRAINT IF EXISTS workout_sessions_notes_length;
ALTER TABLE public.workout_sessions ADD CONSTRAINT workout_sessions_notes_length
  CHECK (notes IS NULL OR char_length(notes) <= 500);

-- The signature changes, so the old one goes first
DROP FUNCTION IF EXISTS public.complete_workout_session(UUID);

CREATE FUNCTION public.complete_workout_session(
  p_session_id UUID,
  p_esfuerzo SMALLINT DEFAULT NULL,
  p_comentario TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.workout_sessions ws
  SET status = 'completed',
      completed_at = coalesce(ws.completed_at, NOW()),
      esfuerzo = coalesce(p_esfuerzo, ws.esfuerzo),
      notes = coalesce(NULLIF(trim(p_comentario), ''), ws.notes)
  FROM public.clients c
  WHERE ws.id = p_session_id
    AND c.id = ws.client_id
    AND c.user_id = (SELECT auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'session_not_available' USING ERRCODE = '42501';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_workout_session(UUID, SMALLINT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_workout_session(UUID, SMALLINT, TEXT) TO authenticated;

-- ▼▼▼ 00014_review_fixes.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Fixes from the code review
-- ═══════════════════════════════════════════════════════════════════════

-- ─── 1. A student who signs in with Google stays a student ────────────
-- Any new Google account used to become a trainer, so an invited student
-- who used Google on the trainer login lost the way to their routines.
-- An email a trainer already loaded as a student now signs up as a student.
-- A Google profile without a name falls back to the start of the email.
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role public.user_role;
  v_full_name TEXT := trim(coalesce(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    ''
  ));
  v_nombre TEXT := coalesce(trim(NEW.raw_user_meta_data ->> 'nombre'), '');
  v_apellido TEXT := coalesce(trim(NEW.raw_user_meta_data ->> 'apellido'), '');
BEGIN
  v_role := CASE
    WHEN NEW.raw_user_meta_data ->> 'role' = 'trainer' THEN 'trainer'::public.user_role
    WHEN NEW.raw_app_meta_data ->> 'provider' = 'google'
      AND NOT EXISTS (SELECT 1 FROM public.clients c WHERE lower(c.email) = lower(NEW.email))
      THEN 'trainer'::public.user_role
    ELSE 'client'::public.user_role
  END;

  -- Google sends one full name: the first word is the name, the rest the surname
  IF v_nombre = '' AND v_full_name <> '' THEN
    v_nombre := split_part(v_full_name, ' ', 1);
    v_apellido := trim(substr(v_full_name, length(v_nombre) + 1));
  END IF;

  IF v_role = 'trainer' AND v_nombre = '' THEN
    v_nombre := split_part(coalesce(NEW.email, ''), '@', 1);
  END IF;

  INSERT INTO public.profiles (id, role, nombre, apellido, slug)
  VALUES (
    NEW.id,
    v_role,
    v_nombre,
    v_apellido,
    CASE WHEN v_role = 'trainer' THEN private.generate_trainer_slug(v_nombre, v_apellido) END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC;

-- ─── 2. Saving a routine without the day keeps the day ────────────────
-- A caller that omits p_dia (an older build, a script) used to erase it.
-- NULL keeps the current day; an empty text clears it.
CREATE OR REPLACE FUNCTION public.save_routine(
  p_routine_id UUID,
  p_nombre TEXT,
  p_descripcion TEXT,
  p_blocks JSONB,
  p_dia TEXT DEFAULT NULL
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
BEGIN
  IF v_routine_id IS NULL THEN
    INSERT INTO public.routines (trainer_id, nombre, descripcion, dia)
    VALUES ((SELECT auth.uid()), p_nombre, p_descripcion, NULLIF(trim(p_dia), ''))
    RETURNING id INTO v_routine_id;
  ELSE
    UPDATE public.routines
    SET nombre = p_nombre,
        descripcion = p_descripcion,
        dia = CASE WHEN p_dia IS NULL THEN dia ELSE NULLIF(trim(p_dia), '') END
    WHERE id = v_routine_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'routine_not_available' USING ERRCODE = '42501';
    END IF;

    DELETE FROM public.routine_blocks WHERE routine_id = v_routine_id;
  END IF;

  FOR v_block IN SELECT value FROM jsonb_array_elements(p_blocks) LOOP
    INSERT INTO public.routine_blocks (routine_id, label, type, order_index)
    VALUES (
      v_routine_id,
      v_block ->> 'label',
      (v_block ->> 'type')::public.block_type,
      v_block_index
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

REVOKE ALL ON FUNCTION public.save_routine(UUID, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_routine(UUID, TEXT, TEXT, JSONB, TEXT) TO authenticated;

-- ─── 3. Access attempts are deleted after a day, always ───────────────
-- They were only cleared when a later attempt arrived, so the last emails
-- and IPs could stay forever. The privacy policy promises one day.
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'purge-access-attempts',
  '17 * * * *',
  $$DELETE FROM private.access_attempts WHERE window_started_at < NOW() - INTERVAL '1 day'$$
);

-- ▼▼▼ 00015_session_reply.sql ▼▼▼
-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — The trainer answers the comment a student left on a session
-- ═══════════════════════════════════════════════════════════════════════

-- Trainers cannot update sessions directly (student progress is written only
-- through functions), so the reply goes through one too.
ALTER TABLE public.workout_sessions ADD COLUMN IF NOT EXISTS respuesta TEXT;
ALTER TABLE public.workout_sessions ADD COLUMN IF NOT EXISTS respuesta_at TIMESTAMPTZ;

ALTER TABLE public.workout_sessions DROP CONSTRAINT IF EXISTS workout_sessions_respuesta_length;
ALTER TABLE public.workout_sessions ADD CONSTRAINT workout_sessions_respuesta_length
  CHECK (respuesta IS NULL OR char_length(respuesta) <= 500);

-- Saves or edits the reply; an empty text removes it.
CREATE OR REPLACE FUNCTION public.reply_to_session(p_session_id UUID, p_respuesta TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_respuesta TEXT := NULLIF(trim(p_respuesta), '');
BEGIN
  UPDATE public.workout_sessions
  SET respuesta = v_respuesta,
      respuesta_at = CASE WHEN v_respuesta IS NULL THEN NULL ELSE NOW() END
  WHERE id = p_session_id
    AND trainer_id = (SELECT auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'session_not_available' USING ERRCODE = '42501';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.reply_to_session(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reply_to_session(UUID, TEXT) TO authenticated;

-- ═══════════════════════════════════════════════════════════════════════
-- TrainerOS — Students sign in with a password they create the first time
-- ═══════════════════════════════════════════════════════════════════════

-- Tells the access function whether the account behind an email already has a
-- password. Accounts created for the email link have an empty one. Only the
-- access function (service role) can ask.
CREATE OR REPLACE FUNCTION public.client_access_password_state(p_email TEXT)
RETURNS TABLE (user_id UUID, has_password BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT u.id, COALESCE(u.encrypted_password, '') <> ''
  FROM auth.users u
  WHERE lower(u.email) = lower(p_email);
$$;

REVOKE ALL ON FUNCTION public.client_access_password_state(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.client_access_password_state(TEXT) TO service_role;

-- The trainer clears a student's password so the student creates a new one on
-- the next visit. It also closes every open session of that account, so an old
-- password or a stolen session stops working. Only for the trainer's own
-- students, and never for an account another trainer also has, or for a
-- trainer's account.
CREATE OR REPLACE FUNCTION public.reset_client_password(p_client_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_client public.clients%ROWTYPE;
  v_email TEXT;
BEGIN
  SELECT c.* INTO v_client
  FROM public.clients c
  WHERE c.id = p_client_id
    AND c.trainer_id = (SELECT auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'client_not_available' USING ERRCODE = '42501';
  END IF;

  -- Never linked: there is no password yet, nothing to do
  IF v_client.user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT lower(u.email) INTO v_email FROM auth.users u WHERE u.id = v_client.user_id;

  IF EXISTS (
    SELECT 1 FROM public.clients c
    WHERE c.trainer_id <> v_client.trainer_id
      AND (c.user_id = v_client.user_id OR lower(c.email) = v_email)
  ) OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = v_client.user_id AND p.role <> 'client'
  ) THEN
    RAISE EXCEPTION 'shared_account' USING ERRCODE = 'P0001';
  END IF;

  UPDATE auth.users SET encrypted_password = '' WHERE id = v_client.user_id;
  DELETE FROM auth.sessions WHERE user_id = v_client.user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reset_client_password(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_client_password(UUID) TO authenticated;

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

-- ▼▼▼ 00021_customize_global_exercises.sql ▼▼▼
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

-- ▼▼▼ 00022_trainer_pages.sql ▼▼▼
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

-- ─── VERIFICACIÓN ─────────────────────────────────────────────────────
-- Tiene que mostrar 13 tablas con rls_activo = true, y 0 ejercicios, clientes y usuarios.
SELECT
  t.tablename AS tabla,
  t.rowsecurity AS rls_activo,
  (SELECT count(*) FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = t.tablename) AS politicas,
  (SELECT count(*) FROM public.exercises) AS ejercicios,
  (SELECT count(*) FROM public.clients) AS clientes,
  (SELECT count(*) FROM auth.users) AS usuarios
FROM pg_tables t
WHERE t.schemaname = 'public'
ORDER BY t.tablename;
