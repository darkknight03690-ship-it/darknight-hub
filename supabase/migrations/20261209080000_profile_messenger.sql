-- Consultant profile (About) and messenger completeness.
-- Additive. RLS on every new table. Does not alter GitHub Pages files.

-- ---------------------------------------------------------------------------
-- Profile fields (vutuv-style professional network)
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists cover_path text,
  add column if not exists headline text not null default '',
  add column if not exists location text not null default '',
  add column if not exists skills text[] not null default '{}',
  add column if not exists industries text[] not null default '{}',
  add column if not exists languages text[] not null default '{}';

-- location is the GCC/KSA city shown on the profile. `base` remains as the
-- original seed field; copy it across where location is still empty.
update public.profiles
set location = base
where coalesce(location, '') = '' and coalesce(base, '') <> '';

update public.profiles
set headline = trim(both from role_title || case when firm <> '' then ' at ' || firm else '' end)
where coalesce(headline, '') = '';

create table public.profile_experience (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  company text not null,
  title text not null,
  started_on date,
  ended_on date,
  is_current boolean not null default false,
  summary text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index profile_experience_profile_idx on public.profile_experience (profile_id, sort_order, started_on desc);

create table public.profile_education (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  school text not null,
  credential text not null default '',
  field text not null default '',
  started_on date,
  ended_on date,
  summary text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index profile_education_profile_idx on public.profile_education (profile_id, sort_order);

create table public.profile_certifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  issuer text not null default '',
  issued_on date,
  expires_on date,
  credential_url text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index profile_certifications_profile_idx on public.profile_certifications (profile_id, sort_order);

alter table public.profile_experience enable row level security;
alter table public.profile_education enable row level security;
alter table public.profile_certifications enable row level security;

create policy profile_experience_read on public.profile_experience for select using (true);
create policy profile_experience_write on public.profile_experience for insert to authenticated
  with check (profile_id = auth.uid());
create policy profile_experience_update on public.profile_experience for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy profile_experience_delete on public.profile_experience for delete to authenticated
  using (profile_id = auth.uid());

create policy profile_education_read on public.profile_education for select using (true);
create policy profile_education_write on public.profile_education for insert to authenticated
  with check (profile_id = auth.uid());
create policy profile_education_update on public.profile_education for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy profile_education_delete on public.profile_education for delete to authenticated
  using (profile_id = auth.uid());

create policy profile_certifications_read on public.profile_certifications for select using (true);
create policy profile_certifications_write on public.profile_certifications for insert to authenticated
  with check (profile_id = auth.uid());
create policy profile_certifications_update on public.profile_certifications for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy profile_certifications_delete on public.profile_certifications for delete to authenticated
  using (profile_id = auth.uid());

grant select on public.profile_experience, public.profile_education, public.profile_certifications to anon, authenticated;
grant insert, update, delete on public.profile_experience, public.profile_education, public.profile_certifications to authenticated;

-- ---------------------------------------------------------------------------
-- Messages: replies, edits, soft-delete, attachments
-- ---------------------------------------------------------------------------

alter table public.messages
  add column if not exists reply_to_id uuid references public.messages (id) on delete set null,
  add column if not exists attachments jsonb not null default '[]',
  add column if not exists edited_at timestamptz,
  add column if not exists deleted_at timestamptz;

alter table public.messages alter column body set default '';

alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages add constraint messages_body_len check (char_length(body) <= 8000);
alter table public.messages drop constraint if exists messages_has_content;
alter table public.messages add constraint messages_has_content check (
  deleted_at is not null
  or char_length(trim(body)) > 0
  or jsonb_array_length(attachments) > 0
);

create index if not exists messages_reply_idx on public.messages (reply_to_id) where reply_to_id is not null;
create index if not exists conversation_members_profile_idx on public.conversation_members (profile_id);
create index if not exists messages_convo_created_desc on public.messages (conversation_id, created_at desc);
create index if not exists posts_author_root_idx on public.posts (author_id, created_at desc) where reply_to_id is null;
create index if not exists posts_media_idx on public.posts (author_id, created_at desc) where jsonb_array_length(media) > 0;

drop policy if exists messages_update_own on public.messages;
create policy messages_update_own on public.messages for update to authenticated
  using (sender_id = auth.uid() and public.is_convo_member(conversation_id))
  with check (sender_id = auth.uid() and public.is_convo_member(conversation_id));

drop policy if exists messages_delete_own on public.messages;
create policy messages_delete_own on public.messages for delete to authenticated
  using (sender_id = auth.uid() and public.is_convo_member(conversation_id));

grant update, delete on public.messages to authenticated;

-- Members may write last_read_at on their own row (Seen).
drop policy if exists convo_members_update on public.conversation_members;
create policy convo_members_update on public.conversation_members for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

grant update on public.conversation_members to authenticated;

-- ---------------------------------------------------------------------------
-- RPCs: group chat, conversation list, mark read
-- ---------------------------------------------------------------------------

create or replace function public.create_group_chat(p_title text, p_member_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cid uuid;
  member uuid;
begin
  if uid is null then
    raise exception 'Sign in required';
  end if;
  insert into public.conversations (is_group, title, created_by)
  values (true, coalesce(nullif(trim(p_title), ''), 'Group'), uid)
  returning id into cid;
  insert into public.conversation_members (conversation_id, profile_id) values (cid, uid);
  if p_member_ids is not null then
    foreach member in array p_member_ids loop
      if member is not null and member <> uid and not public.is_blocked(uid, member) then
        insert into public.conversation_members (conversation_id, profile_id)
        values (cid, member)
        on conflict do nothing;
      end if;
    end loop;
  end if;
  return cid;
end;
$$;

grant execute on function public.create_group_chat(text, uuid[]) to authenticated;

create or replace function public.mark_conversation_read(p_conversation uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required';
  end if;
  if not public.is_convo_member(p_conversation) then
    raise exception 'Not a member of this conversation';
  end if;
  update public.conversation_members
  set last_read_at = now()
  where conversation_id = p_conversation and profile_id = auth.uid();
end;
$$;

grant execute on function public.mark_conversation_read(uuid) to authenticated;

create or replace function public.list_my_conversations()
returns table (
  conversation_id uuid,
  is_group boolean,
  title text,
  last_body text,
  last_at timestamptz,
  unread int,
  other_id uuid,
  other_name text,
  other_slug text,
  other_initials text,
  other_avatar text,
  other_kind text,
  other_last_read_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with mine as (
    select m.conversation_id, m.last_read_at
    from public.conversation_members m
    where m.profile_id = auth.uid()
  ),
  last_msg as (
    select distinct on (msg.conversation_id)
      msg.conversation_id,
      case when msg.deleted_at is not null then 'Message deleted' else msg.body end as last_body,
      msg.created_at as last_at
    from public.messages msg
    join mine on mine.conversation_id = msg.conversation_id
    order by msg.conversation_id, msg.created_at desc
  ),
  other_member as (
    select distinct on (cm.conversation_id)
      cm.conversation_id,
      p.id as other_id,
      p.name as other_name,
      p.slug as other_slug,
      p.initials as other_initials,
      p.avatar_path as other_avatar,
      p.account_kind as other_kind,
      cm.last_read_at as other_last_read_at
    from public.conversation_members cm
    join public.profiles p on p.id = cm.profile_id
    join mine on mine.conversation_id = cm.conversation_id
    where cm.profile_id <> auth.uid()
    order by cm.conversation_id, cm.created_at
  )
  select
    c.id,
    c.is_group,
    c.title,
    coalesce(last_msg.last_body, ''),
    coalesce(last_msg.last_at, c.created_at),
    (
      select count(*)::int
      from public.messages msg
      where msg.conversation_id = c.id
        and msg.sender_id <> auth.uid()
        and (mine.last_read_at is null or msg.created_at > mine.last_read_at)
        and msg.deleted_at is null
    ),
    other_member.other_id,
    other_member.other_name,
    other_member.other_slug,
    other_member.other_initials,
    other_member.other_avatar,
    other_member.other_kind,
    other_member.other_last_read_at
  from mine
  join public.conversations c on c.id = mine.conversation_id
  left join last_msg on last_msg.conversation_id = c.id
  left join other_member on other_member.conversation_id = c.id
  order by coalesce(last_msg.last_at, c.created_at) desc;
$$;

grant execute on function public.list_my_conversations() to authenticated;

create or replace function public.search_conversation_messages(p_conversation uuid, p_q text)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  sender_id uuid
)
language sql
stable
security definer
set search_path = public
as $$
  select m.id, m.body, m.created_at, m.sender_id
  from public.messages m
  where m.conversation_id = p_conversation
    and public.is_convo_member(p_conversation)
    and m.deleted_at is null
    and coalesce(p_q, '') <> ''
    and m.body ilike '%' || p_q || '%'
  order by m.created_at desc
  limit 50;
$$;

grant execute on function public.search_conversation_messages(uuid, text) to authenticated;

-- Notify the other members when a message lands.
create or replace function public.notify_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  member record;
  preview text;
begin
  if new.deleted_at is not null then
    return new;
  end if;
  preview := left(coalesce(nullif(trim(new.body), ''), 'Sent an attachment'), 140);
  for member in
    select profile_id from public.conversation_members
    where conversation_id = new.conversation_id and profile_id <> new.sender_id
  loop
    insert into public.notifications (profile_id, kind, actor_id, body)
    values (member.profile_id, 'message', new.sender_id, preview);
  end loop;
  return new;
end;
$$;

drop trigger if exists messages_notify on public.messages;
create trigger messages_notify
  after insert on public.messages
  for each row execute function public.notify_on_message();

-- ---------------------------------------------------------------------------
-- Storage: covers + private chat attachments
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('covers', 'covers', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif']),
  (
    'chat',
    'chat',
    false,
    10485760,
    array[
      'image/png','image/jpeg','image/webp','image/gif',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain'
    ]
  )
on conflict (id) do nothing;

drop policy if exists covers_select on storage.objects;
create policy covers_select on storage.objects for select using (bucket_id = 'covers');
drop policy if exists covers_insert on storage.objects;
create policy covers_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists covers_update on storage.objects;
create policy covers_update on storage.objects for update to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);

-- Chat objects: {conversation_id}/{user_id}/filename
drop policy if exists chat_select on storage.objects;
create policy chat_select on storage.objects for select to authenticated
  using (
    bucket_id = 'chat'
    and public.is_convo_member(((storage.foldername(name))[1])::uuid)
  );
drop policy if exists chat_insert on storage.objects;
create policy chat_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat'
    and public.is_convo_member(((storage.foldername(name))[1])::uuid)
    and (storage.foldername(name))[2] = auth.uid()::text
  );

-- Realtime already publishes messages and notifications. Also publish member read receipts.
do $$
begin
  begin
    alter publication supabase_realtime add table public.conversation_members;
  exception when duplicate_object then null;
  end;
end $$;
