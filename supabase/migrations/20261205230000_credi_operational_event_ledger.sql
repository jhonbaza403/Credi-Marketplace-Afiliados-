-- CREDI operational event ledger.
-- This migration is a reviewed repository artifact; it is not applied to any Supabase project by this change.

create table if not exists public.credi_operational_events (
  event_id uuid primary key,
  event_type text not null,
  schema_version text not null default '1.0.0',
  domain text not null,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  environment text not null check (environment in ('development', 'preview', 'production')),
  actor_type text not null check (actor_type in ('user', 'service', 'agent', 'system')),
  actor_ref text,
  tenant_ref text,
  service text not null,
  api_route text,
  operation_ref text,
  journey_ref text,
  correlation_id text,
  causation_id text,
  release_sha text,
  agent_id text,
  agent_version text,
  severity text not null default 'info' check (severity in ('debug', 'info', 'warning', 'error', 'critical')),
  outcome text not null default 'unknown' check (outcome in ('success', 'failure', 'unknown')),
  data_classification text not null default 'internal' check (data_classification in ('public', 'internal', 'confidential', 'restricted')),
  duration_ms bigint check (duration_ms is null or duration_ms >= 0),
  attributes jsonb not null default '{}'::jsonb,
  constraint credi_operational_events_attributes_object check (jsonb_typeof(attributes) = 'object')
);

create index if not exists credi_operational_events_received_at_idx
  on public.credi_operational_events (received_at desc);
create index if not exists credi_operational_events_domain_received_idx
  on public.credi_operational_events (domain, received_at desc);
create index if not exists credi_operational_events_type_received_idx
  on public.credi_operational_events (event_type, received_at desc);
create index if not exists credi_operational_events_correlation_idx
  on public.credi_operational_events (correlation_id)
  where correlation_id is not null;
create index if not exists credi_operational_events_journey_idx
  on public.credi_operational_events (journey_ref, occurred_at desc)
  where journey_ref is not null;
create index if not exists credi_operational_events_release_idx
  on public.credi_operational_events (release_sha, received_at desc)
  where release_sha is not null;
create index if not exists credi_operational_events_severity_idx
  on public.credi_operational_events (severity, received_at desc)
  where severity in ('warning', 'error', 'critical');

alter table public.credi_operational_events enable row level security;

revoke all on table public.credi_operational_events from anon, authenticated;
grant select, insert on table public.credi_operational_events to service_role;

comment on table public.credi_operational_events is
  'Append-oriented operational event ledger for CREDI Intelligence. No direct client access; ingestion uses signed server requests.';
comment on column public.credi_operational_events.attributes is
  'Non-sensitive structured event attributes only. Never include credentials, payment-card data, secrets, or raw personal data.';
