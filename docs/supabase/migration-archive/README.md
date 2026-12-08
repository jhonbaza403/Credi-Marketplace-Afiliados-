# Supabase migration source archive

This directory preserves SQL sources already represented in one or more Supabase migration ledgers under environment-specific version IDs. Files end in `.sql.disabled` and remain under `docs/`, outside `supabase/migrations/`, so deployment tooling cannot replay them.

Do not move these files into the active migration directory without an environment-specific schema diff, validated PostgreSQL and Storage backups, a reviewed plan, restore test and explicit approval. The migration ledger records version/name, not an SQL checksum. A matching Git blob proves the recovered source files are identical to one another, not independently that those exact bytes were executed.

Recovered sources:
- `20261126224643_align_client_table_privileges.sql.disabled` — blob `1ff9b13ae79cac4be4d0f5a8ca3245e88a9c2e0a`; Staging version `20261126224643`, Production version `20261126224654`.
- `20261126224746_provision_compliance_and_marketplace_storage_buckets.sql.disabled` — blob `53c843fef37aa1873aa3cbc368ab00686aa8100f`; Staging `20261126224746`; no matching Production version.
- `20261126225456_align_social_advertising_rls_contract.sql.disabled` — blob `35f6318a3364673196841eac367c51232360da08`; Staging `20261126225456`, Production `20261126225508`.
- `20261126225518_fix_wallet_refund_rpc_security_parity.sql.disabled` — blob `9c73411d3614f1b9df99bbbc52462f44840b7e74`; Staging `20261126225518`, Production `20261126225519`.
- `20261126225547_align_checkout_legacy_rpc.sql.disabled` — blob `e19e12aae1b563d0fc69e1dc5cdb0952dd70630f`; Staging `20261126225547`, Production `20261126225548`.
- `20261126225557_fix_kyc_private_storage_contract.sql.disabled` — blob `3a3ffacb8022a572c2622ac516a8bbaa6d9ee91a`; Staging `20261126225557`, Production `20261126225559`.
- `20261126225704_fix_kyc_case_variable_ambiguity.sql.disabled` — blob `477b3b19d5977bfdeaea0aa740b5a3c1f63c6b49`; Staging `20261126225704`, Production `20261126225706`.
- `20261130123250_credi_spatial_assets.sql.disabled` — blob `003356a40261d72fc987ac5ad30209474704781e`; Staging `20261130123250`; no matching Production version.

The six Staging/Production pairs share the same Git blob SHA in the historical source branch. The two Staging-only sources remain archived pending a Production object/schema comparison. See `docs/supabase/migration-ledger-reconciliation-2026-12-07.md`.
## Current integration branch disposition — 2026-12-08

- The eight sources listed above remain archived and inactive. Their current Staging-only version prefixes are still counted as eight remote-only ledger entries because none is an active file in `supabase/migrations/`.
- Six sources have recovered Production counterparts under different applied version prefixes; two are Staging-only (Storage buckets and spatial assets).
- These Git blob SHA values identify recovered Git files. Supabase's remote migration ledger does not store SQL checksums, so the SHAs do not prove byte-for-byte execution in the remote database.
- Do not use archive presence alone to run `migration repair`, copy files to the active migrations directory, or infer full schema parity. Preserve this archive until backup/restore and disposable-branch catalog comparison are complete.

