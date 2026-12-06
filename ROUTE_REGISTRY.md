# CREDI Route Registry

**Generated source snapshot:** commit `9f29f2836852b06e85205d03698575b366a7ccc8` on `feat/credi-livekit-multitransport-mainline-20261205`.
**Discovery counts:** 106 App Router pages, 1 layouts, 95 route handlers.
**Status:** static source inventory generated from the Git tree. Every page and route handler is `DISCOVERED`; none is certified as production-ready. Auth, role, owner/tenant, PII, rate-limit, test and runtime properties require code review and test evidence.

## Meaning of statuses

- `DISCOVERED`: source file exists at the recorded commit.
- `IMPLEMENTED`: behavior and authorization reviewed; automated behavior tests still required.
- `TESTED`: relevant automated tests pass at a recorded commit.
- `PREVIEW-VERIFIED`: exact commit deployed to Preview and critical E2E checks pass.
- `PRODUCTION-READY`: security, operational, recovery and release gates approved.
- `DEPRECATED`: replacement and removal plan documented.
- `BLOCKED`: known dependency or defect prevents release.

## Inventory summary

| Kind | Count | Evidence |
|---|---:|---|
| Page routes | 106 | Git tree paths under `src/app/**/page.*` |
| Layout shells | 1 | Git tree paths under `src/app/**/layout.*` |
| Route handlers | 95 | Git tree paths under `src/app/**/route.*` |
| Method signatures statically inspected in this pass | 16 | Critical webhook, LIVE, finance and identity paths; all others require method review |
| Duplicate page URL collisions in this discovery pass | 0 | none |

The tree snapshot contains every tracked App Router source path at this commit. This does not discover middleware rewrites, external gateway routes, server actions outside route handlers, scheduled jobs, or provider-managed webhook URLs unless they are represented in this source tree.

## Page routes

The route group folders such as `(auth)` and `(public)` are omitted from the external URL, as required by Next.js App Router. Dynamic segments retain their source name in brackets.

| URL | Type | Source file | Git blob (prefix) | Status | Review note |
|---|---|---|---|---|---|
| `/auth/error` | Page | `src/app/(auth)/auth/error/page.tsx` | `4d88fb19d9bc` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/forgot-password` | Page | `src/app/(auth)/forgot-password/page.tsx` | `0e28d6a5b44c` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/login` | Page | `src/app/(auth)/login/page.tsx` | `deb3b751a8ea` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/register` | Page | `src/app/(auth)/register/page.tsx` | `265396a5255e` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/reset-password` | Page | `src/app/(auth)/reset-password/page.tsx` | `380b958a3f17` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/verify` | Page | `src/app/(auth)/verify/page.tsx` | `f212f49e1416` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/account` | Page | `src/app/(public)/account/page.tsx` | `78e7e5f1d1a8` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/affiliate-ai` | Page | `src/app/(public)/affiliate-ai/page.tsx` | `a9fc7848ecab` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/affiliate` | Page | `src/app/(public)/affiliate/page.tsx` | `544a6cb2e4c9` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/b2b/[id]` | Page | `src/app/(public)/b2b/[id]/page.tsx` | `4c512131cc8b` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/b2b` | Page | `src/app/(public)/b2b/page.tsx` | `502f27e3b2f8` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/b2b/publish` | Page | `src/app/(public)/b2b/publish/page.tsx` | `b70937d2c54a` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/cart` | Page | `src/app/(public)/cart/page.tsx` | `b5bbc8520a18` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/categorias` | Page | `src/app/(public)/categorias/page.tsx` | `4e036726b143` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/checkout` | Page | `src/app/(public)/checkout/page.tsx` | `2bbe74fd4a00` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/checkout/payment` | Page | `src/app/(public)/checkout/payment/page.tsx` | `8164e928b177` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/checkout/success` | Page | `src/app/(public)/checkout/success/page.tsx` | `da3150bc83c9` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/explorar` | Page | `src/app/(public)/explorar/page.tsx` | `526bee188562` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/jobs/create` | Page | `src/app/(public)/jobs/create/page.tsx` | `31c5b5261d5e` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/magazines` | Page | `src/app/(public)/magazines/page.tsx` | `0714c6d86b92` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/marketplace` | Page | `src/app/(public)/marketplace/page.tsx` | `2183a4e17e4a` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/marketplace/products/[slug]` | Page | `src/app/(public)/marketplace/products/[slug]/page.tsx` | `b68fc6907226` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/ofertas` | Page | `src/app/(public)/ofertas/page.tsx` | `7f5ad537519c` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/orders` | Page | `src/app/(public)/orders/page.tsx` | `e0128462240d` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/productos` | Page | `src/app/(public)/productos/page.tsx` | `49cb74734f37` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/products/[id]` | Page | `src/app/(public)/products/[id]/page.tsx` | `35e2c4f5ec4b` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/products/detail` | Page | `src/app/(public)/products/detail/page.tsx` | `7460e0615a4b` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/products` | Page | `src/app/(public)/products/page.tsx` | `ad4fb2477308` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/registro` | Page | `src/app/(public)/registro/page.tsx` | `9df8394719c4` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/search` | Page | `src/app/(public)/search/page.tsx` | `c60b442f317a` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/sellers` | Page | `src/app/(public)/sellers/page.tsx` | `c305e2c91a7f` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/services` | Page | `src/app/(public)/services/page.tsx` | `fdc2b76fa878` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/servicios` | Page | `src/app/(public)/servicios/page.tsx` | `99d7e85887a5` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/soporte` | Page | `src/app/(public)/soporte/page.tsx` | `3a38f2c46f97` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/vender` | Page | `src/app/(public)/vender/page.tsx` | `f72378404821` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/videos` | Page | `src/app/(public)/videos/page.tsx` | `de333557b5fe` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/abastecimiento/[id]` | Page | `src/app/abastecimiento/[id]/page.tsx` | `00ddbd3c4a19` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/abastecimiento` | Page | `src/app/abastecimiento/page.tsx` | `59f830db2248` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/account/verificacion` | Page | `src/app/account/verificacion/page.tsx` | `dde14a0bea97` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/admin/compliance` | Page | `src/app/admin/compliance/page.tsx` | `0e4e8b989f5b` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/admin` | Page | `src/app/admin/page.tsx` | `5ae273acb048` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/admin/quality` | Page | `src/app/admin/quality/page.tsx` | `fb15fee0e2c8` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/analytics` | Page | `src/app/analytics/page.tsx` | `7eb4e7e1fe11` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/apps` | Page | `src/app/apps/page.tsx` | `d3177a9a821f` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/automation` | Page | `src/app/automation/page.tsx` | `c7e622d96324` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/business-os` | Page | `src/app/business-os/page.tsx` | `bccd41d2a6be` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/catalog` | Page | `src/app/catalog/page.tsx` | `1ef57abfc056` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/catalogo-video` | Page | `src/app/catalogo-video/page.tsx` | `b9066d0ddad0` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/chat` | Page | `src/app/chat/page.tsx` | `e76d1a0751db` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/comercio` | Page | `src/app/comercio/page.tsx` | `b81c4e5b0867` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/commerce-studio` | Page | `src/app/commerce-studio/page.tsx` | `f51b156cf601` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/compras-mayoristas` | Page | `src/app/compras-mayoristas/page.tsx` | `7960d0995618` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/consumer-rights` | Page | `src/app/consumer-rights/page.tsx` | `b25d8841a246` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/contacto` | Page | `src/app/contacto/page.tsx` | `c404a7d18f40` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/cookies` | Page | `src/app/cookies/page.tsx` | `aa75abf85e21` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/credi-flex` | Page | `src/app/credi-flex/page.tsx` | `58b6fb35bbd4` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/admin` | Page | `src/app/dashboard/admin/page.tsx` | `ccdb92b343c7` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/affiliate/links` | Page | `src/app/dashboard/affiliate/links/page.tsx` | `aac3c8cdc5d7` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/affiliate` | Page | `src/app/dashboard/affiliate/page.tsx` | `be1b52724ab8` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/b2b/orders` | Page | `src/app/dashboard/b2b/orders/page.tsx` | `9c75b96298d5` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/b2b` | Page | `src/app/dashboard/b2b/page.tsx` | `26df4b8bdb8b` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/compliance` | Page | `src/app/dashboard/compliance/page.tsx` | `7dbffabe7dca` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/orders` | Page | `src/app/dashboard/orders/page.tsx` | `be41f75604ab` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard` | Page | `src/app/dashboard/page.tsx` | `4c4a6dc2e2d6` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/profile` | Page | `src/app/dashboard/profile/page.tsx` | `228d62a9570c` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/reputation` | Page | `src/app/dashboard/reputation/page.tsx` | `b162db2e5cb3` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/seller` | Page | `src/app/dashboard/seller/page.tsx` | `3420beb020c0` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/dashboard/settings` | Page | `src/app/dashboard/settings/page.tsx` | `8fe4ec04a49f` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/developer` | Page | `src/app/developer/page.tsx` | `de5fe36c1adb` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/disputas` | Page | `src/app/disputas/page.tsx` | `4127e2fba46f` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/ecosistema-avanzado` | Page | `src/app/ecosistema-avanzado/page.tsx` | `f1c3c260361a` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/escrow` | Page | `src/app/escrow/page.tsx` | `4471dfd838a4` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/free` | Page | `src/app/free/page.tsx` | `31255a5c73e9` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/gestion-empresarial` | Page | `src/app/gestion-empresarial/page.tsx` | `8ead014f1fef` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/historias` | Page | `src/app/historias/page.tsx` | `3459ddde19c5` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/intelligence` | Page | `src/app/intelligence/page.tsx` | `330a9c63db37` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/internacional` | Page | `src/app/internacional/page.tsx` | `430216cae366` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/inventario` | Page | `src/app/inventario/page.tsx` | `242ebe57a228` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/jobs` | Page | `src/app/jobs/page.tsx` | `be142b55c200` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/legal/advertising` | Page | `src/app/legal/advertising/page.tsx` | `e1ce99e9eca3` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/legal` | Page | `src/app/legal/page.tsx` | `cba95b303c41` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/legal/sellers` | Page | `src/app/legal/sellers/page.tsx` | `90e8b13b54f6` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/live/guest` | Page | `src/app/live/guest/page.tsx` | `13afc1b43bad` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/live` | Page | `src/app/live/page.tsx` | `d2965e46a828` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/live/studio` | Page | `src/app/live/studio/page.tsx` | `6028514e3913` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/locker` | Page | `src/app/locker/page.tsx` | `54d827b7c75e` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/marketing` | Page | `src/app/marketing/page.tsx` | `0f0430708f15` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/mercados-conectados` | Page | `src/app/mercados-conectados/page.tsx` | `2c58cbb6ef51` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/negociaciones` | Page | `src/app/negociaciones/page.tsx` | `471ca8f0f7a7` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/page.tsx` | Page | `src/app/page.tsx` | `f954ac360f22` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/pagos` | Page | `src/app/pagos/page.tsx` | `a227e4c1e8d8` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/partners` | Page | `src/app/partners/page.tsx` | `24431baba175` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/pricing` | Page | `src/app/pricing/page.tsx` | `e2c8242daaa0` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/privacy` | Page | `src/app/privacy/page.tsx` | `2759f2e249b1` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/product-graph` | Page | `src/app/product-graph/page.tsx` | `20dd9b995b53` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/products/create` | Page | `src/app/products/create/page.tsx` | `d844d367a89c` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/proveedores-verificados` | Page | `src/app/proveedores-verificados/page.tsx` | `951c07d0ba86` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/publish` | Page | `src/app/publish/page.tsx` | `d26a15ffb665` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/red-comercial` | Page | `src/app/red-comercial/page.tsx` | `801bc9863f47` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/security/operations/[operation_id]` | Page | `src/app/security/operations/[operation_id]/page.tsx` | `1c8b77379c8b` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/security/operations` | Page | `src/app/security/operations/page.tsx` | `492ec5c99dfb` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/security` | Page | `src/app/security/page.tsx` | `80d7358bf7f3` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/seller/b2b` | Page | `src/app/seller/b2b/page.tsx` | `da8784331b18` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/social` | Page | `src/app/social/page.tsx` | `a418dd3c3c5b` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/terms` | Page | `src/app/terms/page.tsx` | `ae393148a238` | DISCOVERED | Auth/roles/data scope/test evidence pending |
| `/wallet` | Page | `src/app/wallet/page.tsx` | `f7d902c692c3` | DISCOVERED | Auth/roles/data scope/test evidence pending |

## Layout shells

| Source file | Git blob (prefix) | Purpose |
|---|---|---|
| `src/app/layout.tsx` | `6e7191bc0ae0` | Layout shell; not an endpoint |

## API and externally exposed route handlers

Methods shown as `SOURCE REVIEW REQUIRED` were not parsed individually in this pass and must not be assumed. The selected critical methods are static export names only; route-level auth, signature checks and runtime behavior still need review.

| URL | Static methods | Source file | Git blob (prefix) | Status | Review note |
|---|---|---|---|---|---|
| `/auth/callback` | `SOURCE REVIEW REQUIRED` | `src/app/(auth)/auth/callback/route.ts` | `177ab12ae71b` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/auth/logout` | `SOURCE REVIEW REQUIRED` | `src/app/(auth)/auth/logout/route.ts` | `f60f6e2b23a6` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/.well-known/credi-agent` | `SOURCE REVIEW REQUIRED` | `src/app/.well-known/credi-agent/route.ts` | `bb852ba89197` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/admin/compliance` | `SOURCE REVIEW REQUIRED` | `src/app/api/admin/compliance/route.ts` | `fe6ab9d57ffd` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/affiliate/analytics` | `SOURCE REVIEW REQUIRED` | `src/app/api/affiliate/analytics/route.ts` | `b9d2a475b832` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/affiliate` | `SOURCE REVIEW REQUIRED` | `src/app/api/affiliate/route.ts` | `ff41f0297358` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/agent/v1/catalog` | `SOURCE REVIEW REQUIRED` | `src/app/api/agent/v1/catalog/route.ts` | `d979e12d748b` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/agentic/catalog` | `SOURCE REVIEW REQUIRED` | `src/app/api/agentic/catalog/route.ts` | `a5ab9a5104b6` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/agents/identity` | `SOURCE REVIEW REQUIRED` | `src/app/api/agents/identity/route.ts` | `364973bdba37` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/ai/agent` | `SOURCE REVIEW REQUIRED` | `src/app/api/ai/agent/route.ts` | `30a470badcd1` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/ai/assistant` | `SOURCE REVIEW REQUIRED` | `src/app/api/ai/assistant/route.ts` | `c2685e77a394` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/ai/product-publisher` | `SOURCE REVIEW REQUIRED` | `src/app/api/ai/product-publisher/route.ts` | `4ab3dfda204d` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/ai` | `SOURCE REVIEW REQUIRED` | `src/app/api/ai/route.ts` | `872e90a05e7d` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/analytics/predictive` | `SOURCE REVIEW REQUIRED` | `src/app/api/analytics/predictive/route.ts` | `1e63aff4926f` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/apps/marketplace/[id]/install` | `SOURCE REVIEW REQUIRED` | `src/app/api/apps/marketplace/[id]/install/route.ts` | `db3460a983bf` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/apps/marketplace/[id]/reviews` | `SOURCE REVIEW REQUIRED` | `src/app/api/apps/marketplace/[id]/reviews/route.ts` | `c89af1068a05` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/apps/marketplace` | `SOURCE REVIEW REQUIRED` | `src/app/api/apps/marketplace/route.ts` | `6f8b9427891b` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/automation/run` | `SOURCE REVIEW REQUIRED` | `src/app/api/automation/run/route.ts` | `6629e8b19f6b` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/b2b/access` | `GET, POST (verify POST is an intentional handler)` | `src/app/api/b2b/access/route.ts` | `deeb784c9cea` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/b2b/awards/[id]/order` | `SOURCE REVIEW REQUIRED` | `src/app/api/b2b/awards/[id]/order/route.ts` | `7d35fa8b368a` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/b2b/payments/crypto` | `SOURCE REVIEW REQUIRED` | `src/app/api/b2b/payments/crypto/route.ts` | `6271ee4cbe34` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/b2b/products` | `SOURCE REVIEW REQUIRED` | `src/app/api/b2b/products/route.ts` | `82b26ac521d0` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/b2b/rfqs/[id]/quotes` | `SOURCE REVIEW REQUIRED` | `src/app/api/b2b/rfqs/[id]/quotes/route.ts` | `9da282b8c54b` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/b2b/rfqs/[id]/quotes/select` | `SOURCE REVIEW REQUIRED` | `src/app/api/b2b/rfqs/[id]/quotes/select/route.ts` | `8e7237233d5b` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/b2b/rfqs` | `SOURCE REVIEW REQUIRED` | `src/app/api/b2b/rfqs/route.ts` | `e0ab6f97e210` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/billing/activate-free` | `SOURCE REVIEW REQUIRED` | `src/app/api/billing/activate-free/route.ts` | `02cd80e517da` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/billing/checkout` | `SOURCE REVIEW REQUIRED` | `src/app/api/billing/checkout/route.ts` | `28fb39a7f7e6` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/billing/order-checkout` | `SOURCE REVIEW REQUIRED` | `src/app/api/billing/order-checkout/route.ts` | `34dd4db107e2` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/billing/subscription` | `SOURCE REVIEW REQUIRED` | `src/app/api/billing/subscription/route.ts` | `28e16ec6ad0a` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/billing/webhook` | `POST` | `src/app/api/billing/webhook/route.ts` | `6be88e4c4a47` | DISCOVERED | Webhook: signature/idempotency/replay review required |
| `/api/catalog` | `SOURCE REVIEW REQUIRED` | `src/app/api/catalog/route.ts` | `b2ce8093a264` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/chat/media` | `GET` | `src/app/api/chat/media/route.ts` | `da791a664b6a` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/chat/turn` | `SOURCE REVIEW REQUIRED` | `src/app/api/chat/turn/route.ts` | `af5afc5aca2f` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/checkout` | `POST` | `src/app/api/checkout/route.ts` | `704b389aee96` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/commerce-events` | `SOURCE REVIEW REQUIRED` | `src/app/api/commerce-events/route.ts` | `5578a7994aaf` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/commerce-studio/generate` | `SOURCE REVIEW REQUIRED` | `src/app/api/commerce-studio/generate/route.ts` | `7a0dc4d1ebeb` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/compliance/document` | `SOURCE REVIEW REQUIRED` | `src/app/api/compliance/document/route.ts` | `d7ea2b5514fd` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/compliance/kyb` | `SOURCE REVIEW REQUIRED` | `src/app/api/compliance/kyb/route.ts` | `5ee92fbd79ab` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/compliance/kyc` | `SOURCE REVIEW REQUIRED` | `src/app/api/compliance/kyc/route.ts` | `b1c1189da0d8` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/compliance/status` | `SOURCE REVIEW REQUIRED` | `src/app/api/compliance/status/route.ts` | `3262a8a6838d` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/compliance/upload` | `POST` | `src/app/api/compliance/upload/route.ts` | `9034b63eee1f` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/credi-flex` | `SOURCE REVIEW REQUIRED` | `src/app/api/credi-flex/route.ts` | `1d14569a948d` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/developer/apps/[id]/keys` | `SOURCE REVIEW REQUIRED` | `src/app/api/developer/apps/[id]/keys/route.ts` | `bc99fd00c856` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/developer/apps` | `SOURCE REVIEW REQUIRED` | `src/app/api/developer/apps/route.ts` | `2a7dcb6d4022` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/developer/oauth/authorize` | `SOURCE REVIEW REQUIRED` | `src/app/api/developer/oauth/authorize/route.ts` | `5446f77365ed` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/developer/oauth/token` | `SOURCE REVIEW REQUIRED` | `src/app/api/developer/oauth/token/route.ts` | `a636be4356aa` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/developer/usage` | `SOURCE REVIEW REQUIRED` | `src/app/api/developer/usage/route.ts` | `3ec57ff002f5` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/developer/webhooks` | `SOURCE REVIEW REQUIRED` | `src/app/api/developer/webhooks/route.ts` | `c7e3c497daa4` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/disputes/[id]/events` | `SOURCE REVIEW REQUIRED` | `src/app/api/disputes/[id]/events/route.ts` | `fcf91649d9a7` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/disputes/[id]/evidence` | `SOURCE REVIEW REQUIRED` | `src/app/api/disputes/[id]/evidence/route.ts` | `743a2a2ca9ce` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/disputes/[id]/resolve` | `SOURCE REVIEW REQUIRED` | `src/app/api/disputes/[id]/resolve/route.ts` | `41a78db2c6bc` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/disputes` | `SOURCE REVIEW REQUIRED` | `src/app/api/disputes/route.ts` | `8c91ae15fa23` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/escrow` | `SOURCE REVIEW REQUIRED` | `src/app/api/escrow/route.ts` | `1c1f97601c0b` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/health` | `GET, HEAD, POST, PUT (static exports; verify behavior)` | `src/app/api/health/route.ts` | `a7fd2ce72e39` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/intelligence/overview` | `SOURCE REVIEW REQUIRED` | `src/app/api/intelligence/overview/route.ts` | `95067d97445d` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/inventory/forecast` | `SOURCE REVIEW REQUIRED` | `src/app/api/inventory/forecast/route.ts` | `255d214bb28e` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/live/chat` | `SOURCE REVIEW REQUIRED` | `src/app/api/live/chat/route.ts` | `1031a5688815` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/live/cloudflare-webhook` | `POST` | `src/app/api/live/cloudflare-webhook/route.ts` | `017106ef92ef` | DISCOVERED | Webhook: signature/idempotency/replay review required |
| `/api/live/livekit-webhook` | `POST` | `src/app/api/live/livekit-webhook/route.ts` | `6e1ef56bef63` | DISCOVERED | Webhook: signature/idempotency/replay review required |
| `/api/live/products` | `SOURCE REVIEW REQUIRED` | `src/app/api/live/products/route.ts` | `79eff3d2fbbb` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/live` | `SOURCE REVIEW REQUIRED` | `src/app/api/live/route.ts` | `c004e4f76733` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/live/stream` | `SOURCE REVIEW REQUIRED` | `src/app/api/live/stream/route.ts` | `6dea4084e3a0` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/live/studio` | `SOURCE REVIEW REQUIRED` | `src/app/api/live/studio/route.ts` | `be1cbadc78bf` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/live/transport` | `POST` | `src/app/api/live/transport/route.ts` | `076e7e6336ce` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/locker` | `SOURCE REVIEW REQUIRED` | `src/app/api/locker/route.ts` | `c7b5fdaaa3f6` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/marketing/campaigns/[id]/creatives` | `SOURCE REVIEW REQUIRED` | `src/app/api/marketing/campaigns/[id]/creatives/route.ts` | `28d5f846f01f` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/marketing/campaigns/[id]` | `SOURCE REVIEW REQUIRED` | `src/app/api/marketing/campaigns/[id]/route.ts` | `eb36056061f6` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/marketing/campaigns` | `SOURCE REVIEW REQUIRED` | `src/app/api/marketing/campaigns/route.ts` | `3659dd8e8fcf` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/markets` | `SOURCE REVIEW REQUIRED` | `src/app/api/markets/route.ts` | `ab5e0e497716` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/negotiations/[id]/accept` | `SOURCE REVIEW REQUIRED` | `src/app/api/negotiations/[id]/accept/route.ts` | `6ee98492c9aa` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/negotiations/[id]/auto` | `SOURCE REVIEW REQUIRED` | `src/app/api/negotiations/[id]/auto/route.ts` | `cdf69e8f96fc` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/negotiations/[id]` | `SOURCE REVIEW REQUIRED` | `src/app/api/negotiations/[id]/route.ts` | `001f964bb281` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/negotiations` | `SOURCE REVIEW REQUIRED` | `src/app/api/negotiations/route.ts` | `0c5c7eec85f3` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/operations/[operation_id]` | `GET` | `src/app/api/operations/[operation_id]/route.ts` | `5c51a4c17252` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/orders` | `POST` | `src/app/api/orders/route.ts` | `f370d6833cf2` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/payments/coinbase/webhook` | `SOURCE REVIEW REQUIRED` | `src/app/api/payments/coinbase/webhook/route.ts` | `69999bb3e756` | DISCOVERED | Webhook: signature/idempotency/replay review required |
| `/api/payments/orchestrator` | `SOURCE REVIEW REQUIRED` | `src/app/api/payments/orchestrator/route.ts` | `b4797d5f7dcc` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/payments/rails/confirm` | `SOURCE REVIEW REQUIRED` | `src/app/api/payments/rails/confirm/route.ts` | `ddb5d0a7d6d6` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/payments/rails` | `SOURCE REVIEW REQUIRED` | `src/app/api/payments/rails/route.ts` | `b1eb898f4b80` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/payments` | `SOURCE REVIEW REQUIRED` | `src/app/api/payments/route.ts` | `980572b5f36e` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/payments/webhook` | `POST` | `src/app/api/payments/webhook/route.ts` | `8a95dc945c22` | DISCOVERED | Webhook: signature/idempotency/replay review required |
| `/api/product-graph/[id]` | `SOURCE REVIEW REQUIRED` | `src/app/api/product-graph/[id]/route.ts` | `2efefc50fa3e` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/products` | `SOURCE REVIEW REQUIRED` | `src/app/api/products/route.ts` | `e7fe28e10e69` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/ratings` | `SOURCE REVIEW REQUIRED` | `src/app/api/ratings/route.ts` | `2eeaeccae901` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/risk/signal` | `SOURCE REVIEW REQUIRED` | `src/app/api/risk/signal/route.ts` | `625b3dced64e` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/security/passkey/sync` | `SOURCE REVIEW REQUIRED` | `src/app/api/security/passkey/sync/route.ts` | `795aada99fd0` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/security/profile-verification` | `SOURCE REVIEW REQUIRED` | `src/app/api/security/profile-verification/route.ts` | `b2af362b96d4` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/social/publish` | `POST` | `src/app/api/social/publish/route.ts` | `250e3e5887b4` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/stripe/connect/account-link` | `SOURCE REVIEW REQUIRED` | `src/app/api/stripe/connect/account-link/route.ts` | `39ef93068dde` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/stripe/connect/create-account` | `POST` | `src/app/api/stripe/connect/create-account/route.ts` | `5892a49290df` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/stripe/connect/status` | `GET` | `src/app/api/stripe/connect/status/route.ts` | `7652d6bd2d4f` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/v1/catalog` | `SOURCE REVIEW REQUIRED` | `src/app/api/v1/catalog/route.ts` | `28ba9e1fb18d` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/v1/checkout/intent` | `SOURCE REVIEW REQUIRED` | `src/app/api/v1/checkout/intent/route.ts` | `dfd3f4f8ac7e` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/v1/openapi` | `SOURCE REVIEW REQUIRED` | `src/app/api/v1/openapi/route.ts` | `e2cad4d12765` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |
| `/api/wallet` | `GET, POST` | `src/app/api/wallet/route.ts` | `d3e8bf6f10c5` | DISCOVERED | Auth, role/ownership, rate limit, PII and test coverage require review |

## Mandatory certification fields

Before any route is marked `IMPLEMENTED` or `TESTED`, review and fill:

1. Authentication: public, optional session, authenticated session, service-to-service, or signed webhook.
2. Authorization: ownership, tenant/store membership, role, platform-admin, service-role only, and any resource-level checks.
3. Data classification: public, profile PII, KYC/KYB documents, payment/financial, private chat/media, operational telemetry.
4. Abuse controls: rate limit, CSRF/origin validation, request-size limits, schema validation and idempotency.
5. Side effects: tables/functions touched, Storage objects, payment rails, email, webhooks, provider session or scheduled task.
6. Evidence: unit/integration/E2E test path, passing CI run ID, exact commit and Preview verification.
7. Owner: responsible module/team and rollback procedure.

## Priority review order

1. Payment and billing webhooks, checkout, payment confirmation, refunds and wallet.
2. Auth callbacks/logout, compliance/KYC/KYB upload, admin/compliance.
3. LiveKit/Cloudflare webhooks, LIVE transport, stream, chat, media and guest paths.
4. Orders, inventory, affiliate referrals/commissions, B2B RFQ/awards/quotes.
5. Social publish, media, agent/AI and all public analytics/catalog endpoints.

Do not mark routes production-ready from source discovery, HTTP method names or a successful build alone.
