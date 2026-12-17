-- A trainer's public page: who reads and writes it. Run with: npx supabase test db
BEGIN;
SELECT plan(22);

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'ana@test.com', '{"role":"trainer","nombre":"Ana","apellido":"Núñez"}'),
  ('b0000000-0000-0000-0000-000000000001', 'beto@test.com', '{"role":"trainer","nombre":"Beto","apellido":"Paz"}'),
  ('c0000000-0000-0000-0000-000000000001', 'alu@test.com', '{"nombre":"Alu","apellido":"Uno"}'),
  ('d0000000-0000-0000-0000-000000000001', 'login@test.com', '{"role":"trainer","nombre":"Login","apellido":""}');

-- ─── Reserved slugs ───────────────────────────────────────────────────
SELECT isnt((SELECT slug FROM public.profiles WHERE id = 'd0000000-0000-0000-0000-000000000001'), 'login', 'a trainer named like a route gets another slug');
SELECT ok((SELECT slug FROM public.profiles WHERE id = 'd0000000-0000-0000-0000-000000000001') LIKE 'login-%', 'the slug still comes from the name');
SELECT throws_ok(
  $$UPDATE public.profiles SET slug = 'admin' WHERE id = 'a0000000-0000-0000-0000-000000000001'$$,
  '23514', NULL, 'a reserved word cannot be a slug');

-- ─── Trainer A writes their page ──────────────────────────────────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

SELECT lives_ok(
  $$INSERT INTO public.trainer_pages (trainer_id, draft) VALUES ('a0000000-0000-0000-0000-000000000001', '{"theme":"claro","blocks":[]}')$$,
  'a trainer creates their page');
SELECT is((SELECT published_at FROM public.trainer_pages), NULL, 'a new page is not published');
SELECT throws_ok(
  $$INSERT INTO public.trainer_pages (trainer_id, draft) VALUES ('b0000000-0000-0000-0000-000000000001', '{}')$$,
  '42501', NULL, 'a trainer cannot create the page of another');
SELECT throws_ok(
  $$UPDATE public.trainer_pages SET draft = '[]' WHERE trainer_id = 'a0000000-0000-0000-0000-000000000001'$$,
  '23514', NULL, 'the page must be an object');
SELECT throws_ok(
  format($$UPDATE public.trainer_pages SET draft = jsonb_build_object('x', %L) WHERE trainer_id = 'a0000000-0000-0000-0000-000000000001'$$, repeat('x', 210000)),
  '23514', NULL, 'the page has a size limit');

UPDATE public.trainer_pages SET published = draft || '{"theme":"oscuro"}' WHERE trainer_id = 'a0000000-0000-0000-0000-000000000001';
SELECT isnt((SELECT published_at FROM public.trainer_pages), NULL, 'publishing stamps the date');

-- ─── Trainer B cannot touch it ────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"b0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
SELECT is((SELECT count(*)::int FROM public.trainer_pages), 0, 'another trainer does not see the page');
UPDATE public.trainer_pages SET published = NULL WHERE trainer_id = 'a0000000-0000-0000-0000-000000000001';
DELETE FROM public.trainer_pages WHERE trainer_id = 'a0000000-0000-0000-0000-000000000001';

-- ─── A student cannot have a page ─────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
SELECT throws_ok(
  $$INSERT INTO public.trainer_pages (trainer_id, draft) VALUES ('c0000000-0000-0000-0000-000000000001', '{}')$$,
  '42501', NULL, 'a student cannot create a page');
RESET ROLE;

SELECT is((SELECT published->>'theme' FROM public.trainer_pages WHERE trainer_id = 'a0000000-0000-0000-0000-000000000001'), 'oscuro', 'another trainer could not unpublish or delete it');

-- ─── Visitors ─────────────────────────────────────────────────────────
SET LOCAL ROLE anon;
SELECT throws_ok('SELECT * FROM public.trainer_pages', '42501', NULL, 'anon cannot read the table');
SELECT is((SELECT page->>'theme' FROM public.get_trainer_page('ana-nunez')), 'oscuro', 'anon reads the published page by slug');
SELECT is((SELECT page FROM public.get_trainer_page('ANA-NUNEZ')) IS NOT NULL, true, 'the slug is not case sensitive');
SELECT is((SELECT nombre FROM public.get_trainer_page('beto-paz')), 'Beto', 'a trainer without a page still answers');
SELECT is((SELECT page FROM public.get_trainer_page('beto-paz')), NULL, 'with no page');
SELECT is((SELECT count(*)::int FROM public.get_trainer_page('nadie')), 0, 'an unknown slug returns nothing');
RESET ROLE;

-- The draft never leaks: only the published copy comes out
UPDATE public.trainer_pages SET draft = '{"theme":"minimal","secret":"borrador"}' WHERE trainer_id = 'a0000000-0000-0000-0000-000000000001';
SET LOCAL ROLE anon;
SELECT is((SELECT page->>'theme' FROM public.get_trainer_page('ana-nunez')), 'oscuro', 'visitors see the published copy, not the draft');
RESET ROLE;

-- ─── Photos ───────────────────────────────────────────────────────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
SELECT lives_ok(
  $$INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('landing', 'a0000000-0000-0000-0000-000000000001/foto.webp', 'a0000000-0000-0000-0000-000000000001')$$,
  'a trainer uploads into their own folder');
SELECT throws_ok(
  $$INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('landing', 'b0000000-0000-0000-0000-000000000001/foto.webp', 'a0000000-0000-0000-0000-000000000001')$$,
  '42501', NULL, 'a trainer cannot upload into another folder');

SELECT set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
SELECT throws_ok(
  $$INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('landing', 'c0000000-0000-0000-0000-000000000001/foto.webp', 'c0000000-0000-0000-0000-000000000001')$$,
  '42501', NULL, 'a student cannot upload photos');
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
