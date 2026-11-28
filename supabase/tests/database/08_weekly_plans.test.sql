-- Weekly plans: a routine with its days, saved and trained one day at a time.
-- Run with: npx supabase test db
BEGIN;
SELECT plan(12);

INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'ana@test.com', NOW(), '{"role":"trainer","nombre":"Ana","apellido":"Paz"}'),
  ('d0000000-0000-0000-0000-000000000002', 'alu@test.com', NOW(), '{}');
INSERT INTO public.clients (id, trainer_id, user_id, nombre, email) VALUES
  ('d1000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000002', 'Alu', 'alu@test.com');
INSERT INTO public.exercises (id, nombre, grupo_muscular) VALUES
  ('d2000000-0000-0000-0000-000000000001', 'Press', 'Pecho'),
  ('d2000000-0000-0000-0000-000000000002', 'Sentadilla', 'Piernas');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

-- Monday: press (2 exercises in a superset); Wednesday: squat
CREATE TEMP TABLE plan AS SELECT public.save_routine(NULL, 'Plan fuerza', NULL,
  '[{"label":"A","type":"superset","dia":0,"exercises":[{"exercise_id":"d2000000-0000-0000-0000-000000000001","sets":4,"reps":"8"},{"exercise_id":"d2000000-0000-0000-0000-000000000002","sets":3,"reps":"10"}]},
    {"label":"A","type":"single","dia":2,"exercises":[{"exercise_id":"d2000000-0000-0000-0000-000000000002","sets":5,"reps":"5"}]}]',
  'Lunes y miércoles', true, '{"0":" Pecho ","2":"Piernas","7":"x","1":""}') AS id;

SELECT is((SELECT por_dias FROM public.routines WHERE id = (SELECT id FROM plan)), true, 'the routine is saved as a weekly plan');
SELECT is((SELECT dias_titulos FROM public.routines WHERE id = (SELECT id FROM plan)), '{"0":"Pecho","2":"Piernas"}'::jsonb, 'day titles are trimmed, and invalid or empty ones dropped');
SELECT is((SELECT array_agg(dia ORDER BY order_index) FROM public.routine_blocks WHERE routine_id = (SELECT id FROM plan)), ARRAY[0, 2]::SMALLINT[], 'each block keeps its day');

-- An older caller without the plan arguments keeps the plan as it was
SELECT public.save_routine((SELECT id FROM plan), 'Plan fuerza', NULL,
  '[{"label":"A","type":"single","dia":0,"exercises":[{"exercise_id":"d2000000-0000-0000-0000-000000000001","sets":4,"reps":"8"}]},{"label":"A","type":"single","dia":2,"exercises":[{"exercise_id":"d2000000-0000-0000-0000-000000000002","sets":5,"reps":"5"}]}]');
SELECT is((SELECT por_dias FROM public.routines WHERE id = (SELECT id FROM plan)), true, 'saving without p_por_dias keeps the plan');
SELECT is((SELECT dias_titulos ->> '0' FROM public.routines WHERE id = (SELECT id FROM plan)), 'Pecho', 'and its titles');

INSERT INTO public.client_routines (client_id, routine_id) VALUES ('d1000000-0000-0000-0000-000000000001', (SELECT id FROM plan));

-- ─── Training one day ─────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"d0000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
SELECT throws_ok(format($$SELECT public.start_workout_session(%L)$$, (SELECT id FROM plan)), 'P0001', 'day_not_in_plan', 'a plan needs the day to train');
SELECT throws_ok(format($$SELECT public.start_workout_session(%L, CURRENT_DATE, 4::SMALLINT)$$, (SELECT id FROM plan)), 'P0001', 'day_not_in_plan', 'a day without blocks cannot be trained');

CREATE TEMP TABLE monday AS SELECT public.start_workout_session((SELECT id FROM plan), CURRENT_DATE, 0::SMALLINT) AS id;
SELECT is((SELECT count(*)::int FROM public.session_exercises WHERE session_id = (SELECT id FROM monday)), 1, 'only the exercises of that day are copied');
SELECT is((SELECT nombre FROM public.workout_sessions WHERE id = (SELECT id FROM monday)), 'Plan fuerza · Lunes: Pecho', 'the session is named after the plan, the day and its title');
SELECT is((SELECT dia FROM public.workout_sessions WHERE id = (SELECT id FROM monday)), 0::SMALLINT, 'the session keeps its day');

CREATE TEMP TABLE wednesday AS SELECT public.start_workout_session((SELECT id FROM plan), CURRENT_DATE, 2::SMALLINT) AS id;
SELECT isnt((SELECT id FROM wednesday), (SELECT id FROM monday), 'another day of the plan opens its own session');
SELECT is(public.start_workout_session((SELECT id FROM plan), CURRENT_DATE, 0::SMALLINT), (SELECT id FROM monday), 'the same day resumes its open session');
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
