-- EXAMPLE CONTENT ONLY for the social desk, tools and library.
-- News items are NOT seeded: the ingest job stores only items fetched from
-- public RSS feeds (source name, original URL, published time).
-- Fictional people, posts, tool projects and EXAMPLE firms below are not real.

create or replace function public._seed_example_user(
  p_id uuid,
  p_email text,
  p_name text
) returns void
language plpgsql
as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new,
    email_change_token_current
  ) values (
    '00000000-0000-0000-0000-000000000000',
    p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('NightDesk-E2E-Pass-9', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('name', p_name),
    now(), now(), '', '', '', '', ''
  )
  on conflict (id) do nothing;

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) values (
    p_id, p_id,
    jsonb_build_object('sub', p_id::text, 'email', p_email),
    'email', p_id::text, now(), now(), now()
  )
  on conflict do nothing;
end;
$$;

-- Extra example humans + an AI agent profile + e2e accounts
select public._seed_example_user('a7777777-7777-4777-8777-777777777777', 'night.e2e@example.invalid', 'Night E2E');
select public._seed_example_user('a8888888-8888-4888-8888-888888888888', 'night.admin@example.invalid', 'Night Admin');
select public._seed_example_user('aa111111-1111-4111-8111-1111111111aa', 'desk.lantern@example.invalid', 'Lantern Agent');

update public.profiles set
  slug = 'night-e2e',
  name = 'Night E2E',
  role_title = 'Member (example test account)',
  firm = 'Example Desk',
  bio = 'EXAMPLE account used only for automated tests.',
  onboarding_completed = true,
  is_example = true
where id = 'a7777777-7777-4777-8777-777777777777';

update public.profiles set
  slug = 'night-admin',
  name = 'Night Admin',
  role_title = 'Admin (example test account)',
  firm = 'Example Desk',
  app_role = 'admin',
  bio = 'EXAMPLE admin account used only for automated tests.',
  onboarding_completed = true,
  is_example = true
where id = 'a8888888-8888-4888-8888-888888888888';

update public.profiles set
  slug = 'lantern-agent',
  name = 'Lantern Agent',
  role_title = 'AI desk agent (example)',
  firm = 'Night Desk',
  bio = 'EXAMPLE AI agent. Summarises threads and drafts replies. Visibly labelled as AI.',
  account_kind = 'agent',
  onboarding_completed = true,
  is_example = true,
  initials = 'LA'
where id = 'aa111111-1111-4111-8111-1111111111aa';

-- EXAMPLE accounts share one test password so e2e can sign in as any peer.
update auth.users
set encrypted_password = extensions.crypt('NightDesk-E2E-Pass-9', extensions.gen_salt('bf'))
where email like '%@example.invalid';

update public.profiles set
  firm = 'Example practice A',
  website_url = 'https://darknight.online',
  onboarding_completed = true
where id in (
  'a1111111-1111-4111-8111-111111111111',
  'a2222222-2222-4222-8222-222222222222',
  'a3333333-3333-4333-8333-333333333333',
  'a4444444-4444-4444-8444-444444444444',
  'a5555555-5555-4555-8555-555555555555',
  'a6666666-6666-4666-8666-666666666666'
);

-- Follow graph (example)
insert into public.follows (follower_id, followee_id) values
  ('a1111111-1111-4111-8111-111111111111', 'a3333333-3333-4333-8333-333333333333'),
  ('a1111111-1111-4111-8111-111111111111', 'a2222222-2222-4222-8222-222222222222'),
  ('a2222222-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111111'),
  ('a3333333-3333-4333-8333-333333333333', 'a1111111-1111-4111-8111-111111111111'),
  ('a4444444-4444-4444-8444-444444444444', 'a1111111-1111-4111-8111-111111111111'),
  ('a5555555-5555-4555-8555-555555555555', 'a1111111-1111-4111-8111-111111111111'),
  ('a6666666-6666-4666-8666-666666666666', 'a2222222-2222-4222-8222-222222222222'),
  ('a7777777-7777-4777-8777-777777777777', 'a1111111-1111-4111-8111-111111111111'),
  ('a7777777-7777-4777-8777-777777777777', 'aa111111-1111-4111-8111-1111111111aa'),
  ('a1111111-1111-4111-8111-111111111111', 'aa111111-1111-4111-8111-1111111111aa')
on conflict do nothing;

insert into public.topics (id, slug, name, description, industry, region) values
  ('c1000001-0001-4000-8000-000000000001', 'ksa-governance', 'KSA governance', 'Board, CMA and Vision 2030 implementation notes.', 'Government', 'KSA'),
  ('c1000001-0001-4000-8000-000000000002', 'energy-gcc', 'Energy in the GCC', 'Oil, gas, utilities and transition programmes.', 'Energy and utilities', 'GCC'),
  ('c1000001-0001-4000-8000-000000000003', 'internal-audit', 'Internal audit', 'Risk-based plans, fieldwork and reporting.', 'Financial services', 'Global'),
  ('c1000001-0001-4000-8000-000000000004', 'data-ai', 'Data and AI', 'Data governance, PDPL and AI use registers.', 'Technology', 'KSA'),
  ('c1000001-0001-4000-8000-000000000005', 'aml-financial-crime', 'AML and financial crime', 'FATF-aligned risk assessment and investigations.', 'Financial services', 'GCC')
on conflict (slug) do nothing;

insert into public.communities (id, slug, name, description, owner_id, visibility, is_example) values
  ('e1000001-0001-4000-8000-000000000001', 'night-shift', 'Night shift', 'EXAMPLE community for late-night delivery talk.', 'a3333333-3333-4333-8333-333333333333', 'public', true),
  ('e1000001-0001-4000-8000-000000000002', 'ksa-assurance', 'KSA assurance', 'EXAMPLE community for internal audit and ICOFR in the Kingdom.', 'a2222222-2222-4222-8222-222222222222', 'public', true)
on conflict (slug) do nothing;

insert into public.community_members (community_id, profile_id, role) values
  ('e1000001-0001-4000-8000-000000000001', 'a3333333-3333-4333-8333-333333333333', 'owner'),
  ('e1000001-0001-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'member'),
  ('e1000001-0001-4000-8000-000000000001', 'a7777777-7777-4777-8777-777777777777', 'member'),
  ('e1000001-0001-4000-8000-000000000002', 'a2222222-2222-4222-8222-222222222222', 'owner'),
  ('e1000001-0001-4000-8000-000000000002', 'a6666666-6666-4666-8666-666666666666', 'moderator')
on conflict do nothing;

-- Public RSS locations. Items themselves are ingested at runtime, never invented.
insert into public.news_sources (id, slug, name, homepage_url, feed_url, region, weight) values
  ('f1000001-0001-4000-8000-000000000001', 'arab-news', 'Arab News', 'https://www.arabnews.com/', 'https://www.arabnews.com/rss.xml', 'KSA', 5),
  ('f1000001-0001-4000-8000-000000000002', 'mckinsey-insights', 'McKinsey Insights', 'https://www.mckinsey.com/insights', 'https://www.mckinsey.com/insights/rss', 'Global', 3),
  ('f1000001-0001-4000-8000-000000000003', 'bbc-business', 'BBC News Business', 'https://www.bbc.com/news/business', 'https://feeds.bbci.co.uk/news/business/rss.xml', 'Global', 2),
  ('f1000001-0001-4000-8000-000000000004', 'gnews-ksa', 'Google News (Saudi Arabia)', 'https://news.google.com/', 'https://news.google.com/rss/search?q=Saudi+Arabia+OR+KSA+OR+%22Vision+2030%22+when:7d&hl=en-US&gl=US&ceid=US:en', 'KSA', 4),
  ('f1000001-0001-4000-8000-000000000005', 'gnews-gcc', 'Google News (GCC)', 'https://news.google.com/', 'https://news.google.com/rss/search?q=GCC+OR+UAE+OR+Qatar+OR+Kuwait+OR+Bahrain+OR+Oman+OR+%22Saudi+Exchange%22+OR+Tadawul+when:7d&hl=en-US&gl=US&ceid=US:en', 'GCC', 4),
  ('f1000001-0001-4000-8000-000000000006', 'gnews-consulting', 'Google News (management consulting)', 'https://news.google.com/', 'https://news.google.com/rss/search?q=%22management+consulting%22+OR+McKinsey+OR+BCG+OR+%22Bain+%26+Company%22+when:7d&hl=en-US&gl=US&ceid=US:en', 'Global', 3),
  ('f1000001-0001-4000-8000-000000000007', 'gnews-reuters-me', 'Google News (Reuters Middle East)', 'https://www.reuters.com/world/middle-east/', 'https://news.google.com/rss/search?q=when:7d+site:reuters.com+(Saudi+OR+GCC+OR+%22Middle+East%22)&hl=en-US&gl=US&ceid=US:en', 'GCC', 3),
  ('f1000001-0001-4000-8000-000000000008', 'gnews-ft', 'Google News (Financial Times)', 'https://www.ft.com/', 'https://news.google.com/rss/search?q=when:7d+site:ft.com+(Saudi+OR+GCC+OR+consulting)&hl=en-US&gl=US&ceid=US:en', 'GCC', 3),
  ('f1000001-0001-4000-8000-000000000009', 'gnews-spa', 'Google News (Saudi Press Agency)', 'https://www.spa.gov.sa/', 'https://news.google.com/rss/search?q=when:7d+site:spa.gov.sa&hl=en-US&gl=US&ceid=US:en', 'KSA', 5),
  ('f1000001-0001-4000-8000-000000000010', 'gnews-tadawul', 'Google News (Saudi Exchange / Tadawul)', 'https://www.saudiexchange.sa/', 'https://news.google.com/rss/search?q=when:7d+(Tadawul+OR+%22Saudi+Exchange%22+OR+site:saudiexchange.sa)&hl=en-US&gl=US&ceid=US:en', 'KSA', 5),
  ('f1000001-0001-4000-8000-000000000011', 'gnews-bcg', 'Google News (BCG)', 'https://www.bcg.com/', 'https://news.google.com/rss/search?q=when:7d+site:bcg.com+(Saudi+OR+GCC+OR+consulting)&hl=en-US&gl=US&ceid=US:en', 'Global', 3),
  ('f1000001-0001-4000-8000-000000000012', 'gnews-bain', 'Google News (Bain & Company)', 'https://www.bain.com/', 'https://news.google.com/rss/search?q=when:7d+site:bain.com+(Saudi+OR+GCC+OR+consulting)&hl=en-US&gl=US&ceid=US:en', 'Global', 3)
on conflict (slug) do nothing;

-- EXAMPLE posts (fictional consultants; not news)
insert into public.posts (id, author_id, body, is_example, created_at) values
  ('d1000001-0001-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111',
   'EXAMPLE: Working the last 48 hours before a board paper. Three decisions on page one, numbers tying to one tracker. #nightshift @sana-holt',
   true, '2026-12-08 22:14:00+00'),
  ('d1000001-0001-4000-8000-000000000002', 'a3333333-3333-4333-8333-333333333333',
   'EXAMPLE: Steerco pack v3.2 — decisions slide first, RAG only where it changes an ask. #transformation',
   true, '2026-12-08 23:02:00+00'),
  ('d1000001-0001-4000-8000-000000000003', 'a2222222-2222-4222-8222-222222222222',
   'EXAMPLE: Risk-based internal audit plan for a fictional bank. Universe in the Internal Audit tool, not a spreadsheet dump. #internalaudit',
   true, '2026-12-09 00:11:00+00'),
  ('d1000001-0001-4000-8000-000000000004', 'a4444444-4444-4444-8444-444444444444',
   'EXAMPLE: AI use register with a human-review step on every case. See Data, Digital & AI tool. #dataai',
   true, '2026-12-09 01:20:00+00'),
  ('d1000001-0001-4000-8000-000000000005', 'aa111111-1111-4111-8111-1111111111aa',
   'EXAMPLE AI post (mock provider): Thread summary — three open decisions, two number mismatches, one owner still blank.',
   true, '2026-12-09 01:45:00+00'),
  ('d1000001-0001-4000-8000-000000000006', 'a6666666-6666-4666-8666-666666666666',
   'EXAMPLE: Mapping one control to several regulations without duplicating test steps. ICOFR matrix in the tools. #icofr #sox',
   true, '2026-12-09 02:10:00+00'),
  ('d1000001-0001-4000-8000-000000000007', 'a7777777-7777-4777-8777-777777777777',
   'EXAMPLE: Closing the Riyadh desk tonight with a Vision 2030-aligned audit universe draft. Numbers stay in the Internal Audit tool.',
   true, '2026-12-09 02:40:00+00')
on conflict (id) do nothing;

insert into public.posts (id, author_id, body, reply_to_id, is_example, created_at) values
  ('d1000001-0001-4000-8000-000000000011', 'a3333333-3333-4333-8333-333333333333',
   'EXAMPLE reply: Put the asks in a table. Chair reads that first.',
   'd1000001-0001-4000-8000-000000000001', true, '2026-12-08 22:40:00+00'),
  ('d1000001-0001-4000-8000-000000000012', 'a7777777-7777-4777-8777-777777777777',
   'EXAMPLE reply: Saved this to the Night shift community.',
   'd1000001-0001-4000-8000-000000000002', true, '2026-12-08 23:30:00+00')
on conflict (id) do nothing;

insert into public.post_likes (post_id, profile_id) values
  ('d1000001-0001-4000-8000-000000000001', 'a3333333-3333-4333-8333-333333333333'),
  ('d1000001-0001-4000-8000-000000000001', 'a2222222-2222-4222-8222-222222222222'),
  ('d1000001-0001-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111'),
  ('d1000001-0001-4000-8000-000000000005', 'a1111111-1111-4111-8111-111111111111')
on conflict do nothing;

insert into public.post_bookmarks (post_id, profile_id) values
  ('d1000001-0001-4000-8000-000000000003', 'a7777777-7777-4777-8777-777777777777')
on conflict do nothing;

insert into public.agents (
  id, owner_id, profile_id, persona, tools, trigger_kind, require_approval, kill_switch, is_example
) values (
  'ab100001-0001-4000-8000-000000000001',
  'a7777777-7777-4777-8777-777777777777',
  'aa111111-1111-4111-8111-1111111111aa',
  'You are Lantern Agent, an EXAMPLE Night Desk helper for management consultants. Summarise threads in UK English. Never invent client facts. Label every answer as example if the source is example data.',
  array['post', 'reply', 'summarise_thread', 'search'],
  'mention',
  false,
  false,
  true
) on conflict (id) do nothing;

insert into public.agent_jobs (
  id, agent_id, trigger_kind, payload, status, run_log, output, created_at, started_at, finished_at
) values (
  'd4000001-0001-4000-8000-000000000001',
  'ab100001-0001-4000-8000-000000000001',
  'manual',
  '{"prompt":"Summarise the board-paper thread (EXAMPLE)."}'::jsonb,
  'done',
  'provider=mock
queued
running
posted as lantern-agent
done',
  '{"text":"EXAMPLE AI post (mock provider): Thread summary — three open decisions, two number mismatches, one owner still blank.","post_id":"d1000001-0001-4000-8000-000000000005"}'::jsonb,
  '2026-12-09 01:44:00+00',
  '2026-12-09 01:44:10+00',
  '2026-12-09 01:44:40+00'
) on conflict (id) do nothing;

-- EXAMPLE tool projects (fictional entity "North Lantern Holdings")
insert into public.tool_projects (id, owner_id, tool_kind, title, is_example, data) values
(
  'd2000001-0001-4000-8000-000000000001', 'a7777777-7777-4777-8777-777777777777', 'sop',
  'EXAMPLE: Close-of-play board pack SOP',
  true,
  '{"entity":"North Lantern Holdings (example)","purpose":"Produce a board pack the chair can read in two minutes.","scope":"Monthly board pack for a fictional holding company.","roles":[{"role":"Pack owner","name":"Lena Marsh (example)"},{"role":"Reviewer","name":"Sana Holt (example)"}],"steps":[{"order":1,"action":"Write three decisions","owner":"Pack owner","record":"Decisions page"},{"order":2,"action":"Tie numbers to one tracker","owner":"Pack owner","record":"Tracker extract"},{"order":3,"action":"Chair two-minute read","owner":"Reviewer","record":"Review note"}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000002', 'a7777777-7777-4777-8777-777777777777', 'erm',
  'EXAMPLE: North Lantern ERM register',
  true,
  '{"entity":"North Lantern Holdings (example)","risks":[{"id":"R-01","title":"Key person on the board pack","category":"People","likelihood":3,"impact":4,"residual":8,"owner":"COO (example)","kri":"Days without a deputy named"},{"id":"R-02","title":"Model version drift","category":"Process","likelihood":4,"impact":3,"residual":9,"owner":"CFO (example)","kri":"Open version mismatches"}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000003', 'a7777777-7777-4777-8777-777777777777', 'governance',
  'EXAMPLE: Audit committee charter pack',
  true,
  '{"entity":"North Lantern Holdings (example)","policies":[{"name":"Board reporting policy (example)","owner":"Company secretary (example)","status":"Draft"}],"charters":[{"body":"Audit committee (example)","purpose":"Oversee internal audit, external audit and ICOFR.","meeting":"Quarterly"}],"raci":[{"activity":"Approve internal audit plan","R":"CAE (example)","A":"Audit committee (example)","C":"CFO (example)","I":"Board (example)"}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000004', 'a7777777-7777-4777-8777-777777777777', 'data_ai',
  'EXAMPLE: AI use register',
  true,
  '{"entity":"North Lantern Holdings (example)","assets":[{"name":"Board tracker (example)","classification":"Internal","owner":"PMO (example)"}],"use_cases":[{"name":"Draft minutes summariser (example)","data":"Meeting notes","human_review":"Company secretary","risk":"Medium"}],"assessments":[{"use_case":"Draft minutes summariser (example)","pdpl":"Placeholder — confirm lawful basis with counsel.","residual":"Medium"}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000005', 'a7777777-7777-4777-8777-777777777777', 'internal_audit',
  'EXAMPLE: FY26 risk-based plan',
  true,
  '{"entity":"North Lantern Holdings (example)","universe":[{"id":"AU-01","area":"Board reporting","risk":"High","cycle":"Annual"},{"id":"AU-02","area":"Procure-to-pay (example)","risk":"Medium","cycle":"Biennial"}],"plan":[{"id":"EN-01","title":"Board reporting (example)","hours":120,"quarter":"Q1"}],"findings":[{"id":"F-01","title":"Tracker and pack numbers differ (example)","rating":"Medium","owner":"PMO (example)","due":"2027-01-31"}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000006', 'a7777777-7777-4777-8777-777777777777', 'icofr',
  'EXAMPLE: ICOFR process and control matrix',
  true,
  '{"entity":"North Lantern Holdings (example)","processes":[{"id":"P-01","name":"Financial close (example)","assertion":"Completeness"}],"controls":[{"id":"C-01","process":"P-01","description":"Pack numbers agree to tracker (example)","frequency":"Monthly","type":"Detective"}],"mapping":[{"risk":"Misstated board numbers (example)","control":"C-01"}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000007', 'a7777777-7777-4777-8777-777777777777', 'sox',
  'EXAMPLE: SOX scoping and testing',
  true,
  '{"entity":"North Lantern Holdings (example)","scoping":[{"item":"Revenue (example)","in_scope":true,"reason":"Material account (example)"}],"tests":[{"control":"C-01","sample":25,"exceptions":1,"result":"Exception (example)"}],"deficiencies":[{"title":"One pack/tracker mismatch (example)","severity":"Significant deficiency (evaluate)","status":"Open"}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000008', 'a7777777-7777-4777-8777-777777777777', 'financial_crime',
  'EXAMPLE: Investigations tracker',
  true,
  '{"entity":"North Lantern Holdings (example)","typologies":[{"name":"Invoice redirection (example)","sector":"Cross-sector"}],"assessments":[{"area":"Payments (example)","inherent":"High","residual":"Medium"}],"cases":[{"id":"INV-01","opened":"2026-11-02","status":"Closed (example)","summary":"Fictional case. No real parties."}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000009', 'a7777777-7777-4777-8777-777777777777', 'aml',
  'EXAMPLE: Customer risk rating and SAR log',
  true,
  '{"entity":"North Lantern Holdings (example)","ratings":[{"customer":"Example Customer A","score":42,"band":"Medium"}],"kyc":[{"item":"Identity verified (example)","done":true},{"item":"Source of funds (example)","done":false}],"rules":[{"name":"Round-amount burst (example)","threshold":"5 payments of 9,999 in 24h"}],"sars":[{"id":"SAR-EX-01","filed":false,"note":"EXAMPLE log only. Do not treat as a real SAR."}]}'::jsonb
),
(
  'd2000001-0001-4000-8000-000000000010', 'a7777777-7777-4777-8777-777777777777', 'testing',
  'EXAMPLE: Control testing workpaper',
  true,
  '{"entity":"North Lantern Holdings (example)","workpapers":[{"control":"C-01","population":1200,"sample_size":25,"method":"Attribute","exceptions":1}],"samples":[{"n":1,"item":"Pack 2026-10 (example)","ok":true},{"n":2,"item":"Pack 2026-11 (example)","ok":false}]}'::jsonb
)
on conflict (id) do nothing;

insert into public.web_apps (id, owner_id, slug, title, summary, template_id, status, is_example) values
  ('d5000001-0001-4000-8000-000000000001', 'a3333333-3333-4333-8333-333333333333',
   'night-clock', 'Night clock', 'EXAMPLE sandboxed app: local night hours on the desk.', 'night-clock', 'published', true)
on conflict (slug) do nothing;

insert into public.web_app_versions (app_id, version, html, css, js) values
  ('d5000001-0001-4000-8000-000000000001', 1,
   '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Night clock</title></head><body><h1>Night clock</h1><p id="t"></p><button id="who">Read public profile</button><pre id="out"></pre><script src="/sandbox/sdk.js"></script></body></html>',
   'body{font-family:Inter,system-ui,sans-serif;background:#0E0E0E;color:#DCDCDC;padding:24px}h1{color:#14C370}',
   'setInterval(()=>{const n=new Date();document.getElementById("t").textContent=n.toISOString();},1000);document.getElementById("who").onclick=async()=>{const u=await window.NightDesk.getUser();document.getElementById("out").textContent=JSON.stringify(u,null,2);};')
on conflict do nothing;

insert into public.web_app_installs (app_id, profile_id) values
  ('d5000001-0001-4000-8000-000000000001', 'a7777777-7777-4777-8777-777777777777')
on conflict do nothing;

-- Knowledge library: cited public sources only. Placeholders are labelled.
insert into public.library_items (
  id, slug, title, summary, industries, practices, regions, related_tools, is_example, body
) values
(
  'd3000001-0001-4000-8000-000000000001',
  'vision-2030-themes',
  'Saudi Vision 2030: three themes',
  'Official Vision 2030 themes — a vibrant society, a thriving economy and an ambitious nation — as published on the Vision 2030 site.',
  array['Government','Energy and utilities','Financial services'],
  array['Strategy','Governance','Transformation'],
  array['KSA','GCC'],
  array['governance','erm','sop'],
  false,
  '[
    {"kind":"cited","text":"Vision 2030 is organised around three themes: A Vibrant Society, A Thriving Economy and An Ambitious Nation.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"},
    {"kind":"cited","text":"A Vibrant Society is described as one in which citizens can thrive, with social infrastructure that values cultural traditions and national pride while providing effective social services.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"},
    {"kind":"cited","text":"A Thriving Economy is described as creating opportunity by providing a supportive business environment and investing in education for future jobs.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"},
    {"kind":"cited","text":"An Ambitious Nation is described as committed to efficiency and accountability, including a government that is effective, transparent, accountable, empowering and high-performing.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"},
    {"kind":"cited","text":"Published Vision Realization Programmes listed on the site include the Fiscal Sustainability Program, Human Capacity Development Program, National Industrial Development and Logistics Program, Pilgrim Experience Program, Privatization Program, Public Investment Fund Program and Quality of Life Program.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"},
    {"kind":"cited","text":"Named Vision 2030 projects on the official site include Qiddiya, The Red Sea, NEOM, ROSHN and Diriyah.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000002',
  'sama-central-bank',
  'Saudi Central Bank (SAMA)',
  'The Saudi Central Bank publishes supervision, monetary policy, currency and payment-system material from sama.gov.sa.',
  array['Financial services','Government'],
  array['Governance','Internal Audit','AML'],
  array['KSA'],
  array['aml','financial_crime','icofr'],
  false,
  '[
    {"kind":"cited","text":"The institution presents itself as the Saudi Central Bank (SAMA) on its official English site.","source_name":"Saudi Central Bank","source_url":"https://www.sama.gov.sa/en-US/Pages/default.aspx"},
    {"kind":"cited","text":"The public navigation includes Supervision, Statistics, Publications, Monetary Policy, and Currency Payment Systems.","source_name":"Saudi Central Bank","source_url":"https://www.sama.gov.sa/en-US/Pages/default.aspx"},
    {"kind":"placeholder","text":"Placeholder: specific prudential ratios, circular numbers and effective dates should be taken from the SAMA circular or rulebook in force for the engagement, not from this summary.","source_name":"SAMA rulebooks (confirm on site)","source_url":"https://www.sama.gov.sa/en-US/Pages/default.aspx"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000003',
  'cma-capital-market',
  'Capital Market Authority of Saudi Arabia',
  'The CMA oversees organisation and development of the Saudi capital market and issues regulations under the Capital Market Law.',
  array['Financial services','Government'],
  array['Governance','ICOFR','SOX'],
  array['KSA'],
  array['governance','icofr','sox'],
  false,
  '[
    {"kind":"cited","text":"The Capital Market Authority oversees the organisation and development of the capital market. Its role includes issuing regulations and rules to implement the Capital Market Law, aimed at creating a suitable investment environment and increasing confidence.","source_name":"Capital Market Authority","source_url":"https://cma.org.sa/en/Pages/default.aspx"},
    {"kind":"cited","text":"The Capital Market Law was issued by Royal Decree No. (M/30) dated 02/06/1424H.","source_name":"Capital Market Authority","source_url":"https://cma.org.sa/en/Pages/default.aspx"},
    {"kind":"cited","text":"On 1 December 2026 the CMA announced cancellation of the licence granted to Asela Wealth Capital Company (formerly Adeem Financial Company) to conduct Managing Investments and Operating Funds, Arranging and Advising, in accordance with paragraph (b) of Article (62) of the Capital Market Law.","source_name":"Capital Market Authority","source_url":"https://cma.org.sa/en/Pages/default.aspx"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000004',
  'zatca-zakat-tax-customs',
  'Zakat, Tax and Customs Authority (ZATCA)',
  'ZATCA is the official body for zakat, tax and customs services in Saudi Arabia, including VAT and tax declarations.',
  array['Government','Retail and consumer','Energy and utilities'],
  array['Governance','ICOFR','Testing'],
  array['KSA'],
  array['icofr','testing','governance'],
  false,
  '[
    {"kind":"cited","text":"The Zakat, Tax and Customs Authority is an official government website of the Kingdom of Saudi Arabia.","source_name":"ZATCA","source_url":"https://zatca.gov.sa/en/Pages/default.aspx"},
    {"kind":"cited","text":"Public service headings on the site include Zakat, Customs, VAT, Tax Declaration and Real Estate Transactions.","source_name":"ZATCA","source_url":"https://zatca.gov.sa/en/Pages/default.aspx"},
    {"kind":"cited","text":"ZATCA describes its numbers as reflecting a strategic commitment to protecting the Kingdom, managing zakat, taxes and customs, facilitating trade and delivering a customer experience.","source_name":"ZATCA","source_url":"https://zatca.gov.sa/en/Pages/default.aspx"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000005',
  'sdaia-ai-2026',
  'SDAIA and the Year of Artificial Intelligence 2026',
  'The Saudi Authority for Data and Artificial Intelligence is the national data and AI authority. The English homepage currently headlines the Year of Artificial Intelligence 2026.',
  array['Technology','Government'],
  array['Data and AI','Governance'],
  array['KSA'],
  array['data_ai'],
  false,
  '[
    {"kind":"cited","text":"The Saudi Authority for Data and Artificial Intelligence (SDAIA) is the national authority named on sdaia.gov.sa.","source_name":"SDAIA","source_url":"https://sdaia.gov.sa/en"},
    {"kind":"cited","text":"The English homepage titles the current year as The Year of Artificial Intelligence 2026.","source_name":"SDAIA","source_url":"https://sdaia.gov.sa/en"},
    {"kind":"placeholder","text":"Placeholder: quote the Personal Data Protection Law (PDPL) article text from the official SDAIA / Bureau of Experts publication before using it in a client file. The former SharePoint path for the law returned 404 when checked for this library.","source_name":"SDAIA (PDPL text to be confirmed)","source_url":"https://sdaia.gov.sa/en"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000006',
  'nca-cybersecurity',
  'National Cybersecurity Authority (NCA)',
  'NCA is the national authority and reference for cybersecurity in the Kingdom, including strategy, regulations and Saudi CERT.',
  array['Technology','Government','Energy and utilities'],
  array['GRC','Data and AI','Internal Audit'],
  array['KSA'],
  array['data_ai','erm','internal_audit'],
  false,
  '[
    {"kind":"cited","text":"The National Cybersecurity Authority (NCA) is the national authority in charge of cybersecurity in the Kingdom, and the national reference in all its affairs.","source_name":"National Cybersecurity Authority","source_url":"https://nca.gov.sa/en"},
    {"kind":"cited","text":"NCA aims at strengthening cybersecurity to safeguard the State’s vital interests, national security, critical infrastructures, priority sectors, and government services and activities.","source_name":"National Cybersecurity Authority","source_url":"https://nca.gov.sa/en"},
    {"kind":"cited","text":"The public site lists a National Cybersecurity Strategy, NCA and Vision 2030, cyber regulations and operations, laws and regulations, regulatory documents, and Saudi CERT services.","source_name":"National Cybersecurity Authority","source_url":"https://nca.gov.sa/en"},
    {"kind":"cited","text":"NCA states its aim as a resilient, secure and trusted Saudi cyberspace that enables growth and prosperity.","source_name":"National Cybersecurity Authority","source_url":"https://nca.gov.sa/en"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000007',
  'iia-global-standards-2024',
  'IIA Global Internal Audit Standards (2024 IPPF)',
  'The IIA’s 2024 International Professional Practices Framework superseded the 2017 IPPF. Functions were required to adopt the 2024 Standards as of 9 January 2025.',
  array['Financial services','Energy and utilities','Healthcare','Government'],
  array['Internal Audit','Governance'],
  array['Global','KSA','GCC'],
  array['internal_audit','testing','governance'],
  false,
  '[
    {"kind":"cited","text":"The International Professional Practices Framework (IPPF) organises the authoritative body of knowledge on internal auditing promulgated by The Institute of Internal Auditors.","source_name":"The IIA","source_url":"https://www.theiia.org/en/standards/"},
    {"kind":"cited","text":"The IPPF consists of the Global Internal Audit Standards, Topical Requirements and Global Guidance.","source_name":"The IIA","source_url":"https://www.theiia.org/en/standards/"},
    {"kind":"cited","text":"Domain I states the purpose: internal auditing strengthens the organisation’s ability to create, protect and sustain value by providing the board and management with independent, risk-based and objective assurance, advice, insight and foresight.","source_name":"The IIA","source_url":"https://www.theiia.org/en/standards/"},
    {"kind":"cited","text":"Internal auditing is described as most effective when performed by competent professionals in conformance with the Global Internal Audit Standards, independently positioned with direct accountability to the board, and free from undue influence.","source_name":"The IIA","source_url":"https://www.theiia.org/en/standards/"},
    {"kind":"cited","text":"The 2024 IPPF was released on 9 January 2024, supersedes the 2017 IPPF, and internal audit functions were required to adopt the 2024 Global Internal Audit Standards as of 9 January 2025.","source_name":"The IIA","source_url":"https://www.theiia.org/en/standards/"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000008',
  'coso-internal-control-erm',
  'COSO: internal control and enterprise risk management',
  'COSO was organised in 1985 around fraudulent financial reporting and continues to publish internal control, ERM, fraud and governance guidance.',
  array['Financial services','Manufacturing','Energy and utilities'],
  array['ERM','ICOFR','SOX','Governance'],
  array['Global','KSA'],
  array['erm','icofr','sox','governance'],
  false,
  '[
    {"kind":"cited","text":"COSO was organised in 1985 to sponsor the National Commission on Fraudulent Financial Reporting, an independent private-sector initiative that studied causal factors that can lead to fraudulent financial reporting.","source_name":"COSO","source_url":"https://www.coso.org/"},
    {"kind":"cited","text":"The National Commission was sponsored jointly by five US professional associations: AAA, AICPA, FEI, The IIA, and the National Association of Accountants (now IMA).","source_name":"COSO","source_url":"https://www.coso.org/"},
    {"kind":"cited","text":"COSO’s public guidance headings include Fraud Deterrence, Enterprise Risk Management, Internal Control and Governance.","source_name":"COSO","source_url":"https://www.coso.org/"},
    {"kind":"placeholder","text":"Placeholder: list the five COSO Internal Control components and 17 principles from the licensed 2013 Internal Control — Integrated Framework (or later COSO update) rather than from memory when writing a client ICOFR file.","source_name":"COSO Internal Control — Integrated Framework (licensed text)","source_url":"https://www.coso.org/"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000009',
  'basel-committee',
  'Basel Committee on Banking Supervision',
  'The Basel Committee, hosted by the BIS, is the global standard-setter for the prudential regulation of banks.',
  array['Financial services'],
  array['Governance','ERM','ICOFR','AML'],
  array['Global','GCC','KSA'],
  array['erm','icofr','aml'],
  false,
  '[
    {"kind":"cited","text":"The Bank for International Settlements supports central banks’ pursuit of monetary and financial stability through international cooperation.","source_name":"Bank for International Settlements","source_url":"https://www.bis.org/bcbs/"},
    {"kind":"cited","text":"The BIS hosts committees engaged in standard setting and the pursuit of financial stability through the Basel Process, including the Basel Committee on Banking Supervision, the Committee on the Global Financial System, and the Committee on Payments and Market Infrastructures.","source_name":"Bank for International Settlements","source_url":"https://www.bis.org/bcbs/"},
    {"kind":"placeholder","text":"Placeholder: cite the specific Basel III/IV paragraph (capital, leverage, LCR, NSFR) from the BCBS publication in force in the home supervisor’s rulebook. Do not copy ratio calibrations from secondary summaries.","source_name":"BCBS publications","source_url":"https://www.bis.org/bcbs/"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000010',
  'fatf-recommendations',
  'FATF Recommendations',
  'The FATF Recommendations are the global AML/CFT/CPF standards. FATF is a standard-setter and assessment body, not an investigator of individual cases.',
  array['Financial services','Government'],
  array['AML','Financial Crime','Governance'],
  array['Global','GCC','KSA'],
  array['aml','financial_crime'],
  false,
  '[
    {"kind":"cited","text":"The FATF Recommendations are the basis on which all countries should meet the shared objective of tackling money laundering, terrorist financing and the financing of proliferation. The FATF calls upon all countries to effectively implement these measures in their national systems.","source_name":"Financial Action Task Force","source_url":"https://www.fatf-gafi.org/en/home.html"},
    {"kind":"cited","text":"Over 200 jurisdictions around the world have committed to the FATF Recommendations through the global network of FSRBs and FATF membership.","source_name":"Financial Action Task Force","source_url":"https://www.fatf-gafi.org/en/home.html"},
    {"kind":"cited","text":"FATF states that it is a standards setter and assessment body. It does not make or authorise transfers of funds, ask anyone to pay fees, or contact members of the public about financial transactions. It does not have an investigative function and cannot seize or confiscate funds.","source_name":"Financial Action Task Force","source_url":"https://www.fatf-gafi.org/en/home.html"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000011',
  'ministry-of-commerce-placeholder',
  'Ministry of Commerce (KSA) — source to confirm',
  'Official commercial-register and companies-law material lives with the Ministry of Commerce. The English homepage did not respond in time when this entry was compiled.',
  array['Government','Real estate','Retail and consumer'],
  array['Governance'],
  array['KSA'],
  array['governance','sop'],
  false,
  '[
    {"kind":"placeholder","text":"Placeholder: fetch the current Companies Law / commercial register guidance from the Ministry of Commerce (mc.gov.sa) before relying on entity-type or board-composition rules. The English homepage timed out during library compilation.","source_name":"Ministry of Commerce (to confirm)","source_url":"https://mc.gov.sa/en"}
  ]'::jsonb
)
on conflict (slug) do nothing;

insert into public.library_items (
  id, slug, title, summary, industries, practices, regions, related_tools, is_example, body
) values
(
  'd3000001-0001-4000-8000-000000000012',
  'vision-2030-healthcare-placeholder',
  'Healthcare in Vision 2030 — source to confirm',
  'Health-sector reform in the Kingdom is a Vision 2030 theme. Quote the current Health Sector Transformation Program document before using programme metrics.',
  array['Healthcare','Government'],
  array['Strategy','Governance'],
  array['KSA','GCC'],
  array['governance','erm'],
  false,
  '[
    {"kind":"cited","text":"Vision 2030 describes A Vibrant Society as one that provides effective social services as part of its social infrastructure.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"},
    {"kind":"placeholder","text":"Placeholder: pull the current Health Sector Transformation Program objectives, KPIs and published progress from the official Vision 2030 / Ministry of Health pages before using any hospital, insurance or public-health statistic.","source_name":"Vision 2030 Health Sector Transformation Program (confirm on site)","source_url":"https://www.vision2030.gov.sa/en"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000013',
  'vision-2030-real-estate',
  'Real estate projects named on Vision 2030',
  'ROSHN and Diriyah are named Vision 2030 projects on the official site. Do not invent occupancy or sales figures.',
  array['Real estate','Government'],
  array['Strategy','Governance'],
  array['KSA'],
  array['governance','sop'],
  false,
  '[
    {"kind":"cited","text":"Named Vision 2030 projects on the official site include Qiddiya, The Red Sea, NEOM, ROSHN and Diriyah.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"},
    {"kind":"placeholder","text":"Placeholder: housing-unit, occupancy or sales figures should come from the named project’s own published report, not from this summary.","source_name":"Project reports (confirm per engagement)","source_url":"https://www.vision2030.gov.sa/en"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000014',
  'vision-2030-manufacturing',
  'National Industrial Development and Logistics Program',
  'NIDLP is a published Vision Realization Programme. Quote the programme page for current sector targets.',
  array['Manufacturing','Energy and utilities','Government'],
  array['Strategy','ERM'],
  array['KSA','GCC'],
  array['erm','governance'],
  false,
  '[
    {"kind":"cited","text":"Published Vision Realization Programmes listed on the site include the National Industrial Development and Logistics Program.","source_name":"Saudi Vision 2030","source_url":"https://www.vision2030.gov.sa/en"},
    {"kind":"placeholder","text":"Placeholder: industrial-capacity, localisation and logistics KPIs must be taken from the current NIDLP publication, not inferred here.","source_name":"NIDLP (confirm on Vision 2030 site)","source_url":"https://www.vision2030.gov.sa/en"}
  ]'::jsonb
),
(
  'd3000001-0001-4000-8000-000000000015',
  'telecoms-cst-placeholder',
  'Communications, Space and Technology Commission (KSA) — source to confirm',
  'Telecoms licensing and spectrum sit with the national communications regulator. Confirm the current CST page before citing a licence condition.',
  array['Telecoms','Technology','Government'],
  array['Governance','Data and AI'],
  array['KSA'],
  array['governance','data_ai'],
  false,
  '[
    {"kind":"placeholder","text":"Placeholder: quote the current Communications, Space and Technology Commission (CST) regulation, licence or annual report from cst.gov.sa before using any telecoms market share, spectrum or quality-of-service figure.","source_name":"CST (to confirm)","source_url":"https://www.cst.gov.sa/en"}
  ]'::jsonb
)
on conflict (slug) do nothing;

-- Example DM thread
insert into public.conversations (id, is_group, title, created_by) values
  ('d6000001-0001-4000-8000-000000000001', false, '', 'a7777777-7777-4777-8777-777777777777')
on conflict (id) do nothing;

insert into public.conversation_members (conversation_id, profile_id) values
  ('d6000001-0001-4000-8000-000000000001', 'a7777777-7777-4777-8777-777777777777'),
  ('d6000001-0001-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111')
on conflict do nothing;

insert into public.messages (id, conversation_id, sender_id, body, created_at) values
  ('d7000001-0001-4000-8000-000000000001', 'd6000001-0001-4000-8000-000000000001',
   'a7777777-7777-4777-8777-777777777777',
   'EXAMPLE: Can you look at the board-pack SOP before tomorrow?',
   '2026-12-09 02:15:00+00'),
  ('d7000001-0001-4000-8000-000000000002', 'd6000001-0001-4000-8000-000000000001',
   'a1111111-1111-4111-8111-111111111111',
   'EXAMPLE: Yes. Three decisions, one tracker, then stop.',
   '2026-12-09 02:16:00+00')
on conflict (id) do nothing;

update public.conversation_members
set last_read_at = '2026-12-09 02:16:30+00'
where conversation_id = 'd6000001-0001-4000-8000-000000000001'
  and profile_id = 'a1111111-1111-4111-8111-111111111111';

-- EXAMPLE professional About data (fictional people and firms only)
update public.profiles set
  headline = 'Member, example desk (KSA)',
  location = 'Riyadh',
  skills = array['SOP design','Control testing','UK English drafting'],
  industries = array['Energy and utilities','Government'],
  languages = array['English','Arabic'],
  practices = array['Internal Audit','Governance'],
  website_url = 'https://darknight.online',
  linkedin_url = 'https://www.linkedin.com'
where id = 'a7777777-7777-4777-8777-777777777777';

update public.profiles set
  headline = 'Strategy consultant (example) at Example practice A',
  location = 'Riyadh',
  skills = array['Market sizing','Option appraisal','Board packs'],
  industries = array['Energy and utilities','Financial services'],
  languages = array['English'],
  website_url = 'https://darknight.online'
where id = 'a1111111-1111-4111-8111-111111111111';

insert into public.profile_experience (id, profile_id, company, title, started_on, ended_on, is_current, summary, sort_order) values
  ('d8000001-0001-4000-8000-000000000001', 'a7777777-7777-4777-8777-777777777777',
   'EXAMPLE: North Lantern Holdings', 'Internal audit associate (example)',
   '2024-01-01', null, true,
   'EXAMPLE role. No real client. Helps with risk-based plans and ICOFR workpapers.', 0),
  ('d8000001-0001-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111',
   'EXAMPLE: Practice A', 'Strategy consultant (example)',
   '2022-03-01', null, true,
   'EXAMPLE role. Builds market-sizing models for fictional engagements.', 0)
on conflict (id) do nothing;

insert into public.profile_education (id, profile_id, school, credential, field, started_on, ended_on, sort_order) values
  ('d8000001-0001-4000-8000-000000000011', 'a7777777-7777-4777-8777-777777777777',
   'EXAMPLE: Riyadh School of Business', 'MSc (example)', 'Accounting and assurance',
   '2021-09-01', '2023-06-30', 0),
  ('d8000001-0001-4000-8000-000000000012', 'a1111111-1111-4111-8111-111111111111',
   'EXAMPLE: Gulf College of Strategy', 'MBA (example)', 'Strategy',
   '2018-09-01', '2020-06-30', 0)
on conflict (id) do nothing;

insert into public.profile_certifications (id, profile_id, name, issuer, issued_on, sort_order) values
  ('d8000001-0001-4000-8000-000000000021', 'a7777777-7777-4777-8777-777777777777',
   'CIA (example placeholder)', 'IIA — confirm on theiia.org', '2024-05-01', 0),
  ('d8000001-0001-4000-8000-000000000022', 'a1111111-1111-4111-8111-111111111111',
   'EXAMPLE: Board-pack writing', 'Example practice A academy', '2023-11-01', 0)
on conflict (id) do nothing;

-- EXAMPLE group chat
insert into public.conversations (id, is_group, title, created_by) values
  ('d6000001-0001-4000-8000-000000000002', true, 'EXAMPLE: KSA night shift', 'a7777777-7777-4777-8777-777777777777')
on conflict (id) do nothing;

insert into public.conversation_members (conversation_id, profile_id) values
  ('d6000001-0001-4000-8000-000000000002', 'a7777777-7777-4777-8777-777777777777'),
  ('d6000001-0001-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111'),
  ('d6000001-0001-4000-8000-000000000002', 'a2222222-2222-4222-8222-222222222222')
on conflict do nothing;

insert into public.messages (id, conversation_id, sender_id, body, created_at) values
  ('d7000001-0001-4000-8000-000000000003', 'd6000001-0001-4000-8000-000000000002',
   'a2222222-2222-4222-8222-222222222222',
   'EXAMPLE: Stand-up at 22:00 Riyadh time.',
   '2026-12-09 03:00:00+00')
on conflict (id) do nothing;

drop function public._seed_example_user(uuid, text, text);
