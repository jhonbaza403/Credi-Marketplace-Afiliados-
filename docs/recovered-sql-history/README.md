# Recovered historical SQL sources — CREDI

## Purpose and execution safety

This directory preserves source SQL for remote migration-history rows that have no same-version SQL file in the current branch.

**These files are evidence archives, not executable migration inputs.** They are stored under `docs/recovered-sql-history/`, deliberately outside `supabase/migrations/`. Do not move them into the active migration directory, execute them, replay them, or run `migration repair` based on this archive alone.

The live database projects were not changed while recovering these sources:

- Production: `fusnmvmveqdzmzohhlzm`
- Staging: `yjxybhpubxhblfyfzlmk`

## Recovery result

The 14 remote history rows (6 Production + 8 Staging) map to **8 unique SQL source blobs**:

- Six name/version pairs have byte-identical SQL across Production and Staging: the two versioned files in the historical source branch share the exact same Git blob SHA for each pair.
- Two additional sources are Staging-only: the Storage bucket provisioning migration and the spatial-assets migration.

This establishes **source-file recovery and byte identity for the six paired migrations**. It does not prove that the migration's effect is still present, that it ran successfully in the order assumed, or that its effects are identical to the current catalog. Catalog reconciliation and restored-copy testing remain separate gates.

## Historical source provenance

### Paired Production/Staging records

Historical source branch: `fix/production-preview-feature-parity-20261105`

Observed branch head at recovery: `42d5f5c9dffe83f36dfa2df4b0f68356387324c2` (2026-11-26).

| Production remote record | Staging remote record | Archived SQL file | Git blob SHA | Exact content identity |
|---|---|---|---|---|
| `20261126224654 align_client_table_privileges` | `20261126224643 align_client_table_privileges` | `20261126224643_align_client_table_privileges.sql` | `1ff9b13ae79cac4be4d0f5a8ca3245e88a9c2e0a` | Yes |
| `20261126225508 align_social_advertising_rls_contract` | `20261126225456 align_social_advertising_rls_contract` | `20261126225456_align_social_advertising_rls_contract.sql` | `35f6318a3364673196841eac367c51232360da08` | Yes |
| `20261126225519 fix_wallet_refund_rpc_security_parity` | `20261126225518 fix_wallet_refund_rpc_security_parity` | `20261126225518_fix_wallet_refund_rpc_security_parity.sql` | `9c73411d3614f1b9df99bbbc52462f44840b7e74` | Yes |
| `20261126225548 align_checkout_legacy_rpc` | `20261126225547 align_checkout_legacy_rpc` | `20261126225547_align_checkout_legacy_rpc.sql` | `e19e12aae1b563d0fc69e1dc5cdb0952dd70630f` | Yes |
| `20261126225559 fix_kyc_private_storage_contract` | `20261126225557 fix_kyc_private_storage_contract` | `20261126225557_fix_kyc_private_storage_contract.sql` | `3a3ffacb8022a572c2622ac516a8bbaa6d9ee91a` | Yes |
| `20261126225706 fix_kyc_case_variable_ambiguity` | `20261126225704 fix_kyc_case_variable_ambiguity` | `20261126225704_fix_kyc_case_variable_ambiguity.sql` | `477b3b19d5977bfdeaea0aa740b5a3c1f63c6b49` | Yes |

For each row above, both timestamped names were present in the historical migration directory and pointed to the same Git blob SHA. The archive keeps one copy per unique byte sequence, with both remote records mapped explicitly.

### Staging-only sources

| Staging remote record | Archived SQL file | Git blob SHA | Historical branch |
|---|---|---|---|
| `20261126224746 provision_compliance_and_marketplace_storage_buckets` | `20261126224746_provision_compliance_and_marketplace_storage_buckets.sql` | `53c843fef37aa1873aa3cbc368ab00686aa8100f` | `fix/production-preview-feature-parity-20261105` |
| `20261130123250 credi_spatial_assets` | `20261130123250_credi_spatial_assets.sql` | `003356a40261d72fc987ac5ad30209474704781e` | `feat/credi-spatial-engine` |

The spatial source branch head observed at recovery was `cc6855138738c6c617eda37dfd693bf5ee6b1f76` (2026-12-01).

## Source links

- [Historical parity branch](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/tree/fix/production-preview-feature-parity-20261105/supabase/migrations)
- [Spatial engine migration source](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/blob/feat/credi-spatial-engine/supabase/migrations/20261130123250_credi_spatial_assets.sql)
- [Current recovery archive](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/tree/feat/credi-livekit-multitransport-mainline-20261205/docs/recovered-sql-history)

## Required verification after recovery

1. Diff each archived SQL against a disposable restored copy's catalog to determine which effects are already present, partially present, or absent.
2. Check dependencies, grants, RLS policy semantics, trigger definitions, Storage bucket settings, and object policies before planning any replay.
3. For the Storage provisioning migration, inspect its `ON CONFLICT DO NOTHING` behavior and guard block. Do not treat it as a bucket-convergence script.
4. For the spatial migration, compare its `ON CONFLICT DO UPDATE` bucket clause against current Staging configuration and its existing objects. Preserve current Staging state.
5. Produce per-source SHA-256 checksums in the local recovery evidence package and retain the original Git blob SHAs in this manifest.
6. Only after a verified backup and successful isolated restore may a separate Staging-only rollout plan be proposed. No Production migration or history repair is authorized by this recovery.

## Current gate

- Historical SQL source recovery: **complete for all 14 remote history rows**.
- Exact SQL identity for the six version pairs: **confirmed by matching Git blob SHA and fetched content**.
- Local SHA-256 manifest: **pending local download/checksum generation**.
- Backup and restore: **not yet verified**.
- Staging DDL, migration repair, seed and E2E: **blocked**.
- Production: **read-only**.
