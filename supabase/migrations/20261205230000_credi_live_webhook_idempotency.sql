-- Persist LiveKit webhook deduplication markers only after the handler's side effects succeed.
begin;

create or replace function public.record_livekit_webhook_event(
  p_room_id uuid,
  p_event_id text,
  p_event_type text,
  p_received_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_metadata jsonb;
  v_recent text[];
begin
  select coalesce(r.metadata, '{}'::jsonb)
    into v_metadata
  from public.chat_live_rooms r
  where r.id = p_room_id
  for update;

  if not found then
    raise exception 'live room not found' using errcode = 'P0002';
  end if;

  if p_event_id is not null then
    select coalesce(array_agg(id order by ord desc), array[]::text[])
      into v_recent
    from (
      select id, max(ord) as ord
      from (
        select value as id, ordinality as ord
        from jsonb_array_elements_text(
          case
            when jsonb_typeof(v_metadata -> 'livekit_recent_event_ids') = 'array'
              then v_metadata -> 'livekit_recent_event_ids'
            else '[]'::jsonb
          end
        ) with ordinality
        union all
        select p_event_id, 9223372036854775807::bigint
      ) event_ids
      group by id
      order by max(ord) desc
      limit 50
    ) recent_ids;

    v_metadata := jsonb_set(v_metadata, '{livekit_recent_event_ids}', to_jsonb(v_recent), true);
    v_metadata := jsonb_set(v_metadata, '{livekit_last_event_id}', to_jsonb(p_event_id), true);
  end if;

  v_metadata := jsonb_set(v_metadata, '{livekit_last_event}', to_jsonb(p_event_type), true);
  v_metadata := jsonb_set(v_metadata, '{livekit_last_event_at}', to_jsonb(p_received_at), true);

  update public.chat_live_rooms
  set metadata = v_metadata
  where id = p_room_id;
end;
$$;

revoke all on function public.record_livekit_webhook_event(uuid, text, text, timestamptz)
  from public, anon, authenticated;
grant execute on function public.record_livekit_webhook_event(uuid, text, text, timestamptz)
  to service_role;

commit;
