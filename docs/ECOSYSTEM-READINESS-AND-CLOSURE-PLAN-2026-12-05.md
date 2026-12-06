# CREDI — ecosystem readiness and closure plan (2026-12-05)

## Executive state

This document consolidates the work required to bring the CREDI ecosystem to a verified, releasable state. Source recovery, catalog inspection, runtime testing, restoration proof, deployment verification and production release are separate evidence classes.

**Current operating boundary**

- Production Supabase fusnmvmveqdzmzohhlzm: read-only. No schema, history, data, Auth, Storage, Realtime, function or provider changes.
- Staging Supabase yjxybhpubxhblfyfzlmk: no writes until a full recovery test is complete and the user explicitly authorizes a Staging rollout.
- The existing two Supabase projects are retained. No replacement project was created.
- The 14 Staging-only tables and product-spatial bucket remain preserved.
- E2E fixture provisioning is blocked.
- R2 remains disabled.
- No real payment, wallet transfer, settlement, LIVE provider session or replay certification was performed.

## 1. Verified environment inventory

| Layer | Canonical configuration | Current evidence |
|---|---|---|
| Web application | Vercel / credi-marketplace-afiliados | Project and canonical URL are documented; this report does not certify every route |
| Production database | fusnmvmveqdzmzohhlzm | ACTIVE_HEALTHY, PostgreSQL 17.11 |
| Staging database | yjxybhpubxhblfyfzlmk | ACTIVE_HEALTHY, PostgreSQL 17.11 |
| Supabase organization | bazwjhon-2554's projects | Current plan reports Free / tier_free |
| Payments | Stripe | Test-mode and webhook certification still require explicit end-to-end evidence |
| LIVE transport | LiveKit + Cloudflare Stream delivery | Provider project configuration is known; real publish/playback/replay certification not established |
| Object storage | Supabase Storage; R2 remains off | Bucket catalogs inspected; complete Storage object backup not verified |

### Backup implication of the current Supabase plan

The organization currently reports the Free plan. Supabase states daily automatic database backups are available on Pro, Team and Enterprise; Free projects have no automatic daily backup and should export manually with the CLI. **Do not assume that either existing project has an automatic daily backup available.** Confirm the Dashboard inventory and create manual encrypted exports. [Source: Supabase Database Backups](https://supabase.com/docs/guides/platform/backups) · [Free plan backup FAQ](https://supabase.com/kb/faqs/platform/free-plan-backups).

The current Supabase CLI v4 uses `--remote=<project-ref|URL>`; `--db-url`, `--linked`, `--project-ref` and `--local` are deprecated in v3 and removed in v4. The documented `db dump` defaults exclude Supabase-managed schemas such as `auth` and `storage`; the runbook therefore requires a `--dry-run` with `--schema=auth,storage` and manual inspection before considering those schemas covered. Never count them as backed up until the generated dump proves the expected tables are included and the local restore verifies them. [Source: current CLI db dump reference](https://supabase.com/docs/reference/cli/supabase-db-dump).

A PostgreSQL dump does not include Storage API object bodies even where Storage metadata rows are present. Edge Functions, Auth provider settings, secrets, Realtime settings, bucket settings and other platform configuration require separate capture and validation. Keep objects, identity records and backups encrypted outside the repository. [Source: Supabase backup scope](https://supabase.com/docs/guides/platform/backups).

## 2. Historical migration source recovery

**Completed — source provenance.**

All 14 remote migration history rows without a same-version file in the current branch now map to **8 unique recovered SQL sources**:

- Six Production/Staging version pairs (12 remote history rows) have byte-identical SQL. Each pair has the exact same Git blob SHA and fetched content.
- Two additional sources are Staging-only: the compliance/marketplace Storage bucket migration and the CREDI Spatial Assets migration.
- The eight source files are archived under docs/recovered-sql-history/, outside supabase/migrations/. They cannot be treated by Supabase CLI as newly pending migrations.
- The mapping, original branches, Git blob SHAs, file sizes and record relationships are in [the recovery manifest](recovered-sql-history/README.md).

This proves source recovery and identity of the six version pairs. It does **not** prove the order in which the remote statements executed, that every statement succeeded, or that effects remain unchanged in the current catalog. The remaining effect verification belongs on local restored copies.

## 3. Database drift still requiring reconciliation

### Migration ledger

- Production history: 231 rows.
- Staging history: 252 rows.
- Common version IDs: 219.
- Production-only version IDs: 12.
- Staging-only version IDs: 33.

Do not force these counts into parity using bulk migration repair. History repair changes metadata, not schema. Every history entry needs a per-version effect classification after source and catalog evidence.

### Current structural catalog

| Catalog | Production | Staging |
|---|---:|---:|
| Public base tables | 165 | 179 |
| Public RLS policies | 313 | 347 |
| Public non-internal triggers | 79 | 80 |
| Storage buckets | 5 | 6 |

All 165 Production public tables were present in Staging. Staging retains 14 additional public tables: 13 LIVE Studio tables and product_spatial_assets. Preserve them; do not delete objects to produce artificial equality.

### Priority technical findings

| Priority | Domain | Observed condition | Required proof |
|---|---|---|---|
| P1 | CrediChat RLS | Several Staging policies resolve credichat_is_member to public helper without authenticated EXECUTE, while Production uses private helper | Restored authenticated/unauthenticated allow-deny matrix |
| P1 | Call participants | Production participant policy passes call ID to helper whose first parameter is a conversation ID | Isolated call/conversation membership tests |
| P1 | Affiliate attribution | Self-referral trigger is SECURITY DEFINER in Production and invoker-security in Staging | Test buyer, affiliate owner and unrelated identity under RLS |
| P1 | Wallet journal | Journal validation trigger bodies differ in DELETE handling | Disposable balanced/unbalanced journal tests for INSERT/UPDATE/DELETE |
| P1/P2 | LIVE product pinning | Staging checks product active/stock/vendor/store active; Production policies are less restrictive | Product decision plus owner/stock/store status matrix |
| P2 | Affiliate/B2B access | Production has admin-read policy branches absent in Staging on some operational records | Explicit admin data-access decision |
| P2 | Realtime | Production has an extra internal Realtime publication membership | Verify managed Supabase runtime requirements |
| P2 | Spatial assets | Staging-only public 50 MiB bucket and owner policies | Preserve, inspect object inventory and decide privacy contract |

There are also differences in 8 sets of indexes, 18 policy sets and 10 trigger sets (groups overlap), and 48 differences among 100 public function signatures by presence or body hash. Some hash differences are formatting-only; they are not automatically defects.

See:
- [Read-only catalog diff addendum](SUPABASE-READONLY-CATALOG-DIFF-ADDENDUM-2026-12-05.md)
- [Migration correspondence map](MIGRATION-CORRESPONDENCE-MAP-2026-12-05.md)
- [Safe migration and recovery runbook](SAFE-MIGRATION-RECOVERY-RUNBOOK-2026-12-05.md)

## 4. Security and operational observations

Supabase Advisor checks completed for the two projects; findings below are warnings to review, not confirmed exploits.

### Production
- Leaked-password protection is disabled.
- Six SECURITY DEFINER RPCs are callable by authenticated users, including KYC identity submission, wallet refund and Chat group operations.
- Four social tables have multiple permissive SELECT policies.

### Staging
- Nineteen SECURITY DEFINER functions are callable by authenticated users; this set includes negotiation/B2B award, wallet transfer/refund, Chat and operation timeline functions.
- Two duplicate-index groups were reported (idempotency_keys, order_status_history).
- Four social tables have multiple permissive SELECT policies.

### Edge Function divergence

The exact deployed Edge Function source bundles have now been preserved as evidence outside the active deployment path: [recovered Edge Function source archive](recovered-edge-functions/README.md). The archive does not constitute a deployment or canonical code approval.

| Function | Production | Staging | Source state |
|---|---|---|---|
| media-upload | Active v10, SHA be809987… | Active v5, SHA cf5506d6… | Repository source SHA ea6c12bb… is not identical to either deployed function |
| kyc-upload | Active v3, SHA 30075c47… | Active v2, same SHA 30075c47… | Function deployed but not present in the current repository's supabase/functions tree |
| health | Active v2, verify_jwt=false | Not listed | Repository has a health function source |

The active repository branch now contains a candidate canonical media-upload implementation and policy module. It whitelists three contexts, reads private-chat usage through paginated Storage API listing, validates the pre-provisioned bucket configuration, does not call `createBucket` or `updateBucket` in the user upload path, and fails closed if a bucket is absent or misconfigured. The test file `tests/unit/media-upload-policy.test.ts` covers context allowlists, MIME rules, size rules, exact bucket configuration, filename sanitization and CORS origins. These tests are in source control but have **not** been executed in this session. The active source is not deployed to Production or Staging. The client modules now map bucket-policy failures and CrediChat audio MIME validation matches the current private bucket configuration. The candidate still has a quota gap: the preflight `fileSize` value is client-declared. Per-file size is bounded and Storage enforces the bucket limit, but total Chat plan quota can be under-reported unless a post-upload server check reconciles the actual stored object metadata and enforces the result. Add an idempotent upload-completion/verification flow before certifying plan quota. Staging v5 remains deployed unchanged and continues to update existing bucket MIME settings using request context; Production v10 remains unchanged. The CI workflow now installs Deno 2.x and runs `deno check` on both upload functions, but this check has not yet been observed in a successful workflow run. Do not deploy the source candidate until CI and restored-copy integration tests pass.

The Staging and Production `kyc-upload` deployment hashes match byte-for-byte. The Production v3 source and `deno.json` have now been copied into the active `supabase/functions/kyc-upload/` tree and local config explicitly sets `verify_jwt = true`. This is a source-control recovery only: the function was not deployed. Automated KYC upload policy tests and full authenticated integration tests remain outstanding.

## 5. Application, routes and automated tests

### Route inventory

ROUTE_REGISTRY.md is now a source-generated static snapshot at commit `9f29f2836852b06e85205d03698575b366a7ccc8`: **106 App Router pages, 1 layout and 95 route handlers**. Sixteen critical API paths have static method names recorded; the remaining handler methods are marked for code review. Every row is `DISCOVERED`, not certified. Auth/authorization, roles, owner/tenant scope, PII classification, side effects and test evidence still require manual review and runtime testing. The repository has an `npm run audit:routes` script and includes it in `npm run check`; that audit has not been run in this ChatGPT environment.

### Test coverage evidence

- Unit tests exist for account access, database test runtime, LiveKit transport UI, LiveKit webhook, security hardening, social publishing, R2 presigning, and the new media-upload context/MIME/bucket-policy module. The new media-upload test suite has not yet been executed.
- The current Supabase integration test is a placeholder checking NODE_ENV; it does not prove a real database integration.
- E2E specs exist for production read-only smoke, Staging environment preflight, chat media, security, LIVE API, operation observability and public journeys. Their presence does not mean they have passed.
- The Staging E2E provisioner defaults to dry-run and uses explicitly marked synthetic identities and a zero-value order, but it writes multiple Auth/profile/chat/commerce/operation/LIVE metadata records when explicitly run with --apply. It must remain blocked until restoration proof and explicit approval.
- The Production E2E spec is read-only and tests health/public GET routes only; it is not a Production write-test and must stay read-only.

### Toolchain and documentation consistency

The current package manifest specifies Next.js 16.5.0, React 19.2.8, TypeScript 6.0.3, Node 24 and npm 11. A new `test:integration` script requires `SUPABASE_TEST_URL` and `SUPABASE_TEST_ANON_KEY` and targets only loopback `localhost:54321`; regular unit CI skips the suite without those variables. Align README documentation with the actual lockfile/runtime after CI verification; do not downgrade dependencies to match stale prose.

## 6. LIVE, payments and media release gates

### CREDI-LIVE

- The Staging database has the 13 LIVE Studio module tables and the extra vote-mode trigger. Preserve them.
- Migration 20261205210000_credi_live_studio_write_path_hardening.sql is not recorded as applied in either environment; the Staging live write path did not yet include all of its moderation restriction checks during prior catalog inspection.
- 20261205230000_credi_live_webhook_idempotency.sql is not recorded as applied in either environment.
- LiveKit project configuration exists, but no current real provider publish, audience playback, multi-guest, reconnect, webhook replay or recorded replay certification has been demonstrated here.
- Cloudflare Stream delivery and provider secrets need separate verification. R2 must remain off.

### Commerce, affiliate and finance

- 20261201120000, 20261201130000 and 20261205220000 affiliate referral/commission guard migrations are not recorded in either environment.
- Production-only settlement RPCs are financially sensitive and need separate review.
- Stripe checkout handlers, webhook signatures, idempotency, refund flow, settlement and tax calculations need sandbox end-to-end verification with zero-value or test-mode instruments. No real charge or financial entry should be used as a readiness shortcut.

## 7. Required execution gates

| Gate | Exit evidence | Current status |
|---|---|---|
| G0 — Historical sources | 14 remote rows mapped to 8 archived SQL sources; six paired sources hash-identical | **Complete** |
| G1 — Backups | Encrypted role/schema/data exports; dry-run-verified Auth/Storage schema coverage; Storage object bodies; platform config; Edge Functions; SHA-256 manifest | **Blocked: not executed** |
| G2 — Restore | Independent local restore of Production and Staging; integrity counts and application-level smoke | **Blocked: not executed** |
| G3 — Catalog verification | RLS, functions, grants, defaults, triggers, constraints, indexes, Storage, Realtime diff against restored copies | **Partially inspected remotely; local restore pending** |
| G4 — Canonical design | Per-version migration disposition; source-of-truth decisions for Chat, affiliate, wallet, LIVE and spatial controls | **Pending** |
| G5 — Staging correction | Approved, incremental, reversible Staging-only migrations/functions; post-change re-audit | **Blocked** |
| G6 — Isolated E2E | Two .test identities, direct conversation, synthetic operation trace, zero-value order, metadata-only LIVE fixture; real authenticated journey tests | **Blocked** |
| G7 — Preview release | Exact commit successfully built/deployed, Preview Gate and critical E2E pass | **Blocked by Vercel build-rate-limit / Preview Gate** |
| G8 — Production release | Separate reviewed release plan, backups, explicit authorization, canary and rollback | **Not authorized** |

## 8. Current repository/CI snapshot

- PR #124 is open and unmerged. Its head moves as recovery/runbook evidence is committed; verify the current head and checks before treating any result as final.
- Earlier checks showed Marketplace Security, Dependency Security, CodeQL and Secret Detection passing; Marketplace CI was in progress; Preview Gate was pending or failed depending on commit.
- The Vercel status context reported `build-rate-limit`; a Vercel Deployments context separately reported success. Do not equate that deployment status with a passed Preview Gate.
- No merge, production rollout or Supabase migration was performed by this report.

## 9. Ordered closure plan

1. Complete local encrypted PostgreSQL dumps from both existing projects using the current CLI's explicit `--remote=<project-ref>` form; capture roles, business schema and data. Run `db dump --dry-run --schema=auth,storage` and verify whether the actual generated dump includes those managed schemas before counting Auth/Storage metadata as backed up. Produce SHA-256 checksums.
2. Export a separate Storage object inventory and object bodies, plus platform config and Edge Function sources. The deployed Edge Function sources have been archived in `docs/recovered-edge-functions/`; capture any remaining versions/config separately. Store secrets separately in a secret manager; report names, not values.
3. Restore both DB backups into separate local Docker/Supabase targets and run structural plus row-count integrity checks. Never restore one environment over the other.
4. Compare the archived historical SQL effects and all 12/33 cross-environment migration differences against those restored catalogs. Produce per-version dispositions: already present, partially present, absent, superseded or unsafe/needs review.
5. Produce a canonical permission and behavior matrix for Chat, affiliate self-referral, KYC, Storage, wallet ledger/refund, Checkout, LIVE moderation and webhook idempotency.
6. Build one canonical `media-upload` implementation from paginated Production quota listing plus explicit Staging spatial support. It must not update existing bucket configuration during uploads and must use fixed MIME policy per context; add post-upload actual-size verification to close the client-declared quota gap. The KYC source is now restored under `supabase/functions/kyc-upload/`; add unit/integration tests before deployment.
7. Generate and complete ROUTE_REGISTRY.md; turn the placeholder database integration test into a true isolated Supabase/Postgres integration suite.
8. Only after gates G1–G4 and explicit approval, apply reviewed incremental corrections to Staging, then re-audit it. The new `media-upload` source must pass Deno type-check, unit tests and isolated upload/Storage policy tests before any Staging deployment.
9. Provision the synthetic Staging E2E fixtures only after Staging correction and restore proof; run complete commerce, affiliate, B2B, Chat, LIVE, payments test-mode, Storage and social journeys.
10. Clear Vercel Preview rate limiting, pass Preview Gate and all CI/security checks, then prepare a separate Production change plan. No Production write is implied by any earlier gate.

## Final invariants

**Production remains read-only. Staging remains unchanged until restore proof and explicit authorization. All 14 Staging-only tables and the spatial bucket are preserved. R2 remains disabled. No E2E fixtures, migrations, history repairs, DDL, DML, Auth provisioning, real payments, wallet/settlement actions, LIVE provider operations or production deployment were performed as part of this audit.**
