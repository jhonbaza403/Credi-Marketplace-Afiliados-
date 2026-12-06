# CREDI — Staging E2E Runbook

## Purpose and execution tiers

The pull-request CI runs the fast E2E tier. The infrastructure-dependent cases marked `@staging` run only against the isolated Staging deployment and Supabase project via `.github/workflows/staging-e2e.yml`.

The workflow can be started manually or runs nightly at 03:35 UTC **after this workflow file is present on the repository's default branch**. Because PR #124 is intentionally not merged, the new manual/scheduled workflow cannot be dispatched from this PR branch yet. Do not merge solely to unlock Staging; first satisfy the PR's required CI, LIVE security and Preview checks. The workflow binds to the protected GitHub Actions Environment named `staging`.

## Required GitHub Environment configuration

Create the GitHub Actions Environment named `staging`. Require approval for manual execution if the repository's deployment policy requires it. Configure these environment secrets:

- `E2E_STAGING_BASE_URL`: HTTPS URL for the Staging deployment, never production.
- `E2E_STAGING_SUPABASE_URL`: HTTPS URL of the isolated Staging Supabase project.
- `E2E_STAGING_SUPABASE_PROJECT_REF`: project ref for that same Staging Supabase project.
- `E2E_STAGING_SUPABASE_PUBLISHABLE_KEY`: Staging project's publishable/anon key.
- `E2E_STAGING_SUPABASE_SERVICE_ROLE_KEY`: Staging-only service-role key. It is injected only into the preflight and fixture-provisioning steps, not exposed to browser tests.
- `E2E_STAGING_DATABASE_URL`: dedicated Staging Postgres connection string. It is injected only into the read-only migration-history check and must identify the same project ref. Never use a Production connection string.
- `E2E_STAGING_USER_PASSWORD`: password (at least 20 characters) for the dedicated first test account.
- `E2E_STAGING_PEER_PASSWORD`: password (at least 20 characters) for the second test account.

The fixture provisioner uses the reserved identities `credi-e2e-user@credi-marketplace.test` and `credi-e2e-peer@credi-marketplace.test`. These identities are created only in the explicitly selected Staging Auth project. The provisioner rejects the known production Supabase ref `fusnmvmveqdzmzohhlzm`, checks that the Supabase URL matches the supplied project ref and refuses any `.test`-domain mismatch.

Optionally configure the GitHub Environment variable `CREDI_PRODUCTION_URL` with any additional production origin. The workflow always blocks the known production origin `https://credi-marketplace-afiliados.vercel.app`, even when the optional variable is set.

## Vercel Preview origin isolation

Because the application enforces one canonical host, a Preview deployment needs an explicit branch-scoped Staging origin before it can serve the Staging workflow. In the Vercel project `credi-marketplace-afiliados`:

1. Enable **Automatically expose System Environment Variables** so runtime code can compare `VERCEL_ENV` and `VERCEL_GIT_COMMIT_REF`.
2. Add `CREDI_STAGING_APP_URL` in the **Preview** environment, scoped only to the exact Git branch `feat/credi-livekit-multitransport-mainline-20261205`. Use the HTTPS origin assigned to the isolated Staging Preview deployment.
3. Add `CREDI_STAGING_GIT_BRANCH` in that same branch-specific Preview scope, with the exact branch value `feat/credi-livekit-multitransport-mainline-20261205`.
4. Configure `NEXT_PUBLIC_SUPABASE_URL` as `https://<E2E_STAGING_SUPABASE_PROJECT_REF>.supabase.co` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` with that exact isolated Staging project's publishable key, scoped only to this Preview branch. This is the Supabase project the application itself must use; do not inherit Production Supabase values.
5. Configure `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` as server-only **Preview** environment variables scoped to this same exact branch. The WebRTC call manager obtains ICE/TURN credentials from `/api/chat/turn`; without valid Twilio credentials the two-account audio/video test cannot establish calls. Do not prefix these credentials with `NEXT_PUBLIC_`, do not put them in the GitHub Actions environment, and do not reuse Production credentials.
6. Set GitHub Environment secret `E2E_STAGING_BASE_URL` to the exact same HTTPS origin as `CREDI_STAGING_APP_URL`.

The application resolves the alternate origin only when `VERCEL_ENV=preview` and `VERCEL_GIT_COMMIT_REF` exactly equals `CREDI_STAGING_GIT_BRANCH`. Other Preview branches and Production continue to use the canonical public domain. Create a new Preview deployment after changing Vercel environment variables; existing deployments do not inherit later environment-variable changes.

Vercel documents branch-specific Preview variables and system variables in its official guides: [Environment variables](https://vercel.com/docs/environment-variables) and [System environment variables](https://vercel.com/docs/environment-variables/system-environment-variables).

Never reuse production users, sessions, conversation IDs, LIVE rooms or financial operation IDs. Do not copy production Auth users or service-role credentials into Staging.

## Current migration readiness

The currently inspected Preview project `credi-preview-isolated` is active, but its applied migration history diverges from PR #124. The exact version lists and controlled reconciliation requirements are recorded in [STAGING-MIGRATION-RECONCILIATION-2026-12-05.md](./STAGING-MIGRATION-RECONCILIATION-2026-12-05.md). Do not run fixture provisioning until that drift has been reviewed and the read-only version parity gate passes.

## Production destination — read-only E2E

The verified Production Supabase project is `fusnmvmveqdzmzohhlzm` at `https://fusnmvmveqdzmzohhlzm.supabase.co`. The canonical app origin is `https://credi-marketplace-afiliados.vercel.app`. Both values are recorded in `config/credi-deployment-targets.json`; the Production health endpoint reports the public project ref actually used by the runtime.

The separate `.github/workflows/production-e2e.yml` is a manual, read-only smoke. It verifies the canonical app origin, Production runtime mode, operational database, and exact Supabase project ref, plus public routes. It does not create test accounts, a conversation, a financial operation, a LIVE room, a message, or any payment. It deliberately does not require the former `E2E_BASE_URL`, `E2E_OPERATION_ID`, `E2E_LIVE_ROOM_ID` or `E2E_STORAGE_STATE_JSON` secrets: storing an administrator session in GitHub and seeding financial/LIVE fixtures into Production are not safe substitutes for isolated Staging E2E.

The GitHub Environment `production` is created automatically the first time its workflow runs. Configure required reviewers and branch restrictions before dispatching it from the default branch. The workflow itself makes no writes.

## Fixture provisioning

Before fixture provisioning, `scripts/check-staging-migration-parity.mjs` runs the pinned Supabase CLI 3.5.0 `migration list` against `E2E_STAGING_DATABASE_URL`. It compares local and remote migration version sets and fails closed on any mismatch. This is a read-only history query; it never runs `migration repair`, `db push`, `migration up`, or applies SQL. Supabase documents that migration history comparison uses the version timestamps; matching history does not, by itself, prove byte-for-byte SQL or schema equivalence.

`scripts/provision-staging-e2e.mjs` supports a read-only `--dry-run` (the default) and a write-enabled `--apply`. The workflow invokes `--apply` only after the Staging project/origin preflight passes.

The script is idempotent and uses stable fixture identifiers. It:

1. Creates or reuses two dedicated `.test` Auth users and provisions their Staging profiles with the administrative role needed by the protected chat and operation-inspection APIs. Neither account receives `platform_owner` privileges.
2. Creates or reuses their direct conversation and ensures both conversation-membership rows exist.
3. Creates or updates a zero-value order and synthetic operation timeline events.
4. Creates or updates a clearly labelled, metadata-only LIVE room.

The two users are assigned the `admin` role only inside the isolated Staging Supabase project because the existing API account-access contract and operation timeline RPC require administrative access for these test flows. This is not a pattern to copy into production. Both identities must remain reserved for automated Staging tests and must not be used by real users.

## What the tests actually prove

The Staging workflow first runs an isolated-target preflight, then executes the nine tagged domain journeys. The preflight logs in with the dedicated `.test` user, confirms the browser remains on the exact Staging origin, and checks that the Supabase SSR session cookie is named for `E2E_STAGING_SUPABASE_PROJECT_REF` (`sb-<project_ref>-auth-token`). It reads cookie names only, never token values. If the Preview deployment uses Production or another Supabase project, the workflow stops before any connector/catalog/finance/LIVE journey runs.

The nine tagged domain tests comprise:

- Four first-party connector route journeys.
- One provider-card destination check.
- One product-sharing UI check.
- One real two-account chat and fake-device audio/video call journey.
- One synthetic financial operation timeline read.
- One metadata-only LIVE room and chat response-shape check.

The first six connector/catalog checks require a configured Staging base URL; they do not require fake catalogue records simply to avoid skips. The provider-card and product-sharing checks are designed to handle an empty catalogue.

The financial test does **not** create or verify a real Stripe charge, Stripe webhook delivery, affiliate payout, settlement or wallet movement. Its `stripe.webhook`, affiliate, settlement and wallet timeline items are explicitly synthetic trace entries with `e2e_fixture`, `synthetic=true` and `no_funds_moved=true` metadata. The order total is zero and remains pending.

The LIVE test verifies the metadata/API response contract only. Its room has a `credi-staging-fixture://metadata-only/...` marker, empty media, no replay URL and metadata stating that no provider session exists. It does not certify LiveKit publication, Cloudflare playback, recording, replay or production LIVE delivery. A separate provider-backed staging test is required for those claims.

The two-account chat test sends a uniquely marked message and establishes audio/video calls using Playwright fake media devices. Before calling, it verifies that `/api/chat/turn` returns HTTP 200 and at least one usable ICE server. Keep the fixture conversation isolated and apply a retention policy to its generated messages and call records.

## Safety boundaries

- No production Supabase reference or production web origin may be used.
- The service-role key is limited to the Staging provisioner step.
- No Supabase migration is applied by the workflow.
- No Stripe payment, wallet ledger movement, payout or settlement is created.
- No LiveKit room publication, Cloudflare stream, R2 operation or replay is created.
- No production deployment occurs.
- Fixture provisioning is idempotent; it does not delete user accounts or business records.
- Migration parity must be reviewed before seeding. A mismatch fails before any fixture writes; do not repair migration history or apply migrations automatically from this workflow.

## Commands

- Fast CI: `npm run test:e2e:ci`
- Staging migration parity: `node scripts/check-staging-migration-parity.mjs` (read-only; requires `E2E_STAGING_DATABASE_URL`)
- Staging target preflight: `npm run test:e2e:staging:preflight`
- Staging-only domain journeys: `npm run test:e2e:staging`
- Provisioner read-only validation: `node scripts/provision-staging-e2e.mjs --dry-run`
- Provision Staging fixtures: `node scripts/provision-staging-e2e.mjs --apply`

A missing secret or invalid target fails preflight. A missing fixture after provisioning must fail the test, not silently convert the test to a skipped result.
