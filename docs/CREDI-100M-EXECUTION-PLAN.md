# CREDI 100M — Global Social Commerce Execution Plan

**Status:** planning baseline; implementation and capacity are not certified.  
**Canonical working repository:** `jhonbaza403/Credi-Marketplace-Afiliados-`  
**Secondary repository:** `Bazw30/Credi-Marketplace` is not the active integration target. Do not migrate or switch deployments until write access, repository parity, deployment ownership and release checks are independently verified.  
**Default branch at baseline:** `main`  
**Baseline commit:** `8260bb3492c54764b9d0d2ac82869309213a24ba`  
**Target:** build CREDI as an international social-commerce platform with an architecture designed to scale toward 100 million registered accounts. This target does not imply 100 million concurrent users.

## 1. Product identity and principles

CREDI is the primary product identity. The platform combines social connection, commerce, business workflows, payments, trust, live commerce and governed intelligence.

Core principles:

1. Build original CREDI code and UX. Do not copy proprietary code, protected assets, trade dress or confidential systems from other companies.
2. Keep domain ownership and authoritative transaction state inside CREDI.
3. Treat external providers as replaceable adapters, not product identity.
4. Prefer a modular Next.js application initially; extract services only when measured scale, isolation or operational needs justify it.
5. Never mark a capability complete from file presence alone. Require tests and operational evidence.
6. No production migration, destructive data operation, real payment, credential rotation or storage activation without a reviewed change plan and the required explicit authorization.
7. Keep Cloudflare R2 disabled unless separately authorized. Do not introduce Cloudflare Workers as the primary deployment platform.

## 2. Canonical architecture

- **Vercel:** Next.js application hosting and deployment.
- **Supabase:** PostgreSQL, Auth, RLS, RPC and approved storage services.
- **Stripe:** payment processing and seller/payment integrations, subject to country, account and compliance configuration.
- **LiveKit:** interactive real-time audio/video.
- **Cloudflare Stream:** managed video ingest, encoding and delivery.
- **CREDI INTELLIGENCE:** CREDI-owned orchestration, policy, analytics and automation layer.

The canonical source of truth for orders, wallet entries, affiliate attribution, commissions and settlement state remains CREDI's reviewed database model. External provider callbacks must be authenticated, idempotent and auditable.

## 3. Product domains to deliver

| Domain | Required journeys | Release evidence |
| --- | --- | --- |
| CREDI Social | registration, profile, follow/unfollow, feed, publish, reactions, comments, share, moderation | authenticated E2E, authorization tests, feed/load metrics |
| CREDI Market | seller onboarding, catalog, inventory, cart, checkout, order lifecycle, returns | E2E order lifecycle and inventory consistency |
| CREDI Affiliate | links, click/event capture, attribution, commission ledger, reversals, payout eligibility | attribution fixtures, idempotency, ledger reconciliation |
| CREDI Business / B2B | company onboarding, verification, RFQ, offers, purchase orders | role and company-isolation E2E |
| CREDI Chat | direct/group conversations, invitations, membership, messages, realtime delivery | member/non-member/anonymous authorization E2E |
| CREDI Live | host, guest, audience, moderation, interactive features, recording/replay | real provider session and playback certification |
| CREDI Pay / Wallet / ESCROW | checkout, webhooks, ledger, transfers, holds, release, refunds, settlement | test-mode provider flows, balanced ledger and concurrency tests |
| CREDI Trust | KYC/KYB, reputation, disputes, risk and moderation signals | provider sandbox, consent and access-control tests |
| CREDI Logistics | stock, shipping, delivery, returns and locker integrations | lifecycle and provider-adapter tests |
| CREDI Intelligence / AI | orchestration, recommendations, risk signals and automation | policy tests, audit logs, human override and failure isolation |
| CREDI Mobile | responsive experience and supported mobile clients | device/browser E2E and accessibility checks |
| Notifications | in-app/email/push events and preferences | delivery, deduplication and preference tests |

## 4. Immediate P0 release blockers

The following are baseline observations from the connected GitHub, Vercel and Supabase reviews. Re-check live state before acting because provider state can change.

1. **Repository/deployment alignment:** the canonical GitHub destination is `Bazw30/Credi-Marketplace`; `jhonbaza403/Credi-Marketplace-Afiliados-` is the historical source and must remain preserved until migration integrity, builds and release checks are verified. Vercel was previously observed connected to the historical source. Do not switch production or claim deployment alignment until the Vercel Git integration, production branch, Preview build, rollback path and environment variables are verified against the destination.
2. **Build failure:** a Vercel deployment for `feat/credi-livekit-multitransport` was observed failing with an ECMAScript parse error in `src/lib/livekit/r2.ts` (reported as “Expected unicode escape”). Reproduce against the exact deployed SHA before editing.
3. **Supabase backup gate:** complete and verify Production and Preview SQL backups, Storage object bytes/metadata, Auth/platform configuration, encryption, access controls and isolated restore. SQL dumps alone do not back up Storage object bytes.
4. **Migration governance:** reconcile local and remote migration histories per environment. Preserve applied version identities. Do not bulk-push, reset, repair or mark migrations applied as a shortcut.
5. **Wallet RPC authorization:** investigate the documented mismatch between the public invoker wrapper and private function EXECUTE privileges. Preserve auth, ownership, idempotency, rate-limit and balanced-ledger invariants.
6. **CrediChat groups:** connect the existing secure group RPCs to authenticated API/UI journeys and E2E without loosening RLS or direct membership writes.
7. **Security review:** inspect SECURITY DEFINER functions, grants, search_path, policies, dependency alerts and secrets handling function by function.

## 5. Execution phases

### Phase 0 — Establish a safe, reproducible baseline
- Confirm canonical GitHub repository, branch and Vercel Git connection.
- Reproduce the current build and CI results at exact SHAs.
- Generate and restore-test Production and Preview backups, including Storage.
- Produce a per-environment migration reconciliation report.
- Review P0 security findings and create isolated regression tests.
- Inventory all routes, roles, data domains, external providers and owners.

**Exit gate:** no unresolved P0 data-loss/security/build blocker; restore evidence exists; deployment source is unambiguous.

### Phase 1 — Close core user journeys
Implement and test Social, Market, Affiliate, B2B, Chat, Live, Pay/Wallet/ESCROW, Trust, Logistics, Notifications and Mobile end to end.

**Exit gate:** every critical journey passes authenticated, unauthorized, failure, retry and concurrency tests in isolated Preview.

### Phase 2 — Reliability and observability
- Structured logs, traces, metrics and correlation IDs.
- SLOs for availability, latency, errors and queue lag.
- Rate limits, abuse prevention and bot controls.
- Idempotent event processing, retry policies and dead-letter handling.
- Backup schedules, restore drills, incident runbooks and alerting.

**Exit gate:** SLO dashboards, tested incident procedures and measured recovery objectives.

### Phase 3 — Scale architecture
- CDN and cache strategy for public content.
- Feed fan-out-on-write/read hybrid and hot-account handling.
- Database connection pooling and query/index tuning.
- Read replicas only for stale-tolerant reads; transactional decisions remain on the authoritative primary.
- Partition high-volume event data only after workload evidence.
- Isolate media, realtime, asynchronous jobs and transactional workloads.
- Regional deployment/data strategy consistent with privacy and residency requirements.

**Exit gate:** repeatable load tests with published workload profiles, p95/p99 latency, error rates, saturation, queue lag and cost.

### Phase 4 — International launch readiness
- Country-by-country payments, tax, consumer protection and seller onboarding review.
- Privacy notices, lawful basis/consent, retention, deletion and data-subject workflows.
- Localization, currencies, languages, accessibility and support operations.
- Fraud, dispute, sanctions and prohibited-goods controls where applicable.

**Exit gate:** legal/compliance review for each launch market and operational support readiness.

## 6. Capacity model — do not conflate metrics

Report separately:
- registered accounts;
- monthly active users (MAU);
- daily active users (DAU);
- peak concurrent authenticated sessions;
- concurrent chat connections;
- concurrent LIVE viewers and interactive participants;
- requests per second by endpoint class;
- events per second and queue lag;
- media ingest, egress and playback concurrency.

100 million registered accounts is the long-term product target. It is not a claim of 100 million concurrent sessions. Capacity must be demonstrated progressively with reproducible tests and provider-approved limits.

Every load report must record test SHA, environment, region, workload mix, ramp profile, duration, data volume, p50/p95/p99, error rate, saturation, recovery and cost.

## 7. Quality and release gates

A module is **IMPLEMENTED** only when its code path exists and review is complete. It is **TESTED** only when its automated tests pass. It is **PREVIEW-VERIFIED** only when the exact SHA is deployed and the critical E2E journeys pass. It is **PRODUCTION-READY** only after security, operations, data recovery, compliance and release approvals. Capacity is **CERTIFIED** only for the exact workload profile actually tested.

No green status may be inferred from documentation, route counts, table counts or a successful build alone.

## 8. Change control

- Work on feature branches and submit pull requests.
- Keep production branch protected and do not bypass required checks.
- No automatic merge to `main`.
- No production database writes, real payment operations, destructive cleanup, domain changes, provider-plan changes or secret changes without explicit approval for that specific operation.
- Keep R2 disabled unless separately authorized.
- Record evidence, exact SHAs, test output and rollback steps in each PR.

## 9. Definition of success

CREDI is ready for an international launch only when its critical social and commercial journeys are secure, reliable, observable, legally reviewed and supportable in the target countries. The 100M objective remains a staged engineering target until measured evidence demonstrates each required capacity profile.
