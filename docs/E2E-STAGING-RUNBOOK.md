# CREDI — Staging E2E Runbook

## Purpose and execution tiers

The pull-request CI runs the fast E2E tier. The infrastructure-dependent cases marked `@staging` run only against the isolated Staging deployment and Supabase project via `.github/workflows/staging-e2e.yml`.

The workflow can be started manually or runs nightly at 03:35 UTC. It binds to the protected GitHub Actions Environment named `staging`.

## Required GitHub Environment configuration

Create the GitHub Actions Environment named `staging`. Require approval for manual execution if the repository's deployment policy requires it. Configure these environment secrets:

- `E2E_STAGING_BASE_URL`: HTTPS URL for the Staging deployment, never production.
- `E2E_STAGING_SUPABASE_URL`: HTTPS URL of the isolated Staging Supabase project.
- `E2E_STAGING_SUPABASE_PROJECT_REF`: project ref for that same Staging Supabase project.
- `E2E_STAGING_SUPABASE_PUBLISHABLE_KEY`: Staging project's publishable/anon key.
- `E2E_STAGING_SUPABASE_SERVICE_ROLE_KEY`: Staging-only service-role key. It is injected only into the preflight and fixture-provisioning steps, not exposed to browser tests.
- `E2E_STAGING_USER_PASSWORD`: password (at least 20 characters) for the dedicated first test account.
- `E2E_STAGING_PEER_PASSWORD`: password (at least 20 characters) for the second test account.

The fixture provisioner uses the reserved identities `credi-e2e-user@credi-marketplace.test` and `credi-e2e-peer@credi-marketplace.test`. These identities are created only in the explicitly selected Staging Auth project. The provisioner rejects the known production Supabase ref `fusnmvmveqdzmzohhlzm`, checks that the Supabase URL matches the supplied project ref and refuses any `.test`-domain mismatch.

Optionally configure the environment variable `CREDI_PRODUCTION_URL` to the canonical production origin. The workflow also blocks the known production origin `https://credi-marketplace-afiliados.vercel.app` if that variable is absent.

Never reuse production users, sessions, conversation IDs, LIVE rooms or financial operation IDs. Do not copy production Auth users or service-role credentials into Staging.

## Fixture provisioning

`scripts/provision-staging-e2e.mjs` supports a read-only `--dry-run` (the default) and a write-enabled `--apply`. The workflow invokes `--apply` only after the Staging project/origin preflight passes.

The script is idempotent and uses stable fixture identifiers. It:

1. Creates or reuses two dedicated `.test` Auth users and provisions their Staging profiles with the administrative role needed by the protected chat and operation-inspection APIs. Neither account receives `platform_owner` privileges.
2. Creates or reuses their direct conversation and ensures both conversation-membership rows exist.
3. Creates or updates a zero-value order and synthetic operation timeline events.
4. Creates or updates a clearly labelled, metadata-only LIVE room.

The two users are assigned the `admin` role only inside the isolated Staging Supabase project because the existing API account-access contract and operation timeline RPC require administrative access for these test flows. This is not a pattern to copy into production. Both identities must remain reserved for automated Staging tests and must not be used by real users.

## What the tests actually prove

The nine tagged tests comprise:

- Four first-party connector route journeys.
- One provider-card destination check.
- One product-sharing UI check.
- One real two-account chat and fake-device audio/video call journey.
- One synthetic financial operation timeline read.
- One metadata-only LIVE room and chat response-shape check.

The first six connector/catalog checks require a configured Staging base URL; they do not require fake catalogue records simply to avoid skips. The provider-card and product-sharing checks are designed to handle an empty catalogue.

The financial test does **not** create or verify a real Stripe charge, Stripe webhook delivery, affiliate payout, settlement or wallet movement. Its `stripe.webhook`, affiliate, settlement and wallet timeline items are explicitly synthetic trace entries with `e2e_fixture`, `synthetic=true` and `no_funds_moved=true` metadata. The order total is zero and remains pending.

The LIVE test verifies the metadata/API response contract only. Its room has a `credi-staging-fixture://metadata-only/...` marker, empty media, no replay URL and metadata stating that no provider session exists. It does not certify LiveKit publication, Cloudflare playback, recording, replay or production LIVE delivery. A separate provider-backed staging test is required for those claims.

The two-account chat test sends a uniquely marked message and establishes audio/video calls using Playwright fake media devices. Keep the fixture conversation isolated and apply a retention policy to its generated messages and call records.

## Safety boundaries

- No production Supabase reference or production web origin may be used.
- The service-role key is limited to the Staging provisioner step.
- No Supabase migration is applied by the workflow.
- No Stripe payment, wallet ledger movement, payout or settlement is created.
- No LiveKit room publication, Cloudflare stream, R2 operation or replay is created.
- No production deployment occurs.
- Fixture provisioning is idempotent; it does not delete user accounts or business records.

## Commands

- Fast CI: `npm run test:e2e:ci`
- Staging-only: `npm run test:e2e:staging`
- Provisioner read-only validation: `node scripts/provision-staging-e2e.mjs --dry-run`
- Provision Staging fixtures: `node scripts/provision-staging-e2e.mjs --apply`

A missing secret or invalid target fails preflight. A missing fixture after provisioning must fail the test, not silently convert the test to a skipped result.
