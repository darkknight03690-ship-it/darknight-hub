BEGIN;
SELECT plan(8);

SELECT has_table('public', 'desk_signups', 'desk_signups exists');
SELECT has_table('public', 'desk_join_rate_events', 'desk_join_rate_events exists');
SELECT has_index('public', 'desk_signups', 'desk_signups_email_norm_key', 'email_norm is unique');

SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'desk_signups'),
  'desk_signups has RLS enabled'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'desk_join_rate_events'),
  'desk_join_rate_events has RLS enabled'
);

SET ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);

SELECT throws_ok(
  $$SELECT count(*) FROM public.desk_signups$$,
  '42501',
  NULL,
  'anon cannot read desk_signups'
);

SELECT throws_ok(
  $$INSERT INTO public.desk_signups (email, email_norm, unsub_token_hash)
    VALUES ('anon@example.invalid', 'anon@example.invalid', 'x')$$,
  '42501',
  NULL,
  'anon cannot insert desk_signups'
);

SELECT throws_ok(
  $$INSERT INTO public.desk_join_rate_events (key_type, key_hash)
    VALUES ('ip', 'abc')$$,
  '42501',
  NULL,
  'anon cannot insert rate events'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
