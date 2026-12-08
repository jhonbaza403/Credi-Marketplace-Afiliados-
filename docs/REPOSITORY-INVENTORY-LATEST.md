# CREDI — Inventario integral del repositorio

Este informe se genera de forma determinista desde el árbol de archivos del checkout actual mediante scripts/generate-repository-inventory.mjs.
Los totales describen presencia de archivos; no certifican funcionamiento, permisos, seguridad, integraciones ni preparación para producción.

## 1. Estructura

- Archivos: **940**.
- Directorios: **377**.
- Entradas: **1317**.
- Archivos de src/: **494**.
- Archivos de docs/: **65**.
- Archivos de scripts/: **15**.
- Archivos de supabase/: **291**.
- Archivos de tests/: **28**.
- Archivos de public/: **8**.

| Área raíz | Archivos |
|---|---:|
| .github | 11 |
| (root) | 22 |
| config | 3 |
| docs | 65 |
| public | 8 |
| scripts | 15 |
| sdk | 3 |
| src | 494 |
| supabase | 291 |
| tests | 28 |

## 2. Aplicación y rutas

- Páginas App Router: **107**.
- Route Handlers: **98**.
- Convenciones App Router: **5**.
- Entradas de página y API: **205**.

El registro detallado se mantiene en ROUTE_REGISTRY.md. DISCOVERED significa únicamente que el archivo existe.

## 3. Dominios y módulos

Directorios detectados bajo src/features/: account, affiliate, ai, auth, marketing, marketplace, payments, recommendation, social, subscriptions.

La clasificación por ruta es orientativa y requiere revisión humana. No demuestra que un dominio esté implementado ni conectado de extremo a extremo.

## 4. Supabase y pruebas

- Migraciones SQL activas: **256**.
- Migraciones SQL históricas: **4**.
- Archivos de pruebas SQL: **23**.
- Prefijos de migración duplicados por nombre: **0**.
- Pruebas E2E: **13**.
- Pruebas unitarias: **13**.
- Pruebas de integración: **1**.

La presencia de una migración local no demuestra que esté aplicada remotamente. La comparación de ledgers, backups y pruebas de restauración son procesos separados.

## 5. Automatización

- Workflows GitHub Actions: **9**.
- Scripts en scripts/: **15**.
- Documentos en docs/: **65**.

Los scripts de gobierno e inteligencia incluidos en este repositorio realizan análisis estático de solo lectura. No escriben en Supabase, Stripe, Vercel, Cloudflare ni LiveKit.

## 6. Límites de certificación

- El inventario no comprueba runtime, autorización efectiva, aislamiento de tenant ni políticas RLS aplicadas.
- Los conteos de pruebas no demuestran que se hayan ejecutado o que cubran cada recorrido.
- Ninguna ruta se promueve automáticamente a TESTED, PREVIEW-VERIFIED o PRODUCTION-READY.
- La certificación de pagos, afiliados, LIVE, webhooks, datos y despliegues requiere evidencia específica del entorno y del SHA.
- No se afirma capacidad de 20 millones simultáneos ni 100 millones sin pruebas de carga reproducibles, perfiles y métricas p95/p99.
