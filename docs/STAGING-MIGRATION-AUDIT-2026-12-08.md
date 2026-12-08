# CREDI — read-only Staging migration and provider audit (2026-12-08)

## Scope and safety

- Repository: `jhonbaza403/Credi-Marketplace-Afiliados-`
- Branch: `integration/credi-livekit-mainline-20261208`
- Commit inspected for current code/config: `e814362d6570042f641d6dd7e0e422741fb03028` (migration directory unchanged from the earlier ledger comparison at `82f75216837883d54dcf0d0eafcd6023995c61d4`)
- Supabase Staging project: `yjxybhpubxhblfyfzlmk` (`credi-preview-isolated`, `ACTIVE_HEALTHY`, PostgreSQL 17.11.0.011)
- This audit used read-only GitHub, Vercel, Supabase project/migration-list and Cloudflare GET requests.
- No database migration, SQL, repair, seed, user creation, media upload, Cloudflare resource creation or Production change was performed.

## 1. Exact migration ledger comparison

The current Git tree contains **256** SQL files under `supabase/migrations/`. The Staging migration ledger returned **254** rows.

| Comparison | Count |
|---|---:|
| Repository SQL files | 256 |
| Staging migration rows | 254 |
| Local versions not recorded in Staging | 10 |
| Staging versions with no exact local version prefix | 8 |
| Duplicate local version prefixes | 0 |
| Duplicate Staging migration rows | 0 |

### Local-only versions (not recorded in Staging)

| Version | Local SQL file |
|---|---|
| `20261106123959` | `production_professional_network_and_feed_preferences.sql` |
| `20261106130450` | `credi_secure_chat_groups_reconciliation.sql` |
| `20261106130552` | `index_uncovered_foreign_keys_reconciliation.sql` |
| `20261106130607` | `restrict_private_operational_tables.sql` |
| `20261106131032` | `fix_order_status_history_trigger_schema.sql` |
| `20261106131148` | `align_live_room_description_not_null.sql` |
| `20261201120000` | `credi_affiliate_referral_events.sql` |
| `20261201130000` | `credi_affiliate_commission_override_guard.sql` |
| `20261205220000` | `credi_affiliate_commission_override_insert_guard.sql` |
| `20261205230000` | `credi_operational_event_ledger.sql` |

### Staging-only versions (no exact local version prefix)

| Version | Staging migration name |
|---|---|
| `20261126224643` | `align_client_table_privileges` |
| `20261126224746` | `provision_compliance_and_marketplace_storage_buckets` |
| `20261126225456` | `align_social_advertising_rls_contract` |
| `20261126225518` | `fix_wallet_refund_rpc_security_parity` |
| `20261126225547` | `align_checkout_legacy_rpc` |
| `20261126225557` | `fix_kyc_private_storage_contract` |
| `20261126225704` | `fix_kyc_case_variable_ambiguity` |
| `20261130123250` | `credi_spatial_assets` |

### LIVE migration versions found on both sides

The following four version prefixes exist in both this repository tree and the Staging ledger:

- `20261203030943`
- `20261203031117`
- `20261207132940`
- `20261207132955`

The Staging row for `20261203030943` is named `20261202120000_credi_live_studio_modules`, while the local SQL file uses the same version prefix with the name `credi_live_studio_modules`. Preserve the remote history record until SQL provenance and catalog effects have been inspected. Exact version presence does not prove exact SQL equality or schema equivalence.

**Decision:** Staging migration parity remains blocked. Do not run `migration repair`, `db push`, `migration up`, manual ledger inserts or blind replay. The eight Staging-only versions may represent intentional schema changes; the ten local-only versions require a reviewed migration mapping before any application. The 2026-12-05 snapshot is historical and is explicitly superseded by this file.

## 2. Supabase project and branch status

- The isolated Staging project returned `ACTIVE_HEALTHY`.
- The Staging project's read-only `list_branches` response contained no development branches.
- Production migration history was not queried in this current comparison and no Production database operation was performed.
- The repository's GitHub `Supabase Preview` check was `skipped`; this is not a pass for database parity.

## 3. Vercel Preview branch configuration

The Vercel project is `credi-marketplace-afiliados`.

- The Preview deployment for commit `82f75216837883d54dcf0d0eafcd6023995c61d4` reached `READY` at `https://credi-marketplace-afiliados-e7f9q6az1.vercel.app`.
- Before this audit, the non-secret Supabase Staging URL and publishable key were scoped only to `feat/credi-livekit-multitransport-mainline-20261205`, not to the current integration branch.
- Two copies of those public Staging values were added with target `preview` and exact Git branch `integration/credi-livekit-mainline-20261208`. The prior branch-scoped settings were preserved. No Production-target variable was created, edited, deleted or upserted.
- `CREDI_LIVE_R2_RECORDING_ENABLED=false` was added with target `preview` and the same branch scope so recording remains explicitly disabled.
- These environment changes take effect on a new Preview deployment; the earlier `READY` build predates the new branch-scoped settings.
- LiveKit environment variable records exist with Preview and Production targets in the Vercel project inventory. Their presence does not establish provider reachability, credential validity or successful webhook delivery.
- No `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_STREAM_WEBHOOK_SECRET` or `CLOUDFLARE_R2_*` credential/bucket settings were found in the project environment inventory; only the Cloudflare account identifier was present.

## 4. Cloudflare account capability check

Two Cloudflare accounts were visible to the connected account session. Read-only GET requests were attempted against both accounts:

| Product | Read-only API result | Consequence |
|---|---|---|
| R2 bucket list | HTTP 403, error `10042`: `Please enable R2 through the Cloudflare Dashboard.` | R2 is not enabled; no bucket could be inspected or used. |
| Stream live-input list | HTTP 403, error `10002`, message `Cloudflare Stream not enabled`. | Stream is not enabled; no Live Input could be verified through this API. |

No attempt was made to enable either product, create a bucket/input, issue S3 credentials, or change account billing/settings. This must be handled in an explicitly approved isolated Cloudflare account before R2/Egress or Cloudflare Stream acceptance.

## 5. CI and deployment evidence for commit `82f75216837883d54dcf0d0eafcd6023995c61d4`

Automated checks for the implementation commit completed successfully:

- ESLint, TypeScript, runtime/repository/environment/route/API audits: success.
- Unit tests: **59 passed across 13 files**.
- Playwright E2E: **69 passed**.
- Next.js build: success.
- Dependency security audit, CodeQL, Gitleaks, Security & Vulnerability Audit, Vercel Preview Gate, Vercel preview validation and Workers Builds: success.
- GitHub `Supabase Preview` check: `skipped`; no migration operation was executed.
- Vercel Preview deployment: `READY`.

These results validate committed source and the preview build, not a real LiveKit or Cloudflare media session, provider webhook retry, recording upload, playback or backup/restore rehearsal.

## 6. Remaining acceptance blockers

1. Review the SQL files and historical migration correspondence, private helper/function/grant dependencies and catalog differences; only then design a reviewed Staging reconciliation plan. Take and verify backups and restore rehearsal before DDL.
2. Confirm that a new Vercel Preview deployment receives the branch-scoped Staging environment values; exercise authenticated endpoints using synthetic Staging users only.
3. Enable/provision LiveKit/Cloudflare capabilities only in an approved isolated environment; prove real host → viewer/OBS, signed webhook delivery, duplicate/retry idempotency and provider telemetry.
4. Enable R2 only after approval, create a private bucket and least-privilege S3 credentials, then verify Egress upload, signed read, retention/deletion and late-Egress recovery. Keep `CREDI_LIVE_R2_RECORDING_ENABLED=false` until all steps pass.
5. Complete a verified Staging backup and restore rehearsal before considering any database change. Production remains out of scope.

**Current disposition: CODE/CI GREEN, INITIAL ISOLATED PREVIEW BUILD READY, PROVIDER AND STAGING DATA ACCEPTANCE NOT COMPLETE. NO-GO for merge and Production release.**

## Preview host isolation correction — 2026-12-08

A live read-only request to the isolated Preview hostname exposed a canonical-host redirect: `src/proxy.ts` redirected Preview requests to the Production canonical hostname because it checked only `NODE_ENV`. The proxy now skips canonical-host redirects whenever `VERCEL_ENV=preview`, while preserving the redirect for non-canonical Production hosts. Unit coverage was added for Preview, canonical Production, non-canonical Production and local development. This avoids testing a Preview link by accidentally sending the request to the Production hostname.


## LiveKit-first immediate room flow — 2026-12-08

- The immediate room creation endpoint now permits a LiveKit transport when the Preview's LiveKit URL/API key/API secret are structurally valid and Cloudflare Stream is not configured. Cloudflare remains the preferred path when it is configured.
- A LiveKit room is still created in `scheduled` state. The Studio UI instructs the host to publish from the authenticated WebRTC/OBS WHIP panel; the API does not mark it live manually.
- The LiveKit `track_published` or `ingress_started` signed webhook remains the only path that changes a LiveKit room to `live`. The generic start button is hidden for LiveKit rooms so it cannot invoke Cloudflare-only readiness logic.
- This validates code selection/fail-closed configuration, not LiveKit credential correctness or an actual media publish. A synthetic authenticated host and a real provider session are still required for provider acceptance.

## 7. Current Staging database advisors (read-only, 2026-12-08)

Supabase `get_issues(type=all, severity=warning)` on the isolated Staging project completed security, performance and health checks and returned no critical findings at the `critical` threshold. It did surface these warnings:

| Advisor | Count | Affected resources / meaning |
|---|---:|---|
| `authenticated_security_definer_function_executable` | 19 | Public `SECURITY DEFINER` RPCs are executable by the `authenticated` role. This is an exposure/least-privilege review warning, not proof each function is exploitable; inspect body validation, ownership checks, search_path and grants function by function. |
| `duplicate_index` | 2 | Duplicate index pairs on `public.idempotency_keys` and `public.order_status_history`. |
| `multiple_permissive_policies` | 4 | Multiple permissive SELECT policies on `advertisements`, `feed_posts`, `reels` and `stories`. |

The 19 flagged functions include commerce/negotiation, CrediChat, contact lookup, KYC identity submission, wallet refund and wallet transfer RPCs. Because some of these touch financial or identity data, do not apply a blanket revoke or convert all functions to `SECURITY INVOKER`. Review each SQL body and effective ACL first. Likewise, do not drop duplicate indexes or merge RLS policies until query plans, constraints and policy semantics are compared.

**No DDL or privilege changes were applied.** The Staging ledger/catalog drift and the lack of verified backup/restore evidence block safe remediation. Production was not queried for advisor findings or modified in this audit.

## 8. Historical migration correspondence caveat

`docs/MIGRATION-CORRESPONDENCE-MAP-2026-12-05.md` describes another branch and an earlier repository SHA. It records six pairs of similarly named migrations with different Production/Staging timestamps and points out sensitive differences in Checkout, KYC, wallet and settlement. That old map is useful provenance, but it is not a current exact-SQL proof for this branch. The current 10/8 version comparison above remains the source of truth for this branch's present migration gate. Do not infer that a different timestamp pair is interchangeable without comparing the recovered SQL, catalog effects, ACL and dependencies.


## 9. Function ACL, search_path and RLS policy detail — read-only

A direct catalog query of the 19 warning functions confirmed:

- All 19 are owned by `postgres` and have function-level `search_path = ''`.
- None grants `EXECUTE` to `anon`; all 19 are executable by `authenticated`.
- Seventeen definitions directly reference `auth.uid()`; the remaining two public wrappers delegate to private functions which were also inspected: `private.submit_kyc_identity` and `private.wallet_refund_order`. Both private functions check `auth.uid()`; the KYC function verifies that each Storage object belongs to the caller, and the refund function additionally requires `profiles.platform_owner = true`.
- `public.get_credi_operation_timeline` checks `platform_owner` or the `admin` profile role before returning the operational timeline.
- `public.wallet_transfer` derives the sender from `auth.uid()`, validates recipient/amount/currency/idempotency, uses a transaction advisory lock, and updates the two wallet accounts with matching ledger entries.
- These checks lower the exposure risk but are not a substitute for a full per-RPC authorization and business-invariant review. No grant was revoked.

### Duplicate index pairs confirmed in the live catalog

| Table | Redundant index | Duplicate index | Identical definition |
|---|---|---|---|
| `public.idempotency_keys` | `idx_idempotency_cleanup` | `idx_idempotency_expires_at` | B-tree on `(expires_at)` |
| `public.order_status_history` | `idx_order_history_recent` | `idx_order_status_history_order` | B-tree on `(order_id, created_at DESC)` |

### Permissive SELECT policies confirmed

For each of `advertisements`, `feed_posts`, `reels` and `stories`, the catalog has a separate `*_admin_select` policy for `authenticated` and a `*_owner_write` policy with command `ALL` whose USING expression already includes `is_admin()`. The public/owner SELECT policy is separate and retains the public visibility predicate. The admin-only SELECT policy therefore appears logically redundant with the admin branch of the ALL policy; do not delete it until the policy expression, grants and behavior have been checked in a disposable Staging branch.

**Recommended eventual cleanup, after migration reconciliation:** remove one duplicate index from each pair and remove the four redundant `*_admin_select` policies only after regression tests confirm that admins retain access and anonymous/public visibility remains unchanged. Put this in one reviewed, idempotent migration on the isolated branch. Do not edit historical migration files or apply DDL to the current Staging database while its migration ledger is divergent.

## 10. Recovered SQL provenance for the eight Staging-only ledger versions

The eight remote-only version prefixes above are **not orphaned without source**. Their historical SQL sources are preserved as non-active files ending in `.sql.disabled` under `docs/supabase/migration-archive/`, outside `supabase/migrations/`. The archive README records exact recovered filenames, Git blob SHA and Staging/Production version mapping.

| Staging version | Archived SQL source | Git blob SHA | Production version |
|---|---|---|---|
| `20261126224643` | `20261126224643_align_client_table_privileges.sql.disabled` | `1ff9b13ae79cac4be4d0f5a8ca3245e88a9c2e0a` | `20261126224654` |
| `20261126224746` | `20261126224746_provision_compliance_and_marketplace_storage_buckets.sql.disabled` | `53c843fef37aa1873aa3cbc368ab00686aa8100f` | Staging-only |
| `20261126225456` | `20261126225456_align_social_advertising_rls_contract.sql.disabled` | `35f6318a3364673196841eac367c51232360da08` | `20261126225508` |
| `20261126225518` | `20261126225518_fix_wallet_refund_rpc_security_parity.sql.disabled` | `9c73411d3614f1b9df99bbbc52462f44840b7e74` | `20261126225519` |
| `20261126225547` | `20261126225547_align_checkout_legacy_rpc.sql.disabled` | `e19e12aae1b563d0fc69e1dc5cdb0952dd70630f` | `20261126225548` |
| `20261126225557` | `20261126225557_fix_kyc_private_storage_contract.sql.disabled` | `3a3ffacb8022a572c2622ac516a8bbaa6d9ee91a` | `20261126225559` |
| `20261126225704` | `20261126225704_fix_kyc_case_variable_ambiguity.sql.disabled` | `477b3b19d5977bfdeaea0aa740b5a3c1f63c6b49` | `20261126225706` |
| `20261130123250` | `20261130123250_credi_spatial_assets.sql.disabled` | `003356a40261d72fc987ac5ad30209474704781e` | Staging-only |

**Interpretation:** this closes source recovery/provenance for the eight versions, but not migration-ledger parity. A Git blob SHA proves the archived recovered file's identity and, for the six environment pairs, that the two recovered sources are byte-identical. It does **not** prove those exact bytes were executed remotely; `supabase_migrations.schema_migrations` stores version/name, not a SQL checksum. The eight entries remain absent from the active `supabase/migrations/` directory intentionally so tooling cannot replay them.

Do not move or rename these files into the active migration directory, create empty placeholders, or use `migration repair` based on their presence. The next safe step is to compare each archived SQL source against the disposable Staging schema/catalog, its Production counterpart where present, and the actual grants/policies/storage effects after a verified restore.


## 11. Production ledger, public table and advisor snapshot — read-only 2026-12-08

Supabase Production project `fusnmvmveqdzmzohhlzm` returned `ACTIVE_HEALTHY` (PostgreSQL 17.11.0.003). The current Git tree and Production migration list were compared by exact version prefix:

| Comparison | Count |
|---|---:|
| Active repository SQL files | 256 |
| Production migration-ledger rows | 231 |
| Local versions not recorded in Production | 31 |
| Production versions without an exact active local prefix | 6 |
| Duplicate local version prefixes | 0 |
| Duplicate Production migration rows | 0 |

The six Production-only prefixes are the Production-side timestamp counterparts of six recovered archive sources:

| Production version | Migration name | Recovered Staging/source version |
|---|---|---|
| `20261126224654` | `align_client_table_privileges` | Staging `20261126224643` |
| `20261126225508` | `align_social_advertising_rls_contract` | Staging `20261126225456` |
| `20261126225519` | `fix_wallet_refund_rpc_security_parity` | Staging `20261126225518` |
| `20261126225548` | `align_checkout_legacy_rpc` | Staging `20261126225547` |
| `20261126225559` | `fix_kyc_private_storage_contract` | Staging `20261126225557` |
| `20261126225706` | `fix_kyc_case_variable_ambiguity` | Staging `20261126225704` |

Those six SQL sources are preserved as `.sql.disabled` under `docs/supabase/migration-archive/`; their blob IDs and exact filenames are in the archive README. The two remaining Staging-only sources are Storage bucket provisioning and spatial assets. The 31 local-only Production versions include the current LIVE schema/hardening, operational-event and affiliate updates, as well as prior commerce, settlement, marketing, KYC and social migrations. They are **not** a blanket instruction to apply 31 migrations: some are intentionally Preview/Staging-only or are already represented by different historical versions/objects. Each needs its own catalog/provenance and release decision.

### Public table inventory

A fresh read-only `list_tables` comparison found:

| Project | Public tables | Production-only | Staging-only | Tables reported with RLS disabled |
|---|---:|---:|---:|---:|
| Production | 165 | 0 | — | 0 |
| Staging | 179 | — | 14 | 0 |

All 165 Production public table names were also present in Staging. The 14 Staging-only tables are the spatial asset table and 13 LIVE Studio tables listed in the 2026-12-05 historical inventory. Preserve them; do not drop them merely to force table-count parity. The compact table inventory is not a full comparison of columns, constraints, policies, grants, triggers, functions, Storage objects or Realtime configuration.

### Production advisor findings

Supabase `get_issues(type=all,severity=warning)` on Production returned these warning-level findings; no DDL or Auth setting was changed:

| Advisor | Count | Meaning |
|---|---:|---|
| `authenticated_security_definer_function_executable` | 6 | Six exposed public SECURITY DEFINER RPCs are callable by `authenticated`; inspect ownership/caller checks and grants individually. |
| `multiple_permissive_policies` | 4 | Repeated permissive SELECT policies on advertisements, feed_posts, reels and stories. |
| `auth_leaked_password_protection` | 1 | Supabase leaked-password protection is disabled. See [Supabase password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). |

The six Production SECURITY DEFINER warnings concern CrediChat group conversation creation/invitations and responses, KYC submission, and wallet refunds. No blanket ACL changes are safe: the RPC bodies and their callers must be checked before any decision. Production was queried only for project metadata, migration ledger, table inventory and advisor findings; no Production SQL/data writes, Auth configuration changes, deployment, financial action or migration occurred.

**Release implication:** Production's migration ledger and current catalog are not a mirror of Staging or the active branch. No Production deployment or migration is authorized by this audit. The two existing projects require separately verified PostgreSQL and Storage backups plus restore drills before any schema operation.

