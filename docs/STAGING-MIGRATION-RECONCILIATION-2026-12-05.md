# CREDI — Migration and Database Drift Snapshot (2026-12-05)
> **Superseded snapshot notice (2026-12-08):** This file preserves the historical 2026-12-05 comparison. Its repository counts and Staging drift totals are no longer current. The latest read-only comparison was run against `integration/credi-livekit-mainline-20261208` at commit `82f75216837883d54dcf0d0eafcd6023995c61d4`; see `STAGING-MIGRATION-AUDIT-2026-12-08.md` for the current exact version sets. Do not use the historical counts below as the current migration gate.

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

Staging has eight recorded versions absent from the repository branch:

- `20261126224643` — align_client_table_privileges
- `20261126224746` — provision_compliance_and_marketplace_storage_buckets
- `20261126225456` — align_social_advertising_rls_contract
- `20261126225518` — fix_wallet_refund_rpc_security_parity
- `20261126225547` — align_checkout_legacy_rpc
- `20261126225557` — fix_kyc_private_storage_contract
- `20261126225704` — fix_kyc_case_variable_ambiguity
- `20261130123250` — credi_spatial_assets

Staging also records version `20261203030943` under the name `20261202120000_credi_live_studio_modules`, while the repository uses the same version prefix with the name `credi_live_studio_modules`. Treat this as a naming/history mismatch that requires SQL and schema inspection, not as proof that the migration is absent.

## 4. Public-schema table inventory difference

The read-only public table inventory found 165 Production tables and 179 Staging tables. Every Production public table was also present in Staging; no Production-only public table was found. Staging has these 14 additional tables:

- `public.product_spatial_assets`
- `public.chat_live_guest_invites`
- `public.chat_live_guests`
- `public.chat_live_polls`
- `public.chat_live_poll_options`
- `public.chat_live_poll_votes`
- `public.chat_live_questions`
- `public.chat_live_moderation_actions`
- `public.chat_live_moderation_restrictions`
- `public.chat_live_scenes`
- `public.chat_live_scene_sources`
- `public.chat_live_recordings`
- `public.chat_live_metric_events`
- `public.chat_live_metric_snapshots`

All listed public tables in both projects had RLS enabled. This table-name inventory does not compare columns, constraints, indexes, policies, grants, triggers, functions, Storage objects or Realtime publication membership. In particular, the extra Staging tables align with the spatial/LIVE feature work and must not be discarded just to force table counts to match.

## 5. Database advisor snapshot

### Production

- Security: 6 warning-level callable `SECURITY DEFINER` functions, plus leaked-password protection disabled (the current project plan may constrain this setting).
- Performance: 4 multiple-permissive-policy findings across advertisements, feed_posts, reels and stories.
- Performance also reported 391 unused indexes (informational; not a reason to drop them without workload evidence).

### Staging

- Security: 19 warning-level callable `SECURITY DEFINER` functions.
- Performance: 4 multiple-permissive-policy findings across advertisements, feed_posts, reels and stories; 2 duplicate-index findings on idempotency_keys and order_status_history.
- Performance also reported 415 unused indexes (informational; do not bulk-delete).

The warnings require inspection of function bodies, caller contracts, grants, RLS policy predicates and migrations. Do not blanket-revoke RPCs or drop indexes: some SECURITY DEFINER functions may be intentional, and some indexes may be needed for production workloads not yet exercised.

## 6. Live catalog comparison (read-only)

A second comparison queried the live PostgreSQL catalogs directly in both projects. It compared public table column definitions, constraints, indexes, RLS policy expressions, triggers, and function-definition hashes.

- The table/column/constraint comparison found **no column-definition or constraint-definition differences** among the 165 Production public tables that also exist in Staging.
- Staging has the 14 additional LIVE/spatial tables listed above. Production has no public table absent from Staging.
- Across shared public tables, **29 table objects differ in at least one of indexes, policies or triggers**:
  - 8 tables have index-definition differences.
  - 18 tables have RLS policy differences.
  - 10 tables have trigger differences.
  - These groups overlap; they are not additive.
- Both projects expose 100 public functions by signature, but **48 function signatures differ by presence or definition hash**:
  - Production-only: `pay_settlement_allocation(uuid,text)`, `reverse_settlement_allocation(uuid,text,text)`.
  - Staging-only: `cast_live_poll_vote(uuid,uuid)`, `credi_live_accept_guest_invite(text)`.
  - The remaining 44 differences are same-signature function bodies that are not byte-identical.
- Every inspected public table has RLS enabled. The catalog also reports `FORCE ROW LEVEL SECURITY = false` for these tables. This is normal for many Supabase designs but means table owners and privileged roles can bypass RLS; it is not proof of correct policy behavior.
- These catalog comparisons are stronger than table-name matching, but they do not yet compare every schema outside public, role grants/default privileges, publication membership, Storage bucket configuration/object policies, Auth settings, secrets, or application-level behavior.

### Implications

1. **Do not mark all missing migrations as applied.** The function drift includes settlement functions in Production that are absent from Staging, and LIVE guest/poll functions in Staging that are absent from Production. Blind `migration repair` would conceal real functional differences.
2. **Do not delete the 14 Staging-only tables.** Their presence is paired with Staging-only LIVE functions; first capture the owning SQL, grants, policies, dependencies and application callers, then formalize the intended feature set.
3. **Do not copy the full Staging schema into Production.** Production-only settlement functions may be financially significant; they must be retained and reconciled deliberately.
4. **Do not assume a migration name edit fixes a checksum.** Supabase migration history stores version/name metadata; the exact SQL and resulting catalog state must be reviewed. The Staging row at version `20261203030943` is named `20261202120000_credi_live_studio_modules`, while the repository file uses `credi_live_studio_modules`. Preserve the remote record until its SQL provenance is established.

## 7. Recovery of the four environment-exclusive RPC definitions

The live function definitions were retrieved read-only from the existing projects:

- Production-only `public.pay_settlement_allocation(uuid,text)` and `public.reverse_settlement_allocation(uuid,text,text)` were recovered from Production. Both are `SECURITY DEFINER`, use `search_path = public`, require an authenticated platform-owner profile, call private rate-limit/journal-validation helpers, and write settlement journals, ledger entries, wallet balances, allocation status and payout audit records. These are money-moving operations. **Do not copy or deploy them as-is.** Before they can become canonical repository migrations, they require a security review (empty/fixed search path with schema-qualified objects, exact EXECUTE grants, concurrency/idempotency review, and test coverage against an isolated Staging database). Production remains unchanged.
- Staging-only `public.cast_live_poll_vote(uuid,uuid)` and `public.credi_live_accept_guest_invite(text)` are thin invoker wrappers delegating to private-schema implementations. They are consistent with the LIVE Studio feature surface; their underlying private function definitions, grants and RLS contracts must be captured together before deciding whether the wrappers belong in the canonical migration.
- The 14 Staging-only LIVE/spatial tables and the two Staging-only wrapper functions are evidence of an intentional feature delta, not orphaned test debris. The repository already contains the LIVE Studio migration files at versions `20261203030943` and `20261203031117`; their remote Staging history records those versions, with the first carrying a noncanonical name string. Preserve the feature and resolve the history label after SQL provenance is established.

No new migration was created from these definitions yet: doing so without reviewing private helper definitions, grants, trigger dependencies, and backup/recovery readiness would risk introducing a privileged financial RPC or an incomplete LIVE contract into the canonical migration stream.

## 8. Safe reconciliation sequence

1. Take and verify schema/data backups for both existing projects before DDL. Keep Production read-only during this work.
2. Retrieve every SQL file implicated above from the branch and identify any historical SQL that exists only in applied Staging/Production histories.
3. Compare normalized SQL, function definitions, triggers, policies, grants, storage buckets, publications and schema objects. Exact version equality is necessary for the current gate but does not prove schema equivalence.
4. Build a migration mapping table: same SQL/different timestamp, SQL absent from branch, local-only not applied, and environment-specific change. Preserve every intentional Preview-only change.
5. Produce a reviewed, ordered Staging reconciliation plan and test it against a disposable database snapshot or isolated clone before applying it to the existing Staging project.
6. Apply only reviewed, idempotent changes to Staging, then verify schema/catalog state and rerun the read-only migration parity gate.
7. Only after Staging parity and backup verification, continue with E2E fixture provisioning. Production migration planning is a separate, reviewed release and must not be coupled to test seeding.

## 9. What was not changed

This inspection was read-only. No SQL, migration, seed, Auth user, conversation, payment, wallet ledger, LIVE provider session, or Production data was written. Do not run `migration repair`, `db push`, `migration up`, or fixture provisioning until the reconciliation plan has been reviewed and backups verified.
