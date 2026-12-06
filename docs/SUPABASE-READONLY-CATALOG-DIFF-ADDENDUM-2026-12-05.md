# Supabase read-only catalog diff — addendum (2026-12-05)

## Purpose and safety boundary

This addendum records a second, read-only catalog inspection of the existing Supabase projects. It supplements:

- `docs/STAGING-MIGRATION-RECONCILIATION-2026-12-05.md`
- `docs/MIGRATION-CORRESPONDENCE-MAP-2026-12-05.md`
- `docs/SAFE-MIGRATION-RECOVERY-RUNBOOK-2026-12-05.md`

Projects inspected:

- Production: `fusnmvmveqdzmzohhlzm`
- Staging: `yjxybhpubxhblfyfzlmk`

Both reported `ACTIVE_HEALTHY`. Production reported PostgreSQL `17.11.0.003`; Staging reported `17.11.0.011`.

**All database queries in this inspection were SELECT/catalog reads. No DDL, DML, migration, history repair, seed, Auth provisioning, Storage object write, Realtime change, or provider operation was performed.** Backup and restore evidence has still not been supplied or verified. The findings below are not authorization to change either project.

## 1. Remote migration-history comparison

The latest direct history read returned:

- Production: **231** migration records.
- Staging: **252** migration records.
- Version IDs present in both: **219**.
- Production-only version IDs: **12**.
- Staging-only version IDs: **33**.
- Same version ID with different names between these two remote histories: **0**.

This comparison is distinct from the correspondence-map comparison against the local branch. The map previously identified **6 Production** and **8 Staging** remote history rows whose exact version has no file in the current repository branch. Those 14 unmapped remote rows are not the same metric as the 12/33 cross-environment history divergence.

### Production-only versions (12)

| Version | Remote name |
|---|---|
| 20261106123959 | production_professional_network_and_feed_preferences |
| 20261106130450 | credi_secure_chat_groups_reconciliation |
| 20261106130552 | index_uncovered_foreign_keys_reconciliation |
| 20261106130607 | restrict_private_operational_tables |
| 20261106131032 | fix_order_status_history_trigger_schema |
| 20261106131148 | align_live_room_description_not_null |
| 20261126224654 | align_client_table_privileges |
| 20261126225508 | align_social_advertising_rls_contract |
| 20261126225519 | fix_wallet_refund_rpc_security_parity |
| 20261126225548 | align_checkout_legacy_rpc |
| 20261126225559 | fix_kyc_private_storage_contract |
| 20261126225706 | fix_kyc_case_variable_ambiguity |

### Staging-only versions (33)

| Version | Remote name |
|---|---|
| 20260924134300 | wallet_journals_and_refund_schema |
| 20260924134854 | settlement_account_bindings_base |
| 20260924134855 | settlement_audit_base |
| 20261002010000 | marketing_ads_and_audiences_core |
| 20261002020000 | profile_verification_photos |
| 20261002030000 | marketing_metrics_and_social_integrations |
| 20261002040000 | restore_financial_trigger_functions |
| 20261003020000 | ai_sessions_core |
| 20261012080000 | guard_social_moderation_fields |
| 20261012150000 | enable_live_realtime_publication |
| 20261031183000 | credi_professional_jobs_and_profiles |
| 20261101090000 | credi_secure_chat_groups |
| 20261102100000 | social_feed_preferences |
| 20261104040000 | restore_preview_commerce_rls_acl_parity |
| 20261104040100 | harden_trigger_function_search_paths |
| 20261104040200 | restore_credi_live_commerce_schema |
| 20261104040300 | platform_owner_profile_guard |
| 20261104040400 | fix_credi_pin_generation |
| 20261104040500 | restore_missing_preview_private_helpers |
| 20261104040600 | restore_private_identity_profile_photos |
| 20261106130555 | index_uncovered_foreign_keys_reconciliation |
| 20261106130610 | restrict_private_operational_tables |
| 20261106130629 | restrict_anon_operation_timeline |
| 20261126224643 | align_client_table_privileges |
| 20261126224746 | provision_compliance_and_marketplace_storage_buckets |
| 20261126225456 | align_social_advertising_rls_contract |
| 20261126225518 | fix_wallet_refund_rpc_security_parity |
| 20261126225547 | align_checkout_legacy_rpc |
| 20261126225557 | fix_kyc_private_storage_contract |
| 20261126225704 | fix_kyc_case_variable_ambiguity |
| 20261130123250 | credi_spatial_assets |
| 20261203030943 | 20261202120000_credi_live_studio_modules |
| 20261203031117 | live_studio_advisor_hardening |

**Interpretation:** Staging is not merely “Production plus 14 objects.” Its migration history contains a broader set of Staging-only records. Do not repair either history to make the counts look equal. Recover SQL and classify actual effects first.

## 2. Structural, Storage, and Realtime comparison

| Catalog item | Production | Staging |
|---|---:|---:|
| Public base tables | 165 | 179 |
| Public RLS policies | 313 | 347 |
| Non-internal public triggers | 79 | 80 |
| Storage buckets | 5 | 6 |

All 165 Production public tables were present in Staging. The 14 Staging-only tables remain preserved: 13 CREDI LIVE Studio tables and `product_spatial_assets`.

### Storage

The five common buckets have matching visible configuration. Staging alone has:

- Bucket: `product-spatial`
- Public: `true`
- Size limit: 52,428,800 bytes (50 MiB)
- Allowed MIME types: `model/gltf-binary`, `application/octet-stream`, `image/png`

Production has one `storage.objects` policy for the CrediChat private owner upload. Staging has that same policy plus four owner policies for `product-spatial` (SELECT, INSERT, UPDATE, DELETE).

The inspected `storage.objects` table grants and PostgreSQL default-privilege records were equal between environments. This does **not** prove object inventories, bucket configuration outside the queried fields, or every Storage platform setting is backed up. Do not copy the spatial bucket or its policies to Production as part of a mechanical parity operation.

### Realtime

Both projects include the same nine `public` table memberships in `supabase_realtime`. Production additionally lists `realtime.messages` in `supabase_realtime_messages_publication`; Staging does not. Treat this as a possible Supabase/platform-specific publication difference, not as a missing business table to copy without checking platform behavior.

## 3. RLS differences on shared tables

Among shared public tables, **28 policy definitions differ** by policy name. After normalizing whitespace and the nested `(SELECT (SELECT auth.uid()))` form, 17 differences normalize to the same expression. The remaining 11 require semantic review.

The 11 material policy differences are:

- `affiliate_clicks.affiliate_clicks_select_own`: Production also permits `is_admin()`; Staging only permits the row owner.
- `b2b_crypto_payment_intents.b2b_crypto_payment_select_own`: Production includes an admin read branch; Staging does not.
- `chat_call_participants.chat_call_participants_select_member`: the two projects use materially different membership predicates.
- `chat_calls.chat_calls_insert_member`, `chat_calls.chat_calls_select_member`, and `chat_calls.chat_calls_update_member`: Production calls the private membership helper; Staging policies resolve the unqualified helper to the public function.
- `chat_live_products.chat_live_products_host_write` and `chat_live_products.chat_live_products_host_update_delete`: Staging additionally checks that the linked product is active, has stock, belongs to the authenticated vendor, and that the store is active. Production's corresponding write checks do not include all those product/store conditions.
- `conversation_members.conversation_members_select`
- `conversations.conversations_member_select`
- `profiles.profiles_select_credichat_members`

### Chat helper resolution — probable Staging blocker (P1)

Catalog dependency inspection confirms the actual function schemas referenced by the RLS policies:

- Production Chat policies depend on `private.credichat_is_member(uuid,uuid)`; `authenticated` has EXECUTE.
- Staging's unqualified references in the policies for `chat_call_participants`, `chat_calls`, `conversation_members`, and `conversations` resolve to `public.credichat_is_member(uuid,uuid)`; `authenticated` does **not** have EXECUTE on that public function.
- Staging does have the private helper, with EXECUTE for `authenticated`, but those policies do not consistently reference it.

This is strong catalog evidence of a likely permission failure when an authenticated request evaluates those policies. It has not been runtime-tested against a restored copy; do not patch live Staging based on catalog evidence alone.

There is a second Chat predicate issue in Production: `chat_call_participants_select_member` passes `call_id` to `private.credichat_is_member`, whose first argument is a conversation ID. Staging instead joins `chat_calls` by call ID and checks membership against `chat_calls.conversation_id`. Verify this in isolated tests before selecting the canonical predicate.

The public helper `public.credichat_member_profile_ids(uuid[])` has different grants between environments; the respective policies currently use the private helper in Production and the public helper in Staging. Validate both the helper definition and its intended EXECUTE grant before changing either one.

### Other policy differences

The Production-only `tax_collections_deny_clients` policy is PERMISSIVE with `USING (false)`; both projects also have the owner-read policy, RLS is enabled, and there is no corresponding client INSERT policy. The extra false policy should not be treated as proof that Production has stronger INSERT protection. Effective behavior must be assessed from all policies plus table grants.

The admin-read branches for affiliate clicks and B2B crypto intents should be classified as an explicit access-policy decision: whether platform administrators are intended to read these operational records. Do not silently add or remove that branch during parity work.

## 4. Trigger function differences

Staging has one extra public trigger:

- `credi_live_poll_vote_mode` on `chat_live_poll_votes`, executing `private.credi_live_enforce_poll_vote_mode()`. Preserve it as part of the Staging LIVE behavior; do not remove it to equalize trigger counts.

Several trigger function hashes differ. Inspection of their definitions shows that some differences are formatting-only (for example `set_updated_at`, `set_social_updated_at`, `touch_credi_jobs_updated_at`, and `validate_kyb_ubo_ownership_sum`). Two differences deserve functional/security review:

1. `public.prevent_affiliate_self_referral()` is `SECURITY DEFINER` in Production but invoker-security in Staging. Because this trigger reads `public.affiliates` under RLS, the Staging invoker may not see another user's affiliate row. This creates a credible risk that the self-referral check is ineffective for a buyer who does not own the affiliate row. Verify using an isolated restore and tests for both owner and non-owner callers.
2. `private.enforce_posted_wallet_journal_balance()` is `SECURITY DEFINER` with an empty search path in both projects, but the bodies differ: Production derives the journal ID with `coalesce(NEW.journal_id, OLD.journal_id)`; Staging branches explicitly on `TG_OP='DELETE'`. The ordinary balance/currency checks are aligned in intent; test INSERT, UPDATE, DELETE and journal state transitions on disposable restored data before standardizing.

## 5. Priority classification

| Priority | Finding | Required evidence before change |
|---|---|---|
| P1 | Staging Chat policies call a public helper without authenticated EXECUTE | Restored Staging runtime test as authenticated; compare exact policy OIDs, function ACLs and behavior |
| P1 | Production Chat participant policy passes call ID where helper expects conversation ID | Isolated call/member fixtures and expected allow/deny matrix |
| P1 | Staging self-referral trigger is invoker-security while Production is definer-security | Isolated RLS tests using buyer, affiliate owner, and unrelated user |
| P1 | Wallet journal trigger bodies differ | Disposable transaction tests for INSERT/UPDATE/DELETE and posted/unposted journals |
| P1/P2 | Staging applies stricter LIVE product/store checks than Production | Product decision and tests for inactive, zero-stock, foreign-vendor and active vendor-owned products |
| P2 | Production-only admin read branches for affiliate clicks and B2B crypto intents | Explicit platform-admin support/access policy |
| P2 | Staging-only public spatial bucket and four object policies | Product privacy decision and object inventory; preserve until decided |
| P2 | Realtime internal publication membership differs | Confirm Supabase platform requirement; do not blindly copy |

P1 denotes a potential functional/security/financial integrity blocker. Priority is a review classification, not a confirmed exploit or runtime incident.

## 6. Required next sequence

1. **Historical SQL recovery is complete.** The 14 remote records are mapped to 8 unique SQL blobs archived under `docs/recovered-sql-history/`; all six Production/Staging version pairs were proven byte-identical by matching Git blob SHA and fetched content. The provenance manifest records source branches and hashes. The archive is outside `supabase/migrations/` and must remain evidence-only.
2. Complete the effect mapping for the 12 Production-only and 33 Staging-only version IDs against the restored catalogs; source recovery does not prove which DDL effects are still present.
3. Produce isolated database backups and restore both projects to separate disposable local targets; record PostgreSQL/tool versions, checksums and restore logs. The owning Supabase organization is currently on the Free plan, so do not assume automatic daily platform backups exist.
4. Separately export and validate Storage object bodies, bucket configuration, Edge Function source, Auth/provider configuration, secrets inventory (names only in reports), Realtime membership and platform settings. Database dumps do not contain Storage object bodies or all platform configuration.
5. Re-run the RLS, helper ACL, trigger, wallet/ledger, Checkout, KYC, Storage and LIVE write-path test matrices on the restored copies.
6. Produce a reviewed Staging-only migration plan that preserves all 14 Staging-only tables, the spatial bucket, the LIVE policies, and the vote-mode trigger unless a separately approved product decision changes them.
7. Reconcile only after restore evidence and explicit approval. Production remains read-only and outside this remediation.

## 7. Repository CI snapshot

PR #124 remained open and unmerged at the inspected head `3e997b0400b02bed078d15de540bfce77404b935`.

At that head, marketplace security, dependency security, CodeQL and secret detection had succeeded; CI was still in progress; Preview Gate was pending. The separate Vercel status context reported `build-rate-limit`, while the Vercel Deployments context reported success. These are separate signals: a successful Vercel deployment context does not clear the failed/pending Preview Gate. No claim is made that Preview E2E or production deployment passed.

## 7. Historical SQL recovery status — complete

The historical SQL sources are now recovered and archived:

- 6 version pairs (12 remote history rows) have byte-identical SQL across Production/Staging, with matching Git blob SHA for each pair.
- 2 additional Staging-only SQL sources were recovered: `20261126224746_provision_compliance_and_marketplace_storage_buckets.sql` and `20261130123250_credi_spatial_assets.sql`.
- The 8 unique files are in `docs/recovered-sql-history/`, not `supabase/migrations/`.
- See `docs/recovered-sql-history/README.md` for source branches, SHA-1 blob hashes, byte counts and remote version mapping.

This completes source recovery, **not** chronological execution proof or schema-effect verification. The local SHA-256 backup manifest and isolated restore are still pending.

## Final invariant

**Production remains read-only. Staging remains unchanged. No migration, migration repair, DDL, DML, fixture, Auth user, wallet/order operation, LIVE provider operation, or R2 activation was performed during this inspection. Backup and restore verification remain outstanding.**
