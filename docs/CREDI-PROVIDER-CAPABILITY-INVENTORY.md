# CREDI Provider Capability & Vercel Environment Inventory

**Snapshot:** 2026-12-08  
**Vercel project:** `credi-marketplace-afiliados`  
**Repository reviewed:** `jhonbaza403/Credi-Marketplace-Afiliados-`  
**Branch containing this inventory:** `feat/credi-twilio-unified-communications`

## 1. Scope and handling

The Vercel environment inventory was read with secret decryption disabled. This document records variable **names and target scopes only**. It does not contain credential values, and the audit did not test provider credentials by sending requests.

The queried Vercel project returned **58 environment-variable records**, representing **34 distinct variable names** across Development, Preview and Production. Duplicate names are expected when a variable is configured in more than one environment or Preview branch. These counts are not the number of API keys, active services, licenses or successful integrations.

A configured variable proves only that a Vercel environment record exists. It does not prove that its value is valid, its provider account is active, a product is enabled, or the application uses it successfully.

The CREDI Communications branch also expands `src/env.ts` as the central Zod server-only registry and refactors the OpenAI, Gemini, Stripe, Coinbase Business, Cloudflare Stream and Twilio NTS adapters to consume typed server-side getters. LiveKit and R2 names are registered for the reviewed media integration; their presence in the central schema does not add product behavior or prove that their code is deployed. This consolidation is branch-only until CI and review pass.

## 2. Provider inventory

| Provider / capability | Variable names found | Vercel target(s) observed | Code evidence / status | Next action |
|---|---|---|---|---|
| Supabase core | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` | Development, Preview, Production (some legacy/special variables have narrower scopes) | Core Auth, server/client clients and database usage exist | Reconcile the legacy publishable-key name; validate correct project refs, least privilege, RLS and environment separation |
| OpenAI | `OPENAI_API_KEY` | Production only | `src/lib/ai/openai.ts` and AI routes use the key | Decide whether a separate restricted Preview key is needed; route capabilities through Credi AI provider policy and measure usage/cost |
| Google Gemini | `GEMINI_API_KEY` | Development, Preview, Production | `src/lib/ai/gemini.ts` and AI configuration use the key | Verify model availability, budgets, rate limits, failover behavior and per-feature usage attribution |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Development, Preview, Production | Checkout, Connect, billing and signed webhook code exist | Keep sandbox/test and live modes isolated; run end-to-end checkout, refund, dispute, Connect and reconciliation tests |
| Coinbase Business | No Coinbase credential variable found in this Vercel inventory | None observed | `src/lib/payments/coinbase-business.ts` and payment routes exist; the template describes CDP key credentials | Configure test credentials in a restricted environment only after confirming account access; validate signatures, settlement and webhook idempotency |
| Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY_SID`, `TWILIO_API_KEY_SECRET`, `TWILIO_AUTH_TOKEN` | Production only | Network Traversal endpoint and WebRTC clients exist on main; separate feature integrations are not established by this evidence | Validate NTS using API Key SID/Secret; create isolated test credentials for Preview; add Messaging, Verify, Voice, Conversations and Video only with required service configuration and tests |
| LiveKit | `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Preview, Production | The LiveKit implementation is proposed in PR #141, currently not merged. Its PR documents a successful code Preview on an earlier commit, but does not certify a real media session | Review PR #141, validate latest Preview and real host/publisher/viewer session; do not infer production activation from Vercel variables alone |
| Cloudflare Stream | `CLOUDFLARE_ACCOUNT_ID` | Preview, Production | `src/lib/cloudflare/stream.ts` requires both Account ID and `CLOUDFLARE_API_TOKEN`; LIVE routes return a not-configured state when credentials are missing | The API Token is absent from the visible variable-name inventory; configure a scoped token only after confirming Stream is enabled and test ingest, webhook and playback |
| Cloudflare R2 | No R2 account/access/secret/bucket variables found | No R2 credentials observed | R2 recording was proposed in the LiveKit branch; its feature flag exists for a specific Preview branch | Keep recording disabled until a private bucket, scoped credentials, retention, access and playback are proven |
| GitHub OAuth / integration | `GITHUB_CLIENT_SECRET` | Production only | A credential record exists; this audit did not establish the paired client ID or complete OAuth flow | Identify its exact consumer and paired public client ID; verify callback URLs, state/PKCE and least privilege |
| Credi flags and application config | `B2B_CRYPTO_ENABLED`, `B2B_CRYPTO_MERCHANT_COUNTRY`, `CREDI_LIVE_R2_RECORDING_ENABLED`, `CREDI_STAGING_APP_URL`, `CREDI_STAGING_GIT_BRANCH`, `NEXT_PUBLIC_CREDI_ENV`, app/site/locale/currency/country settings, `PLAYWRIGHT_BASE_URL` | Varies by target and Preview branch | Configuration only; not provider credentials | Document owner, purpose, environment and expiry for every branch-scoped flag; remove stale preview overrides only after consumer checks |
| Unknown / opaque variable | One production variable has an opaque hexadecimal-looking name; its purpose is not identified here | Production | No safe purpose attribution from the name alone | Inspect its owner/consumer and Vercel activity with an authorized maintainer. Do not print, decrypt, rename or delete it until identified |

## 3. Confirmed mismatches and readiness blockers

### Cloudflare Stream
The application checks both `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. The Vercel environment-name inventory includes the former but not the latter. Therefore, Cloudflare Stream cannot be certified as configured from the Vercel state observed in this audit. `CLOUDFLARE_STREAM_WEBHOOK_SECRET` is also absent from the visible variable-name inventory.

### LiveKit
`LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` exist in Preview and Production. The primary branch reviewed for this inventory does not contain the unmerged LiveKit implementation described by PR #141. Keep the distinction between credentials provisioned in Vercel and code merged/deployed in the target environment. PR #141 is Draft / NO-GO pending its own release gates.

### Twilio
The production environment contains Account SID, API Key SID, API Key Secret and Account Auth Token. The first correction in the CREDI Communications branch switches the NTS endpoint to API Key SID/Secret. This branch still requires CI, Preview deployment and a real TURN connectivity test. No Messaging Service SID, Verify Service SID, approved WhatsApp sender, SendGrid key or other product-specific service identifiers appeared in the inventory.

### Coinbase Business
The repository contains a Coinbase Business integration and the template documents `COINBASE_BUSINESS_API_KEY_NAME`, `COINBASE_BUSINESS_API_KEY_SECRET` and `COINBASE_BUSINESS_WEBHOOK_SECRET`. Those names were not present in the queried Vercel inventory. The B2B feature flag does not replace provider credentials or prove that checkout is available.

### Preview isolation
Twilio, OpenAI and GitHub OAuth credential names were observed only in Production. Do not copy Production secrets into Preview. Provision restricted test credentials and least-privilege test accounts before provider E2E tests. Stripe and Gemini have wider environment coverage; verify the account mode and values without exposing them.

## 4. CREDI Provider Gateway — shared target architecture

All external providers should be consumed through Credi-owned domain interfaces. Business modules must not hold provider secrets or call provider APIs directly from the browser.

- **Identity & access:** Supabase Auth/RLS remains the identity and authorization authority; provider verification is an added proof, not a replacement identity store.
- **AI Gateway:** OpenAI and Gemini behind one Credi AI policy layer for task routing, model allowlists, privacy, quotas, fallback, token accounting and cost allocation.
- **Payments Gateway:** Stripe and Coinbase Business behind normalized payment intents, idempotency, signed callbacks and a Credi-owned ledger. Provider states never become wallet balances without verified settlement rules.
- **Communications Gateway:** Twilio messaging, Verify, Voice, Video, Conversations, Studio and support products behind purpose-specific adapters, per-channel consent, suppression lists, delivery callbacks, rate limits and cost meters.
- **Realtime & media:** LiveKit for interactive sessions when its integration is released; Cloudflare Stream for one-to-many LIVE ingest/delivery; R2 for private recording only after separate enablement and acceptance.
- **External identity:** GitHub OAuth only where a documented user/developer integration requires it.
- **Core data:** Supabase remains the canonical store for users, orders, payment state, wallet/ledger, affiliate attribution, consent/preferences and internal conversations.
- **Hosting/orchestration:** Vercel remains the application backend; adding provider-specific serverless products is not justified when the same job is already handled by Credi's backend.

## 5. Product-to-ecosystem opportunities

| Credi area | Existing/configured capabilities to leverage | Carefully scoped additions |
|---|---|---|
| Auth, profiles and security | Supabase Auth, Credi AI fraud/risk rules | Twilio Verify, Lookup, GitHub OAuth only where relevant |
| Consumer, commerce and marketplace | Stripe, OpenAI/Gemini, Supabase | Twilio SMS/WhatsApp/RCS, SendGrid, delivery events |
| Sellers and professional services | Stripe, Supabase, LiveKit proposed | Verify, Voice, private Video Rooms, appointment reminders |
| Affiliates and advertising | OpenAI/Gemini, existing referral/analytics data | Consent-based communications, campaign measurement; Segment only after privacy and cost review |
| B2B and procurement | Stripe Connect/payment code, Coinbase code, Supabase | Voice, Video, Conversations, TaskRouter/Flex, Verify |
| Chat and customer care | Supabase chat/realtime and WebRTC signaling | Twilio Conversations for external channels; Flex for human agent operations if justified |
| LIVE and Studio | Cloudflare Stream code; LiveKit integration proposed | Live notifications, audience support, private guest sessions and approved recordings; do not use a conferencing API as a substitute for mass HLS distribution |
| Wallet and payments | Stripe, wallet/ledger models, Coinbase payment code | Authenticated status/receipt notifications; no provider message may independently settle funds |
| Credi AI and administration | OpenAI, Gemini, Credi AI policies | Conversation Relay/Intelligence and support automation after consent, tool permissions and cost ceilings |

## 6. Provider registry and operational controls

Create/maintain a provider registry with the following metadata, never secret values:

- provider and service name;
- exact owner module and business use case;
- required environment variable **names** and target scopes;
- credential class and rotation owner;
- sandbox/live mode and account identity reference (non-secret);
- countries, channels and product eligibility;
- rate limits, budget ceiling, cost center and alert threshold;
- webhook endpoints, signature method and idempotency policy;
- data classification, consent basis, retention and deletion policy;
- status: `DISCOVERED`, `CODE_PRESENT`, `CONFIGURED`, `SANDBOX_VERIFIED`, `PRODUCTION_VERIFIED`, `DISABLED` or `BLOCKED`;
- last successful health/test timestamp and evidence reference.

The registry must not infer `PRODUCTION_VERIFIED` from an environment variable existing, a successful build, an HTTP health endpoint or a deployed status alone.

## 7. Execution order

1. Reconcile environment names and consumers; identify the opaque variable without disclosing its value.
2. Complete and test the Twilio NTS correction in the communications branch.
3. Reconcile PR #141 LiveKit code with the Preview/Production environment scopes; retain its separate media acceptance gate.
4. Resolve Cloudflare Stream token and feature enablement; test input, signed webhook and playback before declaring Credi LIVE transport operational.
5. Reconcile Coinbase credentials and test account access; validate the complete checkout/webhook/ledger flow.
6. Consolidate OpenAI/Gemini through the existing Credi AI gateway and ensure quotas, fallback, model routing and cost attribution are observable.
7. Establish shared provider health, usage, latency, failure and cost reporting.
8. Expand to Twilio Messaging/Verify/Voice/Video/Conversations, then Flex/Studio/AI products only after account-side enablement and end-to-end acceptance.

## 8. Release restrictions

- Do not decrypt, print, copy into chat, commit, or expose Vercel secrets.
- Do not create Production variables from assumptions or use Production keys in Preview.
- Do not delete/rename duplicate-looking variables until code, Git branch scopes and runtime consumers have been checked.
- Do not turn a feature flag on merely because the corresponding credentials exist.
- Do not merge this provider plan, PR #141, or CREDI Communications changes into Production without independent CI, security, E2E, provider sandbox tests, rollback readiness and explicit operational acceptance.
- No database migration is authorized or required by this environment inventory. Reuse existing data models where suitable and audit for overlap before any schema change.

## 9. Primary code and PR references

- `src/lib/ai/openai.ts`
- `src/lib/ai/gemini.ts`
- `src/lib/payments/stripe.ts`
- `src/lib/payments/stripe-connect.ts`
- `src/lib/payments/coinbase-business.ts`
- `src/app/api/chat/turn/route.ts`
- `src/components/chat/CrediCallManager.tsx`
- `src/components/chat/CrediBusinessCallTurn.tsx`
- `src/lib/cloudflare/stream.ts`
- PR #141 — LiveKit mainline consolidation; Draft / NO-GO
- PR #142 — CREDI Communications foundation; Draft / awaiting CI and provider tests

This is a read-only inventory of Vercel variable metadata combined with source inspection. It does not certify any provider credential, provider account, billing plan or live traffic path.
