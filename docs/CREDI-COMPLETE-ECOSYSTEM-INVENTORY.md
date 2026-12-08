# CREDI — Inventario completo del ecosistema y del repositorio

**Objetivo de producto:** plataforma internacional unificada de comercio y conexión social. Las personas deben poder conectarse, crear comunidades, compartir contenido, descubrir productos, comprar, vender, transmitir en directo y operar comercialmente dentro de CREDI.

Este informe se genera desde el árbol físico completo del repositorio; no se limita a páginas o APIs. El manifiesto JSON enlazado contiene cada archivo y directorio del checkout. Una coincidencia de nombre/ruta prueba presencia, no funcionamiento ni disponibilidad externa.

## 1. Alcance físico detectado

- Archivos: **914**.
- Directorios: **370**.
- Entradas totales: **1284**.
- App Router: **208** archivos fuente.
- Features bajo src/features: **10** áreas (account, affiliate, ai, auth, marketing, marketplace, payments, recommendation, social, subscriptions).
- Migraciones activas: **252**; históricas: **4**.
- Pruebas SQL: **23**.
- Workflows GitHub Actions: **9**.

## 2. Distribución por área raíz

| Área | Archivos | Directorios | Entradas |
|---|---:|---:|---:|
| (root) | 21 | 9 | 30 |
| .github | 11 | 1 | 12 |
| config | 3 | 0 | 3 |
| docs | 61 | 5 | 66 |
| public | 8 | 2 | 10 |
| scripts | 15 | 0 | 15 |
| sdk | 3 | 4 | 7 |
| src | 482 | 335 | 817 |
| supabase | 287 | 9 | 296 |
| tests | 23 | 5 | 28 |

## 3. Capas de implementación realmente presentes

| Capa | Archivos | Directorios |
|---|---:|---:|
| App Router (páginas, handlers y convenciones) | 208 | 246 |
| Componentes de interfaz | 77 | 22 |
| Features | 15 | 16 |
| Servicios de aplicación | 22 | 12 |
| Bibliotecas compartidas | 100 | 25 |
| Contextos | 5 | 0 |
| Hooks | 5 | 0 |
| Internacionalización | 6 | 1 |
| Esquemas de validación | 7 | 0 |
| Tipos | 15 | 0 |
| Estilos | 3 | 0 |
| Funciones Supabase | 5 | 3 |
| Migraciones activas | 252 | 0 |
| Migraciones históricas | 4 | 0 |
| Pruebas SQL | 23 | 1 |
| SDK | 3 | 4 |
| Pruebas E2E | 12 | 0 |
| Pruebas unitarias y setup | 10 | 2 |
| Pruebas de integración | 1 | 0 |
| Workflows | 9 | 0 |
| Scripts | 15 | 0 |
| Documentación | 61 | 5 |
| Assets públicos | 8 | 2 |

### Superficies creadas que el resumen anterior no enumeraba individualmente

- **Contextos y estado global:** AuthContext, CartContext, LanguageContext y RegionContext; hooks de autenticación, carrito, productos y usuario.
- **Feature modules:** account, affiliate, ai, auth, marketing, marketplace, payments, recommendation, social y subscriptions.
- **Servicios de dominio:** affiliates, AI, auth, B2B, cart, checkout, inventory, notifications, orders, payments, products y users.
- **Bibliotecas transversales:** agents, AI, API contracts, auth, billing, cache, Cloudflare, compliance, database, intelligence, logging, observability, OAuth, orders, payments, portal, search, security, social, storage, Supabase, taxation, utilities y validación.
- **Developer SDK:** SDKs/entrypoints para JavaScript, Python y TypeScript.
- **Funciones Edge:** health y media-upload, además de políticas compartidas de carga.
- **Presentación y recursos:** estilos de lectura/superficies premium, assets SVG/PNG, manifest PWA, robots/sitemap y archivos .well-known.
- **Ingeniería y seguridad:** workflows CI, deployment, Preview, E2E de producción, CodeQL, dependency review, secret detection y security audit; scripts de inventario, preparación de ecosistema, rutas, API, menú, entorno, migraciones, seguridad, trazabilidad, gobierno y grafo.

## 4. Dominios del producto detectados por huella de archivos

Los recuentos se calculan por coincidencia de rutas/archivos y pueden solaparse. No representan cantidad de funciones terminadas.

| Dominio | Archivos coincidentes | Algunas superficies encontradas |
|---|---:|---|
| CREDI IDENTITY & ACCESS | 116 | .github/workflows/security.yml, SECURITY.md, docs/MODULE-READINESS-REGISTER-2026-12-05.md, docs/security.md, docs/security.svg, docs/supabase/migration-archive, public/.well-known/security.txt, public/security.txt |
| CREDI SOCIAL | 39 | docs/CREDI_SOCIAL_AUDIT_2026.md, docs/social-publishing.md, docs/supabase/migration-archive, postcss.config.mjs, public/visuals/credi-social-network.svg, src/app/(public), src/app/api, src/app/historias |
| CREDI MARKETPLACE & COMMERCE | 167 | .github/workflows/production-e2e.yml, docs/supabase/migration-archive, docs/supabase/production-preview-promotion-audit-2026-11-06.md, public/visuals/marketplace-01.svg, public/visuals/marketplace-02.svg, public/visuals/marketplace-03.svg, src/app/(public), src/app/api |
| CREDI AFFILIATE | 37 | docs/audits/2026-12-01-affiliate-growth-closure.md, src/app/(public), src/app/api, src/app/dashboard, src/components/affiliate, src/config/affiliate.config.ts, src/features/affiliate, src/features/payments |
| CREDI BUSINESS / B2B | 61 | src/app/(public), src/app/api, src/app/business-os, src/app/dashboard, src/app/seller, src/components/chat, src/components/checkout, src/components/dashboard |
| CREDI CHAT | 46 | src/app/(auth), src/app/api, src/app/chat, src/components/ai, src/components/chat, src/components/live, src/lib/storage, src/types/chat.ts |
| CREDI LIVE | 27 | docs/live/credi-live-studio-implementation-blueprint.md, docs/live/credi-live-studio-ultra-premium.md, docs/supabase/migration-archive, src/app/api, src/app/live, src/components/admin, src/components/chat, src/components/live |
| CREDI PAY / WALLET / ESCROW / TAX | 99 | docs/supabase/migration-archive, src/app/(public), src/app/api, src/app/escrow, src/app/wallet, src/components/checkout, src/components/payments, src/config/payment.config.ts |
| TRUST / KYC / KYB / REPUTATION | 46 | docs/BUILD-VERIFICATION.md, docs/compliance.md, docs/supabase/migration-archive, src/app/admin, src/app/api, src/app/dashboard, src/components/admin, src/components/compliance |
| SUPPLY / INVENTORY / FLEX / LOCKER | 16 | docs/CREDI-COMPLETE-ECOSYSTEM-INVENTORY.md, docs/REPOSITORY-INVENTORY-2026-12-05.md, docs/REPOSITORY-INVENTORY-LATEST.md, scripts/generate-credi-complete-inventory.mjs, scripts/generate-repository-inventory.mjs, src/app/api, src/app/credi-flex, src/app/locker |
| CREDI INTELLIGENCE / AI | 46 | AGENTS.md, config/credi-intelligence-domains.json, docs/CREDI-AI-ARCHITECTURE.md, docs/CREDI-INTELLIGENCE-CONTROL-CENTER.md, docs/CREDI-INTELLIGENCE-GRAPH.md, docs/CREDI-TRACEABILITY-MODEL.md, docs/credi-intelligence-architecture.md, scripts/build-credi-intelligence-graph.mjs |
| AUTOMATION | 15 | .github/workflows/ci.yml, .github/workflows/codeql.yml, .github/workflows/dependency-review.yml, .github/workflows/deploy.yml, .github/workflows/preview-gate.yml, .github/workflows/production-e2e.yml, .github/workflows/secrets.yml, .github/workflows/security.yml |
| GROWTH / MARKETING / NOTIFICATIONS | 19 | docs/audits/2026-12-01-affiliate-growth-closure.md, src/app/api, src/app/marketing, src/components/notifications, src/features/marketing, src/services/notifications, supabase/migrations/013_marketplace_growth.sql, supabase/migrations/015_marketplace_growth.sql |
| DEVELOPER PLATFORM / SDK / API | 32 | sdk/javascript/index.js, sdk/python/credi_client.py, sdk/typescript/src, src/app/api, src/app/developer, src/lib/oauth, src/lib/payments, src/lib/security |
| GLOBALIZATION / EXPERIENCE | 16 | src/components/marketplace, src/context/LanguageContext.tsx, src/context/RegionContext.tsx, src/i18n/config.ts, src/i18n/hooks, src/i18n/index.ts, src/lib/utils, supabase/migrations/20260910175642_credichat_international_phone_lookup.sql |
| OBSERVABILITY / SUPPORT / QUALITY | 29 | docs/CREDI-OPERATIONAL-EVENT-INGESTION.md, src/app/admin, src/app/api, src/app/security, src/components/observability, src/lib/intelligence, src/lib/observability, src/lib/portal |

## 5. Subsistemas de eventos e inteligencia que ya estaban creados

La revisión de migraciones y rutas confirmó varias fuentes que deben integrarse, no duplicarse:

- public.operation_events: timeline de operaciones existente; enlazado con pedidos, pagos, afiliados, settlement, Wallet, notificaciones y eventos comerciales mediante operation_id.
- public.commerce_events: señales del funnel comercial, incluidas vistas, carrito, checkout, órdenes y RFQ.
- public.credi_intelligence_modules, public.credi_intelligence_events y public.credi_intelligence_decisions: catálogo de módulos y registros de señales/decisiones de inteligencia.
- El registro de inteligencia contiene 11 códigos sembrados: CREDI-INTELLIGENCE, CREDI-CREDIT-AI, CREDI-SUPPLY-AI, CREDI-CATALOG-AI, CREDI-FLEX-AI, CREDI-LOCKER, CREDI-ESCROW, CREDI-LIVE, CREDI-AFFILIATE-AI, CREDI-REPUTATION y CREDI-AUTOMATION. Esto confirma registros/contratos SQL, no que todos los agentes estén ejecutándose.
- public.commerce_events registra product_view, add_to_cart, checkout_started, order_created, order_paid, order_refunded, search, rfq_created y rfq_awarded.
- public.inventory_forecasts y public.supplier_performance_daily ya existen para pronósticos de demanda y métricas diarias de proveedores; requieren verificar su población, calidad y recorridos de consumo.
- public.agent_action_audit y public.business_automation_rules: auditoría de acciones de agentes y reglas de automatización presentes en el código/migraciones.
- public.webhook_events: eventos de proveedores de pago, con operation_id para reconstrucción de timeline.
- public.operation_events será la fuente común enriquecida para eventos transversales. No crear un segundo event ledger con el mismo propósito.
- La migración de este trabajo amplía esa timeline y añade get_credi_intelligence_live_overview, una RPC de solo lectura que valida el rol admin y devuelve agregados y proyecciones minimizadas; el endpoint /api/admin/intelligence/overview y el panel refrescado cada 30 segundos ya están en el código. La vista depende de aplicar la migración en el entorno destino.

Otras superficies ya encontradas: /api/operations/[operation_id], /api/commerce-events, /api/intelligence/overview, /api/admin/intelligence/overview, /api/intelligence/events, /api/agents/identity, /api/ai/agent, /api/automation/run, /automation y /admin/intelligence. La presencia de estas rutas no certifica que los flujos estén conectados de extremo a extremo.

## 6. Inventario de rutas, datos y evidencias

- ROUTE_REGISTRY.md: lista las páginas y Route Handlers detectados, con tipo, archivo y estado DISCOVERED.
- MODULE-READINESS-REGISTER-2026-12-05.md: evaluación de madurez por dominio y recorridos aún no certificados.
- CREDI-TRACEABILITY-MODEL.md: relación propuesta entre módulos, recorridos y evidencias.
- CREDI-INTELLIGENCE-GRAPH.md: grafo estático de imports, APIs, tablas y contratos; no equivale a grafo de dependencias observado en producción.
- CREDI-OPERATIONAL-EVENT-INGESTION.md: contrato de eventos firmado e integración prevista con la timeline existente.
- CREDI-REPOSITORY-FILE-MANIFEST.json: manifiesto machine-readable de cada archivo y directorio.

## 7. Lo que todavía no se debe declarar como terminado

| Capacidad | Lo que ya está creado | Lo que falta para certificarla |
|---|---|---|
| Ingesta transversal | contrato versionado, endpoint HMAC firmado, idempotencia por event_id y extensión propuesta de operation_events | aplicar migración con respaldo en Preview, configurar secretos por entorno/productor y conectar productores por dominio con delivery/retry |
| Grafo dinámico de operaciones | grafo estático de código y campos de correlación en timeline | correlación de eventos observados con servicios, tablas, journeys, release SHA y confianza de enlace |
| Métricas live | API/admin RPC de resumen operativo y panel que refresca cada 30 segundos, más métricas en memoria y eventos comerciales | aplicar migración en entorno controlado, conectar productores por dominio, monitorización de disponibilidad y SLO/denominadores verificados |
| Alertas y anomalías | severidad de eventos, errores y quality findings | reglas, umbrales, baseline, detección, deduplicación, routing, ack/escalation y runbooks |
| Supervisión de agentes | agent identity, agent_action_audit, permisos y decisions | catálogo de runs, modelos/versiones, tool traces, evaluación, coste, límites, approvals y panel central |
| Automatizaciones | reglas de negocio y endpoint /api/automation/run con auditoría | dry-run, validación de acciones, policy engine, aprobación por riesgo, idempotencia robusta, rollback y kill switch |
| Evidencia por journey/release | contracts de 23 journeys y graph artifacts ligados a SHA en CI | cobertura real de todos los flujos, pruebas negativas, evidencia de Preview, historial durable y retención |
| Operación global | Vercel + Next.js y Supabase descritos en la constitución | Preview/Production verificados, backups/restores, alertas infra, recuperación y observabilidad remota |
| CREDI LIVE | rutas, UI y migraciones; línea de trabajo de LiveKit/Stream | resolver defectos/checks, emisión real, transporte, grabación, replay y E2E; mantener R2 apagado |
| App móvil | responsive/i18n en el frontend web | cliente nativo o PWA instalada certificada en dispositivos reales, push y offline si el alcance lo exige |
| Capacidad global | diseño modular y plan de escalabilidad | pruebas de carga por concurrencia, requests/s, eventos/s, LIVE viewers, p95/p99, coste y recuperación |

### Brechas arquitectónicas adicionales

- Matriz de propiedad/responsables por dominio, servicio, tabla, API y workflow.
- Catálogo de contratos públicos, eventos versionados y compatibilidad hacia atrás.
- Matriz de permisos por rol/organización/tenant y certificación RLS por tabla.
- Mapa real de integraciones externas, entornos, credenciales configuradas y health checks (sin exponer secretos).
- Catálogo de datos personales, retención, residencia, exportación y borrado por jurisdicción.
- SLO/SLI, error budgets, alertas, runbooks, incident response y disaster recovery.
- Certificación de recorridos completos: cuenta, social, publicación, descubrimiento, compra, venta, afiliación, B2B, chat, LIVE, pagos, soporte y disputas.
- Pruebas de concurrencia/consistencia para carrito, inventario, comisiones, Wallet, settlement, webhooks y eventos.
- Registro y revisión de features duplicadas, páginas paralelas, aliases, legacy migrations y proveedores no elegidos.

## 8. Índice completo de directorios

La lista siguiente se genera desde el árbol del repositorio. El manifiesto JSON incluye además todos los archivos, con su ruta completa y clasificación de superficie.

```text
.github/
.github/workflows/
config/
docs/
docs/audits/
docs/legal/
docs/live/
docs/supabase/
docs/supabase/migration-archive/
public/
public/.well-known/
public/visuals/
scripts/
sdk/
sdk/javascript/
sdk/python/
sdk/typescript/
sdk/typescript/src/
src/
src/app/
src/app/(auth)/
src/app/(auth)/auth/
src/app/(auth)/auth/callback/
src/app/(auth)/auth/error/
src/app/(auth)/auth/logout/
src/app/(auth)/forgot-password/
src/app/(auth)/login/
src/app/(auth)/register/
src/app/(auth)/reset-password/
src/app/(auth)/verify/
src/app/(public)/
src/app/(public)/account/
src/app/(public)/affiliate/
src/app/(public)/affiliate-ai/
src/app/(public)/b2b/
src/app/(public)/b2b/[id]/
src/app/(public)/b2b/publish/
src/app/(public)/cart/
src/app/(public)/categorias/
src/app/(public)/checkout/
src/app/(public)/checkout/payment/
src/app/(public)/checkout/success/
src/app/(public)/explorar/
src/app/(public)/jobs/
src/app/(public)/jobs/create/
src/app/(public)/magazines/
src/app/(public)/marketplace/
src/app/(public)/marketplace/products/
src/app/(public)/marketplace/products/[slug]/
src/app/(public)/ofertas/
src/app/(public)/orders/
src/app/(public)/productos/
src/app/(public)/products/
src/app/(public)/products/[id]/
src/app/(public)/products/detail/
src/app/(public)/registro/
src/app/(public)/search/
src/app/(public)/sellers/
src/app/(public)/services/
src/app/(public)/servicios/
src/app/(public)/soporte/
src/app/(public)/vender/
src/app/(public)/videos/
src/app/.well-known/
src/app/.well-known/credi-agent/
src/app/abastecimiento/
src/app/abastecimiento/[id]/
src/app/account/
src/app/account/verificacion/
src/app/admin/
src/app/admin/compliance/
src/app/admin/intelligence/
src/app/admin/quality/
src/app/analytics/
src/app/api/
src/app/api/admin/
src/app/api/admin/compliance/
src/app/api/admin/intelligence/
src/app/api/admin/intelligence/overview/
src/app/api/affiliate/
src/app/api/affiliate/analytics/
src/app/api/agent/
src/app/api/agent/v1/
src/app/api/agent/v1/catalog/
src/app/api/agentic/
src/app/api/agentic/catalog/
src/app/api/agents/
src/app/api/agents/identity/
src/app/api/ai/
src/app/api/ai/agent/
src/app/api/ai/assistant/
src/app/api/ai/product-publisher/
src/app/api/analytics/
src/app/api/analytics/predictive/
src/app/api/apps/
src/app/api/apps/marketplace/
src/app/api/apps/marketplace/[id]/
src/app/api/apps/marketplace/[id]/install/
src/app/api/apps/marketplace/[id]/reviews/
src/app/api/automation/
src/app/api/automation/run/
src/app/api/b2b/
src/app/api/b2b/access/
src/app/api/b2b/awards/
src/app/api/b2b/awards/[id]/
src/app/api/b2b/awards/[id]/order/
src/app/api/b2b/payments/
src/app/api/b2b/payments/crypto/
src/app/api/b2b/products/
src/app/api/b2b/rfqs/
src/app/api/b2b/rfqs/[id]/
src/app/api/b2b/rfqs/[id]/quotes/
src/app/api/b2b/rfqs/[id]/quotes/select/
src/app/api/billing/
src/app/api/billing/activate-free/
src/app/api/billing/checkout/
src/app/api/billing/order-checkout/
src/app/api/billing/subscription/
src/app/api/billing/webhook/
src/app/api/catalog/
src/app/api/chat/
src/app/api/chat/media/
src/app/api/chat/turn/
src/app/api/checkout/
src/app/api/commerce-events/
src/app/api/commerce-studio/
src/app/api/commerce-studio/generate/
src/app/api/compliance/
src/app/api/compliance/document/
src/app/api/compliance/kyb/
src/app/api/compliance/kyc/
src/app/api/compliance/status/
src/app/api/compliance/upload/
src/app/api/credi-flex/
src/app/api/developer/
src/app/api/developer/apps/
src/app/api/developer/apps/[id]/
src/app/api/developer/apps/[id]/keys/
src/app/api/developer/oauth/
src/app/api/developer/oauth/authorize/
src/app/api/developer/oauth/token/
src/app/api/developer/usage/
src/app/api/developer/webhooks/
src/app/api/disputes/
src/app/api/disputes/[id]/
src/app/api/disputes/[id]/events/
src/app/api/disputes/[id]/evidence/
src/app/api/disputes/[id]/resolve/
src/app/api/escrow/
src/app/api/health/
src/app/api/intelligence/
src/app/api/intelligence/events/
src/app/api/intelligence/overview/
src/app/api/inventory/
src/app/api/inventory/forecast/
src/app/api/live/
src/app/api/live/chat/
src/app/api/live/cloudflare-webhook/
src/app/api/live/products/
src/app/api/live/stream/
src/app/api/locker/
src/app/api/marketing/
src/app/api/marketing/campaigns/
src/app/api/marketing/campaigns/[id]/
src/app/api/marketing/campaigns/[id]/creatives/
src/app/api/markets/
src/app/api/negotiations/
src/app/api/negotiations/[id]/
src/app/api/negotiations/[id]/accept/
src/app/api/negotiations/[id]/auto/
src/app/api/operations/
src/app/api/operations/[operation_id]/
src/app/api/orders/
src/app/api/payments/
src/app/api/payments/coinbase/
src/app/api/payments/coinbase/webhook/
src/app/api/payments/orchestrator/
src/app/api/payments/rails/
src/app/api/payments/rails/confirm/
src/app/api/payments/webhook/
src/app/api/product-graph/
src/app/api/product-graph/[id]/
src/app/api/products/
src/app/api/ratings/
src/app/api/risk/
src/app/api/risk/signal/
src/app/api/security/
src/app/api/security/passkey/
src/app/api/security/passkey/sync/
src/app/api/security/profile-verification/
src/app/api/social/
src/app/api/social/likes/
src/app/api/social/publish/
src/app/api/stripe/
src/app/api/stripe/connect/
src/app/api/stripe/connect/account-link/
src/app/api/stripe/connect/create-account/
src/app/api/stripe/connect/status/
src/app/api/v1/
src/app/api/v1/catalog/
src/app/api/v1/checkout/
src/app/api/v1/checkout/intent/
src/app/api/v1/openapi/
src/app/api/wallet/
src/app/apps/
src/app/automation/
src/app/business-os/
src/app/catalog/
src/app/catalogo-video/
src/app/chat/
src/app/comercio/
src/app/commerce-studio/
src/app/compras-mayoristas/
src/app/consumer-rights/
src/app/contacto/
src/app/cookies/
src/app/credi-flex/
src/app/dashboard/
src/app/dashboard/admin/
src/app/dashboard/affiliate/
src/app/dashboard/affiliate/links/
src/app/dashboard/b2b/
src/app/dashboard/b2b/orders/
src/app/dashboard/compliance/
src/app/dashboard/orders/
src/app/dashboard/profile/
src/app/dashboard/reputation/
src/app/dashboard/seller/
src/app/dashboard/settings/
src/app/developer/
src/app/disputas/
src/app/ecosistema-avanzado/
src/app/escrow/
src/app/free/
src/app/gestion-empresarial/
src/app/historias/
src/app/intelligence/
src/app/internacional/
src/app/inventario/
src/app/jobs/
src/app/legal/
src/app/legal/advertising/
src/app/legal/sellers/
src/app/live/
src/app/locker/
src/app/marketing/
src/app/mercados-conectados/
src/app/negociaciones/
src/app/pagos/
src/app/partners/
src/app/pricing/
src/app/privacy/
src/app/product-graph/
src/app/products/
src/app/products/create/
src/app/proveedores-verificados/
src/app/publish/
src/app/red-comercial/
src/app/security/
src/app/security/operations/
src/app/security/operations/[operation_id]/
src/app/seller/
src/app/seller/b2b/
src/app/social/
src/app/terms/
src/app/wallet/
src/components/
src/components/admin/
src/components/advanced/
src/components/affiliate/
src/components/ai/
src/components/auth/
src/components/chat/
src/components/checkout/
src/components/compliance/
src/components/dashboard/
src/components/layout/
src/components/live/
src/components/marketplace/
src/components/media/
src/components/notifications/
src/components/observability/
src/components/orders/
src/components/payments/
src/components/portal/
src/components/reputation/
src/components/seller/
src/components/ui/
src/components/user/
src/config/
src/config/security/
src/context/
src/features/
src/features/account/
src/features/account/components/
src/features/affiliate/
src/features/affiliate/data/
src/features/ai/
src/features/auth/
src/features/auth/components/
src/features/auth/services/
src/features/marketing/
src/features/marketplace/
src/features/marketplace/components/
src/features/payments/
src/features/recommendation/
src/features/social/
src/features/social/components/
src/features/subscriptions/
src/hooks/
src/i18n/
src/i18n/hooks/
src/lib/
src/lib/agents/
src/lib/ai/
src/lib/api/
src/lib/auth/
src/lib/billing/
src/lib/cache/
src/lib/cloudflare/
src/lib/compliance/
src/lib/database/
src/lib/intelligence/
src/lib/logging/
src/lib/oauth/
src/lib/observability/
src/lib/orders/
src/lib/payments/
src/lib/portal/
src/lib/search/
src/lib/security/
src/lib/social/
src/lib/storage/
src/lib/supabase/
src/lib/taxation/
src/lib/utils/
src/lib/validation/
src/lib/validators/
src/schemas/
src/services/
src/services/affiliates/
src/services/ai/
src/services/auth/
src/services/b2b/
src/services/cart/
src/services/checkout/
src/services/inventory/
src/services/notifications/
src/services/orders/
src/services/payments/
src/services/products/
src/services/users/
src/styles/
src/types/
supabase/
supabase/functions/
supabase/functions/_shared/
supabase/functions/health/
supabase/functions/media-upload/
supabase/legacy-migrations/
supabase/migrations/
supabase/seed/
supabase/tests/
supabase/tests/integration/
tests/
tests/e2e/
tests/integracion/
tests/unit/
tests/unit/config/
tests/unit/config/security/
```

## 9. Criterio de interpretación

Este inventario demuestra qué artefactos existen en el checkout analizado. No demuestra conexión de producción, datos reales, cobertura completa, disponibilidad de proveedores, autorización correcta, ausencia de errores ni escalabilidad. La única promoción válida a probado/Preview/producción debe usar evidencia reproducible para un SHA y un entorno concreto.
