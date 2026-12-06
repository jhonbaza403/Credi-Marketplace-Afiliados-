# CREDI — Migration and Database Drift Snapshot (2026-12-05)

## Executive status

**BLOCKED — do not seed Staging or apply migrations yet.** The current repository branch, Production and Staging do not share one migration history. Both Supabase projects are healthy, but their applied histories and public-schema inventories differ. This document replaces the earlier snapshot, which is stale.

| Source | Applied migrations / SQL files | Public tables | RLS disabled |
|---|---:|---:|---:|
| Repository branch `feat/credi-livekit-multitransport-mainline-20261205` | 255 SQL files | — | — |
| Production `fusnmvmveqdzmzohhlzm` | 231 applied | 165 | 0 |
| Staging `yjxybhpubxhblfyfzlmk` | 252 applied | 179 | 0 |

Projects checked: Production and Staging both returned `ACTIVE_HEALTHY`. The table inventory tool reported RLS enabled on every listed public table in both projects. This is an inventory result, not a proof that every RLS policy is correct.

## 1. Repository migrations absent from Production

These 30 local versions are not recorded as applied in Production. The `staging applied` column shows whether the same exact version is recorded in Staging.

| Version | Migration | Staging applied |
|---|---|---|
| `20260924134300` | wallet_journals_and_refund_schema | yes |
| `20260924134854` | settlement_account_bindings_base | yes |
| `20260924134855` | settlement_audit_base | yes |
| `20261002010000` | marketing_ads_and_audiences_core | yes |
| `20261002020000` | profile_verification_photos | yes |
| `20261002030000` | marketing_metrics_and_social_integrations | yes |
| `20261002040000` | restore_financial_trigger_functions | yes |
| `20261003020000` | ai_sessions_core | yes |
| `20261012080000` | guard_social_moderation_fields | yes |
| `20261012150000` | enable_live_realtime_publication | yes |
| `20261031183000` | credi_professional_jobs_and_profiles | yes |
| `20261101090000` | credi_secure_chat_groups | yes |
| `20261102100000` | social_feed_preferences | yes |
| `20261104040000` | restore_preview_commerce_rls_acl_parity | yes |
| `20261104040100` | harden_trigger_function_search_paths | yes |
| `20261104040200` | restore_credi_live_commerce_schema | yes |
| `20261104040300` | platform_owner_profile_guard | yes |
| `20261104040400` | fix_credi_pin_generation | yes |
| `20261104040500` | restore_missing_preview_private_helpers | yes |
| `20261104040600` | restore_private_identity_profile_photos | yes |
| `20261106130555` | index_uncovered_foreign_keys_reconciliation | yes |
| `20261106130610` | restrict_private_operational_tables | yes |
| `20261106130629` | restrict_anon_operation_timeline | yes |
| `20261201120000` | credi_affiliate_referral_events | no |
| `20261201130000` | credi_affiliate_commission_override_guard | no |
| `20261203030943` | credi_live_studio_modules | yes |
| `20261203031117` | live_studio_advisor_hardening | yes |
| `20261205210000` | credi_live_studio_write_path_hardening | no |
| `20261205220000` | credi_affiliate_commission_override_insert_guard | no |
| `20261205230000` | credi_live_webhook_idempotency | no |

## 2. Repository migrations absent from Staging

These 11 repository versions are not recorded in Staging. Six are already recorded in Production; five are not recorded in either environment.

| Version | Migration | Production applied |
|---|---|---|
| `20261106123959` | production_professional_network_and_feed_preferences | yes |
| `20261106130450` | credi_secure_chat_groups_reconciliation | yes |
| `20261106130552` | index_uncovered_foreign_keys_reconciliation | yes |
| `20261106130607` | restrict_private_operational_tables | yes |
| `20261106131032` | fix_order_status_history_trigger_schema | yes |
| `20261106131148` | align_live_room_description_not_null | yes |
| `20261201120000` | credi_affiliate_referral_events | no |
| `20261201130000` | credi_affiliate_commission_override_guard | no |
| `20261205210000` | credi_live_studio_write_path_hardening | no |
| `20261205220000` | credi_affiliate_commission_override_insert_guard | no |
| `20261205230000` | credi_live_webhook_idempotency | no |

## 3. Applied database versions missing from the repository branch

Production has six recorded versions that do not exist as exact version prefixes in the current repository directory:

- `20261126224654` — align_client_table_privileges
- `20261126225508` — align_social_advertising_rls_contract
- `20261126225519` — fix_wallet_refund_rpc_security_parity
- `20261126225548` — align_checkout_legacy_rpc
- `20261126225559` — fix_kyc_private_storage_contract
- `20261126225706` — fix_kyc_case_variable_ambiguity

Staging has eight recorded versions absent from the repository branch and one same-version naming mismatch:

- `20260924134300` — wallet_journals_and_refund_schema
- `20260924134854` — settlement_account_bindings_base
- `20260924134855` — settlement_audit_base
- `20261002010000` — marketing_ads_and_audiences_core
- `20261002020000` — profile_verification_photos
- `20261002030000` — marketing_metrics_and_social_integrations
- `20261002040000` — restore_financial_trigger_functions
- `20261003020000` — ai_sessions_core
- `20261012080000` — guard_social_moderation_fields
- `20261012150000` — enable_live_realtime_publication
- `20261031183000` — credi_professional_jobs_and_profiles
- `20261101090000` — credi_secure_chat_groups
- `20261102100000` — social_feed_preferences
- `20261104040000` — restore_preview_commerce_rls_acl_parity
- `20261104040100` — harden_trigger_function_search_paths
- `20261104040200` — restore_credi_live_commerce_schema
- `20261104040300` — platform_owner_profile_guard
- `20261104040400` — fix_credi_pin_generation
- `20261104040500` — restore_missing_preview_private_helpers
- `20261104040600` — restore_private_identity_profile_photos
- `20261106130555` — index_uncovered_foreign_keys_reconciliation
- `20261106130610` — restrict_private_operational_tables
- `20261106130629` — restrict_anon_operation_timeline
- `20261126224643` — align_client_table_privileges
- `20261126224746` — provision_compliance_and_marketplace_storage_buckets
- `20261126225456` — align_social_advertising_rls_contract
- `20261126225518` — fix_wallet_refund_rpc_security_parity
- `20261126225547` — align_checkout_legacy_rpc
- `20261126225557` — fix_kyc_private_storage_contract
- `20261126225704` — fix_kyc_case_variable_ambiguity
- `20261130123250` — credi_spatial_assets
- `20261203030943` — recorded as `20261202120000_credi_live_studio_modules`
- `20261203031117` — live_studio_advisor_hardening

The eight missing versions and one naming mismatch above may be historical migrations that were renamed, retimestamped, superseded or omitted from the branch. They must be mapped to SQL content and resulting schema before any history repair.

## 4. Database advisor snapshot

### Production

- Security: 6 warning-level callable `SECURITY DEFINER` functions, plus leaked-password protection disabled (the current project plan may constrain this setting).
- Performance: 4 multiple-permissive-policy findings across advertisements, feed_posts, reels and stories.
- Performance also reported 391 unused indexes (informational; not a reason to drop them without workload evidence).

### Staging

- Security: 19 warning-level callable `SECURITY DEFINER` functions.
- Performance: 4 multiple-permissive-policy findings across advertisements, feed_posts, reels and stories; 2 duplicate-index findings on idempotency_keys and order_status_history.
- Performance also reported 415 unused indexes (informational; do not bulk-delete).

The warnings require inspection of function bodies, caller contracts, grants, RLS policy predicates and migrations. Do not blanket-revoke RPCs or drop indexes: some SECURITY DEFINER functions may be intentional, and some indexes may be needed for production workloads not yet exercised.

## 5. Safe reconciliation sequence

1. Take and verify schema/data backups for both existing projects before DDL. Keep Production read-only during this work.
2. Retrieve every SQL file implicated above from the branch and identify any historical SQL that exists only in applied Staging/Production histories.
3. Compare normalized SQL, function definitions, triggers, policies, grants, storage buckets, publications and schema objects. Exact version equality is necessary for the current gate but does not prove schema equivalence.
4. Build a migration mapping table: same SQL/different timestamp, SQL absent from branch, local-only not applied, and environment-specific change. Preserve every intentional Preview-only change.
5. Produce a reviewed, ordered Staging reconciliation plan and test it against a disposable database snapshot or isolated clone before applying it to the existing Staging project.
6. Apply only reviewed, idempotent changes to Staging, then verify schema/catalog state and rerun the read-only migration parity gate.
7. Only after Staging parity and backup verification, continue with E2E fixture provisioning. Production migration planning is a separate, reviewed release and must not be coupled to test seeding.

## 6. What was not changed

This inspection was read-only. No SQL, migration, seed, Auth user, conversation, payment, wallet ledger, LIVE provider session, or Production data was written. Do not run `migration repair`, `db push`, `migration up`, or fixture provisioning until the reconciliation plan has been reviewed and backups verified.
