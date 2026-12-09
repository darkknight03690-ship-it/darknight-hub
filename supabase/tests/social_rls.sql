BEGIN;
SELECT plan(8);

SELECT has_table('public', 'news_sources', 'news_sources exists');
SELECT has_table('public', 'news_items', 'news_items exists');
SELECT has_table('public', 'library_items', 'library_items exists');
SELECT has_table('public', 'tool_projects', 'tool_projects exists');
SELECT has_table('public', 'tool_shares', 'tool_shares exists');
SELECT has_function('public', 'can_read_tool', ARRAY['uuid'], 'can_read_tool exists');
SELECT has_function('public', 'can_edit_tool', ARRAY['uuid'], 'can_edit_tool exists');

SELECT ok(
  (SELECT count(*) FROM public.news_items) = 0,
  'news items are never seeded; they are ingested from public RSS'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
