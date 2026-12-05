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
