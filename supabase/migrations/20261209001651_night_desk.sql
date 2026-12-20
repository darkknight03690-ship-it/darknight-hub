-- Night Desk schema, RLS, storage and RPCs.
-- All policies assume the browser talks to PostgREST with the anon key
-- and a user JWT when signed in. The service role is never shipped to the client.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.slugify(input text)
returns text
language plpgsql
immutable
as $$
declare
  s text;
begin
  s := lower(trim(both from coalesce(input, '')));
  s := regexp_replace(s, '[^a-z0-9]+', '-', 'g');
  s := trim(both '-' from s);
  if s is null or s = '' then
    s := 'item';
  end if;
  return left(s, 72);
end;
$$;

create or replace function public.initials_from_name(input text)
returns text
language sql
immutable
as $$
  select upper(left(regexp_replace(coalesce(input, 'M'), '[^A-Za-z]', '', 'g') || 'XX', 2));
$$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  slug text not null unique,
  name text not null,
  role_title text not null default 'Member',
  base text not null default '',
  initials text not null default 'M',
  bio text not null default '',
  practices text[] not null default '{}',
  app_role text not null default 'member'
    check (app_role in ('member', 'author', 'editor', 'admin')),
  is_example boolean not null default false,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select app_role from public.profiles where id = auth.uid()), 'anon');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and app_role = 'admin'
  );
$$;

create or replace function public.is_publisher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and app_role in ('author', 'editor', 'admin')
  );
$$;

create or replace function public.can_publish()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and app_role in ('editor', 'admin')
  );
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.app_role is distinct from old.app_role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Cannot change app_role';
  end if;
  return new;
end;
$$;

create trigger profiles_no_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  nm text;
  s text;
begin
  nm := coalesce(
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Member'
  );
  s := public.slugify(nm) || '-' || substr(replace(new.id::text, '-', ''), 1, 8);
  insert into public.profiles (id, slug, name, initials, role_title, app_role)
  values (new.id, s, nm, public.initials_from_name(nm), 'Member', 'member');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Lookups (practice / format / sector)
-- ---------------------------------------------------------------------------

create table public.practices (
  name text primary key,
  sort_order int not null default 0
);

create table public.formats (
  name text primary key,
  sort_order int not null default 0
);

create table public.sectors (
  name text primary key,
  sort_order int not null default 0
);

insert into public.practices (name, sort_order) values
  ('Strategy', 1),
  ('Internal Audit', 2),
  ('GRC', 3),
  ('Operations', 4),
  ('Transformation', 5),
  ('Data and AI', 6),
  ('Commercial Due Diligence', 7);

insert into public.formats (name, sort_order) values
  ('Excel', 1),
  ('PowerPoint', 2),
  ('Word', 3),
  ('Checklist', 4),
  ('Framework', 5);

insert into public.sectors (name, sort_order) values
  ('Financial services', 1),
  ('Energy and utilities', 2),
  ('Public sector', 3),
  ('Healthcare', 4),
  ('Retail and consumer', 5),
  ('Industrials', 6),
  ('Technology', 7),
  ('Cross-sector', 8);

-- ---------------------------------------------------------------------------
-- Toolkits, versions, files, contributors, related
-- ---------------------------------------------------------------------------

create table public.toolkits (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  practice text not null references public.practices (name),
  format text not null references public.formats (name),
  sector text not null references public.sectors (name),
  summary text not null,
  overview text[] not null default '{}',
  version text not null default '1.0',
  licence text not null default 'CC BY 4.0',
  author_id uuid not null references public.profiles (id),
  parent_id uuid references public.toolkits (id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'personal')),
  governance_ack boolean not null default false,
  lanterns int not null default 0 check (lanterns >= 0),
  adapts int not null default 0 check (adapts >= 0),
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint toolkit_governance_on_submit check (
    status = 'personal' or governance_ack = true
  )
);

create trigger toolkits_updated_at
  before update on public.toolkits
  for each row execute function public.set_updated_at();

create index toolkits_status_idx on public.toolkits (status);
create index toolkits_author_idx on public.toolkits (author_id);
create index toolkits_parent_idx on public.toolkits (parent_id);

create table public.toolkit_versions (
  id uuid primary key default gen_random_uuid(),
  toolkit_id uuid not null references public.toolkits (id) on delete cascade,
  version text not null,
  note text not null default '',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index toolkit_versions_toolkit_idx on public.toolkit_versions (toolkit_id, created_at desc);

create table public.toolkit_files (
  id uuid primary key default gen_random_uuid(),
  toolkit_id uuid not null references public.toolkits (id) on delete cascade,
  version_id uuid references public.toolkit_versions (id) on delete set null,
  name text not null,
  file_type text not null default '',
  size_label text not null default '',
  storage_path text,
  created_at timestamptz not null default now()
);

create index toolkit_files_toolkit_idx on public.toolkit_files (toolkit_id);

create table public.toolkit_contributors (
  toolkit_id uuid not null references public.toolkits (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  primary key (toolkit_id, profile_id)
);

create table public.toolkit_related (
  toolkit_id uuid not null references public.toolkits (id) on delete cascade,
  related_id uuid not null references public.toolkits (id) on delete cascade,
  primary key (toolkit_id, related_id),
  check (toolkit_id <> related_id)
);

-- ---------------------------------------------------------------------------
-- Insights, publications, discussions, replies, lanterns, reports, activity
-- ---------------------------------------------------------------------------

create table public.insights (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  author_id uuid not null references public.profiles (id),
  published_at date,
  read_label text not null default '5 min',
  tag text not null,
  excerpt text not null default '',
  body text[] not null default '{}',
  checklist text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft', 'published', 'rejected')),
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger insights_updated_at
  before update on public.insights
  for each row execute function public.set_updated_at();

create table public.publications (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  pub_type text not null,
  title text not null,
  author_id uuid not null references public.profiles (id),
  year int not null,
  pages int not null default 0,
  summary text not null default '',
  storage_path text,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'rejected')),
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger publications_updated_at
  before update on public.publications
  for each row execute function public.set_updated_at();

create table public.discussions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  channel text not null references public.practices (name),
  author_id uuid not null references public.profiles (id),
  toolkit_id uuid references public.toolkits (id) on delete cascade,
  lanterns int not null default 0 check (lanterns >= 0),
  replies int not null default 0 check (replies >= 0),
  last_reply_at timestamptz not null default now(),
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

create index discussions_channel_idx on public.discussions (channel);
create index discussions_toolkit_idx on public.discussions (toolkit_id);

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid references public.discussions (id) on delete cascade,
  toolkit_id uuid references public.toolkits (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 8000),
  created_at timestamptz not null default now(),
  constraint reply_has_parent check (discussion_id is not null or toolkit_id is not null)
);

create index replies_discussion_idx on public.replies (discussion_id, created_at);
create index replies_toolkit_idx on public.replies (toolkit_id, created_at);

create table public.lanterns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('toolkit', 'discussion', 'reply')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);

create index lanterns_target_idx on public.lanterns (target_type, target_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('toolkit', 'discussion', 'reply', 'insight', 'publication', 'profile')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 1 and 2000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);

create index activity_events_user_idx on public.activity_events (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Count + activity triggers
-- ---------------------------------------------------------------------------

create or replace function public.record_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
begin
  if tg_table_name = 'lanterns' then
    uid := new.user_id;
  else
    uid := new.author_id;
  end if;
  if uid is not null then
    insert into public.activity_events (user_id, kind) values (uid, tg_argv[0]);
  end if;
  return new;
end;
$$;

create trigger activity_on_toolkit
  after insert on public.toolkits
  for each row execute function public.record_activity('toolkit');

create trigger activity_on_reply
  after insert on public.replies
  for each row execute function public.record_activity('reply');

create trigger activity_on_discussion
  after insert on public.discussions
  for each row execute function public.record_activity('discussion');

create trigger activity_on_lantern
  after insert on public.lanterns
  for each row execute function public.record_activity('lantern');

create trigger activity_on_insight
  after insert on public.insights
  for each row execute function public.record_activity('insight');

create or replace function public.touch_discussion_on_reply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.discussion_id is not null then
    update public.discussions
      set replies = replies + 1,
          last_reply_at = new.created_at
      where id = new.discussion_id;
  end if;
  return new;
end;
$$;

create trigger replies_touch_discussion
  after insert on public.replies
  for each row execute function public.touch_discussion_on_reply();

create or replace function public.touch_lantern_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.target_type = 'toolkit' then
      update public.toolkits set lanterns = lanterns + 1 where id = new.target_id;
    elsif new.target_type = 'discussion' then
      update public.discussions set lanterns = lanterns + 1 where id = new.target_id;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if old.target_type = 'toolkit' then
      update public.toolkits set lanterns = greatest(lanterns - 1, 0) where id = old.target_id;
    elsif old.target_type = 'discussion' then
      update public.discussions set lanterns = greatest(lanterns - 1, 0) where id = old.target_id;
    end if;
    return old;
  end if;
  return null;
end;
$$;

create trigger lanterns_touch_count
  after insert or delete on public.lanterns
  for each row execute function public.touch_lantern_count();

-- ---------------------------------------------------------------------------
-- RPCs used by the static site
-- ---------------------------------------------------------------------------

create or replace function public.adapt_toolkit(source_slug text)
returns public.toolkits
language plpgsql
security definer
set search_path = public
as $$
declare
  src public.toolkits%rowtype;
  copy public.toolkits%rowtype;
  uid uuid := auth.uid();
  new_slug text;
  ver_id uuid;
begin
  if uid is null then
    raise exception 'Sign in to adapt a toolkit';
  end if;

  select * into src
  from public.toolkits
  where slug = source_slug and status = 'approved';

  if not found then
    raise exception 'Toolkit not found or not approved';
  end if;

  new_slug := left(src.slug, 48) || '-adapt-' || substr(replace(uid::text, '-', ''), 1, 8);

  insert into public.toolkits (
    slug, title, practice, format, sector, summary, overview, version, licence,
    author_id, parent_id, status, governance_ack, is_example
  ) values (
    new_slug,
    src.title,
    src.practice,
    src.format,
    src.sector,
    src.summary,
    src.overview,
    '1.0',
    src.licence,
    uid,
    src.id,
    'personal',
    true,
    false
  ) returning * into copy;

  insert into public.toolkit_versions (id, toolkit_id, version, note, created_by)
  values (gen_random_uuid(), copy.id, '1.0', 'Adapted from ' || src.slug || ' ' || src.version, uid)
  returning id into ver_id;

  insert into public.toolkit_files (toolkit_id, version_id, name, file_type, size_label, storage_path)
  select copy.id, ver_id, f.name, f.file_type, f.size_label, f.storage_path
  from public.toolkit_files f
  where f.toolkit_id = src.id;

  insert into public.toolkit_contributors (toolkit_id, profile_id)
  values (copy.id, uid)
  on conflict do nothing;

  update public.toolkits set adapts = adapts + 1 where id = src.id;

  return copy;
end;
$$;

create or replace function public.light_lantern(p_target_type text, p_target_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  ok boolean := false;
begin
  if uid is null then
    raise exception 'Sign in to light a lantern';
  end if;
  if p_target_type not in ('toolkit', 'discussion', 'reply') then
    raise exception 'Unknown lantern target';
  end if;

  if p_target_type = 'toolkit' then
    select true into ok from public.toolkits
      where id = p_target_id and (status = 'approved' or author_id = uid or public.is_admin());
  elsif p_target_type = 'discussion' then
    select true into ok from public.discussions where id = p_target_id;
  else
    select true into ok from public.replies where id = p_target_id;
  end if;

  if ok is not true then
    raise exception 'Cannot light a lantern on that item';
  end if;

  insert into public.lanterns (user_id, target_type, target_id)
  values (uid, p_target_type, p_target_id)
  on conflict (user_id, target_type, target_id) do nothing;

  return true;
end;
$$;

create or replace function public.approve_toolkit(p_id uuid, p_status text)
returns public.toolkits
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.toolkits%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin role required';
  end if;
  if p_status not in ('approved', 'rejected') then
    raise exception 'Status must be approved or rejected';
  end if;
  update public.toolkits
    set status = p_status
    where id = p_id
    returning * into row;
  if not found then
    raise exception 'Toolkit not found';
  end if;
  return row;
end;
$$;

revoke all on function public.adapt_toolkit(text) from public, anon;
revoke all on function public.light_lantern(text, uuid) from public, anon;
revoke all on function public.approve_toolkit(uuid, text) from public, anon;
grant execute on function public.adapt_toolkit(text) to authenticated;
grant execute on function public.light_lantern(text, uuid) to authenticated;
grant execute on function public.approve_toolkit(uuid, text) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_publisher() to anon, authenticated;
grant execute on function public.can_publish() to anon, authenticated;
grant execute on function public.current_app_role() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.practices enable row level security;
alter table public.formats enable row level security;
alter table public.sectors enable row level security;
alter table public.toolkits enable row level security;
alter table public.toolkit_versions enable row level security;
alter table public.toolkit_files enable row level security;
alter table public.toolkit_contributors enable row level security;
alter table public.toolkit_related enable row level security;
alter table public.insights enable row level security;
alter table public.publications enable row level security;
alter table public.discussions enable row level security;
alter table public.replies enable row level security;
alter table public.lanterns enable row level security;
alter table public.reports enable row level security;
alter table public.activity_events enable row level security;

-- Lookups: public read
create policy practices_read on public.practices for select using (true);
create policy formats_read on public.formats for select using (true);
create policy sectors_read on public.sectors for select using (true);

-- Profiles
create policy profiles_read on public.profiles
  for select using (true);

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_admin_update on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Toolkits
create policy toolkits_select on public.toolkits
  for select using (
    status = 'approved'
    or (auth.uid() is not null and author_id = auth.uid())
    or public.is_admin()
  );

create policy toolkits_insert on public.toolkits
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and status in ('pending', 'personal')
    and (status = 'personal' or governance_ack = true)
  );

create policy toolkits_update_own_pending on public.toolkits
  for update to authenticated
  using (author_id = auth.uid() and status in ('pending', 'personal', 'rejected'))
  with check (author_id = auth.uid() and status in ('pending', 'personal', 'rejected'));

create policy toolkits_admin_update on public.toolkits
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Helper: can the current user see this toolkit?
create or replace function public.toolkit_visible(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.toolkits t
    where t.id = p_id
      and (
        t.status = 'approved'
        or t.author_id = auth.uid()
        or public.is_admin()
      )
  );
$$;

grant execute on function public.toolkit_visible(uuid) to anon, authenticated;

create policy toolkit_versions_select on public.toolkit_versions
  for select using (public.toolkit_visible(toolkit_id));

create policy toolkit_versions_insert on public.toolkit_versions
  for insert to authenticated
  with check (
    exists (
      select 1 from public.toolkits t
      where t.id = toolkit_id
        and (t.author_id = auth.uid() or public.is_admin())
    )
  );

create policy toolkit_files_select on public.toolkit_files
  for select using (public.toolkit_visible(toolkit_id));

create policy toolkit_files_insert on public.toolkit_files
  for insert to authenticated
  with check (
    exists (
      select 1 from public.toolkits t
      where t.id = toolkit_id
        and (t.author_id = auth.uid() or public.is_admin())
    )
  );

create policy toolkit_files_delete_own on public.toolkit_files
  for delete to authenticated
  using (
    exists (
      select 1 from public.toolkits t
      where t.id = toolkit_id and t.author_id = auth.uid()
    )
    or public.is_admin()
  );

create policy toolkit_contributors_select on public.toolkit_contributors
  for select using (public.toolkit_visible(toolkit_id));

create policy toolkit_contributors_insert on public.toolkit_contributors
  for insert to authenticated
  with check (
    profile_id = auth.uid()
    or exists (
      select 1 from public.toolkits t
      where t.id = toolkit_id and t.author_id = auth.uid()
    )
    or public.is_admin()
  );

create policy toolkit_related_select on public.toolkit_related
  for select using (public.toolkit_visible(toolkit_id));

create policy toolkit_related_write on public.toolkit_related
  for insert to authenticated
  with check (
    exists (select 1 from public.toolkits t where t.id = toolkit_id and t.author_id = auth.uid())
    or public.is_admin()
  );

-- Insights
create policy insights_select on public.insights
  for select using (
    status = 'published'
    or author_id = auth.uid()
    or public.can_publish()
  );

create policy insights_insert on public.insights
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_publisher()
    and (
      status = 'draft'
      or (status = 'published' and public.can_publish())
    )
  );

create policy insights_update on public.insights
  for update to authenticated
  using (author_id = auth.uid() or public.can_publish())
  with check (
    (author_id = auth.uid() and status = 'draft')
    or public.can_publish()
  );

-- Publications
create policy publications_select on public.publications
  for select using (
    status = 'published'
    or author_id = auth.uid()
    or public.can_publish()
  );

create policy publications_insert on public.publications
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_publisher()
    and (
      status = 'draft'
      or (status = 'published' and public.can_publish())
    )
  );

create policy publications_update on public.publications
  for update to authenticated
  using (author_id = auth.uid() or public.can_publish())
  with check (
    (author_id = auth.uid() and status = 'draft')
    or public.can_publish()
  );

-- Discussions: public read; members insert
create policy discussions_select on public.discussions
  for select using (true);

create policy discussions_insert on public.discussions
  for insert to authenticated
  with check (author_id = auth.uid());

-- Replies: public read of replies on visible toolkits / any channel discussion
create policy replies_select on public.replies
  for select using (
    (discussion_id is not null)
    or (toolkit_id is not null and public.toolkit_visible(toolkit_id))
  );

create policy replies_insert on public.replies
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and (
      discussion_id is not null
      or (toolkit_id is not null and public.toolkit_visible(toolkit_id))
    )
  );

-- Lanterns: public read (counts are denormalised; rows let the UI show "you lit this")
create policy lanterns_select on public.lanterns
  for select using (true);

create policy lanterns_insert on public.lanterns
  for insert to authenticated
  with check (user_id = auth.uid());

create policy lanterns_delete_own on public.lanterns
  for delete to authenticated
  using (user_id = auth.uid());

-- Reports
create policy reports_insert on public.reports
  for insert to authenticated
  with check (reporter_id = auth.uid());

create policy reports_select_own_or_admin on public.reports
  for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

create policy reports_admin_update on public.reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Activity: public read (night-hours strip on profiles)
create policy activity_select on public.activity_events
  for select using (true);

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'toolkit-files',
  'toolkit-files',
  false,
  52428800,
  array[
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/csv',
    'text/markdown',
    'application/zip',
    'application/octet-stream'
  ]
)
on conflict (id) do nothing;

-- Path convention: {user_id}/{toolkit_id}/{filename}
create policy toolkit_files_storage_select on storage.objects
  for select
  using (
    bucket_id = 'toolkit-files'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
      or exists (
        select 1
        from public.toolkit_files f
        join public.toolkits t on t.id = f.toolkit_id
        where f.storage_path = name
          and t.status = 'approved'
      )
    )
  );

create policy toolkit_files_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'toolkit-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy toolkit_files_storage_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'toolkit-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'toolkit-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy toolkit_files_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'toolkit-files'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- ---------------------------------------------------------------------------
-- Grants (PostgREST)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on public.practices, public.formats, public.sectors to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.toolkits to anon, authenticated;
grant insert, update on public.toolkits to authenticated;
grant select on public.toolkit_versions, public.toolkit_files,
  public.toolkit_contributors, public.toolkit_related to anon, authenticated;
grant insert, delete on public.toolkit_files to authenticated;
grant insert on public.toolkit_versions, public.toolkit_contributors, public.toolkit_related to authenticated;
grant select on public.insights, public.publications to anon, authenticated;
grant insert, update on public.insights, public.publications to authenticated;
grant select on public.discussions, public.replies, public.lanterns, public.activity_events to anon, authenticated;
grant insert on public.discussions, public.replies, public.lanterns to authenticated;
grant delete on public.lanterns to authenticated;
grant select, insert on public.reports to authenticated;
grant update on public.reports to authenticated;
