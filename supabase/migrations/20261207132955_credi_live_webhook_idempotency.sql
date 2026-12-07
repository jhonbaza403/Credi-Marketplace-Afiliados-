-- Durable LiveKit webhook claim ledger.
-- This replaces a bounded metadata ring with a unique event ledger and expiring
-- processing leases so duplicate deliveries cannot run concurrently.
begin;

create table if not exists private.livekit_webhook_events (
  event_id text primary key check (char_length(event_id) between 1 and 255),
  room_id uuid not null references public.chat_live_rooms(id) on delete cascade,
  event_type text not null,
  status text not null check (status in ('processing', 'completed')),
  attempt_count integer not null default 1 check (attempt_count > 0),
  claim_token uuid not null,
  lease_expires_at timestamptz not null,
  received_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists livekit_webhook_events_room_created_idx
  on private.livekit_webhook_events(room_id, created_at desc);

revoke all on table private.livekit_webhook_events from public, anon, authenticated;
grant select, insert, update on table private.livekit_webhook_events to service_role;

create or replace function public.claim_livekit_webhook_event(
  p_room_id uuid,
  p_event_id text,
  p_event_type text,
  p_received_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claim_token uuid := gen_random_uuid();
  v_claimed_token uuid;
  v_status text;
  v_lease_expires_at timestamptz;
begin
  if p_room_id is null
    or p_event_id is null
    or char_length(p_event_id) < 1
    or char_length(p_event_id) > 255
    or p_event_type is null
    or char_length(p_event_type) > 120
  then
    raise exception 'invalid_livekit_webhook_claim' using errcode = '22023';
  end if;

  insert into private.livekit_webhook_events (
    event_id, room_id, event_type, status, attempt_count,
    claim_token, lease_expires_at, received_at
  )
  values (
    p_event_id, p_room_id, p_event_type, 'processing', 1,
    v_claim_token, now() + interval '2 minutes', coalesce(p_received_at, now())
  )
  on conflict (event_id) do update
    set room_id = excluded.room_id,
        event_type = excluded.event_type,
        status = 'processing',
        attempt_count = private.livekit_webhook_events.attempt_count + 1,
        claim_token = excluded.claim_token,
        lease_expires_at = now() + interval '2 minutes',
        received_at = least(private.livekit_webhook_events.received_at, excluded.received_at),
        updated_at = now()
    where private.livekit_webhook_events.status <> 'completed'
      and private.livekit_webhook_events.lease_expires_at <= now()
  returning claim_token into v_claimed_token;

  if v_claimed_token is not null then
    return jsonb_build_object(
      'status', 'claimed',
      'claim_token', v_claimed_token
    );
  end if;

  select e.status, e.lease_expires_at
    into v_status, v_lease_expires_at
  from private.livekit_webhook_events e
  where e.event_id = p_event_id;

  if not found then
    raise exception 'livekit_webhook_claim_unavailable' using errcode = '40001';
  end if;

  if v_status = 'completed' then
    return jsonb_build_object('status', 'completed');
  end if;

  return jsonb_build_object(
    'status', 'in_progress',
    'lease_expires_at', v_lease_expires_at
  );
end;
$$;

create or replace function public.release_livekit_webhook_event(
  p_event_id text,
  p_claim_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_event_id is null or p_claim_token is null then
    raise exception 'invalid_livekit_webhook_release' using errcode = '22023';
  end if;

  update private.livekit_webhook_events
     set lease_expires_at = now(),
         updated_at = now()
   where event_id = p_event_id
     and claim_token = p_claim_token
     and status = 'processing';

  return found;
end;
$$;

create or replace function public.complete_livekit_webhook_event(
  p_event_id text,
  p_claim_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_event_id is null or p_claim_token is null then
    raise exception 'invalid_livekit_webhook_completion' using errcode = '22023';
  end if;

  update private.livekit_webhook_events
     set status = 'completed',
         completed_at = now(),
         updated_at = now(),
         lease_expires_at = now()
   where event_id = p_event_id
     and claim_token = p_claim_token
     and status = 'processing';

  if not found then
    raise exception 'livekit_webhook_claim_lost' using errcode = '40001';
  end if;

  return true;
end;
$$;

revoke all on function public.claim_livekit_webhook_event(uuid, text, text, timestamptz)
  from public, anon, authenticated;
revoke all on function public.release_livekit_webhook_event(text, uuid)
  from public, anon, authenticated;
revoke all on function public.complete_livekit_webhook_event(text, uuid)
  from public, anon, authenticated;
grant execute on function public.claim_livekit_webhook_event(uuid, text, text, timestamptz)
  to service_role;
grant execute on function public.release_livekit_webhook_event(text, uuid)
  to service_role;
grant execute on function public.complete_livekit_webhook_event(text, uuid)
  to service_role;

-- A webhook retry can happen after the room update but before metric persistence.
-- Keep viewer snapshots idempotent by provider event ID as well.
alter table public.chat_live_metric_snapshots
  add column if not exists event_id text;

create unique index if not exists chat_live_metric_snapshots_event_id_uidx
  on public.chat_live_metric_snapshots(event_id);

commit;
