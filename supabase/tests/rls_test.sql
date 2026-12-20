BEGIN;
SELECT plan(11);

SELECT has_table('public', 'profiles', 'profiles exists');
SELECT has_table('public', 'toolkits', 'toolkits exists');
SELECT has_table('public', 'lanterns', 'lanterns exists');
SELECT has_table('public', 'replies', 'replies exists');
SELECT has_table('public', 'reports', 'reports exists');
SELECT has_function('public', 'adapt_toolkit', ARRAY['text'], 'adapt_toolkit(text) exists');
SELECT has_function('public', 'light_lantern', ARRAY['text', 'uuid'], 'light_lantern exists');
SELECT has_function('public', 'approve_toolkit', ARRAY['uuid', 'text'], 'approve_toolkit exists');

SELECT ok(
  (SELECT count(*) FROM public.toolkits WHERE status = 'approved' AND is_example) >= 13,
  'seed loaded example approved toolkits'
);

SET ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);

SELECT is(
  (SELECT count(*) FROM public.toolkits WHERE status = 'pending'),
  0::bigint,
  'anon cannot see pending toolkits via RLS'
);

SELECT throws_ok(
  $$INSERT INTO public.lanterns (user_id, target_type, target_id)
    VALUES ('a1111111-1111-4111-8111-111111111111', 'toolkit', 'b1000001-0001-4000-8000-000000000001')$$,
  '42501',
  NULL,
  'anon cannot insert lanterns'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
