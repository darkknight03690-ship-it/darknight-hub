-- EXAMPLE CONTENT ONLY.
-- Every person, toolkit, article, publication, discussion, count, version and
-- date below is fictional prototype data. Do not treat it as real members or
-- statistics. Hosted projects may skip this file (see SETUP.md).

create extension if not exists pgcrypto with schema extensions;

create or replace function public._seed_example_user(
  p_id uuid,
  p_email text,
  p_name text
) returns void
language plpgsql
as $$
begin
  insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token,
    email_change,
    email_change_token_new,
    email_change_token_current
  ) values (
    '00000000-0000-0000-0000-000000000000',
    p_id,
    'authenticated',
    'authenticated',
    p_email,
    extensions.crypt('example-only-not-a-login', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('name', p_name),
    now(),
    now(),
    '',
    '',
    '',
    '',
    ''
  )
  on conflict (id) do nothing;

  insert into auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  ) values (
    p_id,
    p_id,
    jsonb_build_object('sub', p_id::text, 'email', p_email),
    'email',
    p_id::text,
    now(),
    now(),
    now()
  )
  on conflict do nothing;
end;
$$;

select public._seed_example_user('a1111111-1111-4111-8111-111111111111', 'lena.marsh@example.invalid', 'Lena Marsh');
select public._seed_example_user('a2222222-2222-4222-8222-222222222222', 'omar.vale@example.invalid', 'Omar Vale');
select public._seed_example_user('a3333333-3333-4333-8333-333333333333', 'sana.holt@example.invalid', 'Sana Holt');
select public._seed_example_user('a4444444-4444-4444-8444-444444444444', 'theo.lind@example.invalid', 'Theo Lind');
select public._seed_example_user('a5555555-5555-4555-8555-555555555555', 'rhea.castel@example.invalid', 'Rhea Castel');
select public._seed_example_user('a6666666-6666-4666-8666-666666666666', 'jonas.ferro@example.invalid', 'Jonas Ferro');

update public.profiles set
  slug = 'lena-marsh',
  name = 'Lena Marsh',
  role_title = 'Strategy consultant (example)',
  base = 'Example City A',
  initials = 'LM',
  bio = 'Builds market-sizing and option-appraisal models. Writes about the last 48 hours before a board paper.',
  practices = array['Strategy','Commercial Due Diligence'],
  app_role = 'author',
  is_example = true,
  joined_at = '2025-03-14 21:00:00+00'
where id = 'a1111111-1111-4111-8111-111111111111';

update public.profiles set
  slug = 'omar-vale',
  name = 'Omar Vale',
  role_title = 'Internal audit manager (example)',
  base = 'Example City B',
  initials = 'OV',
  bio = 'Audit programmes, sampling worksheets and committee-ready reporting packs.',
  practices = array['Internal Audit','GRC'],
  app_role = 'author',
  is_example = true,
  joined_at = '2025-05-02 22:00:00+00'
where id = 'a2222222-2222-4222-8222-222222222222';

update public.profiles set
  slug = 'sana-holt',
  name = 'Sana Holt',
  role_title = 'Operations and transformation lead (example)',
  base = 'Example City C',
  initials = 'SH',
  bio = 'Operating-model maps, PMO trackers and the steerco pack that actually gets read.',
  practices = array['Operations','Transformation'],
  app_role = 'editor',
  is_example = true,
  joined_at = '2025-06-21 20:30:00+00'
where id = 'a3333333-3333-4333-8333-333333333333';

update public.profiles set
  slug = 'theo-lind',
  name = 'Theo Lind',
  role_title = 'Data and AI adviser (example)',
  base = 'Example City D',
  initials = 'TL',
  bio = 'Analytics checklists and AI-use registers for assurance and strategy teams.',
  practices = array['Data and AI','GRC'],
  app_role = 'author',
  is_example = true,
  joined_at = '2025-08-09 23:10:00+00'
where id = 'a4444444-4444-4444-8444-444444444444';

update public.profiles set
  slug = 'rhea-castel',
  name = 'Rhea Castel',
  role_title = 'Due diligence analyst (example)',
  base = 'Example City E',
  initials = 'RC',
  bio = 'Commercial due diligence workplans and red-flag checklists for tight deal timetables.',
  practices = array['Commercial Due Diligence','Strategy'],
  app_role = 'author',
  is_example = true,
  joined_at = '2025-10-30 01:20:00+00'
where id = 'a5555555-5555-4555-8555-555555555555';

update public.profiles set
  slug = 'jonas-ferro',
  name = 'Jonas Ferro',
  role_title = 'GRC consultant (example)',
  base = 'Example City F',
  initials = 'JF',
  bio = 'Risk registers, control libraries and regulatory mapping templates.',
  practices = array['GRC','Internal Audit'],
  app_role = 'author',
  is_example = true,
  joined_at = '2026-01-18 21:45:00+00'
where id = 'a6666666-6666-4666-8666-666666666666';

-- Toolkits (approved example library)
insert into public.toolkits (
  id, slug, title, practice, format, sector, summary, overview, version, licence,
  author_id, status, governance_ack, lanterns, adapts, is_example, updated_at, created_at
) values
(
  'b1000001-0001-4000-8000-000000000001', 'steerco-pack', 'Steerco Pack Builder',
  'Transformation', 'PowerPoint', 'Cross-sector',
  'A 12-slide steering committee pack: status on one page, decisions needed, risks, and a clean appendix.',
  array[
    'Built for the night before the steerco. Start from the decisions you need, not from last month''s deck.',
    'Each slide has a one-line purpose note and a worked example using fictional data. Delete the notes before you send.'
  ],
  '3.2', 'CC BY 4.0', 'a3333333-3333-4333-8333-333333333333',
  'approved', true, 184, 61, true, '2026-11-28', '2026-02-11'
),
(
  'b1000001-0001-4000-8000-000000000002', 'market-sizing', 'Market Sizing Model',
  'Strategy', 'Excel', 'Cross-sector',
  'Top-down and bottom-up sizing in one workbook, with a triangulation sheet and sensitivity table.',
  '{}', '2.4', 'CC BY 4.0', 'a1111111-1111-4111-8111-111111111111',
  'approved', true, 172, 58, true, '2026-11-19', '2026-04-01'
),
(
  'b1000001-0001-4000-8000-000000000003', 'ia-programme', 'Risk-Based Audit Programme',
  'Internal Audit', 'Word', 'Financial services',
  'Audit programme template from planning memo to fieldwork steps, with a risk and control matrix link.',
  '{}', '4.0', 'CC BY-SA 4.0', 'a2222222-2222-4222-8222-222222222222',
  'approved', true, 156, 49, true, '2026-11-12', '2025-09-01'
),
(
  'b1000001-0001-4000-8000-000000000004', 'sampling-sheet', 'Sampling Worksheet',
  'Internal Audit', 'Excel', 'Cross-sector',
  'Sample size calculator with attribute and monetary-unit options, and an audit trail of selections.',
  '{}', '1.6', 'CC BY 4.0', 'a2222222-2222-4222-8222-222222222222',
  'approved', true, 133, 44, true, '2026-10-30', '2026-01-15'
),
(
  'b1000001-0001-4000-8000-000000000005', 'rcm-library', 'Risk and Control Library',
  'GRC', 'Excel', 'Financial services',
  'A starter library of risks and controls with owners, frequency and test steps you can map to your framework.',
  '{}', '2.1', 'CC BY-SA 4.0', 'a6666666-6666-4666-8666-666666666666',
  'approved', true, 121, 40, true, '2026-10-22', '2026-03-01'
),
(
  'b1000001-0001-4000-8000-000000000006', 'reg-mapping', 'Regulatory Mapping Template',
  'GRC', 'Excel', 'Public sector',
  'Map requirements to policies, controls and evidence, with a gap view for the compliance committee.',
  '{}', '1.3', 'CC BY-NC 4.0', 'a6666666-6666-4666-8666-666666666666',
  'approved', true, 98, 31, true, '2026-09-27', '2026-05-01'
),
(
  'b1000001-0001-4000-8000-000000000007', 'pmo-tracker', 'PMO Tracker',
  'Transformation', 'Excel', 'Public sector',
  'Milestones, RAID log and benefits in one tracker that feeds the steerco pack.',
  '{}', '2.8', 'CC BY 4.0', 'a3333333-3333-4333-8333-333333333333',
  'approved', true, 141, 52, true, '2026-11-05', '2026-02-20'
),
(
  'b1000001-0001-4000-8000-000000000008', 'opmodel-canvas', 'Operating Model Canvas',
  'Operations', 'Framework', 'Healthcare',
  'A one-page canvas covering processes, people, technology, governance and location, with prompts.',
  '{}', '1.9', 'CC BY 4.0', 'a3333333-3333-4333-8333-333333333333',
  'approved', true, 109, 37, true, '2026-10-11', '2026-04-12'
),
(
  'b1000001-0001-4000-8000-000000000009', 'analytics-checklist', 'Full-Population Analytics Checklist',
  'Data and AI', 'Checklist', 'Retail and consumer',
  'Steps to test a whole population instead of a sample: data request, completeness checks, exceptions.',
  '{}', '1.4', 'CC BY 4.0', 'a4444444-4444-4444-8444-444444444444',
  'approved', true, 92, 28, true, '2026-11-21', '2026-06-01'
),
(
  'b1000001-0001-4000-8000-000000000010', 'ai-register', 'AI Use Register',
  'Data and AI', 'Excel', 'Technology',
  'Record each AI use case with owner, data used, human review step and risk rating.',
  '{}', '1.1', 'CC BY-SA 4.0', 'a4444444-4444-4444-8444-444444444444',
  'approved', true, 87, 26, true, '2026-11-02', '2026-08-01'
),
(
  'b1000001-0001-4000-8000-000000000011', 'cdd-workplan', 'Commercial Due Diligence Workplan',
  'Commercial Due Diligence', 'Word', 'Industrials',
  'A two-week workplan with interview guides, data request list and a red-flag log.',
  '{}', '2.0', 'CC BY-NC 4.0', 'a5555555-5555-4555-8555-555555555555',
  'approved', true, 104, 33, true, '2026-10-18', '2026-05-20'
),
(
  'b1000001-0001-4000-8000-000000000012', 'option-appraisal', 'Option Appraisal Framework',
  'Strategy', 'Framework', 'Energy and utilities',
  'Score strategic options against weighted criteria, with a sensitivity view and a one-slide summary.',
  '{}', '1.7', 'CC BY 4.0', 'a1111111-1111-4111-8111-111111111111',
  'approved', true, 95, 30, true, '2026-09-14', '2026-03-18'
),
(
  'b1000001-0001-4000-8000-000000000013', 'board-paper-check', '2 am Board Paper Check',
  'Strategy', 'Checklist', 'Cross-sector',
  'Twenty checks before a board paper goes out: numbers tie, asks are clear, appendix is optional.',
  '{}', '1.2', 'CC BY 4.0', 'a1111111-1111-4111-8111-111111111111',
  'approved', true, 118, 41, true, '2026-11-25', '2026-09-01'
);

insert into public.toolkit_contributors (toolkit_id, profile_id) values
  ('b1000001-0001-4000-8000-000000000001', 'a3333333-3333-4333-8333-333333333333'),
  ('b1000001-0001-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111'),
  ('b1000001-0001-4000-8000-000000000001', 'a2222222-2222-4222-8222-222222222222'),
  ('b1000001-0001-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111'),
  ('b1000001-0001-4000-8000-000000000002', 'a5555555-5555-4555-8555-555555555555'),
  ('b1000001-0001-4000-8000-000000000003', 'a2222222-2222-4222-8222-222222222222'),
  ('b1000001-0001-4000-8000-000000000003', 'a6666666-6666-4666-8666-666666666666'),
  ('b1000001-0001-4000-8000-000000000004', 'a2222222-2222-4222-8222-222222222222'),
  ('b1000001-0001-4000-8000-000000000004', 'a4444444-4444-4444-8444-444444444444'),
  ('b1000001-0001-4000-8000-000000000005', 'a6666666-6666-4666-8666-666666666666'),
  ('b1000001-0001-4000-8000-000000000005', 'a2222222-2222-4222-8222-222222222222'),
  ('b1000001-0001-4000-8000-000000000006', 'a6666666-6666-4666-8666-666666666666'),
  ('b1000001-0001-4000-8000-000000000007', 'a3333333-3333-4333-8333-333333333333'),
  ('b1000001-0001-4000-8000-000000000008', 'a3333333-3333-4333-8333-333333333333'),
  ('b1000001-0001-4000-8000-000000000008', 'a1111111-1111-4111-8111-111111111111'),
  ('b1000001-0001-4000-8000-000000000009', 'a4444444-4444-4444-8444-444444444444'),
  ('b1000001-0001-4000-8000-000000000009', 'a2222222-2222-4222-8222-222222222222'),
  ('b1000001-0001-4000-8000-000000000010', 'a4444444-4444-4444-8444-444444444444'),
  ('b1000001-0001-4000-8000-000000000010', 'a6666666-6666-4666-8666-666666666666'),
  ('b1000001-0001-4000-8000-000000000011', 'a5555555-5555-4555-8555-555555555555'),
  ('b1000001-0001-4000-8000-000000000011', 'a1111111-1111-4111-8111-111111111111'),
  ('b1000001-0001-4000-8000-000000000012', 'a1111111-1111-4111-8111-111111111111'),
  ('b1000001-0001-4000-8000-000000000013', 'a1111111-1111-4111-8111-111111111111'),
  ('b1000001-0001-4000-8000-000000000013', 'a3333333-3333-4333-8333-333333333333');

insert into public.toolkit_related (toolkit_id, related_id) values
  ('b1000001-0001-4000-8000-000000000001', 'b1000001-0001-4000-8000-000000000007'),
  ('b1000001-0001-4000-8000-000000000001', 'b1000001-0001-4000-8000-000000000013'),
  ('b1000001-0001-4000-8000-000000000001', 'b1000001-0001-4000-8000-000000000008'),
  ('b1000001-0001-4000-8000-000000000002', 'b1000001-0001-4000-8000-000000000011'),
  ('b1000001-0001-4000-8000-000000000002', 'b1000001-0001-4000-8000-000000000012'),
  ('b1000001-0001-4000-8000-000000000003', 'b1000001-0001-4000-8000-000000000004'),
  ('b1000001-0001-4000-8000-000000000003', 'b1000001-0001-4000-8000-000000000005'),
  ('b1000001-0001-4000-8000-000000000004', 'b1000001-0001-4000-8000-000000000003'),
  ('b1000001-0001-4000-8000-000000000004', 'b1000001-0001-4000-8000-000000000009'),
  ('b1000001-0001-4000-8000-000000000005', 'b1000001-0001-4000-8000-000000000006'),
  ('b1000001-0001-4000-8000-000000000005', 'b1000001-0001-4000-8000-000000000003'),
  ('b1000001-0001-4000-8000-000000000006', 'b1000001-0001-4000-8000-000000000005'),
  ('b1000001-0001-4000-8000-000000000006', 'b1000001-0001-4000-8000-000000000010'),
  ('b1000001-0001-4000-8000-000000000007', 'b1000001-0001-4000-8000-000000000001'),
  ('b1000001-0001-4000-8000-000000000007', 'b1000001-0001-4000-8000-000000000008'),
  ('b1000001-0001-4000-8000-000000000008', 'b1000001-0001-4000-8000-000000000007'),
  ('b1000001-0001-4000-8000-000000000008', 'b1000001-0001-4000-8000-000000000001'),
  ('b1000001-0001-4000-8000-000000000009', 'b1000001-0001-4000-8000-000000000004'),
  ('b1000001-0001-4000-8000-000000000009', 'b1000001-0001-4000-8000-000000000010'),
  ('b1000001-0001-4000-8000-000000000010', 'b1000001-0001-4000-8000-000000000006'),
  ('b1000001-0001-4000-8000-000000000010', 'b1000001-0001-4000-8000-000000000009'),
  ('b1000001-0001-4000-8000-000000000011', 'b1000001-0001-4000-8000-000000000002'),
  ('b1000001-0001-4000-8000-000000000011', 'b1000001-0001-4000-8000-000000000012'),
  ('b1000001-0001-4000-8000-000000000012', 'b1000001-0001-4000-8000-000000000002'),
  ('b1000001-0001-4000-8000-000000000012', 'b1000001-0001-4000-8000-000000000011'),
  ('b1000001-0001-4000-8000-000000000013', 'b1000001-0001-4000-8000-000000000001'),
  ('b1000001-0001-4000-8000-000000000013', 'b1000001-0001-4000-8000-000000000012');

insert into public.toolkit_versions (toolkit_id, version, note, created_by, created_at) values
  ('b1000001-0001-4000-8000-000000000001', '2.0', 'First version with a worked example.', 'a3333333-3333-4333-8333-333333333333', '2026-02-11'),
  ('b1000001-0001-4000-8000-000000000001', '3.0', 'Restructured around decisions needed rather than workstream updates.', 'a3333333-3333-4333-8333-333333333333', '2026-07-16'),
  ('b1000001-0001-4000-8000-000000000001', '3.1', 'Improved the risk heat map; fixed label overlap on 4:3 screens.', 'a3333333-3333-4333-8333-333333333333', '2026-10-04'),
  ('b1000001-0001-4000-8000-000000000001', '3.2', 'Added a one-page decisions slide and tightened the RAG definitions.', 'a3333333-3333-4333-8333-333333333333', '2026-11-28');

insert into public.toolkit_files (toolkit_id, name, file_type, size_label) values
  ('b1000001-0001-4000-8000-000000000001', 'Steerco pack template', 'PowerPoint', '2.4 MB'),
  ('b1000001-0001-4000-8000-000000000001', 'Decision log', 'Excel', '180 KB'),
  ('b1000001-0001-4000-8000-000000000001', 'Pre-read checklist', 'Checklist', '1 page'),
  ('b1000001-0001-4000-8000-000000000001', 'Worked example (fictional programme)', 'PowerPoint', '3.1 MB');

-- Channel discussions
insert into public.discussions (
  id, slug, title, channel, author_id, lanterns, replies, last_reply_at, is_example, created_at
) values
  ('d1000001-0001-4000-8000-000000000001', 'd1', 'How do you structure the decisions slide in a steerco pack?', 'Transformation', 'a3333333-3333-4333-8333-333333333333', 22, 14, '2026-12-01 01:48:00+00', true, '2026-11-20'),
  ('d1000001-0001-4000-8000-000000000002', 'd2', 'Attribute sampling vs full-population testing for payments', 'Internal Audit', 'a4444444-4444-4444-8444-444444444444', 15, 9, '2026-11-30 23:20:00+00', true, '2026-11-18'),
  ('d1000001-0001-4000-8000-000000000003', 'd3', 'Best way to show market-sizing triangulation on one slide?', 'Strategy', 'a1111111-1111-4111-8111-111111111111', 18, 11, '2026-11-30 02:05:00+00', true, '2026-11-15'),
  ('d1000001-0001-4000-8000-000000000004', 'd4', 'Red-flag log format for a two-week CDD', 'Commercial Due Diligence', 'a5555555-5555-4555-8555-555555555555', 9, 6, '2026-11-29 00:41:00+00', true, '2026-11-12'),
  ('d1000001-0001-4000-8000-000000000005', 'd5', 'Mapping one control to several regulations without duplication', 'GRC', 'a6666666-6666-4666-8666-666666666666', 12, 8, '2026-11-28 22:57:00+00', true, '2026-11-10'),
  ('d1000001-0001-4000-8000-000000000006', 'd6', 'What goes in an AI use register for a small team?', 'Data and AI', 'a4444444-4444-4444-8444-444444444444', 7, 5, '2026-11-27 21:30:00+00', true, '2026-11-08');

-- Seeded reply counts are denormalised; add a few real replies so threads work.
insert into public.replies (discussion_id, toolkit_id, author_id, body, created_at) values
  ('d1000001-0001-4000-8000-000000000001', null, 'a1111111-1111-4111-8111-111111111111', 'One decision per row, owner in the next column, and nothing else on the slide. Example content only.', '2026-12-01 01:48:00+00'),
  (null, 'b1000001-0001-4000-8000-000000000001', 'a2222222-2222-4222-8222-222222222222', 'Used v3.2 for a programme board last week. The decisions slide cut the meeting by twenty minutes.', '2026-11-29 01:12:00+00'),
  (null, 'b1000001-0001-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'Suggest an optional slide for dependencies across workstreams. I can contribute a draft.', '2026-11-29 01:40:00+00'),
  (null, 'b1000001-0001-4000-8000-000000000001', 'a3333333-3333-4333-8333-333333333333', 'Good idea. Add it as a contribution and I will review it for v3.3.', '2026-11-29 09:05:00+00');

-- Reset discussion reply counts to the example figures after the trigger added 1.
update public.discussions set replies = v.r, lanterns = v.l from (values
  ('d1'::text, 14, 22),
  ('d2', 9, 15),
  ('d3', 11, 18),
  ('d4', 6, 9),
  ('d5', 8, 12),
  ('d6', 5, 7)
) as v(slug, r, l)
where public.discussions.slug = v.slug;

update public.toolkits set lanterns = v.l, adapts = v.a from (values
  ('steerco-pack'::text, 184, 61),
  ('market-sizing', 172, 58),
  ('ia-programme', 156, 49),
  ('sampling-sheet', 133, 44),
  ('rcm-library', 121, 40),
  ('reg-mapping', 98, 31),
  ('pmo-tracker', 141, 52),
  ('opmodel-canvas', 109, 37),
  ('analytics-checklist', 92, 28),
  ('ai-register', 87, 26),
  ('cdd-workplan', 104, 33),
  ('option-appraisal', 95, 30),
  ('board-paper-check', 118, 41)
) as v(slug, l, a)
where public.toolkits.slug = v.slug;

insert into public.insights (
  slug, title, author_id, published_at, read_label, tag, excerpt, body, checklist, status, is_example
) values
(
  'night-before-steerco',
  'The night before the steerco: a 90-minute routine',
  'a3333333-3333-4333-8333-333333333333',
  '2026-12-01', '7 min', 'Transformation',
  'Most steerco packs fail at 11 pm, not at 9 am. A short routine for the last evening.',
  array[
    'Most steering committee packs are not lost in the meeting. They are lost the night before, when a team adds one more slide for every open question.',
    'Start from the decisions. Write the three decisions you need on a blank page. Every slide that does not support one of them moves to the appendix.',
    'Then check the numbers once. Status, budget and milestones should tie to the same tracker. If two slides disagree, the committee will spend the meeting on the disagreement.',
    'Finally, read the pack as the chair would: first page, then the asks, then stop. If the story works in two minutes, go to bed.'
  ],
  array[
    'Three decisions written down',
    'Every slide supports a decision or moves to the appendix',
    'Numbers tie to one tracker',
    'Two-minute read by the chair works'
  ],
  'published', true
),
('2am-model-check', 'The 2 am model check', 'a1111111-1111-4111-8111-111111111111', '2026-11-24', '6 min', 'Strategy', 'Five checks that catch most spreadsheet errors before a partner sees them.', '{}', '{}', 'published', true),
('red-eye-reading', 'Red-eye reading: preparing for a client on the overnight flight', 'a5555555-5555-4555-8555-555555555555', '2026-11-17', '5 min', 'Commercial Due Diligence', 'What to read, what to skip and what to write down before you land.', '{}', '{}', 'published', true),
('full-population', 'Stop sampling what you can test in full', 'a4444444-4444-4444-8444-444444444444', '2026-11-10', '8 min', 'Data and AI', 'When full-population testing is practical, and the data request that makes it work.', '{}', '{}', 'published', true),
('committee-report', 'Audit reports a committee reads once and acts on', 'a2222222-2222-4222-8222-222222222222', '2026-11-03', '6 min', 'Internal Audit', 'Shorter findings, clearer owners and dates that mean something.', '{}', '{}', 'published', true),
('control-library', 'A control library is not a spreadsheet of controls', 'a6666666-6666-4666-8666-666666666666', '2026-10-27', '7 min', 'GRC', 'How to keep a library current when the regulation changes faster than the review cycle.', '{}', '{}', 'published', true);

insert into public.publications (
  slug, pub_type, title, author_id, year, pages, summary, status, is_example
) values
  ('pub-steerco', 'Playbook', 'The Steerco Playbook', 'a3333333-3333-4333-8333-333333333333', 2026, 34, 'How to run a steering committee that makes decisions: agenda, pack, minutes and follow-up.', 'published', true),
  ('pub-modelling', 'Playbook', 'Late-Night Modelling Standards', 'a1111111-1111-4111-8111-111111111111', 2026, 28, 'Layout, naming and check rules for models that other people can pick up at 2 am.', 'published', true),
  ('pub-ai-assurance', 'Paper', 'Human Review in AI-Assisted Assurance', 'a4444444-4444-4444-8444-444444444444', 2026, 18, 'Where a person must sign off when AI drafts or checks audit and compliance work.', 'published', true),
  ('pub-ia-report', 'Report', 'Example Report: Audit Committee Reporting Practices', 'a2222222-2222-4222-8222-222222222222', 2026, 22, 'An illustrative review of report formats and what makes findings actionable. Example content only.', 'published', true),
  ('pub-cdd', 'Playbook', 'Two-Week Due Diligence', 'a5555555-5555-4555-8555-555555555555', 2025, 30, 'A day-by-day plan for commercial due diligence on a compressed timetable.', 'published', true),
  ('pub-grc', 'Paper', 'Keeping Regulatory Maps Current', 'a6666666-6666-4666-8666-666666666666', 2025, 16, 'A light method for tracking regulatory change against controls and evidence.', 'published', true);

-- Night-hours activity from the same deterministic generator the prototype used (seed integers).
-- Each square in the last 26 weeks that would have been "active" becomes a real timestamp.
do $$
declare
  rec record;
  s bigint;
  r numeric;
  i int;
  night date;
  hour int;
  n_events int;
  e int;
begin
  for rec in
    select * from (values
      ('a1111111-1111-4111-8111-111111111111'::uuid, 7),
      ('a2222222-2222-4222-8222-222222222222'::uuid, 11),
      ('a3333333-3333-4333-8333-333333333333'::uuid, 3),
      ('a4444444-4444-4444-8444-444444444444'::uuid, 19),
      ('a5555555-5555-4555-8555-555555555555'::uuid, 23),
      ('a6666666-6666-4666-8666-666666666666'::uuid, 29)
    ) as t(id, seed)
  loop
    s := rec.seed;
    for i in 0..181 loop
      s := (s * 9301 + 49297) % 233280;
      r := s / 233280.0;
      if r >= 0.42 then
        n_events := case when r < 0.64 then 1 when r < 0.82 then 2 when r < 0.94 then 3 else 4 end;
        night := (date '2026-12-08' - (181 - i));
        for e in 1..n_events loop
          s := (s * 9301 + 49297) % 233280;
          hour := (array[20,21,22,23,0,1,2,3,4])[1 + ((s % 9)::int)];
          insert into public.activity_events (user_id, kind, created_at)
          values (
            rec.id,
            'seed-example',
            (night + make_interval(hours => hour) + make_interval(mins => (s % 50)::int)) at time zone 'utc'
          );
        end loop;
      end if;
    end loop;
  end loop;
end $$;

drop function public._seed_example_user(uuid, text, text);
