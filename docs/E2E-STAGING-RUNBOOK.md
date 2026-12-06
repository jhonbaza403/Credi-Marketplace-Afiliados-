# CREDI — Staging E2E Runbook

## Purpose

The pull-request CI runs the fast E2E tier. The nine journeys tagged `@staging` run only against the isolated Staging environment, either manually or on the nightly schedule configured in `.github/workflows/staging-e2e.yml`.

The Staging workflow is deliberately fail-closed: missing secrets, invalid Playwright storage state, HTTP targets, or a target matching the configured production origin stop the job before Playwright starts.

## Required GitHub configuration

Create/use the GitHub Actions Environment named `staging`. Configure these environment secrets:

- `E2E_STAGING_BASE_URL`: HTTPS URL for the Staging/Preview deployment, not production.
- `E2E_STAGING_STORAGE_STATE_JSON`: Playwright storage state for a dedicated Staging test account authorized to read the seeded operation and LIVE room.
- `E2E_STAGING_OPERATION_ID`: ID of a prepared test operation with the required order, payment-webhook, affiliate, settlement, wallet, notification and commerce timeline events.
- `E2E_STAGING_LIVE_ROOM_ID`: ID of a prepared Staging LIVE room with playback/replay metadata and chat enabled.
- `E2E_STAGING_USER_EMAIL` and `E2E_STAGING_USER_PASSWORD`: first dedicated chat/media test account.
- `E2E_STAGING_PEER_EMAIL` and `E2E_STAGING_PEER_PASSWORD`: second dedicated chat/media test account.
- `E2E_STAGING_CONVERSATION_ID`: dedicated conversation shared by the two test accounts.

Optionally configure the environment variable `CREDI_PRODUCTION_URL` with the canonical production origin. The workflow also blocks the known production origin `https://credi-marketplace-afiliados.vercel.app` if that variable is absent.

Never reuse production users, production sessions, production conversation IDs, live rooms or financial operation IDs in this workflow.

## Test allocation

The following nine tests have the `@staging` tag:

1. Four first-party connector journeys in `tests/e2e/connector-matrix.spec.ts`.
2. Provider-card chat/company destination journey in the same file.
3. Product sharing controls in `tests/e2e/public-navigation.spec.ts`.
4. Real two-account chat and audio/video journey in `tests/e2e/real-chat-media.spec.ts`.
5. Financial operation timeline verification in `tests/e2e/production-journey.spec.ts`.
6. LIVE transport, replay/media metadata and real-time chat verification in the same file.

The normal CI command uses `npm run test:e2e:ci`, which excludes exactly the tests tagged `@staging`. The staging command uses `npm run test:e2e:staging`.

## Fixture and safety requirements

Provision fixtures only in the isolated Staging Supabase project and Staging deployment. The test accounts, conversation, operation and LIVE room must be dedicated to automated testing.

The two-account chat test sends a uniquely marked message and starts test audio/video calls. Keep its conversation isolated from real users and apply a retention/cleanup policy to its test messages and call records.

The financial and LIVE production-journey tests inspect an existing prepared operation and room; they do not initiate a real Stripe charge or create a production transaction. Configure any Stripe integration in test mode only.

This workflow does not run database migrations, seed production, deploy the application, or activate R2. Fixture creation/rotation is an explicit Staging provisioning task; this workflow validates fixture presence before running tests and does not fabricate business records.

## Execution

- Manual: GitHub Actions → Credi Staging Integration E2E → Run workflow.
- Scheduled: nightly at 03:35 UTC, after the workflow is present on the default branch.

A missing fixture must fail the preflight rather than silently turn a staging test into a skipped test.
