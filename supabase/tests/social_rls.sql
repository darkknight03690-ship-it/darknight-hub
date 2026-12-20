BEGIN;
SELECT plan(23);

SELECT has_table('public', 'news_sources', 'news_sources exists');
SELECT has_table('public', 'news_items', 'news_items exists');
SELECT has_table('public', 'library_items', 'library_items exists');
SELECT has_table('public', 'tool_projects', 'tool_projects exists');
SELECT has_table('public', 'tool_shares', 'tool_shares exists');
SELECT has_table('public', 'profile_experience', 'profile_experience exists');
SELECT has_table('public', 'profile_education', 'profile_education exists');
SELECT has_table('public', 'profile_certifications', 'profile_certifications exists');
SELECT has_function('public', 'can_read_tool', ARRAY['uuid'], 'can_read_tool exists');
SELECT has_function('public', 'can_edit_tool', ARRAY['uuid'], 'can_edit_tool exists');
SELECT has_function('public', 'open_or_create_dm', ARRAY['uuid'], 'open_or_create_dm exists');
SELECT has_function('public', 'create_group_chat', ARRAY['text', 'uuid[]'], 'create_group_chat exists');
SELECT has_function('public', 'list_my_conversations', ARRAY[]::text[], 'list_my_conversations exists');
SELECT has_function('public', 'mark_conversation_read', ARRAY['uuid'], 'mark_conversation_read exists');
SELECT has_function('public', 'list_conversation_messages', ARRAY['uuid', 'int', 'timestamptz'], 'list_conversation_messages exists');

SELECT ok(
  (SELECT count(*) FROM public.news_items) = 0,
  'news items are never seeded; they are ingested from public RSS'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'conversation_members'
      AND column_name = 'last_read_at'
  ),
  'conversation_members.last_read_at exists for Seen receipts'
);

SELECT is(
  (
    SELECT count(*)
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND NOT c.relrowsecurity
  ),
  0::bigint,
  'RLS enabled on every public table'
);

SELECT ok(
  EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'messages_convo_created_desc'),
  'chat query index exists'
);
SELECT ok(
  EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'posts_feed_root_idx'),
  'feed query index exists'
);

SET ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);

SELECT throws_ok(
  $$INSERT INTO public.profile_experience (profile_id, company, title)
    VALUES ('a7777777-7777-4777-8777-777777777777', 'EXAMPLE Co', 'Analyst')$$,
  '42501',
  NULL,
  'anon cannot write profile experience'
);

SELECT is(
  (SELECT count(*) FROM public.conversation_members),
  0::bigint,
  'anon cannot read conversation members'
);

SELECT is(
  (SELECT count(*) FROM public.messages),
  0::bigint,
  'anon cannot read messages'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
