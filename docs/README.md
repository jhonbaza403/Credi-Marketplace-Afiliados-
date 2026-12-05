# Credi Marketplace — documentación canónica

Esta carpeta contiene los documentos de arquitectura, operación, auditorías y gobierno del proyecto. El código ejecutable y los estados comprobados de CI/Preview/proveedores tienen prioridad sobre cualquier afirmación documental.

## Inventarios y control de avance

- [Inventario integral del repositorio](REPOSITORY-INVENTORY-2026-12-05.md): estructura completa, rutas, datos, pruebas, automatización, ramas y brechas detectadas.
- [Registro de madurez de módulos](MODULE-READINESS-REGISTER-2026-12-05.md): estado y gates E2E de Social, Market, Affiliate, B2B, Chat, LIVE, Pay, Wallet, Trust, Logistics e Intelligence.
- [Registro canónico de rutas](../ROUTE_REGISTRY.md): páginas y Route Handlers descubiertos desde src/app; los estados se mantienen sin certificar hasta enlazar evidencia.
- [Plan de ejecución CREDI 100M](CREDI-100M-EXECUTION-PLAN.md): alcance, arquitectura, fases, modelo de capacidad y gates.
- [Auditoría de CREDI Social](CREDI_SOCIAL_AUDIT_2026.md): composición, publicación, historias, reels y verificación pendiente.
- [Auditoría 360](AUDIT-360-CREDI-2026-09-22.md): seguridad, Supabase, APIs, CI y despliegue (snapshot histórico).
- [Roadmap de hardening](ENGINEERING-HARDENING-ROADMAP.md) y [estado de hardening](ENGINEERING-HARDENING-STATUS.md).

## Arquitectura y diseño

- ARCHITECTURE-CONSTITUTION.md
- CREDI-PORTAL-ARCHITECTURE.md
- CREDI-AI-ARCHITECTURE.md
- credi-intelligence-architecture.md
- architecture.md
- api.md
- database.md
- security.md
- compliance.md
- deployment.md
- social-publishing.md

## Datos y Supabase

- SUPABASE_MIGRATIONS_GOVERNANCE.md
- supabase-migrations-audit.md
- supabase/preview-migration-reconciliation-2026-11-05.md
- supabase/production-preview-promotion-audit-2026-11-06.md
- supabase/migration-archive/README.md

Las migraciones activas se mantienen en supabase/migrations/ y las pruebas SQL en supabase/tests/. Las diferencias con Production y Preview deben revisarse por proyecto; nunca se deben renombrar o aplicar migraciones para hacer coincidir directorios sin reconciliar el historial remoto.

## Producto y operaciones

- live/ — blueprint de CREDI LIVE Studio y especificaciones.
- audits/ — auditorías por dominio, incluidas afiliación y crecimiento.
- legal/ — matriz de jurisdicciones y revisiones por mercado.
- BUILD-INSTRUCTIONS.md y BUILD-VERIFICATION.md.
- DEVELOPMENT-WORKFLOW.md y platform-github-vercel.md.

## Fuentes de verdad del repositorio

- Aplicación y rutas: src/app/
- Features de dominio: src/features/
- Componentes compartidos: src/components/
- Estado transversal: src/context/
- Infraestructura: src/lib/
- Servicios: src/services/
- Configuración: src/config/
- Esquemas: src/schemas/ y src/types/
- Datos, funciones y migraciones: supabase/
- Automatización: scripts/ y .github/workflows/
- Pruebas: tests/ y supabase/tests/

## Generar y verificar inventarios

```bash
npm run inventory:generate
npm run inventory:check
npm run audit:routes
npm run audit:menu
npm run audit:api
```

Antes de declarar un módulo listo deben pasar las pruebas unitarias, integración, API y E2E pertinentes, revisión de seguridad y autorización, Preview del SHA exacto y los gates de producción correspondientes. El recuento de archivos o rutas no equivale a completitud funcional.
