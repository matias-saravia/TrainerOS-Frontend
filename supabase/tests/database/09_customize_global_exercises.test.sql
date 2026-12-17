-- Per-trainer customization of global (preloaded) exercises. Run with: npx supabase test db
BEGIN;
SELECT plan(14);

INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data) VALUES
  ('e0000000-0000-0000-0000-000000000001', 'ana@test.com', NOW(), '{"role":"trainer","nombre":"Ana","apellido":"Paz"}'),
  ('e0000000-0000-0000-0000-000000000002', 'beto@test.com', NOW(), '{"role":"trainer","nombre":"Beto","apellido":"Gil"}'),
  ('e0000000-0000-0000-0000-000000000003', 'alu.a@test.com', NOW(), '{}'),
  ('e0000000-0000-0000-0000-000000000004', 'alu.b@test.com', NOW(), '{}');

INSERT INTO public.clients (id, trainer_id, user_id, nombre, email) VALUES
  ('e1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000003', 'Alu A', 'alu.a@test.com'),
  ('e1000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000004', 'Alu B', 'alu.b@test.com');

INSERT INTO public.exercises (id, trainer_id, nombre, grupo_muscular, grupos_secundarios, dificultad, instrucciones, series_default, duracion_estimada) VALUES
  ('e9000000-0000-0000-0000-000000000001', NULL, 'Press Global', 'Pecho', ARRAY['Tríceps']::public.muscle_group[], 'Intermedio', ARRAY['Paso 1'], 4, 45);

-- Both trainers already use the global exercise in routines, sessions and weight history
INSERT INTO public.routines (id, trainer_id, nombre) VALUES
  ('e2000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'Rutina Ana'),
  ('e2000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', 'Rutina Beto');
INSERT INTO public.routine_blocks (id, routine_id, label) VALUES
  ('e3000000-0000-0000-0000-000000000001', 'e2000000-0000-0000-0000-000000000001', 'A'),
  ('e3000000-0000-0000-0000-000000000002', 'e2000000-0000-0000-0000-000000000002', 'A');
INSERT INTO public.routine_block_exercises (id, block_id, exercise_id, sets, reps) VALUES
  ('e4000000-0000-0000-0000-000000000001', 'e3000000-0000-0000-0000-000000000001', 'e9000000-0000-0000-0000-000000000001', 4, '8'),
  ('e4000000-0000-0000-0000-000000000002', 'e3000000-0000-0000-0000-000000000002', 'e9000000-0000-0000-0000-000000000001', 3, '10');
INSERT INTO public.workout_sessions (id, client_id, trainer_id, nombre) VALUES
  ('e5000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'Sesión Ana');
INSERT INTO public.session_exercises (id, session_id, exercise_id, series, reps) VALUES
  ('e6000000-0000-0000-0000-000000000001', 'e5000000-0000-0000-0000-000000000001', 'e9000000-0000-0000-0000-000000000001', 4, '8');
INSERT INTO public.weight_entries (id, client_id, exercise_id, kg) VALUES
  ('e7000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'e9000000-0000-0000-0000-000000000001', 60),
  ('e7000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000002', 'e9000000-0000-0000-0000-000000000001', 70);

-- ─── Trainer A customizes the global exercise ─────────────────────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"e0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

CREATE TEMP TABLE custom AS
  SELECT * FROM public.save_trainer_exercise(
    'e9000000-0000-0000-0000-000000000001',
    'Press Global con Video',
    'Pecho',
    'Intermedio',
    ARRAY['Paso 1', 'Paso 2'],
    'https://youtu.be/dQw4w9WgXcQ'
  );

SELECT isnt((SELECT id FROM custom), 'e9000000-0000-0000-0000-000000000001'::uuid, 'editing a global exercise creates a trainer-owned copy');
SELECT is((SELECT base_exercise_id FROM custom), 'e9000000-0000-0000-0000-000000000001'::uuid, 'the copy records the global base_exercise_id');
SELECT is((SELECT video_url FROM custom), 'https://youtu.be/dQw4w9WgXcQ', 'the video link is saved');
SELECT is((SELECT series_default FROM custom), 4, 'secondary metadata is inherited from the global exercise');
SELECT is((SELECT count(*)::int FROM public.exercises WHERE id = 'e9000000-0000-0000-0000-000000000001'), 0, 'the overridden global exercise is hidden for that trainer');
SELECT is((SELECT exercise_id FROM public.routine_block_exercises WHERE id = 'e4000000-0000-0000-0000-000000000001'), (SELECT id FROM custom), 'the trainer''s routine now points to the customized copy');
SELECT is((SELECT exercise_id FROM public.session_exercises WHERE id = 'e6000000-0000-0000-0000-000000000001'), (SELECT id FROM custom), 'the trainer''s sessions now point to the customized copy');
SELECT is((SELECT exercise_id FROM public.weight_entries WHERE id = 'e7000000-0000-0000-0000-000000000001'), (SELECT id FROM custom), 'the student''s weight history moves to the customized copy');

-- Editing the customized copy a second time updates it in place
CREATE TEMP TABLE custom2 AS
  SELECT * FROM public.save_trainer_exercise(
    (SELECT id FROM custom),
    'Press Global v2',
    'Pecho',
    'Avanzado',
    ARRAY['Paso 1'],
    'https://youtube.com/shorts/abcDEF12345'
  );
SELECT is((SELECT id FROM custom2), (SELECT id FROM custom), 'editing the customized copy again keeps its id');
SELECT is((SELECT video_url FROM custom2), 'https://youtube.com/shorts/abcDEF12345', 'the updated video link is saved');

-- ─── Trainer B still sees the untouched global exercise ───────────────
SELECT set_config('request.jwt.claims', '{"sub":"e0000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
SELECT is((SELECT nombre || '|' || coalesce(video_url, '') FROM public.exercises WHERE id = 'e9000000-0000-0000-0000-000000000001'), 'Press Global|', 'another trainer still sees the untouched global exercise');
SELECT is((SELECT exercise_id FROM public.routine_block_exercises WHERE id = 'e4000000-0000-0000-0000-000000000002'), 'e9000000-0000-0000-0000-000000000001'::uuid, 'another trainer''s routine is untouched');

SELECT throws_ok(
  format($$SELECT * FROM public.save_trainer_exercise(%L, 'Robado', 'Pecho', 'Intermedio', ARRAY['x'], NULL)$$, (SELECT id FROM custom)),
  '42501', NULL, 'another trainer cannot edit someone else''s customized exercise'
);

-- ─── A student cannot customize exercises ─────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"e0000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
SELECT throws_ok(
  $$SELECT * FROM public.save_trainer_exercise('e9000000-0000-0000-0000-000000000001', 'Hack', 'Pecho', 'Intermedio', ARRAY['x'], NULL)$$,
  '42501', NULL, 'a student cannot edit exercises'
);
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
