-- Quality bar: peer search covers skills/city, paginated chat fetch, extra feed indexes.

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
    select 'person'::text, p.id, p.name, coalesce(nullif(p.headline, ''), p.role_title), p.slug
    from public.profiles p, q
    where q.q <> '' and (
      p.name ilike '%' || q.q || '%'
      or p.slug ilike '%' || q.q || '%'
      or p.bio ilike '%' || q.q || '%'
      or p.firm ilike '%' || q.q || '%'
      or p.headline ilike '%' || q.q || '%'
      or p.role_title ilike '%' || q.q || '%'
      or p.location ilike '%' || q.q || '%'
      or exists (select 1 from unnest(p.skills) s where s ilike '%' || q.q || '%')
      or exists (select 1 from unnest(p.practices) s where s ilike '%' || q.q || '%')
      or exists (select 1 from unnest(p.industries) s where s ilike '%' || q.q || '%')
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

create or replace function public.list_conversation_messages(
  p_conversation uuid,
  p_limit int default 50,
  p_before timestamptz default null
)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  sender_id uuid,
  reply_to_id uuid,
  attachments jsonb,
  edited_at timestamptz,
  deleted_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select m.id, m.body, m.created_at, m.sender_id, m.reply_to_id, m.attachments, m.edited_at, m.deleted_at
  from public.messages m
  where m.conversation_id = p_conversation
    and public.is_convo_member(p_conversation)
    and (p_before is null or m.created_at < p_before)
  order by m.created_at desc
  limit least(coalesce(p_limit, 50), 100);
$$;

grant execute on function public.list_conversation_messages(uuid, int, timestamptz) to authenticated;

create index if not exists notifications_unread_idx
  on public.notifications (profile_id, created_at desc)
  where read_at is null;

create index if not exists profiles_location_trgm
  on public.profiles using gin (location extensions.gin_trgm_ops);

create index if not exists posts_feed_root_idx
  on public.posts (created_at desc)
  where reply_to_id is null and hidden_at is null;
