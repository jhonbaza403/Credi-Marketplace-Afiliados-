# CREDI Staging Migration Reconciliation

## Snapshot

- Checked project: `credi-preview-isolated` (`yjxybhpubxhblfyfzlmk`).
- Project status at inspection: `ACTIVE_HEALTHY`.
- Applied migration records reported by Supabase: 252.
- Migration SQL files on PR #124 branch `bfddbb8c4625cd9b6b7ac3782727c927cc539c86`: 255.
- Repository-only versions: 11.
- Preview-only versions: 8.

**Status: BLOCKED — migration history diverges.** This is not a simple three-file backlog. The two sides contain migration versions absent from the other side. The Staging workflow now fails before fixture writes if the version sets are not identical.

## Repository-only migration versions

| Version | File |
|---|---|
| `20261106123959` | `20261106123959_production_professional_network_and_feed_preferences.sql` |
| `20261106130450` | `20261106130450_credi_secure_chat_groups_reconciliation.sql` |
| `20261106130552` | `20261106130552_index_uncovered_foreign_keys_reconciliation.sql` |
| `20261106130607` | `20261106130607_restrict_private_operational_tables.sql` |
| `20261106131032` | `20261106131032_fix_order_status_history_trigger_schema.sql` |
| `20261106131148` | `20261106131148_align_live_room_description_not_null.sql` |
| `20261201120000` | `20261201120000_credi_affiliate_referral_events.sql` |
| `20261201130000` | `20261201130000_credi_affiliate_commission_override_guard.sql` |
| `20261205210000` | `20261205210000_credi_live_studio_write_path_hardening.sql` |
| `20261205220000` | `20261205220000_credi_affiliate_commission_override_insert_guard.sql` |
| `20261205230000` | `20261205230000_credi_live_webhook_idempotency.sql` |

## Preview-only migration versions

| Version | Recorded migration name |
|---|---|
| `20261126224643` | `align_client_table_privileges` |
| `20261126224746` | `provision_compliance_and_marketplace_storage_buckets` |
| `20261126225456` | `align_social_advertising_rls_contract` |
| `20261126225518` | `fix_wallet_refund_rpc_security_parity` |
| `20261126225547` | `align_checkout_legacy_rpc` |
| `20261126225557` | `fix_kyc_private_storage_contract` |
| `20261126225704` | `fix_kyc_case_variable_ambiguity` |
| `20261130123250` | `credi_spatial_assets` |

## Required reconciliation

1. Review the SQL content and intent of every Preview-only migration. Preserve changes that are intentional; do not mark them reverted merely to make counts match.
2. Review every repository-only migration in order, including security hardening, order history and LIVE schema changes.
3. Compare the actual Preview schema with the branch schema. Matching migration version sets do not prove that the SQL contents or schema are identical.
4. Prepare an ordered, reviewed reconciliation plan and backups before applying any DDL. Keep Production completely out of this operation.
5. Only after an explicitly approved Staging reconciliation, rerun the read-only migration parity gate and provision fixtures.

## Read-only Supabase findings

- The project is healthy and contains the existing profile, order, conversation, chat-call, LIVE room and operation-event tables required by the proposed fixture flow.
- Relevant tables have RLS enabled.
- Supabase issues inspection reported warning-level findings: 19 callable `SECURITY DEFINER` functions, 2 duplicate-index cases and 4 tables with multiple permissive `SELECT` policies. These require contract-by-contract review; do not revoke or rewrite them wholesale.
- No migration, SQL write, fixture insert, account creation or schema repair was performed during this inspection.

## Gate behavior

`scripts/check-staging-migration-parity.mjs` uses Supabase CLI 3.5.0 `migration list` with the Staging database URL. It is read-only and compares migration version sets. It never runs `migration repair`, `migration up`, `db push`, or applies SQL. A divergence exits non-zero before `scripts/provision-staging-e2e.mjs --apply`.
