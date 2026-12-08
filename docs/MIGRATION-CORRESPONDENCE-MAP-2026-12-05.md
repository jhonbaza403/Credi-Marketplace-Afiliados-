# CREDI — mapa de correspondencia de migraciones (2026-12-05)

> **Historical snapshot — superseded for current counts:** This correspondence map was produced on 2026-12-05 for branch `feat/credi-livekit-multitransport-mainline-20261205` at SHA `4d0240858a0c0baec924d9ebf4b79b5460a06882`. Preserve it as historical provenance only. For the current branch's exact 2026-12-08 migration ledger comparison, use `docs/STAGING-MIGRATION-AUDIT-2026-12-08.md`. The six timestamp pairs listed below are not certified equivalents; SQL and catalog effects still require verification.

**Estado: BLOQUEADO para cambios de base de datos y E2E.** Este documento es un inventario de solo lectura. No autoriza `migration repair`, `db push`, `migration up`, DDL, seed ni provisionamiento.

- Repositorio: `jhonbaza403/Credi-Marketplace-Afiliados-`
- Rama: `feat/credi-livekit-multitransport-mainline-20261205`
- SHA base inspeccionado: `4d0240858a0c0baec924d9ebf4b79b5460a06882`
- Supabase Production: `fusnmvmveqdzmzohhlzm` (`ACTIVE_HEALTHY`, PostgreSQL 17.11.0.003)
- Supabase Staging: `yjxybhpubxhblfyfzlmk` (`ACTIVE_HEALTHY`, PostgreSQL 17.11.0.011)
- Archivos SQL locales: **255**
- Historial aplicado: Production **231**, Staging **252**

## 1. Correspondencia de cada archivo de la rama

"Sí" significa que existe una fila con la **misma versión exacta** en `supabase_migrations.schema_migrations`. No demuestra igualdad del SQL ni del estado final del catálogo.

| Versión | Nombre local | Production | Staging | Archivo |
|---|---|---:|---:|---|
| `001` | `extensions` | Sí | Sí | `supabase/migrations/001_extensions.sql` |
| `002` | `core_schema` | Sí | Sí | `supabase/migrations/002_core_schema.sql` |
| `003` | `orders` | Sí | Sí | `supabase/migrations/003_orders.sql` |
| `004` | `order_items` | Sí | Sí | `supabase/migrations/004_order_items.sql` |
| `005` | `inventory` | Sí | Sí | `supabase/migrations/005_inventory.sql` |
| `006` | `idempotency` | Sí | Sí | `supabase/migrations/006_idempotency.sql` |
| `007` | `affiliates` | Sí | Sí | `supabase/migrations/007_affiliates.sql` |
| `008` | `payments` | Sí | Sí | `supabase/migrations/008_payments.sql` |
| `009` | `webhooks` | Sí | Sí | `supabase/migrations/009_webhooks.sql` |
| `010` | `order_state_machine` | Sí | Sí | `supabase/migrations/010_order_state_machine.sql` |
| `011` | `functions` | Sí | Sí | `supabase/migrations/011_functions.sql` |
| `012` | `create_pending_order_batch` | Sí | Sí | `supabase/migrations/012_create_pending_order_batch.sql` |
| `013` | `marketplace_growth` | Sí | Sí | `supabase/migrations/013_marketplace_growth.sql` |
| `014` | `indexes` | Sí | Sí | `supabase/migrations/014_indexes.sql` |
| `015` | `marketplace_growth` | Sí | Sí | `supabase/migrations/015_marketplace_growth.sql` |
| `016` | `audit` | Sí | Sí | `supabase/migrations/016_audit.sql` |
| `017` | `security` | Sí | Sí | `supabase/migrations/017_security.sql` |
| `018` | `cart` | Sí | Sí | `supabase/migrations/018_cart.sql` |
| `025` | `credichat_live_and_catalog_video` | Sí | Sí | `supabase/migrations/025_credichat_live_and_catalog_video.sql` |
| `0251` | `stripe_live_catalog` | Sí | Sí | `supabase/migrations/0251_stripe_live_catalog.sql` |
| `20260907202819` | `order_state_machine` | Sí | Sí | `supabase/migrations/20260907202819_order_state_machine.sql` |
| `20260907205245` | `20260907211000_security_hardening` | Sí | Sí | `supabase/migrations/20260907205245_20260907211000_security_hardening.sql` |
| `20260907205316` | `20260907211500_checkout_rpc_server_only` | Sí | Sí | `supabase/migrations/20260907205316_20260907211500_checkout_rpc_server_only.sql` |
| `20260907221329` | `reconcile_security_indexes_and_triggers` | Sí | Sí | `supabase/migrations/20260907221329_reconcile_security_indexes_and_triggers.sql` |
| `20260907221334` | `add_missing_schema_indexes_only` | Sí | Sí | `supabase/migrations/20260907221334_add_missing_schema_indexes_only.sql` |
| `20260907221349` | `repair_function_permissions_and_search_paths` | Sí | Sí | `supabase/migrations/20260907221349_repair_function_permissions_and_search_paths.sql` |
| `20260907221402` | `lockdown_internal_function_execute` | Sí | Sí | `supabase/migrations/20260907221402_lockdown_internal_function_execute.sql` |
| `20260907221405` | `canonical_order_trigger_and_security_cleanup` | Sí | Sí | `supabase/migrations/20260907221405_canonical_order_trigger_and_security_cleanup.sql` |
| `20260908044320` | `kyc_kyb_compliance_core` | Sí | Sí | `supabase/migrations/20260908044320_kyc_kyb_compliance_core.sql` |
| `20260908200601` | `compliance_ubo_ownership_integrity` | Sí | Sí | `supabase/migrations/20260908200601_compliance_ubo_ownership_integrity.sql` |
| `20260909002738` | `security_performance_hardening_core_20260909003100` | Sí | Sí | `supabase/migrations/20260909002738_security_performance_hardening_core_20260909003100.sql` |
| `20260909002752` | `compliance_rls_initplan_hardening_20260909003200` | Sí | Sí | `supabase/migrations/20260909002752_compliance_rls_initplan_hardening_20260909003200.sql` |
| `20260909002800` | `listing_offers_rls_20260909003300` | Sí | Sí | `supabase/migrations/20260909002800_listing_offers_rls_20260909003300.sql` |
| `20260909022542` | `affiliate_order_visibility` | Sí | Sí | `supabase/migrations/20260909022542_affiliate_order_visibility.sql` |
| `20260909024638` | `social_feed_stories_reels_ads` | Sí | Sí | `supabase/migrations/20260909024638_social_feed_stories_reels_ads.sql` |
| `20260909164529` | `20260909130000_affiliate_content_tax_compliance` | Sí | Sí | `supabase/migrations/20260909164529_20260909130000_affiliate_content_tax_compliance.sql` |
| `20260909164634` | `20260909131500_b2b_affiliate_media_controls` | Sí | Sí | `supabase/migrations/20260909164634_20260909131500_b2b_affiliate_media_controls.sql` |
| `20260909171257` | `marketplace_publisher_affiliate_media` | Sí | Sí | `supabase/migrations/20260909171257_marketplace_publisher_affiliate_media.sql` |
| `20260909173717` | `repair_affiliate_links_b2b_security` | Sí | Sí | `supabase/migrations/20260909173717_repair_affiliate_links_b2b_security.sql` |
| `20260909174009` | `record_affiliate_product_click_rpc` | Sí | Sí | `supabase/migrations/20260909174009_record_affiliate_product_click_rpc.sql` |
| `20260909180551` | `public_visibility_rls_cleanup` | Sí | Sí | `supabase/migrations/20260909180551_public_visibility_rls_cleanup.sql` |
| `20260910015311` | `credichat_core_realtime_20260909220000` | Sí | Sí | `supabase/migrations/20260910015311_credichat_core_realtime_20260909220000.sql` |
| `20260910015352` | `credichat_direct_conversation_rpc_20260909220500` | Sí | Sí | `supabase/migrations/20260910015352_credichat_direct_conversation_rpc_20260909220500.sql` |
| `20260910015535` | `credichat_security_cleanup_20260909221000` | Sí | Sí | `supabase/migrations/20260910015535_credichat_security_cleanup_20260909221000.sql` |
| `20260910021640` | `credichat_rls_profiles_fix` | Sí | Sí | `supabase/migrations/20260910021640_credichat_rls_profiles_fix.sql` |
| `20260910021719` | `credichat_message_timestamp_and_read` | Sí | Sí | `supabase/migrations/20260910021719_credichat_message_timestamp_and_read.sql` |
| `20260910022713` | `credibusinesschat_calls_presence_reactions` | Sí | Sí | `supabase/migrations/20260910022713_credibusinesschat_calls_presence_reactions.sql` |
| `20260910165151` | `credibusiness_call_hardening` | Sí | Sí | `supabase/migrations/20260910165151_credibusiness_call_hardening.sql` |
| `20260910165209` | `credibusiness_call_status_fix` | Sí | Sí | `supabase/migrations/20260910165209_credibusiness_call_status_fix.sql` |
| `20260910175413` | `add_credi_contact_pins` | Sí | Sí | `supabase/migrations/20260910175413_add_credi_contact_pins.sql` |
| `20260910175424` | `backfill_and_default_credi_pins` | Sí | Sí | `supabase/migrations/20260910175424_backfill_and_default_credi_pins.sql` |
| `20260910175642` | `credichat_international_phone_lookup` | Sí | Sí | `supabase/migrations/20260910175642_credichat_international_phone_lookup.sql` |
| `20260910175801` | `credichat_sync_auth_phone` | Sí | Sí | `supabase/migrations/20260910175801_credichat_sync_auth_phone.sql` |
| `20260910175824` | `credichat_fix_profile_role_mapping` | Sí | Sí | `supabase/migrations/20260910175824_credichat_fix_profile_role_mapping.sql` |
| `20260910184140` | `020_commercial_plans` | Sí | Sí | `supabase/migrations/20260910184140_020_commercial_plans.sql` |
| `20260910184154` | `021_monetization_engine` | Sí | Sí | `supabase/migrations/20260910184154_021_monetization_engine.sql` |
| `20260910184204` | `022_free_plan_default` | Sí | Sí | `supabase/migrations/20260910184204_022_free_plan_default.sql` |
| `20260910184244` | `023_monetization_security_hardening` | Sí | Sí | `supabase/migrations/20260910184244_023_monetization_security_hardening.sql` |
| `20260910184306` | `024_revenue_automation` | Sí | Sí | `supabase/migrations/20260910184306_024_revenue_automation.sql` |
| `20260910190037` | `stripe_live_catalog_binding` | Sí | Sí | `supabase/migrations/20260910190037_stripe_live_catalog_binding.sql` |
| `20260910190132` | `billing_invoice_ledger_integrity` | Sí | Sí | `supabase/migrations/20260910190132_billing_invoice_ledger_integrity.sql` |
| `20260910211653` | `business_catalog_publication_control` | Sí | Sí | `supabase/migrations/20260910211653_business_catalog_publication_control.sql` |
| `20260910211905` | `business_b2b_product_linkage` | Sí | Sí | `supabase/migrations/20260910211905_business_b2b_product_linkage.sql` |
| `20260910212037` | `published_catalog_views` | Sí | Sí | `supabase/migrations/20260910212037_published_catalog_views.sql` |
| `20260910214720` | `025_credichat_live_and_catalog_video` | Sí | Sí | `supabase/migrations/20260910214720_025_credichat_live_and_catalog_video.sql` |
| `20260910222154` | `credichat_private_media_and_plan_quota` | Sí | Sí | `supabase/migrations/20260910222154_credichat_private_media_and_plan_quota.sql` |
| `20260910222219` | `credichat_private_media_default` | Sí | Sí | `supabase/migrations/20260910222219_credichat_private_media_default.sql` |
| `20260910222724` | `026_b2b_trust_and_verification_gate` | Sí | Sí | `supabase/migrations/20260910222724_026_b2b_trust_and_verification_gate.sql` |
| `20260910222844` | `027_verified_b2b_catalog_surface` | Sí | Sí | `supabase/migrations/20260910222844_027_verified_b2b_catalog_surface.sql` |
| `20260911115856` | `b2b_buyer_access_and_product_media_20260911` | Sí | Sí | `supabase/migrations/20260911115856_b2b_buyer_access_and_product_media_20260911.sql` |
| `20260911120926` | `transaction_reputation_20260910` | Sí | Sí | `supabase/migrations/20260911120926_transaction_reputation_20260910.sql` |
| `20260911120938` | `reputation_security_hardening_20260911` | Sí | Sí | `supabase/migrations/20260911120938_reputation_security_hardening_20260911.sql` |
| `20260911152305` | `enforce_free_after_subscription_end` | Sí | Sí | `supabase/migrations/20260911152305_enforce_free_after_subscription_end.sql` |
| `20260911163714` | `credi_business_os_core_20260911` | Sí | Sí | `supabase/migrations/20260911163714_credi_business_os_core_20260911.sql` |
| `20260911163932` | `inventory_owner_rls_20260911` | Sí | Sí | `supabase/migrations/20260911163932_inventory_owner_rls_20260911.sql` |
| `20260911170018` | `worldclass_commerce_core_20260911` | Sí | Sí | `supabase/migrations/20260911170018_worldclass_commerce_core_20260911.sql` |
| `20260911170035` | `worldclass_commerce_atomic_ops_20260911` | Sí | Sí | `supabase/migrations/20260911170035_worldclass_commerce_atomic_ops_20260911.sql` |
| `20260911170633` | `worldclass_commerce_rpc_acl_hardening_20260911` | Sí | Sí | `supabase/migrations/20260911170633_worldclass_commerce_rpc_acl_hardening_20260911.sql` |
| `20260911170722` | `worldclass_commerce_rls_indexes_20260911` | Sí | Sí | `supabase/migrations/20260911170722_worldclass_commerce_rls_indexes_20260911.sql` |
| `20260911170811` | `worldclass_commerce_internal_rls_deny_20260911` | Sí | Sí | `supabase/migrations/20260911170811_worldclass_commerce_internal_rls_deny_20260911.sql` |
| `20260911182359` | `add_product_graph_disputes_market_rules_v2` | Sí | Sí | `supabase/migrations/20260911182359_add_product_graph_disputes_market_rules_v2.sql` |
| `20260911182635` | `add_marketplace_app_installations` | Sí | Sí | `supabase/migrations/20260911182635_add_marketplace_app_installations.sql` |
| `20260911183546` | `tighten_public_security_definer_execute` | Sí | Sí | `supabase/migrations/20260911183546_tighten_public_security_definer_execute.sql` |
| `20260911183702` | `remove_public_execute_from_enforcement_functions` | Sí | Sí | `supabase/migrations/20260911183702_remove_public_execute_from_enforcement_functions.sql` |
| `20260911183719` | `fix_negotiation_price_bounds_constraint` | Sí | Sí | `supabase/migrations/20260911183719_fix_negotiation_price_bounds_constraint.sql` |
| `20260911185417` | `harden_marketplace_views_and_function_exec` | Sí | Sí | `supabase/migrations/20260911185417_harden_marketplace_views_and_function_exec.sql` |
| `20260911185450` | `restore_public_marketplace_view_execution` | Sí | Sí | `supabase/migrations/20260911185450_restore_public_marketplace_view_execution.sql` |
| `20260911185729` | `expand_dispute_evidence_workflow` | Sí | Sí | `supabase/migrations/20260911185729_expand_dispute_evidence_workflow.sql` |
| `20260911185827` | `add_developer_api_rate_limit` | Sí | Sí | `supabase/migrations/20260911185827_add_developer_api_rate_limit.sql` |
| `20260911185844` | `fix_developer_api_minute_window_key` | Sí | Sí | `supabase/migrations/20260911185844_fix_developer_api_minute_window_key.sql` |
| `20260911190547` | `phase2_platform_completion` | Sí | Sí | `supabase/migrations/20260911190547_phase2_platform_completion.sql` |
| `20260911190630` | `phase2_b2b_quote_product_link` | Sí | Sí | `supabase/migrations/20260911190630_phase2_b2b_quote_product_link.sql` |
| `20260911190706` | `phase2_stripe_marketplace_fields` | Sí | Sí | `supabase/migrations/20260911190706_phase2_stripe_marketplace_fields.sql` |
| `20260911190757` | `phase2_intelligence_automation_data` | Sí | Sí | `supabase/migrations/20260911190757_phase2_intelligence_automation_data.sql` |
| `20260911190812` | `phase2_product_cost_basis` | Sí | Sí | `supabase/migrations/20260911190812_phase2_product_cost_basis.sql` |
| `20260911191112` | `phase2_developer_oauth_pkce` | Sí | Sí | `supabase/migrations/20260911191112_phase2_developer_oauth_pkce.sql` |
| `20260911191308` | `phase2_b2b_order_atomic_settlement` | Sí | Sí | `supabase/migrations/20260911191308_phase2_b2b_order_atomic_settlement.sql` |
| `20260912042910` | `credi_intelligence_core` | Sí | Sí | `supabase/migrations/20260912042910_credi_intelligence_core.sql` |
| `20260912042946` | `credi_intelligence_rls_baseline` | Sí | Sí | `supabase/migrations/20260912042946_credi_intelligence_rls_baseline.sql` |
| `20260912045241` | `security_performance_hardening_20260912` | Sí | Sí | `supabase/migrations/20260912045241_security_performance_hardening_20260912.sql` |
| `20260912045301` | `optimize_rls_auth_uid_evaluation_20260912` | Sí | Sí | `supabase/migrations/20260912045301_optimize_rls_auth_uid_evaluation_20260912.sql` |
| `20260912050445` | `separate_platform_admin_from_commercial_plans` | Sí | Sí | `supabase/migrations/20260912050445_separate_platform_admin_from_commercial_plans.sql` |
| `20260912150109` | `strengthen_kyc_required_identity_fields` | Sí | Sí | `supabase/migrations/20260912150109_strengthen_kyc_required_identity_fields.sql` |
| `20260912150222` | `separate_platform_owner_from_commercial_plans` | Sí | Sí | `supabase/migrations/20260912150222_separate_platform_owner_from_commercial_plans.sql` |
| `20260912150232` | `add_atomic_kyc_identity_submission` | Sí | Sí | `supabase/migrations/20260912150232_add_atomic_kyc_identity_submission.sql` |
| `20260912150327` | `store_kyc_upload_metadata` | Sí | Sí | `supabase/migrations/20260912150327_store_kyc_upload_metadata.sql` |
| `20260912150420` | `lock_kyc_rpc_and_owner_trigger_execution` | Sí | Sí | `supabase/migrations/20260912150420_lock_kyc_rpc_and_owner_trigger_execution.sql` |
| `20260912154553` | `stripe_checkout_settlement_hardening` | Sí | Sí | `supabase/migrations/20260912154553_stripe_checkout_settlement_hardening.sql` |
| `20260912164027` | `credi_operational_modules_completion_20260912` | Sí | Sí | `supabase/migrations/20260912164027_credi_operational_modules_completion_20260912.sql` |
| `20260912165604` | `security_and_fk_index_hardening_20260912` | Sí | Sí | `supabase/migrations/20260912165604_security_and_fk_index_hardening_20260912.sql` |
| `20260912174902` | `wallet_order_payment` | Sí | Sí | `supabase/migrations/20260912174902_wallet_order_payment.sql` |
| `20260913172121` | `tax_engine_schema_v1` | Sí | Sí | `supabase/migrations/20260913172121_tax_engine_schema_v1.sql` |
| `20260913172133` | `tax_engine_schema_v2` | Sí | Sí | `supabase/migrations/20260913172133_tax_engine_schema_v2.sql` |
| `20260913172205` | `tax_engine_schema_v3_final` | Sí | Sí | `supabase/migrations/20260913172205_tax_engine_schema_v3_final.sql` |
| `20260913172220` | `tax_engine_merchant_model_and_rls` | Sí | Sí | `supabase/migrations/20260913172220_tax_engine_merchant_model_and_rls.sql` |
| `20260913172952` | `complete_tax_engine_order_integration` | Sí | Sí | `supabase/migrations/20260913172952_complete_tax_engine_order_integration.sql` |
| `20260913173011` | `secure_order_tax_rpc` | Sí | Sí | `supabase/migrations/20260913173011_secure_order_tax_rpc.sql` |
| `20260913174723` | `api_rate_limits_and_financial_indexes` | Sí | Sí | `supabase/migrations/20260913174723_api_rate_limits_and_financial_indexes.sql` |
| `20260913181836` | `harden_tax_rls_and_wallet_rpc_execute` | Sí | Sí | `supabase/migrations/20260913181836_harden_tax_rls_and_wallet_rpc_execute.sql` |
| `20260913185241` | `harden_fk_indexes_and_rls` | Sí | Sí | `supabase/migrations/20260913185241_harden_fk_indexes_and_rls.sql` |
| `20260913185259` | `consolidate_media_rls_write_policies` | Sí | Sí | `supabase/migrations/20260913185259_consolidate_media_rls_write_policies.sql` |
| `20260913185534` | `harden_credichat_membership_rpc_v2` | Sí | Sí | `supabase/migrations/20260913185534_harden_credichat_membership_rpc_v2.sql` |
| `20260913204715` | `add_affiliate_product_unique_key` | Sí | Sí | `supabase/migrations/20260913204715_add_affiliate_product_unique_key.sql` |
| `20260914000205` | `20260914000500_harden_affiliate_and_product_insert_rls` | Sí | Sí | `supabase/migrations/20260914000205_20260914000500_harden_affiliate_and_product_insert_rls.sql` |
| `20260915004800` | `add_feed_social_interactions` | Sí | Sí | `supabase/migrations/20260915004800_add_feed_social_interactions.sql` |
| `20260915004813` | `add_feed_stats_rpc` | Sí | Sí | `supabase/migrations/20260915004813_add_feed_stats_rpc.sql` |
| `20260915004902` | `harden_feed_interaction_insert_policies` | Sí | Sí | `supabase/migrations/20260915004902_harden_feed_interaction_insert_policies.sql` |
| `20260915011159` | `settle_order_inventory_on_payment_state` | Sí | Sí | `supabase/migrations/20260915011159_settle_order_inventory_on_payment_state.sql` |
| `20260915020413` | `add_secure_b2b_award_flow` | Sí | Sí | `supabase/migrations/20260915020413_add_secure_b2b_award_flow.sql` |
| `20260918000615` | `extend_marketplace_media_audio_types` | Sí | Sí | `supabase/migrations/20260918000615_extend_marketplace_media_audio_types.sql` |
| `20260922042119` | `credi_360_security_hardening_20260922_v3` | Sí | Sí | `supabase/migrations/20260922042119_credi_360_security_hardening_20260922_v3.sql` |
| `20260922042357` | `credi_360_rls_performance_cleanup_20260922` | Sí | Sí | `supabase/migrations/20260922042357_credi_360_rls_performance_cleanup_20260922.sql` |
| `20260922042424` | `credi_360_function_search_path_20260922` | Sí | Sí | `supabase/migrations/20260922042424_credi_360_function_search_path_20260922.sql` |
| `20260922051602` | `credi_360_security_definer_search_path` | Sí | Sí | `supabase/migrations/20260922051602_credi_360_security_definer_search_path.sql` |
| `20260922054647` | `security_baseline_affiliate_products` | Sí | Sí | `supabase/migrations/20260922054647_security_baseline_affiliate_products.sql` |
| `20260922144729` | `wallet_transfer_concurrency_and_input_hardening` | Sí | Sí | `supabase/migrations/20260922144729_wallet_transfer_concurrency_and_input_hardening.sql` |
| `20260922152008` | `20260922113000_lockdown_internal_security_definer_rpcs` | Sí | Sí | `supabase/migrations/20260922152008_20260922113000_lockdown_internal_security_definer_rpcs.sql` |
| `20260923104334` | `tax_engine_schema_v1_reconciled` | Sí | Sí | `supabase/migrations/20260923104334_tax_engine_schema_v1_reconciled.sql` |
| `20260923104421` | `security_definer_search_path_hardening` | Sí | Sí | `supabase/migrations/20260923104421_security_definer_search_path_hardening.sql` |
| `20260923112438` | `tax_engine_policy_index_cleanup` | Sí | Sí | `supabase/migrations/20260923112438_tax_engine_policy_index_cleanup.sql` |
| `20260924063033` | `security_definer_execute_hardening_20260924` | Sí | Sí | `supabase/migrations/20260924063033_security_definer_execute_hardening_20260924.sql` |
| `20260924102810` | `harden_credi_contact_rpc_auth_20260924` | Sí | Sí | `supabase/migrations/20260924102810_harden_credi_contact_rpc_auth_20260924.sql` |
| `20260924110811` | `harden_rpc_authorization_surface_20260924` | Sí | Sí | `supabase/migrations/20260924110811_harden_rpc_authorization_surface_20260924.sql` |
| `20260924111841` | `harden_wallet_transfer_idempotency_20260924` | Sí | Sí | `supabase/migrations/20260924111841_harden_wallet_transfer_idempotency_20260924.sql` |
| `20260924111846` | `harden_kyc_document_ownership_20260924` | Sí | Sí | `supabase/migrations/20260924111846_harden_kyc_document_ownership_20260924.sql` |
| `20260924111850` | `harden_transaction_rating_integrity_20260924` | Sí | Sí | `supabase/migrations/20260924111850_harden_transaction_rating_integrity_20260924.sql` |
| `20260924111855` | `harden_self_profile_rpcs_20260924` | Sí | Sí | `supabase/migrations/20260924111855_harden_self_profile_rpcs_20260924.sql` |
| `20260924112744` | `harden_wallet_payment_idempotency_20260924` | Sí | Sí | `supabase/migrations/20260924112744_harden_wallet_payment_idempotency_20260924.sql` |
| `20260924112752` | `harden_direct_chat_context_20260924` | Sí | Sí | `supabase/migrations/20260924112752_harden_direct_chat_context_20260924.sql` |
| `20260924112757` | `harden_negotiation_acceptance_v2_20260924` | Sí | Sí | `supabase/migrations/20260924112757_harden_negotiation_acceptance_v2_20260924.sql` |
| `20260924112803` | `harden_b2b_award_integrity_v2_20260924` | Sí | Sí | `supabase/migrations/20260924112803_harden_b2b_award_integrity_v2_20260924.sql` |
| `20260924112809` | `add_contact_lookup_rate_limits_20260924` | Sí | Sí | `supabase/migrations/20260924112809_add_contact_lookup_rate_limits_20260924.sql` |
| `20260924112819` | `rate_limit_wallet_transfer_20260924` | Sí | Sí | `supabase/migrations/20260924112819_rate_limit_wallet_transfer_20260924.sql` |
| `20260924112826` | `rate_limit_wallet_pay_order_20260924` | Sí | Sí | `supabase/migrations/20260924112826_rate_limit_wallet_pay_order_20260924.sql` |
| `20260924112831` | `rate_limit_negotiation_accept_20260924` | Sí | Sí | `supabase/migrations/20260924112831_rate_limit_negotiation_accept_20260924.sql` |
| `20260924112836` | `rate_limit_b2b_award_20260924` | Sí | Sí | `supabase/migrations/20260924112836_rate_limit_b2b_award_20260924.sql` |
| `20260924112843` | `rate_limit_direct_chat_20260924` | Sí | Sí | `supabase/migrations/20260924112843_rate_limit_direct_chat_20260924.sql` |
| `20260924112849` | `rate_limit_tax_initialization_20260924` | Sí | Sí | `supabase/migrations/20260924112849_rate_limit_tax_initialization_20260924.sql` |
| `20260924112859` | `rate_limit_kyc_submission_20260924` | Sí | Sí | `supabase/migrations/20260924112859_rate_limit_kyc_submission_20260924.sql` |
| `20260924112905` | `rate_limit_transaction_rating_20260924` | Sí | Sí | `supabase/migrations/20260924112905_rate_limit_transaction_rating_20260924.sql` |
| `20260924115842` | `level2_enterprise_wallet_multicurrency_20260924` | Sí | Sí | `supabase/migrations/20260924115842_level2_enterprise_wallet_multicurrency_20260924.sql` |
| `20260924115927` | `level2_financial_ledger_invariants_20260924` | Sí | Sí | `supabase/migrations/20260924115927_level2_financial_ledger_invariants_20260924.sql` |
| `20260924115944` | `level2_tax_rule_resolution_core_20260924` | Sí | Sí | `supabase/migrations/20260924115944_level2_tax_rule_resolution_core_20260924.sql` |
| `20260924120005` | `level2_wallet_default_currency_compat_20260924` | Sí | Sí | `supabase/migrations/20260924120005_level2_wallet_default_currency_compat_20260924.sql` |
| `20260924121020` | `level2_settlement_state_machine_invariants_20260924` | Sí | Sí | `supabase/migrations/20260924121020_level2_settlement_state_machine_invariants_20260924.sql` |
| `20260924132755` | `harden_credichat_direct_conversation_enterprise_20260924` | Sí | Sí | `supabase/migrations/20260924132755_harden_credichat_direct_conversation_enterprise_20260924.sql` |
| `20260924134034` | `harden_order_tax_initialization_enterprise_20260924` | Sí | Sí | `supabase/migrations/20260924134034_harden_order_tax_initialization_enterprise_20260924.sql` |
| `20260924134207` | `harden_kyc_submission_enterprise_20260924` | Sí | Sí | `supabase/migrations/20260924134207_harden_kyc_submission_enterprise_20260924.sql` |
| `20260924134300` | `wallet_journals_and_refund_schema` | No | Sí | `supabase/migrations/20260924134300_wallet_journals_and_refund_schema.sql` |
| `20260924134305` | `harden_transaction_rating_enterprise_20260924` | Sí | Sí | `supabase/migrations/20260924134305_harden_transaction_rating_enterprise_20260924.sql` |
| `20260924134447` | `harden_wallet_pay_order_enterprise_v2_20260924` | Sí | Sí | `supabase/migrations/20260924134447_harden_wallet_pay_order_enterprise_v2_20260924.sql` |
| `20260924134810` | `harden_wallet_refund_order_enterprise_v4_20260924` | Sí | Sí | `supabase/migrations/20260924134810_harden_wallet_refund_order_enterprise_v4_20260924.sql` |
| `20260924134851` | `harden_wallet_transfer_enterprise_v3_20260924` | Sí | Sí | `supabase/migrations/20260924134851_harden_wallet_transfer_enterprise_v3_20260924.sql` |
| `20260924134854` | `settlement_account_bindings_base` | No | Sí | `supabase/migrations/20260924134854_settlement_account_bindings_base.sql` |
| `20260924134855` | `settlement_audit_base` | No | Sí | `supabase/migrations/20260924134855_settlement_audit_base.sql` |
| `20260924134856` | `close_internal_rls_advisor_findings_20260924` | Sí | Sí | `supabase/migrations/20260924134856_close_internal_rls_advisor_findings_20260924.sql` |
| `20260924134907` | `add_settlement_audit_fk_indexes_20260924` | Sí | Sí | `supabase/migrations/20260924134907_add_settlement_audit_fk_indexes_20260924.sql` |
| `20260926065217` | `close_private_trigger_function_execute_20260926` | Sí | Sí | `supabase/migrations/20260926065217_close_private_trigger_function_execute_20260926.sql` |
| `20260926065321` | `revoke_unneeded_anon_table_grants_20260926` | Sí | Sí | `supabase/migrations/20260926065321_revoke_unneeded_anon_table_grants_20260926.sql` |
| `20260926205341` | `20260926150000_atomic_stripe_checkout_webhook` | Sí | Sí | `supabase/migrations/20260926205341_20260926150000_atomic_stripe_checkout_webhook.sql` |
| `20260926205448` | `20260926151000_harden_stripe_failure_race` | Sí | Sí | `supabase/migrations/20260926205448_20260926151000_harden_stripe_failure_race.sql` |
| `20260927040537` | `webhook_processing_claim_race` | Sí | Sí | `supabase/migrations/20260927040537_webhook_processing_claim_race.sql` |
| `20260927040642` | `remove_redundant_settlement_index` | Sí | Sí | `supabase/migrations/20260927040642_remove_redundant_settlement_index.sql` |
| `20260930052411` | `defense_in_depth_revoke_non_api_table_privileges` | Sí | Sí | `supabase/migrations/20260930052411_defense_in_depth_revoke_non_api_table_privileges.sql` |
| `20260930052615` | `harden_billing_webhook_processing_and_indexes` | Sí | Sí | `supabase/migrations/20260930052615_harden_billing_webhook_processing_and_indexes.sql` |
| `20260930052626` | `harden_subscription_revenue_idempotency` | Sí | Sí | `supabase/migrations/20260930052626_harden_subscription_revenue_idempotency.sql` |
| `20260930114206` | `credi_ecosystem_notifications_and_context` | Sí | Sí | `supabase/migrations/20260930114206_credi_ecosystem_notifications_and_context.sql` |
| `20260930114244` | `credi_operation_trace_financial_events` | Sí | Sí | `supabase/migrations/20260930114244_credi_operation_trace_financial_events.sql` |
| `20260930114324` | `optimize_notification_rls` | Sí | Sí | `supabase/migrations/20260930114324_optimize_notification_rls.sql` |
| `20260930115938` | `credi_operation_observability_timeline` | Sí | Sí | `supabase/migrations/20260930115938_credi_operation_observability_timeline.sql` |
| `20260930115952` | `credi_operation_event_capture_and_conversation_context` | Sí | Sí | `supabase/migrations/20260930115952_credi_operation_event_capture_and_conversation_context.sql` |
| `20260930120003` | `fix_operation_event_trigger_record_shape` | Sí | Sí | `supabase/migrations/20260930120003_fix_operation_event_trigger_record_shape.sql` |
| `20260930120115` | `credi_operation_webhook_trace` | Sí | Sí | `supabase/migrations/20260930120115_credi_operation_webhook_trace.sql` |
| `20260930130102` | `credi_fix_stripe_operation_propagation` | Sí | Sí | `supabase/migrations/20260930130102_credi_fix_stripe_operation_propagation.sql` |
| `20260930224704` | `fix_credi_ai_rate_limit_execute` | Sí | Sí | `supabase/migrations/20260930224704_fix_credi_ai_rate_limit_execute.sql` |
| `20260930224753` | `isolate_credi_ai_rate_limit_security_definer` | Sí | Sí | `supabase/migrations/20260930224753_isolate_credi_ai_rate_limit_security_definer.sql` |
| `20260930225638` | `restore_credichat_profile_policy_dependency` | Sí | Sí | `supabase/migrations/20260930225638_restore_credichat_profile_policy_dependency.sql` |
| `20260930232338` | `credi_live_social_chat_realtime_20260930` | Sí | Sí | `supabase/migrations/20260930232338_credi_live_social_chat_realtime_20260930.sql` |
| `20260930232353` | `credi_live_social_chat_cleanup_20260930` | Sí | Sí | `supabase/migrations/20260930232353_credi_live_social_chat_cleanup_20260930.sql` |
| `20261002010000` | `marketing_ads_and_audiences_core` | No | Sí | `supabase/migrations/20261002010000_marketing_ads_and_audiences_core.sql` |
| `20261002020000` | `profile_verification_photos` | No | Sí | `supabase/migrations/20261002020000_profile_verification_photos.sql` |
| `20261002030000` | `marketing_metrics_and_social_integrations` | No | Sí | `supabase/migrations/20261002030000_marketing_metrics_and_social_integrations.sql` |
| `20261002040000` | `restore_financial_trigger_functions` | No | Sí | `supabase/migrations/20261002040000_restore_financial_trigger_functions.sql` |
| `20261002132344` | `fix_updated_at_trigger_ambiguity_20261002` | Sí | Sí | `supabase/migrations/20261002132344_fix_updated_at_trigger_ambiguity_20261002.sql` |
| `20261003015954` | `harden_account_security_status_anon_safe_20261002` | Sí | Sí | `supabase/migrations/20261003015954_harden_account_security_status_anon_safe_20261002.sql` |
| `20261003020000` | `ai_sessions_core` | No | Sí | `supabase/migrations/20261003020000_ai_sessions_core.sql` |
| `20261003020327` | `harden_account_security_status_invoker_20261002` | Sí | Sí | `supabase/migrations/20261003020327_harden_account_security_status_invoker_20261002.sql` |
| `20261003024230` | `grant_safe_role_helper_execute` | Sí | Sí | `supabase/migrations/20261003024230_grant_safe_role_helper_execute.sql` |
| `20261003025235` | `rls_initplan_and_fk_index_hardening` | Sí | Sí | `supabase/migrations/20261003025235_rls_initplan_and_fk_index_hardening.sql` |
| `20261003034238` | `fix_credi_pin_crypto_schema_qualified` | Sí | Sí | `supabase/migrations/20261003034238_fix_credi_pin_crypto_schema_qualified.sql` |
| `20261003103110` | `ai_entitlement_and_idempotency_20261003` | Sí | Sí | `supabase/migrations/20261003103110_ai_entitlement_and_idempotency_20261003.sql` |
| `20261003103153` | `ai_request_dedup_delete_policy_20261003` | Sí | Sí | `supabase/migrations/20261003103153_ai_request_dedup_delete_policy_20261003.sql` |
| `20261005024004` | `harden_self_service_profile_role_assignment_20261004` | Sí | Sí | `supabase/migrations/20261005024004_harden_self_service_profile_role_assignment_20261004.sql` |
| `20261010141652` | `optimize_ai_request_dedup_rls_and_fk_index` | Sí | Sí | `supabase/migrations/20261010141652_optimize_ai_request_dedup_rls_and_fk_index.sql` |
| `20261010143231` | `grant_credichat_membership_function_to_authenticated` | Sí | Sí | `supabase/migrations/20261010143231_grant_credichat_membership_function_to_authenticated.sql` |
| `20261010143325` | `route_credichat_rls_through_private_membership_helper` | Sí | Sí | `supabase/migrations/20261010143325_route_credichat_rls_through_private_membership_helper.sql` |
| `20261012002338` | `fix_b2b_access_context_wrapper_security_definer` | Sí | Sí | `supabase/migrations/20261012002338_fix_b2b_access_context_wrapper_security_definer.sql` |
| `20261012002353` | `secure_b2b_access_context_private_execute` | Sí | Sí | `supabase/migrations/20261012002353_secure_b2b_access_context_private_execute.sql` |
| `20261012013443` | `support_quality_center` | Sí | Sí | `supabase/migrations/20261012013443_support_quality_center.sql` |
| `20261012080000` | `guard_social_moderation_fields` | No | Sí | `supabase/migrations/20261012080000_guard_social_moderation_fields.sql` |
| `20261012150000` | `enable_live_realtime_publication` | No | Sí | `supabase/migrations/20261012150000_enable_live_realtime_publication.sql` |
| `20261027165845` | `credi_supply_sources_registry` | Sí | Sí | `supabase/migrations/20261027165845_credi_supply_sources_registry.sql` |
| `20261027165904` | `support_fk_indexes` | Sí | Sí | `supabase/migrations/20261027165904_support_fk_indexes.sql` |
| `20261031002051` | `guard_social_moderation_fields` | Sí | Sí | `supabase/migrations/20261031002051_guard_social_moderation_fields.sql` |
| `20261031002056` | `enable_live_realtime_publication` | Sí | Sí | `supabase/migrations/20261031002056_enable_live_realtime_publication.sql` |
| `20261031002153` | `fix_social_moderation_service_role_bypass` | Sí | Sí | `supabase/migrations/20261031002153_fix_social_moderation_service_role_bypass.sql` |
| `20261031183000` | `credi_professional_jobs_and_profiles` | No | Sí | `supabase/migrations/20261031183000_credi_professional_jobs_and_profiles.sql` |
| `20261031183932` | `platform_owner_access_provisioning` | Sí | Sí | `supabase/migrations/20261031183932_platform_owner_access_provisioning.sql` |
| `20261101090000` | `credi_secure_chat_groups` | No | Sí | `supabase/migrations/20261101090000_credi_secure_chat_groups.sql` |
| `20261102100000` | `social_feed_preferences` | No | Sí | `supabase/migrations/20261102100000_social_feed_preferences.sql` |
| `20261102120853` | `harden_profile_privilege_columns` | Sí | Sí | `supabase/migrations/20261102120853_harden_profile_privilege_columns.sql` |
| `20261102121039` | `preserve_profile_suspension_on_auth_sync` | Sí | Sí | `supabase/migrations/20261102121039_preserve_profile_suspension_on_auth_sync.sql` |
| `20261104040000` | `restore_preview_commerce_rls_acl_parity` | No | Sí | `supabase/migrations/20261104040000_restore_preview_commerce_rls_acl_parity.sql` |
| `20261104040100` | `harden_trigger_function_search_paths` | No | Sí | `supabase/migrations/20261104040100_harden_trigger_function_search_paths.sql` |
| `20261104040200` | `restore_credi_live_commerce_schema` | No | Sí | `supabase/migrations/20261104040200_restore_credi_live_commerce_schema.sql` |
| `20261104040300` | `platform_owner_profile_guard` | No | Sí | `supabase/migrations/20261104040300_platform_owner_profile_guard.sql` |
| `20261104040400` | `fix_credi_pin_generation` | No | Sí | `supabase/migrations/20261104040400_fix_credi_pin_generation.sql` |
| `20261104040500` | `restore_missing_preview_private_helpers` | No | Sí | `supabase/migrations/20261104040500_restore_missing_preview_private_helpers.sql` |
| `20261104040600` | `restore_private_identity_profile_photos` | No | Sí | `supabase/migrations/20261104040600_restore_private_identity_profile_photos.sql` |
| `20261106123959` | `production_professional_network_and_feed_preferences` | Sí | No | `supabase/migrations/20261106123959_production_professional_network_and_feed_preferences.sql` |
| `20261106130450` | `credi_secure_chat_groups_reconciliation` | Sí | No | `supabase/migrations/20261106130450_credi_secure_chat_groups_reconciliation.sql` |
| `20261106130552` | `index_uncovered_foreign_keys_reconciliation` | Sí | No | `supabase/migrations/20261106130552_index_uncovered_foreign_keys_reconciliation.sql` |
| `20261106130555` | `index_uncovered_foreign_keys_reconciliation` | No | Sí | `supabase/migrations/20261106130555_index_uncovered_foreign_keys_reconciliation.sql` |
| `20261106130607` | `restrict_private_operational_tables` | Sí | No | `supabase/migrations/20261106130607_restrict_private_operational_tables.sql` |
| `20261106130610` | `restrict_private_operational_tables` | No | Sí | `supabase/migrations/20261106130610_restrict_private_operational_tables.sql` |
| `20261106130629` | `restrict_anon_operation_timeline` | No | Sí | `supabase/migrations/20261106130629_restrict_anon_operation_timeline.sql` |
| `20261106131032` | `fix_order_status_history_trigger_schema` | Sí | No | `supabase/migrations/20261106131032_fix_order_status_history_trigger_schema.sql` |
| `20261106131148` | `align_live_room_description_not_null` | Sí | No | `supabase/migrations/20261106131148_align_live_room_description_not_null.sql` |
| `20261201120000` | `credi_affiliate_referral_events` | No | No | `supabase/migrations/20261201120000_credi_affiliate_referral_events.sql` |
| `20261201130000` | `credi_affiliate_commission_override_guard` | No | No | `supabase/migrations/20261201130000_credi_affiliate_commission_override_guard.sql` |
| `20261203030943` | `credi_live_studio_modules` | No | Sí | `supabase/migrations/20261203030943_credi_live_studio_modules.sql` |
| `20261203031117` | `live_studio_advisor_hardening` | No | Sí | `supabase/migrations/20261203031117_live_studio_advisor_hardening.sql` |
| `20261205210000` | `credi_live_studio_write_path_hardening` | No | No | `supabase/migrations/20261205210000_credi_live_studio_write_path_hardening.sql` |
| `20261205220000` | `credi_affiliate_commission_override_insert_guard` | No | No | `supabase/migrations/20261205220000_credi_affiliate_commission_override_insert_guard.sql` |
| `20261205230000` | `credi_live_webhook_idempotency` | No | No | `supabase/migrations/20261205230000_credi_live_webhook_idempotency.sql` |

## 2. Registros remotos sin archivo local con la misma versión

### Production (6)

| Entorno | Versión remota | Nombre remoto | Correspondencia |
|---|---|---|---|
| Production | `20261126224654` | `align_client_table_privileges` | No existe archivo con esta versión exacta en la rama |
| Production | `20261126225508` | `align_social_advertising_rls_contract` | No existe archivo con esta versión exacta en la rama |
| Production | `20261126225519` | `fix_wallet_refund_rpc_security_parity` | No existe archivo con esta versión exacta en la rama |
| Production | `20261126225548` | `align_checkout_legacy_rpc` | No existe archivo con esta versión exacta en la rama |
| Production | `20261126225559` | `fix_kyc_private_storage_contract` | No existe archivo con esta versión exacta en la rama |
| Production | `20261126225706` | `fix_kyc_case_variable_ambiguity` | No existe archivo con esta versión exacta en la rama |

### Staging (8)

| Entorno | Versión remota | Nombre remoto | Correspondencia |
|---|---|---|---|
| Staging | `20261126224643` | `align_client_table_privileges` | No existe archivo con esta versión exacta en la rama |
| Staging | `20261126224746` | `provision_compliance_and_marketplace_storage_buckets` | No existe archivo con esta versión exacta en la rama |
| Staging | `20261126225456` | `align_social_advertising_rls_contract` | No existe archivo con esta versión exacta en la rama |
| Staging | `20261126225518` | `fix_wallet_refund_rpc_security_parity` | No existe archivo con esta versión exacta en la rama |
| Staging | `20261126225547` | `align_checkout_legacy_rpc` | No existe archivo con esta versión exacta en la rama |
| Staging | `20261126225557` | `fix_kyc_private_storage_contract` | No existe archivo con esta versión exacta en la rama |
| Staging | `20261126225704` | `fix_kyc_case_variable_ambiguity` | No existe archivo con esta versión exacta en la rama |
| Staging | `20261130123250` | `credi_spatial_assets` | No existe archivo con esta versión exacta en la rama |

## 3. Mismo nombre remoto, versiones diferentes entre entornos

Estos seis pares no deben marcarse como equivalentes hasta comparar SQL original, catálogo, permisos y comportamiento. La diferencia de timestamp no prueba que el SQL sea igual.

| Migración | Production | Staging | Hallazgo actual |
|---|---:|---:|---|
| `align_client_table_privileges` | `20261126224654` | `20261126224643` | Pendiente de recuperar SQL y comparar efectos |
| `align_social_advertising_rls_contract` | `20261126225508` | `20261126225456` | Pendiente de recuperar SQL y comparar efectos |
| `fix_wallet_refund_rpc_security_parity` | `20261126225519` | `20261126225518` | Pendiente de recuperar SQL y comparar efectos |
| `align_checkout_legacy_rpc` | `20261126225548` | `20261126225547` | Pendiente de recuperar SQL y comparar efectos |
| `fix_kyc_private_storage_contract` | `20261126225559` | `20261126225557` | Pendiente de recuperar SQL y comparar efectos |
| `fix_kyc_case_variable_ambiguity` | `20261126225706` | `20261126225704` | Pendiente de recuperar SQL y comparar efectos |

## 4. Hallazgos de catálogo que ya permiten una correspondencia parcial

### LIVE Studio

- La migración local `20261203030943_credi_live_studio_modules.sql` corresponde a la versión que Staging registra como `20261203030943`, pero el nombre remoto es `20261202120000_credi_live_studio_modules`. Es un desajuste de etiqueta/historial, no evidencia de que falte el módulo.
- La SQL local crea 13 tablas LIVE: invitados, encuestas, votos, preguntas, moderación, escenas, fuentes, grabaciones y métricas. Esas tablas están presentes en Staging.
- La migración local `20261203031117_live_studio_advisor_hardening.sql` tiene versión y nombre registrados en Staging. Añade índices FK y sustituye políticas RLS por políticas más granulares.
- Se recuperaron de Staging las definiciones de `private.cast_live_poll_vote(uuid,uuid)` y `private.credi_live_accept_guest_invite(text)`. Ambas son `SECURITY DEFINER`, fijan `search_path = ''` y conceden ejecución a `authenticated`; las funciones públicas son wrappers `SECURITY INVOKER`. Las funciones privadas validan identidad y pertenencia/estado de la encuesta o invitación.
- La migración local `20261205210000_credi_live_studio_write_path_hardening.sql` no está registrada en ninguno de los entornos. La función privada actual en Staging aún no incluye la comprobación de restricciones de moderación que introduce ese archivo. Por tanto, esa protección no debe darse por desplegada.
- `20261205220000_credi_affiliate_commission_override_insert_guard.sql` y `20261205230000_credi_live_webhook_idempotency.sql` tampoco están aplicadas en Production ni Staging.

### LIVE espacial / Storage

- Staging tiene una tabla adicional `public.product_spatial_assets` y el bucket `product-spatial`; Production no tiene esa tabla ni ese bucket.
- El bucket Staging es público, límite de 50 MiB, MIME permitidos: `model/gltf-binary`, `application/octet-stream`, `image/png`.
- El historial Staging registra `20261130123250_credi_spatial_assets`, pero no hay archivo con esa versión en la rama actual. Se recuperó la definición de columnas de la tabla desde `information_schema`, no el SQL histórico original, los triggers, todas las políticas, ni los datos.
- La migración remota `20261126224746_provision_compliance_and_marketplace_storage_buckets` no tiene archivo local. Los cinco buckets no espaciales observados (CrediChat privado, perfil privado, KYB, KYC y marketplace media) tienen la misma configuración visible en ambos entornos. Esto no sustituye la comparación de políticas de `storage.objects`.

### Funciones financieras, Checkout y KYC

- Production tiene dos RPC adicionales: `public.pay_settlement_allocation(uuid,text)` y `public.reverse_settlement_allocation(uuid,text,text)`. Son `SECURITY DEFINER`, usan `search_path=public`, y solo `service_role` tiene EXECUTE entre los roles inspeccionados. Escriben en diarios/ledger/saldos y auditoría de liquidaciones. No copiarlas ni reconstruirlas como migración sin revisión financiera y de seguridad.
- `public.wallet_refund_order` y `private.wallet_refund_order` muestran las mismas definiciones (hash) en ambos proyectos; la función pública tiene ACL equivalente en la consulta realizada. Aun así, el SQL de la migración remota `fix_wallet_refund_rpc_security_parity` no se recuperó.
- `process_stripe_checkout_session` y `process_stripe_checkout_failure` tienen cuerpos funcionales equivalentes en la inspección, pero el `search_path` difiere: Production fija `public`; Staging fija cadena vacía. La diferencia de hash observada procede al menos de esa configuración. Esto impide declarar equivalencia exacta de `align_checkout_legacy_rpc`.
- `submit_kyc_identity` pública y privada tiene el mismo cuerpo en ambos proyectos. Sin embargo, ACL de `private.submit_kyc_identity` difiere: Production concede EXECUTE a `service_role`; Staging no muestra concesión explícita a roles distintos del propietario. La función pública sí tiene ACL para `authenticated` y `service_role` en ambos.
- La configuración visible de los buckets `kyc-documents` y `kyb-documents` coincide. Falta comparar íntegramente políticas Storage, grants de esquema, dependencias y SQL original de las migraciones KYC.

## 5. Desviación estructural medida

- Production: 165 tablas públicas; Staging: 179.
- Las 165 tablas Production existen también en Staging; Staging conserva 14 tablas adicionales, incluidas las 13 LIVE y `product_spatial_assets`.
- Entre tablas compartidas, el comparador anterior detectó diferencias en 8 conjuntos de índices, 18 conjuntos de políticas RLS y 10 conjuntos de triggers (los grupos se solapan).
- Se detectaron 48 diferencias entre 100 firmas de funciones públicas por presencia o hash de definición. No equivale a 48 funciones defectuosas; exige revisar definición, ACL y dependencias.

## 6. Capacidad de recuperación — NO VERIFICADA

La consulta de metadatos de proyecto solo confirmó estado `ACTIVE_HEALTHY` y versión de PostgreSQL. Las herramientas disponibles no expusieron inventario de snapshots/PITR, fecha de último backup, retención ni restauración de prueba. Por tanto:

- No hay evidencia suficiente para declarar que Production o Staging tengan un backup recuperable verificado.
- No se ejecutó ni se solicitó restauración, pausa, branch, reset o cambio de configuración.
- Antes de DDL se requiere un backup externo o administrado verificable de cada proyecto y una prueba de restauración en un destino aislado aprobado. No compartir cadenas de conexión ni claves en el chat.

## 7. Puertas de control pendientes

1. Recuperar el SQL original de los 14 registros remotos sin archivo local (6 Production, 8 Staging), incluidos los seis pares con versiones distintas.
2. Capturar y comparar catálogos completos: columnas, constraints, índices, policies, triggers, funciones, ACL, grants/default privileges, Storage policies, buckets y Realtime publications.
3. Revisar diferencias sensibles: Checkout, KYC, wallet/refunds, settlement, affiliate overrides y LiveKit webhook idempotency.
4. Verificar backup de ambos proyectos y ejecutar restauración comprobable sin alterar los proyectos existentes.
5. Diseñar plan ordenado para Staging, preservar expresamente los 14 objetos exclusivos, revisar el diff y obtener autorización antes de cualquier DDL.
6. Repetir paridad de migraciones y catálogo; solo entonces desbloquear fixtures y E2E en Staging. Production continúa sin pruebas de escritura.

## 8. Invariantes de esta inspección

**No se escribieron datos ni DDL en Production o Staging.** No se reparó historial, no se aplicó migración, no se crearon usuarios, conversaciones, órdenes, registros de wallet, eventos de pago ni sesiones LIVE. Las pruebas E2E permanecen bloqueadas.
