-- Credi LIVE Studio modules: guests, interactive content, moderation, production, media and analytics.
-- This migration is committed to the feature branch only. It is NOT applied to Supabase.
create table if not exists public.chat_live_guest_invites (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  invitee_email text,
  invitee_user_id uuid references auth.users(id) on delete set null,
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending','accepted','declined','revoked','expired')),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  constraint chat_live_guest_invites_target check (invitee_email is not null or invitee_user_id is not null)
);
create index if not exists chat_live_guest_invites_room_status_idx on public.chat_live_guest_invites(room_id,status,created_at desc);
create table if not exists public.chat_live_guests (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  invite_id uuid not null unique references public.chat_live_guest_invites(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  stage_status text not null default 'waiting' check (stage_status in ('waiting','admitted','on_stage','removed','left')),
  admitted_at timestamptz,
  joined_stage_at timestamptz,
  left_at timestamptz,
  created_at timestamptz not null default now(),
  unique(room_id,user_id)
);
create index if not exists chat_live_guests_room_status_idx on public.chat_live_guests(room_id,stage_status,created_at);
create table if not exists public.chat_live_polls (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  question text not null check (char_length(trim(question)) between 3 and 500),
  status text not null default 'draft' check (status in ('draft','open','closed')),
  allow_multiple boolean not null default false,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  closed_at timestamptz
);
create table if not exists public.chat_live_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.chat_live_polls(id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 200),
  position integer not null default 0,
  unique(poll_id,position)
);
create table if not exists public.chat_live_poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.chat_live_polls(id) on delete cascade,
  option_id uuid not null references public.chat_live_poll_options(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(poll_id,option_id,user_id)
);
create index if not exists chat_live_poll_votes_poll_idx on public.chat_live_poll_votes(poll_id,option_id);
create table if not exists public.chat_live_questions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  question text not null check (char_length(trim(question)) between 3 and 1200),
  status text not null default 'pending' check (status in ('pending','approved','answered','hidden')),
  answer text check (answer is null or char_length(answer) <= 2000),
  answered_by uuid references auth.users(id),
  answered_at timestamptz,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists chat_live_questions_room_status_idx on public.chat_live_questions(room_id,status,created_at);
create table if not exists public.chat_live_moderation_actions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  actor_id uuid not null references auth.users(id),
  target_user_id uuid references auth.users(id),
  target_message_id uuid references public.chat_live_messages(id) on delete set null,
  action text not null check (action in ('timeout','ban','unban','delete_message','approve_question','hide_question','remove_guest','admit_guest','block_keyword','unblock_keyword')),
  reason text check (reason is null or char_length(reason) <= 1000),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 1 and 604800),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists chat_live_moderation_actions_room_idx on public.chat_live_moderation_actions(room_id,created_at desc);
create table if not exists public.chat_live_moderation_restrictions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  restriction_type text not null check (restriction_type in ('timeout','ban')),
  expires_at timestamptz,
  reason text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(room_id,user_id),
  check (restriction_type <> 'timeout' or expires_at is not null)
);
create index if not exists chat_live_moderation_restrictions_active_idx
  on public.chat_live_moderation_restrictions(room_id,user_id,expires_at);
create table if not exists public.chat_live_scenes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  position integer not null default 0,
  is_active boolean not null default false,
  layout jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(room_id,position)
);
create table if not exists public.chat_live_scene_sources (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.chat_live_scenes(id) on delete cascade,
  source_type text not null check (source_type in ('camera','screen','image','video','browser','text','guest')),
  label text not null check (char_length(trim(label)) between 1 and 120),
  config jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.chat_live_recordings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  egress_id text unique,
  status text not null default 'queued' check (status in ('queued','starting','recording','processing','ready','failed','deleted')),
  storage_bucket text,
  storage_path text,
  playback_url text,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  started_at timestamptz,
  finished_at timestamptz,
  error_code text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists chat_live_recordings_room_idx on public.chat_live_recordings(room_id,created_at desc);
create table if not exists public.chat_live_metric_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  event_type text not null check (event_type in ('viewer_joined','viewer_left','reaction','message','product_click','question','poll_vote','guest_joined','stream_started','stream_ended')),
  actor_id uuid references auth.users(id) on delete set null,
  event_key text,
  value numeric,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  unique(room_id,event_key)
);
create index if not exists chat_live_metric_events_room_time_idx on public.chat_live_metric_events(room_id,occurred_at);
create table if not exists public.chat_live_metric_snapshots (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  captured_at timestamptz not null default now(),
  concurrent_viewers integer not null default 0 check (concurrent_viewers >= 0),
  viewer_peak integer not null default 0 check (viewer_peak >= 0),
  unique(room_id,captured_at)
);

-- RLS: hosts control studio configuration and operational records.
do $$
declare t text;
begin
  foreach t in array array[
    'chat_live_guest_invites','chat_live_guests','chat_live_polls','chat_live_poll_options',
    'chat_live_poll_votes','chat_live_questions','chat_live_moderation_actions','chat_live_moderation_restrictions',
    'chat_live_scenes','chat_live_scene_sources','chat_live_recordings',
    'chat_live_metric_events','chat_live_metric_snapshots'
  ] loop
    execute format('alter table public.%I enable row level security',t);
  end loop;
end $$;

create policy "live_guest_invites_host_all" on public.chat_live_guest_invites for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid() and r.host_user_id=inviter_id));
create policy "live_guests_host_all" on public.chat_live_guests for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_guests_self_read" on public.chat_live_guests for select to authenticated
using (user_id=auth.uid());
create policy "live_polls_host_all" on public.chat_live_polls for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()))
with check (created_by=auth.uid() and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_poll_options_host_all" on public.chat_live_poll_options for all to authenticated
using (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and r.host_user_id=auth.uid()))
with check (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and r.host_user_id=auth.uid()));
create policy "live_polls_live_read" on public.chat_live_polls for select to authenticated
using (status='open' and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.status='live'));
create policy "live_poll_options_live_read" on public.chat_live_poll_options for select to authenticated
using (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and p.status='open' and r.status='live'));
create policy "live_poll_votes_self_insert" on public.chat_live_poll_votes for insert to authenticated
with check (
  user_id=auth.uid()
  and exists(
    select 1 from public.chat_live_polls p
    join public.chat_live_rooms r on r.id=p.room_id
    where p.id=poll_id and p.status='open' and r.status='live'
  )
  and exists(select 1 from public.chat_live_poll_options o where o.id=option_id and o.poll_id=poll_id)
);
create policy "live_poll_votes_self_read" on public.chat_live_poll_votes for select to authenticated
using (user_id=auth.uid());
create policy "live_poll_votes_host_read" on public.chat_live_poll_votes for select to authenticated
using (exists(select 1 from public.chat_live_polls p join public.chat_live_rooms r on r.id=p.room_id where p.id=poll_id and r.host_user_id=auth.uid()));

-- Serialize single-choice votes per poll/user so concurrent requests cannot
-- create more than one active choice when allow_multiple is false.
-- Keep SECURITY DEFINER helpers outside the exposed public schema. Public RPC wrappers
-- run as invokers and delegate only to authenticated, identity-bound private functions.
create or replace function private.cast_live_poll_vote(p_poll_id uuid, p_option_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_allow_multiple boolean;
  v_poll_status text;
  v_room_status text;
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select p.allow_multiple, p.status, r.status
    into v_allow_multiple, v_poll_status, v_room_status
  from public.chat_live_polls p
  join public.chat_live_rooms r on r.id = p.room_id
  where p.id = p_poll_id
  for update of p;

  if not found or v_poll_status <> 'open' or v_room_status <> 'live' then
    raise exception 'poll is not open for voting' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.chat_live_poll_options o
    where o.id = p_option_id and o.poll_id = p_poll_id
  ) then
    raise exception 'poll option does not belong to poll' using errcode = '22023';
  end if;

  if not v_allow_multiple then
    delete from public.chat_live_poll_votes
    where poll_id = p_poll_id and user_id = v_user_id;
  end if;

  insert into public.chat_live_poll_votes(poll_id, option_id, user_id)
  values (p_poll_id, p_option_id, v_user_id)
  on conflict (poll_id, option_id, user_id) do nothing;
end;
$$;
revoke all on function private.cast_live_poll_vote(uuid, uuid) from public, anon, authenticated;
grant execute on function private.cast_live_poll_vote(uuid, uuid) to authenticated;

create or replace function public.cast_live_poll_vote(p_poll_id uuid, p_option_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform private.cast_live_poll_vote(p_poll_id, p_option_id);
end;
$$;
revoke all on function public.cast_live_poll_vote(uuid, uuid) from public, anon;
grant execute on function public.cast_live_poll_vote(uuid, uuid) to authenticated;

create policy "live_questions_insert_self" on public.chat_live_questions for insert to authenticated
with check (user_id=auth.uid() and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.status='live'));
create policy "live_questions_read_public_or_host" on public.chat_live_questions for select to authenticated
using (
  user_id=auth.uid()
  or (status in ('approved','answered') and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.status='live'))
  or exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid())
);
create policy "live_questions_host_update" on public.chat_live_questions for update to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_moderation_host_all" on public.chat_live_moderation_actions for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()))
with check (actor_id=auth.uid() and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_scenes_host_all" on public.chat_live_scenes for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_scene_sources_host_all" on public.chat_live_scene_sources for all to authenticated
using (exists(select 1 from public.chat_live_scenes s join public.chat_live_rooms r on r.id=s.room_id where s.id=scene_id and r.host_user_id=auth.uid()))
with check (exists(select 1 from public.chat_live_scenes s join public.chat_live_rooms r on r.id=s.room_id where s.id=scene_id and r.host_user_id=auth.uid()));
create policy "live_recordings_host_read" on public.chat_live_recordings for select to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_metrics_host_read" on public.chat_live_metric_events for select to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_metrics_snapshot_host_read" on public.chat_live_metric_snapshots for select to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));

grant select,insert,update,delete on public.chat_live_guest_invites, public.chat_live_guests,
  public.chat_live_polls, public.chat_live_poll_options, public.chat_live_poll_votes,
  public.chat_live_questions, public.chat_live_moderation_actions, public.chat_live_scenes,
  public.chat_live_scene_sources to authenticated;
grant select on public.chat_live_recordings, public.chat_live_metric_events, public.chat_live_metric_snapshots to authenticated;
grant select,insert,update,delete on public.chat_live_moderation_restrictions to authenticated;
create policy "live_moderation_restrictions_host_all" on public.chat_live_moderation_restrictions for all to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()))
with check (created_by=auth.uid() and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_moderation_restrictions_self_read" on public.chat_live_moderation_restrictions for select to authenticated
using (user_id=auth.uid());


-- Secure invite acceptance: only the invited authenticated user may consume a token.
-- The API hashes the one-time 256-bit token before calling this function.
-- Invite acceptance must bypass host-only RLS, but the privileged implementation
-- stays in the non-exposed private schema and is bound to auth.uid().
create or replace function private.credi_live_accept_guest_invite(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.chat_live_guest_invites%rowtype;
  v_guest public.chat_live_guests%rowtype;
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'invalid_invite_token' using errcode = '22023';
  end if;
  select * into v_invite
    from public.chat_live_guest_invites
   where token_hash = p_token_hash
     and status = 'pending'
     and expires_at > now()
   for update;
  if not found then
    raise exception 'invite_not_available' using errcode = 'P0002';
  end if;
  v_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if v_invite.invitee_user_id is not null and v_invite.invitee_user_id <> auth.uid() then
    raise exception 'invite_user_mismatch' using errcode = '42501';
  end if;
  if v_invite.invitee_email is not null and lower(v_invite.invitee_email) <> v_email then
    raise exception 'invite_email_mismatch' using errcode = '42501';
  end if;
  update public.chat_live_guest_invites
     set status = 'accepted', invitee_user_id = coalesce(invitee_user_id, auth.uid()), responded_at = now()
   where id = v_invite.id;
  insert into public.chat_live_guests(room_id, invite_id, user_id, stage_status)
  values (v_invite.room_id, v_invite.id, auth.uid(), 'waiting')
  on conflict (room_id, user_id) do update set invite_id = excluded.invite_id, stage_status = 'waiting'
  returning * into v_guest;
  return jsonb_build_object('guest_id', v_guest.id, 'room_id', v_guest.room_id, 'stage_status', v_guest.stage_status);
end;
$$;
revoke all on function private.credi_live_accept_guest_invite(text) from public, anon, authenticated;
grant execute on function private.credi_live_accept_guest_invite(text) to authenticated;

create or replace function public.credi_live_accept_guest_invite(p_token_hash text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
begin
  return private.credi_live_accept_guest_invite(p_token_hash);
end;
$$;
revoke all on function public.credi_live_accept_guest_invite(text) from public, anon;
grant execute on function public.credi_live_accept_guest_invite(text) to authenticated;

-- Viewers may submit engagement events; identity is always bound to auth.uid().
create policy "live_metric_events_authenticated_insert" on public.chat_live_metric_events
for insert to authenticated
with check (
  actor_id = auth.uid()
  and exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.status='live')
);

-- Enforce single-choice polls server-side even when a client bypasses the UI.
create or replace function private.credi_live_enforce_poll_vote_mode()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allow_multiple boolean;
begin
  select allow_multiple into v_allow_multiple
    from public.chat_live_polls
   where id = new.poll_id and status = 'open';
  if not found then
    raise exception 'poll_not_open' using errcode = '23514';
  end if;
  if not v_allow_multiple and exists(
    select 1 from public.chat_live_poll_votes
     where poll_id = new.poll_id and user_id = new.user_id
  ) then
    raise exception 'single_choice_vote_already_cast' using errcode = '23505';
  end if;
  return new;
end;
$$;
revoke all on function private.credi_live_enforce_poll_vote_mode() from public, anon, authenticated;
drop trigger if exists credi_live_poll_vote_mode on public.chat_live_poll_votes;
create trigger credi_live_poll_vote_mode
before insert on public.chat_live_poll_votes
for each row execute function private.credi_live_enforce_poll_vote_mode();


-- Hosts can create and advance recording records; only signed webhook/server logic updates lifecycle fields.
create policy "live_recordings_host_insert" on public.chat_live_recordings
for insert to authenticated
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
create policy "live_recordings_host_update" on public.chat_live_recordings
for update to authenticated
using (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()))
with check (exists(select 1 from public.chat_live_rooms r where r.id=room_id and r.host_user_id=auth.uid()));
