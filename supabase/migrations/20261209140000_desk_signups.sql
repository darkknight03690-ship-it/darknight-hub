-- Join the desk: waitlist with double opt-in.
-- Additive. Safe alongside draft PR #8 (profiles/toolkits) and PR #14 (social).
-- Access is service-role only. Anon and authenticated have no policies, so RLS denies them.

create table public.desk_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_norm text not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'unsubscribed')),
  confirm_token_hash text,
  confirm_expires_at timestamptz,
  unsub_token_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_email_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  constraint desk_signups_email_norm_key unique (email_norm)
);

create index desk_signups_status_idx on public.desk_signups (status, created_at desc);
create index desk_signups_confirm_hash_idx on public.desk_signups (confirm_token_hash)
  where confirm_token_hash is not null;
create index desk_signups_unsub_hash_idx on public.desk_signups (unsub_token_hash);

create table public.desk_join_rate_events (
  id bigint generated always as identity primary key,
  key_type text not null check (key_type in ('ip', 'email')),
  key_hash text not null,
  created_at timestamptz not null default now()
);

create index desk_join_rate_lookup_idx
  on public.desk_join_rate_events (key_type, key_hash, created_at desc);

comment on table public.desk_signups is
  'Night Desk join list. A pending row is written on submit; status becomes confirmed after the token is used.';
comment on column public.desk_signups.email_norm is
  'Lower-cased, trimmed email used for uniqueness. Do not expose existence to the public API.';
comment on table public.desk_join_rate_events is
  'Hashed IP and email hits for join rate limits. Raw addresses are not stored here.';

alter table public.desk_signups enable row level security;
alter table public.desk_join_rate_events enable row level security;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.desk_signups from anon;
    revoke all on public.desk_join_rate_events from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on public.desk_signups from authenticated;
    revoke all on public.desk_join_rate_events from authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on public.desk_signups to service_role;
    grant all on public.desk_join_rate_events to service_role;
    grant usage, select on sequence public.desk_join_rate_events_id_seq to service_role;
  end if;
end $$;
