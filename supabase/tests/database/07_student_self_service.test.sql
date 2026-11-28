-- Students joining from the link, editing their data and logging their weight.
-- Run with: npx supabase test db
BEGIN;
SELECT plan(20);

INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data) VALUES
  ('c0000000-0000-0000-0000-000000000001', 'ana@test.com', NOW(), '{"role":"trainer","nombre":"Ana","apellido":"Paz"}'),
  ('c0000000-0000-0000-0000-000000000002', 'leo@test.com', NOW(), '{"role":"trainer","nombre":"Leo","apellido":"Gil"}'),
  ('c0000000-0000-0000-0000-000000000003', 'alu@test.com', NOW(), '{"nombre":"Alu","apellido":"Ríos"}'),
  ('c0000000-0000-0000-0000-000000000004', 'otro@test.com', NOW(), '{}');

-- Alu is Leo's student, with data; Ana does not know Alu yet
INSERT INTO public.clients (id, trainer_id, user_id, nombre, apellido, email, telefono, altura, fecha_nacimiento) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000003', 'Alu', 'Ríos', 'alu@test.com', '381000', 172, '1995-05-01');

-- ─── Joining from the link ────────────────────────────────────────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
CREATE TEMP TABLE joined AS SELECT public.claim_client_access('ana-paz') AS id;
SELECT isnt((SELECT id FROM joined), NULL, 'a student signing in from a new trainer link joins that trainer');
SELECT is(public.claim_client_access('ana-paz'), (SELECT id FROM joined), 'joining twice keeps one row');
SELECT is((SELECT nuevo FROM public.clients WHERE id = (SELECT id FROM joined)), true, 'the new row is marked as new');
SELECT is((SELECT altura FROM public.clients WHERE id = (SELECT id FROM joined)), 172::numeric, 'personal data comes from the other trainer');

SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
SELECT throws_ok($$SELECT public.claim_client_access('ana-paz')$$, 'P0001', 'not_invited', 'a trainer account does not join as a student');

SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
SELECT throws_ok($$SELECT public.claim_client_access('nadie')$$, 'P0001', 'not_invited', 'an unknown link joins nobody');

-- ─── Editing their data ───────────────────────────────────────────────
SELECT throws_ok($$SELECT public.update_my_profile('X', '', NULL, NULL, NULL, NULL)$$, '42501', 'not_a_student', 'an account with no trainer cannot edit');

SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
SELECT lives_ok($$SELECT public.update_my_profile('Alumna', 'Ríos', '381999', '1996-02-03', 168, 22)$$, 'the student edits their data');
SELECT is((SELECT count(*)::int FROM public.clients WHERE user_id = 'c0000000-0000-0000-0000-000000000003' AND altura = 168 AND nombre = 'Alumna'), 2, 'the edit reaches the row of every trainer');
SELECT is((SELECT nombre FROM public.profiles WHERE id = 'c0000000-0000-0000-0000-000000000003'), 'Alumna', 'and the profile name');
SELECT throws_ok($$SELECT public.update_my_profile('', 'Ríos', NULL, NULL, NULL, NULL)$$, '22023', 'invalid_name', 'the name is required');
SELECT throws_ok($$SELECT public.update_my_profile('A', 'B', NULL, NULL, 400, NULL)$$, '22023', 'invalid_height', 'a height out of range is refused');
SELECT throws_ok($$SELECT public.update_my_profile('A', 'B', NULL, CURRENT_DATE, NULL, NULL)$$, '22023', 'invalid_birth_date', 'a birth date in the future is refused');

-- ─── Body weight ──────────────────────────────────────────────────────
SELECT lives_ok($$SELECT public.log_body_weight(80.5, CURRENT_DATE)$$, 'the student logs today''s weight');
SELECT lives_ok($$SELECT public.log_body_weight(80, CURRENT_DATE)$$, 'logging the same day again corrects it');
SELECT is((SELECT count(*)::int FROM public.body_weights WHERE fecha = CURRENT_DATE AND kg = 80), 2, 'one weight a day, for every trainer');
SELECT throws_ok($$SELECT public.log_body_weight(5, CURRENT_DATE)$$, '22023', 'invalid_weight', 'an impossible weight is refused');
SELECT throws_ok($$INSERT INTO public.body_weights (client_id, fecha, kg) VALUES ('c1000000-0000-0000-0000-000000000001', CURRENT_DATE - 3, 70)$$, '42501', NULL, 'nobody writes the table directly');

SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
SELECT is((SELECT count(*)::int FROM public.body_weights), 1, 'a trainer sees only the weights of their own students');

SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
SELECT public.delete_body_weight(CURRENT_DATE);
SELECT is((SELECT count(*)::int FROM public.body_weights), 0, 'the student deletes a day''s weight');
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
