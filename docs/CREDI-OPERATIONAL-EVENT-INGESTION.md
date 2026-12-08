# CREDI operational event ingestion — foundation

## Scope of this increment

This increment introduces a versioned event envelope, a signed server-to-server ingestion endpoint, an extension of the existing Supabase operation-event ledger, and a read-only admin overview RPC used by the Control Center. This intentionally reuses `public.operation_events`; it does not create a second global event table. It is the first operational foundation, not a claim that every domain is already emitting telemetry or that dashboards, anomaly detection, agent supervision, or automation are live.

## Event flow

1. A domain service or approved agent constructs an event using `src/lib/intelligence/operational-events.ts`.
2. The sender serializes the event (or a batch of up to 100 events) once.
3. It signs the exact UTF-8 body with HMAC-SHA256 using `CREDI_EVENTS_SIGNING_SECRET` and the message `<unix-seconds>.<raw-body>`.
4. It sends the body to `POST /api/intelligence/events` with `x-credi-timestamp` and `x-credi-signature` headers.
5. The receiver checks the 5-minute timestamp window, signature, 64 KiB request limit, schema, event identifiers and that the claimed environment matches the deployed runtime (`VERCEL_ENV`, with `NODE_ENV` fallback).
6. Supabase upserts into `public.operation_events` by the unique `event_id`; duplicate deliveries are ignored, and existing financial operation timelines continue to use `operation_id`.

Example signature generation (server-side only):

```ts
import { createHmac, randomUUID } from "node:crypto";

const body = JSON.stringify({
  eventId: randomUUID(),
  eventType: "order.payment_authorized",
  schemaVersion: "1.0.0",
  domain: "payments",
  occurredAt: new Date().toISOString(),
  environment: "preview",
  actorType: "service",
  service: "checkout-api",
  severity: "info",
  outcome: "success",
  dataClassification: "internal",
  attributes: { provider: "configured-adapter", currency: "EUR" },
});
const timestamp = Math.floor(Date.now() / 1000).toString();
const signature = createHmac("sha256", process.env.CREDI_EVENTS_SIGNING_SECRET!)
  .update(timestamp + "." + body)
  .digest("hex");

// POST body unchanged with x-credi-timestamp and x-credi-signature.
```

## Required environment configuration

- `CREDI_EVENTS_SIGNING_SECRET`: server-only secret, at least 32 UTF-8 bytes of cryptographically random material, shared only with trusted event producers. Configure separately in Vercel Preview and Production. Never use a `NEXT_PUBLIC_*` variable.
- Existing Supabase server URL and administrative key are read through the established `createAdminClient()` helper.

Do not commit the signing secret. Rotate it through the deployment secret manager. A future version should support per-producer credentials and key identifiers instead of one shared secret.

## Event identity and traceability

The envelope carries stable event identity, domain/type/schema, actor and tenant references, service/API route, operation and journey references, correlation/causation identifiers, release SHA, severity, outcome, duration, and agent identity/version. The fields support linking a single operation across APIs, services, agents, data dependencies and a user journey without copying entire user records into the control plane.

The current validator treats `actorRef`, `tenantRef`, `journeyRef`, `correlationId` and `causationId` as opaque pseudonymous tokens only: bounded alphanumeric identifiers with a small safe punctuation set; it rejects common email, phone, credential, IP and long numeric formats. `apiRoute` must be a relative route template such as `/api/orders/[id]/checkout`; query strings, fragments, absolute URLs and raw numeric/UUID path identifiers are rejected. These checks are defensive filters, not proof that an arbitrary token cannot identify a person. Producers must use non-reversible references and must never place names, emails, phone numbers, access tokens, query parameters or raw database/customer IDs in event references.

Agent telemetry uses `actorType: "agent"`, `agentId`, and `agentVersion`; CREDI Intelligence, CREDI Credit AI and CREDI Supply AI should publish lifecycle, tool, evaluation and outcome events through the same envelope. Tool arguments and prompts must not be copied into `attributes`; use approved references and minimized evaluation metadata.

## Security and operations

- The endpoint accepts signed server events only; it does not trust a domain name or actor reference as authentication.
- HMAC comparison is constant-time and timestamps outside the 5-minute window are rejected.
- Event IDs provide delivery idempotency. Producers should reuse the same event ID on retries.
- The existing `operation_events` table retains RLS and has no direct grants to `anon` or `authenticated`; the signed ingestion service uses the server-only service role. Existing operation timeline RPCs and the current operation history are preserved.
- Event attributes accept only flat scalar metadata (string/number/boolean/null). The validator rejects sensitive field names and common sensitive values such as email addresses, phone formats, bearer/JWT/provider keys, payment-card-like numeric strings and IPv4 addresses. This is a defensive filter, not a substitute for producer-side data minimization. Keep actor/tenant references pseudonymous; never send raw personal data.
- The event pipeline reuses existing CREDI records instead of cloning them: `operation_events` is the cross-domain operation timeline; `commerce_events` remains the commerce funnel signal source; `credi_intelligence_events` and `credi_intelligence_decisions` remain AI/module decision records; `agent_action_audit` remains the agent execution audit; and `webhook_events` remains the payment-provider webhook record. This endpoint enriches and correlates those stores rather than replacing them.
- The ledger is append-oriented by application convention. Retention, partitioning, per-domain quotas, replay protection with a nonce store, and per-producer signing keys are follow-up hardening tasks.
- The migration extends the existing `operation_events` table and must be reviewed, backed up and reconciled with the production/preview migration catalogs before application. This PR does not execute it.

## Admin live overview

The migration also defines `public.get_credi_intelligence_live_overview(window_minutes, limit)`. It validates the authenticated administrator inside a `SECURITY DEFINER` function, returns aggregated counts by severity/domain, latest minimized event projections and critical signals, and never returns raw event metadata, actor references or tenant references. The API route `/api/admin/intelligence/overview` calls the RPC using the user's session; it does not use a privileged client to bypass the function's authorization check. The admin panel polls every 30 seconds and shows an explicit pending state when the migration/RPC is not installed. This view reflects persisted rows in the shared operation timeline; it does not mean every CREDI domain is already emitting events.

## CI and release gate

This work is delivered as an isolated pull request directly against the current `main` line. CI, CodeQL, dependency review, secret detection and the security audit validate the pull-request commit; the Vercel Preview Gate remains an independent provider deployment check. The event foundation does not depend on the older inventory branch or its historical dependency tree.

## Next increments

1. Read-only admin query endpoints and live operational metrics.
2. Correlation/dependency graph enrichment from event relationships.
3. Alert rules, anomaly baselines and affected-dependency impact analysis.
4. Agent run registry, evaluations, budget/rate limits and human approval gates.
5. Automation proposals, dry-run, approval records, idempotent execution and result evidence.
6. Journey/release evidence timeline with source SHA and environment binding.
