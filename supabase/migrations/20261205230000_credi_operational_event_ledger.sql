-- Extend the existing CREDI operation timeline instead of creating a parallel event ledger.
-- This migration is reviewed repository source only; it has not been applied to Preview or Production.

alter table public.operation_events
  alter column operation_id drop not null,
  add column if not exists event_id uuid,
  add column if not exists domain text,
  add column if not exists schema_version text not null default '1.0.0',
  add column if not exists environment text
    check (environment is null or environment in ('development', 'preview', 'production')),
  add column if not exists actor_type text
    check (actor_type is null or actor_type in ('user', 'service', 'agent', 'system')),
  add column if not exists actor_ref text,
  add column if not exists tenant_ref text,
  add column if not exists service text,
  add column if not exists api_route text,
  add column if not exists journey_ref text,
  add column if not exists correlation_id text,
  add column if not exists causation_id text,
  add column if not exists release_sha text,
  add column if not exists agent_id text,
  add column if not exists agent_version text,
  add column if not exists outcome text
    check (outcome is null or outcome in ('success', 'failure', 'unknown')),
  add column if not exists data_classification text
    check (data_classification is null or data_classification in ('public', 'internal', 'confidential', 'restricted')),
  add column if not exists duration_ms bigint
    check (duration_ms is null or duration_ms >= 0),
  add column if not exists received_at timestamptz not null default now();

-- UUID event identity makes signed delivery retries idempotent while preserving
-- existing operation timeline rows (whose event_id remains NULL).
create unique index if not exists operation_events_event_id_uidx
  on public.operation_events (event_id);
create index if not exists operation_events_domain_time_idx
  on public.operation_events (domain, occurred_at desc)
  where domain is not null;
create index if not exists operation_events_correlation_idx
  on public.operation_events (correlation_id, occurred_at desc)
  where correlation_id is not null;
create index if not exists operation_events_journey_idx
  on public.operation_events (journey_ref, occurred_at desc)
  where journey_ref is not null;
create index if not exists operation_events_release_idx
  on public.operation_events (release_sha, occurred_at desc)
  where release_sha is not null;
create index if not exists operation_events_agent_idx
  on public.operation_events (agent_id, occurred_at desc)
  where agent_id is not null;

alter table public.operation_events enable row level security;
revoke all on table public.operation_events from anon, authenticated;
grant select, insert on table public.operation_events to service_role;

comment on column public.operation_events.event_id is
  'Stable producer event UUID; unique for idempotent signed ingestion. NULL for legacy operation events.';
comment on column public.operation_events.operation_id is
  'Optional operation grouping reference. Generic system events may be correlated by correlation_id without inventing an operation UUID.';
comment on column public.operation_events.metadata is
  'Minimized flat scalar attributes only for signed operational events; never credentials, payment-card data, secrets, or raw personal data.';


-- Read-only operational snapshot for the admin Control Center.
-- The function exposes aggregates and a minimized event projection only.
create or replace function public.get_credi_intelligence_live_overview(
  p_window_minutes integer default 60,
  p_limit integer default 30
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean := false;
  v_window integer := greatest(5, least(coalesce(p_window_minutes, 60), 43200));
  v_limit integer := greatest(1, least(coalesce(p_limit, 30), 100));
  v_summary jsonb;
  v_by_domain jsonb;
  v_latest jsonb;
  v_critical jsonb;
  v_from timestamptz;
  v_last_event_at timestamptz;
begin
  if v_uid is null then
    raise exception using errcode = '42501', message = 'No autorizado';
  end if;

  select coalesce(p.platform_owner, false) or p.role = 'admin'
    into v_is_admin
  from public.profiles p
  where p.id = v_uid;

  if not coalesce(v_is_admin, false) then
    raise exception using errcode = '42501', message = 'No autorizado';
  end if;

  v_from := now() - make_interval(mins => v_window);

  select
    jsonb_build_object(
      'totalEvents', count(*),
      'errors', count(*) filter (where oe.status = 'error' or oe.outcome = 'failure'),
      'warnings', count(*) filter (where oe.status = 'warning' or oe.severity = 'high'),
      'critical', count(*) filter (where oe.severity = 'critical'),
      'domains', count(distinct oe.domain),
      'services', count(distinct coalesce(oe.service, oe.source)),
      'agents', count(distinct oe.agent_id) filter (where oe.agent_id is not null),
      'averageDurationMs', round(avg(oe.duration_ms) filter (where oe.duration_ms is not null)),
      'lastEventAt', max(oe.received_at)
    ),
    max(oe.received_at)
  into v_summary, v_last_event_at
  from public.operation_events oe
  where oe.received_at >= v_from;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'domain', d.domain_name,
        'total', d.total,
        'errors', d.errors,
        'warnings', d.warnings,
        'critical', d.critical,
        'lastEventAt', d.last_event_at
      )
      order by d.total desc, d.domain_name asc
    ),
    '[]'::jsonb
  )
  into v_by_domain
  from (
    select
      coalesce(oe.domain, 'unclassified') as domain_name,
      count(*) as total,
      count(*) filter (where oe.status = 'error' or oe.outcome = 'failure') as errors,
      count(*) filter (where oe.status = 'warning' or oe.severity = 'high') as warnings,
      count(*) filter (where oe.severity = 'critical') as critical,
      max(oe.received_at) as last_event_at
    from public.operation_events oe
    where oe.received_at >= v_from
    group by coalesce(oe.domain, 'unclassified')
    order by count(*) desc, coalesce(oe.domain, 'unclassified') asc
    limit 25
  ) d;

  select coalesce(
    jsonb_agg(e.payload order by e.received_at desc),
    '[]'::jsonb
  )
  into v_latest
  from (
    select
      oe.received_at,
      jsonb_build_object(
        'id', oe.id,
        'eventId', oe.event_id,
        'operationId', oe.operation_id,
        'domain', oe.domain,
        'eventType', oe.event_type,
        'source', oe.source,
        'service', oe.service,
        'apiRoute', oe.api_route,
        'status', oe.status,
        'severity', oe.severity,
        'outcome', oe.outcome,
        'journeyRef', oe.journey_ref,
        'correlationId', oe.correlation_id,
        'releaseSha', oe.release_sha,
        'agentId', oe.agent_id,
        'agentVersion', oe.agent_version,
        'durationMs', oe.duration_ms,
        'occurredAt', oe.occurred_at,
        'receivedAt', oe.received_at
      ) as payload
    from public.operation_events oe
    where oe.received_at >= v_from
    order by oe.received_at desc
    limit v_limit
  ) e;

  select coalesce(
    jsonb_agg(e.payload order by e.received_at desc),
    '[]'::jsonb
  )
  into v_critical
  from (
    select
      oe.received_at,
      jsonb_build_object(
        'id', oe.id,
        'domain', coalesce(oe.domain, 'unclassified'),
        'eventType', oe.event_type,
        'source', oe.source,
        'service', oe.service,
        'severity', oe.severity,
        'status', oe.status,
        'errorCode', oe.error_code,
        'occurredAt', oe.occurred_at
      ) as payload
    from public.operation_events oe
    where oe.received_at >= v_from
      and (oe.severity = 'critical' or oe.status = 'error' or oe.outcome = 'failure')
    order by oe.received_at desc
    limit 10
  ) e;

  return jsonb_build_object(
    'windowMinutes', v_window,
    'generatedAt', now(),
    'lastEventAt', v_last_event_at,
    'summary', coalesce(v_summary, '{}'::jsonb),
    'domains', v_by_domain,
    'latestEvents', v_latest,
    'criticalSignals', v_critical
  );
end;
$$;

revoke all on function public.get_credi_intelligence_live_overview(integer, integer) from public, anon;
grant execute on function public.get_credi_intelligence_live_overview(integer, integer) to authenticated;
