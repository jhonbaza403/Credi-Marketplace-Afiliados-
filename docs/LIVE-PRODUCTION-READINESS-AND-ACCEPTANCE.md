# CREDI LIVE — production readiness and real-provider test plan

## Verified in this branch and Staging

- Supabase Staging project: `yjxybhpubxhblfyfzlmk`.
- Applied Staging migration versions:
  - `20261207132940_credi_live_studio_write_path_hardening`
  - `20261207132955_credi_live_webhook_idempotency`
- Moderation SQL tests passed in rollback-only transactions: normal voting, permanent ban, active timeout, expired timeout, pending questions and rejection of user-supplied moderation fields.
- Durable webhook SQL tests passed in a rollback-only transaction: claim, active duplicate, release, retry with a new claim token, completion, completed duplicate and expired lease reclamation.
- No synthetic test users, rooms, votes or webhook events remain.
- The current Vercel Preview health check returned HTTP 200 and identified the Staging project ref above. Unauthenticated requests to `/api/live` and `/api/live/studio` returned HTTP 401.
- Unit tests cover late Egress completion after a room has already ended and the LiveKit Egress payload where `egressInfo.roomName` is the room locator.

These are code/database/provider-boundary checks. They are not proof that a real camera, OBS source, viewer, Egress recording or replay has been exercised against LiveKit.

## LiveKit variables

Configure these separately for Vercel Preview and Production using sensitive environment variables:

| Name | Required | Purpose |
|---|---:|---|
| `LIVEKIT_URL` | Yes | LiveKit secure WebSocket/API URL |
| `LIVEKIT_API_KEY` | Yes | Server-side API key |
| `LIVEKIT_API_SECRET` | Yes | Server-side API secret |

The code requires TLS for Production. Do not put API secrets in `NEXT_PUBLIC_*`, source control, logs or client-side JavaScript.

LiveKit must be configured to deliver signed webhooks to the deployed endpoint:

`https://<credi-preview-host>/api/live/livekit-webhook`

Use the exact endpoint for Production separately. Subscribe to the room, participant, ingress and Egress events used by the application. The implementation verifies webhook signatures with the same LiveKit API key and API secret configured for that environment; it does not read a separate `LIVEKIT_WEBHOOK_SECRET` variable.

## Private Cloudflare R2 recording storage

Recording is deliberately fail-closed until all R2 credentials are present and `CREDI_LIVE_R2_RECORDING_ENABLED=true`.

Required Vercel variables:

| Name | Required | Purpose |
|---|---:|---|
| `CLOUDFLARE_R2_ACCOUNT_ID` | Yes | Cloudflare account identifier |
| `CLOUDFLARE_R2_ACCESS_KEY_ID` | Yes | Dedicated R2 S3 access key ID |
| `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | Yes | Dedicated R2 S3 secret |
| `CLOUDFLARE_R2_BUCKET` | Yes | Private bucket dedicated to CREDI LIVE recordings |
| `CLOUDFLARE_R2_REGION` | No | Defaults to `auto` in the current server implementation |
| `CREDI_LIVE_R2_RECORDING_ENABLED` | Yes | Set to the literal string `true` only after the bucket and credentials are tested |

The endpoint used by the LiveKit Egress S3 uploader is:

`https://<CLOUDFLARE_R2_ACCOUNT_ID>.r2.cloudflarestorage.com`

Create a private bucket dedicated to LIVE recordings. Do not enable public bucket access. Create a dedicated S3 credential scoped to that bucket with only the object read/write permissions needed by Egress and signed playback. Keep the credential values in Vercel sensitive environment variables; never commit them.

Do not set `CREDI_LIVE_R2_RECORDING_ENABLED=true` until a test upload, signed read and deletion/retention policy have been checked. The app creates short-lived signed playback URLs (15 minutes by default). Do not store signed URLs as permanent replay URLs.

R2 was not enabled/configured during this implementation. The account API reported that R2 must first be enabled in the Cloudflare Dashboard; no bucket or credentials were created by this work.

## Real-provider acceptance sequence

Run only in an isolated Staging environment with synthetic test users and no real commercial customers:

1. Confirm the Staging URL, Supabase ref, LiveKit URL/key/secret and webhook signing secret are from the same Staging configuration.
2. Sign in as the synthetic host and create a CREDI LIVE room.
3. Provision a LiveKit transport token as host; connect a browser publisher and publish camera/microphone. Also test OBS WHIP with a dedicated test ingress.
4. Sign in as a separate synthetic viewer and connect to the same LiveKit room. Confirm the remote video/audio tracks render and the UI updates when the viewer joins/leaves.
5. Confirm signed LiveKit webhooks arrive at the Staging endpoint and that room/viewer metrics are persisted.
6. Deliver the same provider event more than once and confirm only one room/metric side effect is stored. Simulate a transient DB failure and confirm the webhook is retried after its lease is released.
7. With R2 ready, start a room-composite Egress recording. Confirm the recording row is created and Egress transitions from starting/recording to processing.
8. End the CREDI room before the final Egress webhook arrives. Confirm the late `egress_ended` event still records the storage key, file size, duration and `ready` state without changing the room back from `ended`.
9. Open Studio as the owner. Confirm it obtains a short-lived signed playback URL and that the video plays from the private R2 bucket. Confirm an unauthorized user cannot retrieve the recording row or signed playback URL.
10. Disconnect/reconnect the host and viewer, test a network interruption and check that the session can be recovered without duplicate room state, event records or metrics.
11. Retain redacted test evidence: test room ID, deployment ID, webhook event IDs, Egress ID, state-transition timestamps, status codes and verification results. Never retain access tokens, API secrets, signed playback URLs or personal media.

## Current blockers — keep these tasks open

- R2 is not enabled in either Cloudflare account visible to the connected session; the read-only API returned HTTP 403 / error `10042`: `Please enable R2 through the Cloudflare Dashboard`. No bucket or credentials were provisioned. Cloudflare Stream is also not enabled in either visible account (`Cloudflare Stream not enabled`). No Cloudflare account resources were created or changed.
- The independent authenticated spectator page `/live/[roomId]` is implemented and linked from discovery cards; a real LiveKit host/viewer/OBS session has not been performed.
- A real provider webhook delivery/retry has not been observed.
- Egress upload, recording completion, signed playback and replay recovery have not been demonstrated.
- The latest read-only comparison at commit `82f75216837883d54dcf0d0eafcd6023995c61d4` found 256 local SQL files and 254 Staging migration rows: 10 local-only versions and 8 remote-only versions. See `docs/STAGING-MIGRATION-AUDIT-2026-12-08.md` for the exact sets and the remote name-label mismatch. Do not hide these with `migration repair` or bypass the parity gate.
- Production migrations have not been applied. Production remains unchanged pending verified database + Storage backups and a restore rehearsal.

The LIVE implementation must not be marked fully production-certified until these blockers are closed with real-provider evidence.

## Branch-isolated Preview configuration — 2026-12-08

- The Vercel Preview deployment for commit `82f75216837883d54dcf0d0eafcd6023995c61d4` reached `READY` at `https://credi-marketplace-afiliados-e7f9q6az1.vercel.app`.
- The Preview project initially scoped the Supabase Staging URL and publishable key only to `feat/credi-livekit-multitransport-mainline-20261205`. Two new copies were added with target `preview` and Git branch `integration/credi-livekit-mainline-20261208`; no Production target was changed.
- `CREDI_LIVE_R2_RECORDING_ENABLED=false` was explicitly set for that Preview branch. This is a fail-closed guard, not R2 provisioning.
- The next deployment of this branch is required before the newly scoped variables take effect. The earlier `READY` deployment predates these environment updates.
- Vercel contains LiveKit environment variable records targeting Preview and Production, but no real LiveKit host/viewer/OBS session, signed webhook delivery, or provider retry has been observed. Cloudflare Stream and R2 are not enabled in either visible Cloudflare account.
- The GitHub `Supabase Preview` check remains `skipped`; this work did not apply or repair migrations, seed rows, create test users, or write database data.

## Supabase Staging warnings reviewed — 2026-12-08

The isolated Staging advisor scan returned no critical findings, but did report 19 authenticated-callable SECURITY DEFINER RPCs, two duplicate index pairs and four tables with multiple permissive SELECT policies. These findings are documented in `docs/STAGING-MIGRATION-AUDIT-2026-12-08.md`. No grants, indexes or policies were changed because migration parity and recoverability remain unverified.

## Latest read-only Supabase security review — 2026-12-08

The isolated Staging scan reports no critical findings. The 19 authenticated-callable SECURITY DEFINER warnings were cross-checked against `pg_proc`, ACLs and selected function bodies: all use an empty search_path, none allows anon EXECUTE, 17 check `auth.uid()` directly, and the two public KYC/refund wrappers delegate to private functions with caller checks. This remains a warning-level least-privilege review, not an authorization certification. The two exact duplicate-index pairs and four redundant-looking admin SELECT policies are documented in `docs/STAGING-MIGRATION-AUDIT-2026-12-08.md`; they were not changed because migration parity and recoverability are not yet verified.

## Production read-only drift and advisor check — 2026-12-08

A fresh read-only comparison found 231 Production ledger rows against 256 active local SQL files: 31 local-only versions and six Production-only version IDs. The six Production-only entries map to six SQL files recovered in `docs/supabase/migration-archive/` with different Staging timestamps. The Production public table inventory has 165 tables, all present in Staging, while Staging has 14 additional spatial/LIVE tables; every listed table in both environments reports RLS enabled.

Production advisor warnings: six authenticated-callable SECURITY DEFINER RPCs, four multiple-permissive-policy findings, and leaked-password protection disabled. No ACL, policy, Auth setting, migration, data, or Production deployment was changed. Details and docs links are in `docs/STAGING-MIGRATION-AUDIT-2026-12-08.md`.

## Viewer route evidence — 2026-12-08

- `/live/[roomId]` is linked from the discovery cards in `/live`.
- The Vercel Preview returns the login page when requesting a room without an authenticated session. The feed and Studio APIs return HTTP 401 without a session.
- This is a negative auth-wall check only. An authenticated viewer token, role/RLS behavior for a real user and actual media playback have not yet been exercised.
- `ROUTE_REGISTRY.md` is generated from the repository tree and remains untouched by hand; this evidence is intentionally recorded here rather than overriding the deterministic registry output.
