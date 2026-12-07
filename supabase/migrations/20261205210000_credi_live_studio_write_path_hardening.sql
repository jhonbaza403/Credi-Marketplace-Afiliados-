-- Credi LIVE Studio: close direct-write moderation bypasses and align grants with API handlers.
begin;
-- Additive follow-up migration. Do not apply to Production without backup and Preview validation.

-- A viewer cannot write a poll vote while timed out or banned, even by calling PostgREST directly.
drop policy if exists live_poll_votes_insert_self on public.chat_live_poll_votes;
create policy live_poll_votes_insert_self on public.chat_live_poll_votes for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.chat_live_polls p
    join public.chat_live_rooms r on r.id = p.room_id
    where p.id = chat_live_poll_votes.poll_id
      and p.status = 'open'
      and r.status = 'live'
      and not exists (
        select 1
        from public.chat_live_moderation_restrictions mr
        where mr.room_id = p.room_id
          and mr.user_id = (select auth.uid())
          and (
            mr.restriction_type = 'ban'
            or mr.expires_at is null
            or mr.expires_at > now()
          )
      )
  )
  and exists (
    select 1
    from public.chat_live_poll_options o
    where o.id = chat_live_poll_votes.option_id
      and o.poll_id = chat_live_poll_votes.poll_id
  )
);

-- The SECURITY DEFINER RPC must enforce the same restriction independently of RLS.
create or replace function private.cast_live_poll_vote(p_poll_id uuid, p_option_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_room_id uuid;
  v_allow_multiple boolean;
  v_poll_status text;
  v_room_status text;
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select p.room_id, p.allow_multiple, p.status, r.status
    into v_room_id, v_allow_multiple, v_poll_status, v_room_status
  from public.chat_live_polls p
  join public.chat_live_rooms r on r.id = p.room_id
  where p.id = p_poll_id
  for update of p;

  if not found or v_poll_status <> 'open' or v_room_status <> 'live' then
    raise exception 'poll is not open for voting' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.chat_live_moderation_restrictions mr
    where mr.room_id = v_room_id
      and mr.user_id = v_user_id
      and (
        mr.restriction_type = 'ban'
        or mr.expires_at is null
        or mr.expires_at > now()
      )
  ) then
    raise exception 'viewer is restricted from participating' using errcode = '42501';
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

-- Audience INSERTs may create only pending questions; moderation fields remain host-controlled.
drop policy if exists live_questions_insert_self on public.chat_live_questions;
create policy live_questions_insert_self on public.chat_live_questions for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and answer is null
  and answered_by is null
  and answered_at is null
  and pinned = false
  and exists (
    select 1 from public.chat_live_rooms r
    where r.id = chat_live_questions.room_id and r.status = 'live'
  )
);

-- Studio hosts remain authenticated for reads and inserts. Recording lifecycle updates
-- are performed only by the server after ownedRoom() verifies the host identity.
grant insert on public.chat_live_recordings to authenticated;
revoke update on public.chat_live_recordings from authenticated;
drop policy if exists live_recordings_host_update on public.chat_live_recordings;
grant insert on public.chat_live_metric_events to authenticated;

commit;
