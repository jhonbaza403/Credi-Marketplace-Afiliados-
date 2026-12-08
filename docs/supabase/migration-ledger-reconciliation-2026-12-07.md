# CREDI — Reconciliación de migraciones por entorno

**Corte:** 7 de diciembre de 2026  
**Repositorio:** `jhonbaza403/Credi-Marketplace-Afiliados-`  
**Rama comparada:** `main`  
**SHA examinado:** `30169d619695d35323f8d3489c495224405b4572`

## 1. Totales

Se compararon los 251 archivos SQL de `supabase/migrations/` con cada ledger. La versión local es el prefijo anterior al primer guion bajo, incluidos los históricos `001`–`0251`.

| Elemento | main | Staging | Production |
|---|---:|---:|---:|
| Archivos activos / registros remotos | **251** | **254** | **231** |
| Coincidencias de versión | — | **242** | **225** |
| Versiones locales sin registro remoto | — | **9** | **26** |
| Versiones remotas sin archivo de igual versión en main | — | **12** | **6** |

La diferencia de versión no demuestra por sí sola que falten los efectos de una migración; tampoco una versión coincidente certifica igualdad del esquema.

## 2. Nueve versiones locales sin registro en Staging

### Seis con efectos comprobados en Staging y versión exacta registrada en Production

| Archivo local | Equivalencia observada en Staging | Production |
|---|---|---|
| `20261106123959_production_professional_network_and_feed_preferences.sql` | Efectos repartidos entre `20261031183000_credi_professional_jobs_and_profiles` y `20261102100000_social_feed_preferences`; tablas, RLS y políticas clave presentes | Registra `20261106123959` |
| `20261106130450_credi_secure_chat_groups_reconciliation.sql` | Equivalencia con `20261101090000_credi_secure_chat_groups`; tablas de miembros/invitaciones y RLS presentes | Registra `20261106130450` |
| `20261106130552_index_uncovered_foreign_keys_reconciliation.sql` | Blob idéntico a `20261106130555_index_uncovered_foreign_keys_reconciliation` | Registra `20261106130552` |
| `20261106130607_restrict_private_operational_tables.sql` | Equivalencia con `20261106130610_restrict_private_operational_tables`; aislamiento/RLS comprobados | Registra `20261106130607` |
| `20261106131032_fix_order_status_history_trigger_schema.sql` | `record_order_status_change()` y trigger habilitado sobre orders | Registra `20261106131032` |
| `20261106131148_align_live_room_description_not_null.sql` | Columna de descripción LIVE verificada NOT NULL con default | Registra `20261106131148` |

**Acción:** no repetir estas seis en Staging. Su diferencia es de ledger, versión o división de efectos.

### Tres migraciones de afiliados sin versión en ninguno de los dos ledgers

| Archivo | Staging |
|---|---|
| `20261201120000_credi_affiliate_referral_events.sql` | No existen `affiliate_referral_events` ni `record_affiliate_referral_event` |
| `20261201130000_credi_affiliate_commission_override_guard.sql` | Falta el guard de actualización de `commission_rate_override` |
| `20261205220000_credi_affiliate_commission_override_insert_guard.sql` | Falta ampliar el guard a INSERT y UPDATE y limitar override a 0..1 |

Este lote requiere backup restaurable y comprobación de objetos en Production antes de ejecutarlo allí. El RPC de referral admite actualmente solo `click`, aunque la tabla contempla `landing`; completar ese contrato antes de activar productores.

## 3. Doce registros remotos de Staging sin versión igual en main

### Ocho fuentes históricas recuperadas

Se localizaron y archivaron como `.sql.disabled` en `docs/supabase/migration-archive/`, fuera de la carpeta activa de migraciones.

| Versión Staging | Fuente | Git blob | Versión Production |
|---|---|---|---|
| `20261126224643` | `align_client_table_privileges` | `1ff9b13ae79cac4be4d0f5a8ca3245e88a9c2e0a` | `20261126224654` |
| `20261126224746` | `provision_compliance_and_marketplace_storage_buckets` | `53c843fef37aa1873aa3cbc368ab00686aa8100f` | Sin versión coincidente |
| `20261126225456` | `align_social_advertising_rls_contract` | `35f6318a3364673196841eac367c51232360da08` | `20261126225508` |
| `20261126225518` | `fix_wallet_refund_rpc_security_parity` | `9c73411d3614f1b9df99bbbc52462f44840b7e74` | `20261126225519` |
| `20261126225547` | `align_checkout_legacy_rpc` | `e19e12aae1b563d0fc69e1dc5cdb0952dd70630f` | `20261126225548` |
| `20261126225557` | `fix_kyc_private_storage_contract` | `3a3ffacb8022a572c2622ac516a8bbaa6d9ee91a` | `20261126225559` |
| `20261126225704` | `fix_kyc_case_variable_ambiguity` | `477b3b19d5977bfdeaea0aa740b5a3c1f63c6b49` | `20261126225706` |
| `20261130123250` | `credi_spatial_assets` | `003356a40261d72fc987ac5ad30209474704781e` | Sin versión coincidente |

Los seis pares Staging/Production comparten Git blob SHA exacto en la rama histórica. Esto confirma identidad entre las fuentes recuperadas, no por sí solo igualdad con los bytes que ejecutó la base: el ledger no almacena checksum del SQL aplicado.

### Cuatro migraciones LIVE de PR #124

| Versión Staging | Archivo en PR #124 | Git blob |
|---|---|---|
| `20261203030943` | `20261203030943_credi_live_studio_modules.sql` | `a0eb4cb42ef826ff3fe430c58e2927e86d9b6267` |
| `20261203031117` | `20261203031117_live_studio_advisor_hardening.sql` | `0b95535e14d5915c16a717b9ab554f071496f70e` |
| `20261207132940` | `20261207132940_credi_live_studio_write_path_hardening.sql` | `9865880b8cb497df2c44ed5d576349f15445614d` |
| `20261207132955` | `20261207132955_credi_live_webhook_idempotency.sql` | `92d9f6c650ea171da1fb9de2819d4806675ee29f` |

Estas cuatro están en la rama de PR #124 y en el ledger Staging, no en Production. Su presencia no certifica emisión LIVE real, transporte, grabación, R2, webhooks o replay.

## 4. Veintiséis versiones locales sin registro en Production

Estas versiones de main no figuran en el ledger Production. Tres corresponden al lote de afiliados. Las otras 23 requieren comparar efectos con el catálogo de Production antes de calificarlas como ausentes:

- `20260924134300_wallet_journals_and_refund_schema.sql`
- `20260924134854_settlement_account_bindings_base.sql`
- `20260924134855_settlement_audit_base.sql`
- `20261002010000_marketing_ads_and_audiences_core.sql`
- `20261002020000_profile_verification_photos.sql`
- `20261002030000_marketing_metrics_and_social_integrations.sql`
- `20261002040000_restore_financial_trigger_functions.sql`
- `20261003020000_ai_sessions_core.sql`
- `20261012080000_guard_social_moderation_fields.sql`
- `20261012150000_enable_live_realtime_publication.sql`
- `20261031183000_credi_professional_jobs_and_profiles.sql`
- `20261101090000_credi_secure_chat_groups.sql`
- `20261102100000_social_feed_preferences.sql`
- `20261104040000_restore_preview_commerce_rls_acl_parity.sql`
- `20261104040100_harden_trigger_function_search_paths.sql`
- `20261104040200_restore_credi_live_commerce_schema.sql`
- `20261104040300_platform_owner_profile_guard.sql`
- `20261104040400_fix_credi_pin_generation.sql`
- `20261104040500_restore_missing_preview_private_helpers.sql`
- `20261104040600_restore_private_identity_profile_photos.sql`
- `20261106130555_index_uncovered_foreign_keys_reconciliation.sql`
- `20261106130610_restrict_private_operational_tables.sql`
- `20261106130629_restrict_anon_operation_timeline.sql`

Production reportó anteriormente `MIGRATIONS_FAILED`; no se ejecutó repair, reset ni migración. Sus seis registros remotos sin versión igual en main son los pares alternativos documentados en la tabla de fuentes históricas.

## 5. Secuencia segura pendiente

1. Crear dump PostgreSQL custom-format, schema dump, ledger, conteos, restore-list y hashes; restaurar en instancia aislada.
2. Respaldar todos los binarios Storage con inventario bucket/objeto, SHA-256 y prueba de integridad/restauración.
3. Congelar cambios de esquema y comparar tablas, columnas, funciones, triggers, policies y grants para las 23 diferencias de Production y las dos fuentes Staging-only.
4. Mantener archivados los archivos `.sql.disabled`; no reejecutarlos.
5. Resolver PR #124, #125 y #127 según sus checks y dependencias. No promover a Production solo por compilar.
6. Probar el lote afiliado en base aislada y, tras backup/restore drill, ejecutarlo primero en Staging y verificar tablas, RPC, triggers, ACL y pruebas negativas.
7. Cerrar las brechas de seguridad y certificar los 23 recorridos E2E antes de valorar Production.

## 6. Límite de esta auditoría

**Realizado:** recuperación de ocho fuentes exactas de ramas históricas, archivado no ejecutable, tabla de equivalencias por entorno y comparación de ledgers.

**No realizado:** ninguna sentencia SQL, `migration repair`, reset, escritura de datos, modificación de Storage ni cambio de Production.

La conexión Supabase disponible permite consultas SQL y lectura de ledger, pero no crear/descargar/validar un dump binario PostgreSQL ni descargar todos los objetos Storage. El backup restaurable debe realizarse mediante CLI/herramientas locales y credenciales S3, sin compartir secretos por chat.