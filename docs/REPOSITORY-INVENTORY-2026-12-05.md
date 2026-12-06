# CREDI — Inventario integral del repositorio

Repositorio auditado: jhonbaza403/Credi-Marketplace-Afiliados-.
Rama base del snapshot: main.
Commit base revisado: 30169d619695d35323f8d3489c495224405b4572.
Objetivo: una fuente de inventario para todas las áreas del repositorio; no implica que cada módulo esté terminado.

## 1. Estructura física detectada

- Archivos: **898**.
- Directorios: **366**.
- Entradas (archivos + directorios): **1264**.
- Archivos de src/: **478**.
- Archivos de docs/: **51**.
- Archivos de scripts/: **15**.
- Archivos de supabase/: **287**.
- Archivos de tests/: **21**.
- Archivos de public/: **8**.

| Área raíz | Archivos |
|---|---:|
| .github | 11 |
| (root) | 21 |
| config | 3 |
| docs | 51 |
| public | 8 |
| scripts | 15 |
| sdk | 3 |
| src | 478 |
| supabase | 287 |
| tests | 21 |

## 2. Aplicación y rutas

- Páginas App Router detectadas: **105**.
- Route Handlers detectados: **94**.
- Archivos de convenciones de App Router (layout, loading, error, not-found, etc.): **5**.
- Registro detallado: ../ROUTE_REGISTRY.md.

Las páginas y handlers se clasifican como DISCOVERED; la presencia no prueba autenticación, permisos, respuesta HTTP, persistencia, experiencia completa ni disponibilidad de un proveedor externo.

## 3. Features y dominios

Directorios inmediatos detectados bajo src/features/: account, affiliate, ai, auth, marketing, marketplace, payments, recommendation, social, subscriptions.

Este listado no agota los dominios. La aplicación también organiza capacidades mediante src/app/, src/components/, src/context/, src/lib/, src/services/, src/config/, src/schemas/, src/types/, supabase/ y sdk/.

Dominios funcionales que deben permanecer en el inventario integral:

- CREDI SOCIAL y publicación multimedia.
- Marketplace, catálogo, productos, servicios, vendedores, carrito, órdenes e inventario.
- Afiliados, atribución, comisiones y liquidación.
- CREDI BUSINESS / B2B: empresas, RFQ, ofertas, negociación y órdenes.
- CREDI CHAT: conversaciones, grupos, mensajes, medios, presencia y llamadas.
- CREDI LIVE: salas, anfitriones, invitados, transporte, moderación, productos, grabación y reproducción.
- CREDI PAY, Stripe, pagos, billetera, CREDI-ESCROW, impuestos, settlement y disputas.
- Identity, Credi ID, KYC/KYB, reputación, privacidad y seguridad.
- CREDI INTELLIGENCE, CREDIT AI, SUPPLY AI, CATALOG AI, FLEX AI, LOCKER y AUTOMATION.
- Notificaciones, marketing, analytics, Developer Platform, API, OAuth y webhooks.
- Aplicación móvil/responsive, internacionalización y accesibilidad.

La lista anterior es un mapa de dominios a verificar, no una declaración de que todos los recorridos estén certificados.

## 4. Datos y Supabase

- Migraciones activas en supabase/migrations/: **252** archivos.
- Migraciones históricas en supabase/legacy-migrations/: **4** archivos.
- Pruebas SQL en supabase/tests/: **23** archivos.
- Prefijos de migración duplicados detectados por nombre: **0**.

Los prefijos repetidos, si existen, deben compararse con historial remoto antes de cualquier cambio. No renombrar ni borrar migraciones aplicadas, no reparar historial con SQL inventado y no ejecutar migraciones productivas como parte del inventario.

## 5. Pruebas

- E2E: **12** archivos de prueba.
- Unitarias: **7** archivos de prueba.
- Integración TypeScript/JavaScript: **1** archivos de prueba.
- SQL Supabase: **23** archivos.

El número de archivos no equivale al número de casos ni demuestra cobertura de cada flujo. Debe enlazarse la evidencia por módulo y por recorrido crítico.

## 6. Automatización y documentación

- Workflows GitHub Actions: **9**.
- Scripts bajo scripts/: **15**.
- Auditorías existentes: estructura, inventarios, preparación de ecosistema, rutas/API, menú, entorno, configuración de plataforma, seguridad y migraciones Supabase.
- Documentación bajo docs/: **51** archivos; incluye CREDI MASTER PREPARATION CHECKLIST.

Los documentos de arquitectura, auditorías, hardening, CREDI 100M, LIVE, Social, migraciones y compliance son referencias complementarias. Las afirmaciones de estado deben contrastarse con el código y los checks actuales; los snapshots históricos no deben confundirse con el estado del día.

## 7. Hallazgos de gobierno externo (snapshot de GitHub, 2026-12-05)

- Ramas detectadas: **63**; ramas protegidas: **0**.
- main figura sin protección de rama en la consulta realizada.
- PR abiertos en el snapshot: **#124, #123, #122, #114 y #52**.
- PR #124 (CREDI LIVE) permanece sin fusionar y requiere resolver checks/hallazgos de revisión, incluido un hallazgo CodeQL observado en src/app/api/live/studio/route.ts.
- PR #114 trata la misma línea LIVE anterior; revisar solapamiento antes de cerrar o fusionar.
- Las ramas históricas feat/route-completeness-audit, feat/route-completeness-patch-final, feat/social-premium-foundation y fix/e2e-social-navigation divergen de main. Sus commits y parches requieren cherry-pick selectivo y nuevas pruebas; no fusionar ramas completas sin reconciliación.

Este bloque es una fotografía externa de GitHub tomada durante la auditoría; debe actualizarse con una nueva consulta antes de tomar decisiones de merge.

## 8. Brechas prioritarias de inventario y verificación

1. Completar ROUTE_REGISTRY.md con cada página y handler real; revisar autenticación, autorización, roles, sensibilidad, rate limit, idempotencia y evidencia E2E ruta por ruta.
2. Enlazar cada módulo y recorrido de usuario con pruebas unitarias, integración, API y E2E; no usar el recuento de archivos como indicador de finalización.
3. Revalidar diferencias de migraciones Production/Preview, revisar privilegios SECURITY DEFINER y políticas RLS; backups y restauración probada son prerrequisito.
4. Cerrar los defectos LIVE y sus verificaciones antes de fusionar PR #124; preservar R2 desactivado.
5. Proteger main y configurar required checks/approvals mediante una operación de administración autorizada.
6. Mantener el contrato de runtime y dependencias sincronizado con package.json; documentar snapshots antiguos como históricos.
7. Reconciliar inventario de ramas y PRs, asignando propietario, propósito, base válida y decisión explícita de conservar, cherry-pick, cerrar o archivar.

## 9. Seguridad de los cambios

- Este inventario es de solo lectura sobre el estado de aplicación y datos.
- No se aplican migraciones, no se escriben datos Supabase, no se crean pagos, no se rotan secretos y no se cambia Vercel.
- Cloudflare R2 permanece desactivado; no se utiliza Cloudflare Workers como plataforma primaria.
- No se afirma capacidad de 20 millones simultáneos ni de 100 millones hasta tener pruebas de carga reproducibles, perfil de trabajo y métricas p95/p99.

## 10. Cambios propuestos tras el snapshot inicial

La auditoría mantiene tres pull requests de trabajo, todos en borrador y sin integrar en `main`:

| PR | Alcance | Estado y límites |
|---|---|---|
| [#125 — inventario verificable](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/pull/125) | Generador, `ROUTE_REGISTRY.md`, documentación integral, matriz de madurez y gate de drift en CI | Draft; inventario/contratos/estáticos aprobados en las ejecuciones observadas; CI completo sigue pendiente. Preview de Vercel bloqueado por límite del proveedor |
| [#126 — interacción social](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/pull/126) | Me gusta con sesión/RLS/rate limit, estadísticas y compartir enlaces externos desde las tarjetas del muro | Draft; no fusionada; validar el SHA actual, E2E y Preview antes de integrar |
| [#127 — inteligencia operativa e inventario completo](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/pull/127) | Ingesta firmada de eventos que reutiliza `operation_events`; manifiesto completo de archivos/superficies y registro de brechas de CREDI | Draft y apilada sobre #125; migración sin aplicar. CI/seguridad deben pasar para el SHA final. Vercel Preview bloqueado por límite del proveedor |

### Dependencia obligatoria antes de integrar

PR #126 agrega `POST /api/social/likes` y un flujo de página/compartir que no existen en el inventario base de `main`. Por ello, antes de que ambas PR puedan quedar integradas juntas, se debe:

1. Integrar primero el generador/registro de PR #125 solamente cuando todos sus gates requeridos pasen.
2. Actualizar la rama de PR #126 sobre el nuevo `main`, regenerar `ROUTE_REGISTRY.md` y el informe para incluir la nueva ruta, y repetir CI, seguridad y E2E.
3. No fusionar PR #126 con una comprobación `inventory:check` desactualizada.
4. Si Vercel sigue con el límite de builds, mantener Preview sin certificar y no sustituirlo por una aprobación manual.

La guía [CREDI-COMPLETE-ECOSYSTEM-INVENTORY.md](CREDI-COMPLETE-ECOSYSTEM-INVENTORY.md) y el [manifiesto completo](CREDI-REPOSITORY-FILE-MANIFEST.json) enumeran las superficies físicas del repositorio. Este estado registra propuestas, no funciones ya disponibles en producción.
