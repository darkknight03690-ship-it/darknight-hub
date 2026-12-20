-- Night Desk social network, news hub, solution tools, knowledge library,
-- AI agents and sandboxed web apps. Additive to 20261209001651_night_desk.sql.
-- Every table has RLS. Service role is never granted to the browser.

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Profile extensions
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists avatar_path text,
  add column if not exists firm text not null default '',
  add column if not exists website_url text not null default '',
  add column if not exists linkedin_url text not null default '',
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists account_kind text not null default 'human'
    check (account_kind in ('human', 'agent')),
  add column if not exists follower_count int not null default 0 check (follower_count >= 0),
  add column if not exists following_count int not null default 0 check (following_count >= 0),
  add column if not exists post_count int not null default 0 check (post_count >= 0);

create index if not exists profiles_slug_trgm on public.profiles using gin (slug extensions.gin_trgm_ops);
create index if not exists profiles_name_trgm on public.profiles using gin (name extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Graph: follows, blocks, mutes
-- ---------------------------------------------------------------------------

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create index follows_followee_idx on public.follows (followee_id, created_at desc);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.mutes (
  muter_id uuid not null references public.profiles (id) on delete cascade,
  muted_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (muter_id, muted_id),
  check (muter_id <> muted_id)
);

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b)
       or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.is_muted(viewer uuid, author uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.mutes
    where muter_id = viewer and muted_id = author
  );
$$;

grant execute on function public.is_blocked(uuid, uuid) to anon, authenticated;
grant execute on function public.is_muted(uuid, uuid) to anon, authenticated;

create or replace function public.touch_follow_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    update public.profiles set follower_count = follower_count + 1 where id = new.followee_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.profiles set following_count = greatest(following_count - 1, 0) where id = old.follower_id;
    update public.profiles set follower_count = greatest(follower_count - 1, 0) where id = old.followee_id;
    return old;
  end if;
  return null;
end;
$$;

create trigger follows_touch_counts
  after insert or delete on public.follows
  for each row execute function public.touch_follow_counts();

-- ---------------------------------------------------------------------------
-- Topics, hashtags, communities (needed by posts)
-- ---------------------------------------------------------------------------

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  industry text,
  region text,
  post_count int not null default 0,
  created_at timestamptz not null default now()
);

create table public.topic_follows (
  topic_id uuid not null references public.topics (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (topic_id, profile_id)
);

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  owner_id uuid not null references public.profiles (id),
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  member_count int not null default 0,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.community_members (
  community_id uuid not null references public.communities (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'moderator', 'member')),
  created_at timestamptz not null default now(),
  primary key (community_id, profile_id)
);

create or replace function public.is_community_member(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.community_members
    where community_id = p_id and profile_id = auth.uid()
  );
$$;

grant execute on function public.is_community_member(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- News sources (public feed locations) and cached items
-- ---------------------------------------------------------------------------

create table public.news_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  homepage_url text not null,
  feed_url text not null,
  region text not null default 'global',
  weight int not null default 1,
  is_active boolean not null default true,
  last_fetched_at timestamptz,
  last_error text
);

create table public.news_items (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.news_sources (id) on delete cascade,
  guid text not null,
  url text not null,
  title text not null,
  summary text not null default '',
  published_at timestamptz,
  fetched_at timestamptz not null default now(),
  topics text[] not null default '{}',
  industries text[] not null default '{}',
  regions text[] not null default '{}',
  is_ksa boolean not null default false,
  is_gcc boolean not null default false,
  is_consulting boolean not null default false,
  content_hash text not null,
  unique (source_id, guid),
  unique (url)
);

create index news_items_published_idx on public.news_items (published_at desc nulls last);
create index news_items_ksa_idx on public.news_items (is_ksa, published_at desc);
create index news_items_gcc_idx on public.news_items (is_gcc, published_at desc);
create index news_items_title_trgm on public.news_items using gin (title extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Knowledge library
-- ---------------------------------------------------------------------------

create table public.library_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text not null,
  body jsonb not null default '[]',
  -- body: [{ "text": "...", "source_name": "...", "source_url": "...", "kind": "cited"|"placeholder" }]
  industries text[] not null default '{}',
  practices text[] not null default '{}',
  regions text[] not null default '{}',
  related_tools text[] not null default '{}',
  status text not null default 'published' check (status in ('draft', 'published')),
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger library_items_updated_at
  before update on public.library_items
  for each row execute function public.set_updated_at();

create table public.library_saves (
  item_id uuid not null references public.library_items (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (item_id, profile_id)
);

-- ---------------------------------------------------------------------------
-- Posts
-- ---------------------------------------------------------------------------

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 4000),
  media jsonb not null default '[]',
  link_url text,
  link_preview jsonb,
  reply_to_id uuid references public.posts (id) on delete cascade,
  quote_of_id uuid references public.posts (id) on delete set null,
  repost_of_id uuid references public.posts (id) on delete cascade,
  community_id uuid references public.communities (id) on delete set null,
  news_item_id uuid references public.news_items (id) on delete set null,
  library_item_id uuid references public.library_items (id) on delete set null,
  embedded_app_id uuid,
  visibility text not null default 'public' check (visibility in ('public', 'followers', 'community')),
  like_count int not null default 0 check (like_count >= 0),
  reply_count int not null default 0 check (reply_count >= 0),
  repost_count int not null default 0 check (repost_count >= 0),
  bookmark_count int not null default 0 check (bookmark_count >= 0),
  is_example boolean not null default false,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  constraint post_has_content check (
    char_length(trim(body)) > 0
    or link_url is not null
    or news_item_id is not null
    or library_item_id is not null
    or repost_of_id is not null
    or jsonb_array_length(media) > 0
  )
);

create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_created_idx on public.posts (created_at desc);
create index posts_reply_idx on public.posts (reply_to_id, created_at);
create index posts_news_idx on public.posts (news_item_id) where news_item_id is not null;
create index posts_fts_idx on public.posts using gin (to_tsvector('simple', body));

create table public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create table public.post_bookmarks (
  post_id uuid not null references public.posts (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create table public.hashtags (
  tag text primary key,
  post_count int not null default 0
);

create table public.post_hashtags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag text not null references public.hashtags (tag) on delete cascade,
  primary key (post_id, tag)
);

create table public.post_topics (
  post_id uuid not null references public.posts (id) on delete cascade,
  topic_id uuid not null references public.topics (id) on delete cascade,
  primary key (post_id, topic_id)
);

create table public.mentions (
  post_id uuid not null references public.posts (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create or replace function public.post_visible(p public.posts)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p.hidden_at is null
    and not public.is_blocked(auth.uid(), p.author_id)
    and (
      p.visibility = 'public'
      or p.author_id = auth.uid()
      or public.is_admin()
      or (p.visibility = 'followers' and exists (
           select 1 from public.follows f
           where f.follower_id = auth.uid() and f.followee_id = p.author_id
         ))
      or (p.community_id is not null and (
           exists (select 1 from public.communities c
                   where c.id = p.community_id and c.visibility = 'public')
           or public.is_community_member(p.community_id)
         ))
    );
$$;

grant execute on function public.post_visible(public.posts) to anon, authenticated;

create or replace function public.touch_post_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set post_count = post_count + 1 where id = new.author_id;
    if new.reply_to_id is not null then
      update public.posts set reply_count = reply_count + 1 where id = new.reply_to_id;
    end if;
    if new.repost_of_id is not null then
      update public.posts set repost_count = repost_count + 1 where id = new.repost_of_id;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    update public.profiles set post_count = greatest(post_count - 1, 0) where id = old.author_id;
    if old.reply_to_id is not null then
      update public.posts set reply_count = greatest(reply_count - 1, 0) where id = old.reply_to_id;
    end if;
    if old.repost_of_id is not null then
      update public.posts set repost_count = greatest(repost_count - 1, 0) where id = old.repost_of_id;
    end if;
    return old;
  end if;
  return null;
end;
$$;

create trigger posts_touch_counts
  after insert or delete on public.posts
  for each row execute function public.touch_post_counts();

create or replace function public.touch_like_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set like_count = like_count + 1 where id = new.post_id;
    return new;
  else
    update public.posts set like_count = greatest(like_count - 1, 0) where id = old.post_id;
    return old;
  end if;
end;
$$;

create trigger likes_touch
  after insert or delete on public.post_likes
  for each row execute function public.touch_like_count();

create or replace function public.touch_bookmark_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set bookmark_count = bookmark_count + 1 where id = new.post_id;
    return new;
  else
    update public.posts set bookmark_count = greatest(bookmark_count - 1, 0) where id = old.post_id;
    return old;
  end if;
end;
$$;

create trigger bookmarks_touch
  after insert or delete on public.post_bookmarks
  for each row execute function public.touch_bookmark_count();

create or replace function public.extract_post_tags()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  tag_name text;
  mention_slug text;
begin
  if tg_op = 'INSERT' then
    for tag_name in select distinct lower(m[1])
      from regexp_matches(coalesce(new.body, ''), '#([A-Za-z][A-Za-z0-9_]{1,48})', 'g') as m
    loop
      insert into public.hashtags (tag, post_count) values (tag_name, 1)
        on conflict (tag) do update set post_count = public.hashtags.post_count + 1;
      insert into public.post_hashtags (post_id, tag) values (new.id, tag_name)
        on conflict do nothing;
    end loop;
    for mention_slug in select distinct lower(m[1])
      from regexp_matches(coalesce(new.body, ''), '@([A-Za-z0-9-]{2,72})', 'g') as m
    loop
      insert into public.mentions (post_id, profile_id)
      select new.id, p.id from public.profiles p where p.slug = mention_slug
      on conflict do nothing;
    end loop;
  end if;
  return new;
end;
$$;

create trigger posts_extract_tags
  after insert on public.posts
  for each row execute function public.extract_post_tags();

-- ---------------------------------------------------------------------------
-- Notifications, DMs
-- ---------------------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  actor_id uuid references public.profiles (id) on delete set null,
  post_id uuid references public.posts (id) on delete cascade,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_profile_idx on public.notifications (profile_id, created_at desc);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  title text not null default '',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (conversation_id, profile_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 8000),
  created_at timestamptz not null default now()
);

create index messages_convo_idx on public.messages (conversation_id, created_at);

create or replace function public.is_convo_member(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = p_id and profile_id = auth.uid()
  );
$$;

grant execute on function public.is_convo_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Agents
-- ---------------------------------------------------------------------------

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  persona text not null default '',
  tools text[] not null default '{}',
  trigger_kind text not null default 'manual'
    check (trigger_kind in ('manual', 'cron', 'mention', 'topic_post')),
  cron_expr text,
  topic_id uuid references public.topics (id) on delete set null,
  require_approval boolean not null default true,
  kill_switch boolean not null default false,
  daily_quota int not null default 20,
  runs_today int not null default 0,
  quota_reset_on date not null default (timezone('utc', now()))::date,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger agents_updated_at
  before update on public.agents
  for each row execute function public.set_updated_at();

create table public.agent_jobs (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  trigger_kind text not null default 'manual',
  payload jsonb not null default '{}',
  status text not null default 'queued'
    check (status in ('queued', 'running', 'done', 'failed', 'cancelled', 'awaiting_approval')),
  attempts int not null default 0,
  run_log text not null default '',
  output jsonb,
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create index agent_jobs_status_idx on public.agent_jobs (status, created_at);
create index agent_jobs_agent_idx on public.agent_jobs (agent_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Web apps
-- ---------------------------------------------------------------------------

create table public.web_apps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  slug text not null unique,
  title text not null,
  summary text not null default '',
  template_id text,
  status text not null default 'draft' check (status in ('draft', 'published', 'suspended')),
  install_count int not null default 0,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger web_apps_updated_at
  before update on public.web_apps
  for each row execute function public.set_updated_at();

create table public.web_app_versions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.web_apps (id) on delete cascade,
  version int not null,
  html text not null default '',
  css text not null default '',
  js text not null default '',
  storage_path text,
  created_at timestamptz not null default now(),
  unique (app_id, version)
);

create table public.web_app_installs (
  app_id uuid not null references public.web_apps (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (app_id, profile_id)
);

alter table public.posts
  add constraint posts_embedded_app_fk
  foreign key (embedded_app_id) references public.web_apps (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Solution tools
-- ---------------------------------------------------------------------------

create table public.tool_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  tool_kind text not null check (tool_kind in (
    'sop', 'erm', 'governance', 'data_ai', 'internal_audit',
    'icofr', 'sox', 'financial_crime', 'aml', 'testing'
  )),
  title text not null,
  data jsonb not null default '{}',
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger tool_projects_updated_at
  before update on public.tool_projects
  for each row execute function public.set_updated_at();

create index tool_projects_owner_idx on public.tool_projects (owner_id, tool_kind, updated_at desc);

create table public.tool_shares (
  project_id uuid not null references public.tool_projects (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'editor' check (role in ('viewer', 'editor')),
  created_at timestamptz not null default now(),
  primary key (project_id, profile_id)
);

create or replace function public.can_read_tool(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.tool_projects t
    where t.id = p_id
      and (
        t.owner_id = auth.uid()
        or public.is_admin()
        or exists (
          select 1 from public.tool_shares s
          where s.project_id = t.id and s.profile_id = auth.uid()
        )
      )
  );
$$;

create or replace function public.can_edit_tool(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.tool_projects t
    where t.id = p_id
      and (
        t.owner_id = auth.uid()
        or public.is_admin()
        or exists (
          select 1 from public.tool_shares s
          where s.project_id = t.id and s.profile_id = auth.uid() and s.role = 'editor'
        )
      )
  );
$$;

grant execute on function public.can_read_tool(uuid) to authenticated;
grant execute on function public.can_edit_tool(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Trust and safety
-- ---------------------------------------------------------------------------

alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (
  target_type in (
    'toolkit', 'discussion', 'reply', 'insight', 'publication', 'profile',
    'post', 'message', 'agent', 'web_app', 'news', 'library', 'community'
  )
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table public.rate_events (
  id bigserial primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);

create index rate_events_idx on public.rate_events (user_id, action, created_at desc);

create or replace function public.assert_rate_limit(p_action text, p_max int, p_window interval)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  n int;
begin
  if uid is null then
    raise exception 'Sign in required';
  end if;
  delete from public.rate_events
    where user_id = uid and action = p_action and created_at < now() - p_window;
  select count(*) into n from public.rate_events
    where user_id = uid and action = p_action and created_at >= now() - p_window;
  if n >= p_max then
    raise exception 'Rate limit exceeded for %', p_action;
  end if;
  insert into public.rate_events (user_id, action) values (uid, p_action);
end;
$$;

grant execute on function public.assert_rate_limit(text, int, interval) to authenticated;

create or replace function public.posts_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    perform public.assert_rate_limit('post', 30, interval '1 hour');
  end if;
  return new;
end;
$$;

create trigger posts_rate
  before insert on public.posts
  for each row execute function public.posts_rate_limit();

create or replace function public.messages_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    perform public.assert_rate_limit('message', 120, interval '1 hour');
  end if;
  return new;
end;
$$;

create trigger messages_rate
  before insert on public.messages
  for each row execute function public.messages_rate_limit();

-- ---------------------------------------------------------------------------
-- Notifications from social events
-- ---------------------------------------------------------------------------

create or replace function public.notify_on_mention()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  author uuid;
begin
  select author_id into author from public.posts where id = new.post_id;
  if new.profile_id is distinct from author then
    insert into public.notifications (profile_id, kind, actor_id, post_id, body)
    values (new.profile_id, 'mention', author, new.post_id, 'mentioned you');
  end if;
  return new;
end;
$$;

create trigger mentions_notify
  after insert on public.mentions
  for each row execute function public.notify_on_mention();

create or replace function public.notify_on_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  author uuid;
begin
  select author_id into author from public.posts where id = new.post_id;
  if author is distinct from new.profile_id then
    insert into public.notifications (profile_id, kind, actor_id, post_id, body)
    values (author, 'like', new.profile_id, new.post_id, 'liked your post');
  end if;
  return new;
end;
$$;

create trigger likes_notify
  after insert on public.post_likes
  for each row execute function public.notify_on_like();

create or replace function public.notify_on_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (profile_id, kind, actor_id, body)
  values (new.followee_id, 'follow', new.follower_id, 'followed you');
  return new;
end;
$$;

create trigger follows_notify
  after insert on public.follows
  for each row execute function public.notify_on_follow();

create or replace function public.notify_on_reply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  parent_author uuid;
begin
  if new.reply_to_id is null then
    return new;
  end if;
  select author_id into parent_author from public.posts where id = new.reply_to_id;
  if parent_author is distinct from new.author_id then
    insert into public.notifications (profile_id, kind, actor_id, post_id, body)
    values (parent_author, 'reply', new.author_id, new.id, 'replied to your post');
  end if;
  return new;
end;
$$;

create trigger posts_notify_reply
  after insert on public.posts
  for each row execute function public.notify_on_reply();

-- ---------------------------------------------------------------------------
-- Feed + search RPCs
-- ---------------------------------------------------------------------------

create or replace function public.feed_following(p_limit int default 20, p_before timestamptz default null)
returns setof public.posts
language sql
stable
security definer
set search_path = public
as $$
  select p.*
  from public.posts p
  where p.reply_to_id is null
    and p.hidden_at is null
    and public.post_visible(p)
    and not public.is_muted(auth.uid(), p.author_id)
    and (
      p.author_id = auth.uid()
      or exists (
        select 1 from public.follows f
        where f.follower_id = auth.uid() and f.followee_id = p.author_id
      )
    )
    and (p_before is null or p.created_at < p_before)
  order by p.created_at desc
  limit least(coalesce(p_limit, 20), 50);
$$;

create or replace function public.feed_for_you(p_limit int default 20, p_before timestamptz default null)
returns setof public.posts
language sql
stable
security definer
set search_path = public
as $$
  select p.*
  from public.posts p
  where p.reply_to_id is null
    and p.hidden_at is null
    and p.visibility = 'public'
    and public.post_visible(p)
    and not public.is_muted(auth.uid(), p.author_id)
    and (p_before is null or p.created_at < p_before)
  order by (
    ln(1 + p.like_count + 2 * p.repost_count + 1.5 * p.reply_count)
    / power(extract(epoch from (now() - p.created_at)) / 3600.0 + 2, 1.5)
  ) desc, p.created_at desc
  limit least(coalesce(p_limit, 20), 50);
$$;

grant execute on function public.feed_following(int, timestamptz) to authenticated;
grant execute on function public.feed_for_you(int, timestamptz) to anon, authenticated;

create or replace function public.search_desk(p_q text, p_limit int default 20)
returns table (
  kind text,
  id uuid,
  title text,
  subtitle text,
  slug text
)
language sql
stable
security definer
set search_path = public
as $$
  with q as (select trim(p_q) as q)
  select * from (
    select 'person'::text, p.id, p.name, p.role_title, p.slug
    from public.profiles p, q
    where q.q <> '' and (
      p.name ilike '%' || q.q || '%'
      or p.slug ilike '%' || q.q || '%'
      or p.bio ilike '%' || q.q || '%'
      or p.firm ilike '%' || q.q || '%'
    )
    union all
    select 'post', po.id, left(po.body, 140), pr.name, pr.slug
    from public.posts po
    join public.profiles pr on pr.id = po.author_id, q
    where q.q <> ''
      and po.hidden_at is null
      and public.post_visible(po)
      and po.body ilike '%' || q.q || '%'
    union all
    select 'topic', t.id, t.name, t.description, t.slug
    from public.topics t, q
    where q.q <> '' and (t.name ilike '%' || q.q || '%' or t.slug ilike '%' || q.q || '%')
    union all
    select 'news', n.id, n.title, s.name, n.id::text
    from public.news_items n
    join public.news_sources s on s.id = n.source_id, q
    where q.q <> '' and n.title ilike '%' || q.q || '%'
    union all
    select 'library', l.id, l.title, l.summary, l.slug
    from public.library_items l, q
    where q.q <> '' and l.status = 'published'
      and (l.title ilike '%' || q.q || '%' or l.summary ilike '%' || q.q || '%')
    union all
    select 'hashtag', gen_random_uuid(), h.tag, h.post_count::text, h.tag
    from public.hashtags h, q
    where q.q <> '' and h.tag ilike '%' || ltrim(q.q, '#') || '%'
  ) x (kind, id, title, subtitle, slug)
  limit least(coalesce(p_limit, 20), 50);
$$;

grant execute on function public.search_desk(text, int) to anon, authenticated;

create or replace function public.open_or_create_dm(p_other uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cid uuid;
begin
  if uid is null then
    raise exception 'Sign in required';
  end if;
  if uid = p_other then
    raise exception 'Cannot message yourself';
  end if;
  if public.is_blocked(uid, p_other) then
    raise exception 'You cannot message this member';
  end if;
  select c.id into cid
  from public.conversations c
  where c.is_group = false
    and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.profile_id = uid)
    and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.profile_id = p_other)
    and (select count(*) from public.conversation_members m where m.conversation_id = c.id) = 2
  limit 1;
  if cid is not null then
    return cid;
  end if;
  insert into public.conversations (is_group, created_by) values (false, uid) returning id into cid;
  insert into public.conversation_members (conversation_id, profile_id) values (cid, uid), (cid, p_other);
  return cid;
end;
$$;

grant execute on function public.open_or_create_dm(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.follows enable row level security;
alter table public.blocks enable row level security;
alter table public.mutes enable row level security;
alter table public.topics enable row level security;
alter table public.topic_follows enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.news_sources enable row level security;
alter table public.news_items enable row level security;
alter table public.library_items enable row level security;
alter table public.library_saves enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_bookmarks enable row level security;
alter table public.hashtags enable row level security;
alter table public.post_hashtags enable row level security;
alter table public.post_topics enable row level security;
alter table public.mentions enable row level security;
alter table public.notifications enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.agents enable row level security;
alter table public.agent_jobs enable row level security;
alter table public.web_apps enable row level security;
alter table public.web_app_versions enable row level security;
alter table public.web_app_installs enable row level security;
alter table public.tool_projects enable row level security;
alter table public.tool_shares enable row level security;
alter table public.audit_logs enable row level security;
alter table public.rate_events enable row level security;

create policy follows_read on public.follows for select using (true);
create policy follows_write on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy follows_delete on public.follows for delete to authenticated using (follower_id = auth.uid());

create policy blocks_own on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_write on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy blocks_delete on public.blocks for delete to authenticated using (blocker_id = auth.uid());

create policy mutes_own on public.mutes for select to authenticated using (muter_id = auth.uid());
create policy mutes_write on public.mutes for insert to authenticated with check (muter_id = auth.uid());
create policy mutes_delete on public.mutes for delete to authenticated using (muter_id = auth.uid());

create policy topics_read on public.topics for select using (true);
create policy topic_follows_read on public.topic_follows for select using (true);
create policy topic_follows_write on public.topic_follows for insert to authenticated with check (profile_id = auth.uid());
create policy topic_follows_delete on public.topic_follows for delete to authenticated using (profile_id = auth.uid());

create policy communities_read on public.communities for select using (
  visibility = 'public' or public.is_community_member(id) or public.is_admin()
);
create policy communities_insert on public.communities for insert to authenticated with check (owner_id = auth.uid());
create policy communities_update on public.communities for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy community_members_read on public.community_members for select using (
  exists (select 1 from public.communities c where c.id = community_id and (c.visibility = 'public' or public.is_community_member(c.id) or public.is_admin()))
);
create policy community_members_insert on public.community_members for insert to authenticated
  with check (
    profile_id = auth.uid()
    or exists (select 1 from public.communities c where c.id = community_id and c.owner_id = auth.uid())
    or public.is_admin()
  );
create policy community_members_delete on public.community_members for delete to authenticated
  using (profile_id = auth.uid() or exists (
    select 1 from public.communities c where c.id = community_id and c.owner_id = auth.uid()
  ) or public.is_admin());

create policy news_sources_read on public.news_sources for select using (true);
create policy news_items_read on public.news_items for select using (true);

create policy library_read on public.library_items for select using (status = 'published' or public.is_admin());
create policy library_admin_write on public.library_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy library_saves_own on public.library_saves for select to authenticated using (profile_id = auth.uid());
create policy library_saves_write on public.library_saves for insert to authenticated with check (profile_id = auth.uid());
create policy library_saves_delete on public.library_saves for delete to authenticated using (profile_id = auth.uid());

create policy posts_select on public.posts for select using (public.post_visible(posts));
create policy posts_insert on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy posts_update_own on public.posts for update to authenticated
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
create policy posts_delete_own on public.posts for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

create policy likes_read on public.post_likes for select using (true);
create policy likes_write on public.post_likes for insert to authenticated with check (profile_id = auth.uid());
create policy likes_delete on public.post_likes for delete to authenticated using (profile_id = auth.uid());

create policy bookmarks_own on public.post_bookmarks for select to authenticated using (profile_id = auth.uid());
create policy bookmarks_write on public.post_bookmarks for insert to authenticated with check (profile_id = auth.uid());
create policy bookmarks_delete on public.post_bookmarks for delete to authenticated using (profile_id = auth.uid());

create policy hashtags_read on public.hashtags for select using (true);
create policy post_hashtags_read on public.post_hashtags for select using (true);
create policy post_topics_read on public.post_topics for select using (true);
create policy mentions_read on public.mentions for select using (true);

create policy notifications_own on public.notifications for select to authenticated using (profile_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy conversations_member on public.conversations for select to authenticated using (public.is_convo_member(id));
create policy conversations_insert on public.conversations for insert to authenticated with check (created_by = auth.uid());

create policy convo_members_read on public.conversation_members for select to authenticated
  using (public.is_convo_member(conversation_id));
create policy convo_members_insert on public.conversation_members for insert to authenticated
  with check (public.is_convo_member(conversation_id) or profile_id = auth.uid());

create policy messages_read on public.messages for select to authenticated
  using (public.is_convo_member(conversation_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_convo_member(conversation_id));

create policy agents_read on public.agents for select using (true);
create policy agents_insert on public.agents for insert to authenticated with check (owner_id = auth.uid());
create policy agents_update on public.agents for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy agent_jobs_read on public.agent_jobs for select to authenticated using (
  exists (select 1 from public.agents a where a.id = agent_id and (a.owner_id = auth.uid() or public.is_admin()))
);
create policy agent_jobs_insert on public.agent_jobs for insert to authenticated with check (
  exists (select 1 from public.agents a where a.id = agent_id and a.owner_id = auth.uid())
);
create policy agent_jobs_update on public.agent_jobs for update to authenticated
  using (exists (select 1 from public.agents a where a.id = agent_id and (a.owner_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.agents a where a.id = agent_id and (a.owner_id = auth.uid() or public.is_admin())));

create policy web_apps_read on public.web_apps for select using (status = 'published' or owner_id = auth.uid() or public.is_admin());
create policy web_apps_insert on public.web_apps for insert to authenticated with check (owner_id = auth.uid());
create policy web_apps_update on public.web_apps for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy web_app_versions_read on public.web_app_versions for select using (
  exists (select 1 from public.web_apps a where a.id = app_id and (a.status = 'published' or a.owner_id = auth.uid() or public.is_admin()))
);
create policy web_app_versions_write on public.web_app_versions for insert to authenticated with check (
  exists (select 1 from public.web_apps a where a.id = app_id and a.owner_id = auth.uid())
);

create policy web_app_installs_read on public.web_app_installs for select to authenticated using (profile_id = auth.uid());
create policy web_app_installs_write on public.web_app_installs for insert to authenticated with check (profile_id = auth.uid());
create policy web_app_installs_delete on public.web_app_installs for delete to authenticated using (profile_id = auth.uid());

create policy tool_projects_select on public.tool_projects for select to authenticated using (public.can_read_tool(id));
create policy tool_projects_insert on public.tool_projects for insert to authenticated with check (owner_id = auth.uid());
create policy tool_projects_update on public.tool_projects for update to authenticated
  using (public.can_edit_tool(id)) with check (public.can_edit_tool(id));
create policy tool_projects_delete on public.tool_projects for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

create policy tool_shares_select on public.tool_shares for select to authenticated using (public.can_read_tool(project_id));
create policy tool_shares_write on public.tool_shares for insert to authenticated with check (
  exists (select 1 from public.tool_projects t where t.id = project_id and t.owner_id = auth.uid())
);
create policy tool_shares_delete on public.tool_shares for delete to authenticated using (
  exists (select 1 from public.tool_projects t where t.id = project_id and t.owner_id = auth.uid())
);

create policy audit_admin on public.audit_logs for select to authenticated using (public.is_admin());
create policy rate_own on public.rate_events for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif']),
  ('post-media', 'post-media', true, 10485760, array['image/png','image/jpeg','image/webp','image/gif']),
  ('web-apps', 'web-apps', false, 20971520, array['text/html','text/css','text/javascript','application/javascript','application/json','application/zip'])
on conflict (id) do nothing;

create policy avatars_select on storage.objects for select using (bucket_id = 'avatars');
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy post_media_select on storage.objects for select using (bucket_id = 'post-media');
create policy post_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy web_apps_storage_select on storage.objects for select using (
  bucket_id = 'web-apps' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);
create policy web_apps_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'web-apps' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

do $$
begin
  begin
    alter publication supabase_realtime add table public.notifications;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.messages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.posts;
  exception when duplicate_object then null;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

grant select, insert, delete on public.follows, public.blocks, public.mutes to authenticated;
grant select on public.follows to anon;
grant select on public.topics, public.hashtags, public.news_sources, public.news_items to anon, authenticated;
grant select, insert, delete on public.topic_follows to authenticated;
grant select on public.communities, public.community_members to anon, authenticated;
grant insert, update, delete on public.communities, public.community_members to authenticated;
grant select on public.library_items to anon, authenticated;
grant select, insert, delete on public.library_saves to authenticated;
grant select on public.posts, public.post_likes, public.post_hashtags, public.post_topics, public.mentions to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.post_likes, public.post_bookmarks to authenticated;
grant select, insert, delete on public.post_bookmarks to authenticated;
grant select, update on public.notifications to authenticated;
grant select, insert on public.conversations, public.conversation_members, public.messages to authenticated;
grant select on public.agents to anon, authenticated;
grant insert, update on public.agents to authenticated;
grant select, insert, update on public.agent_jobs to authenticated;
grant select on public.web_apps, public.web_app_versions to anon, authenticated;
grant insert, update on public.web_apps to authenticated;
grant insert on public.web_app_versions to authenticated;
grant select, insert, delete on public.web_app_installs to authenticated;
grant select, insert, update, delete on public.tool_projects to authenticated;
grant select, insert, delete on public.tool_shares to authenticated;
grant select on public.audit_logs to authenticated;
grant select, insert on public.rate_events to authenticated;
grant usage, select on sequence public.rate_events_id_seq to authenticated;
