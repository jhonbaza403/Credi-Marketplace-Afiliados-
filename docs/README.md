# Credi Marketplace — documentación canónica

Esta carpeta es la fuente documental única del proyecto. La documentación de arquitectura y operación debe vivir aquí y mantenerse sincronizada con el código ejecutable.

## Estructura

```text
docs/
├── README.md
├── architecture.md
├── api.md
├── database.md
├── security.md
├── compliance.md
├── deployment.md
├── social-publishing.md
└── supabase-migrations-audit.md
```

Los archivos `.svg` del directorio `docs/` son recursos documentales asociados a esos documentos y no forman parte de los assets públicos de la aplicación.

## Fuente de verdad

- Aplicación: `src/app/`
- Componentes compartidos: `src/components/`
- Features de dominio: `src/features/`
- Estado transversal: `src/context/`
- Infraestructura: `src/lib/`
- Servicios: `src/services/`
- Contratos: `src/types/` y `src/schemas/`
- Assets web: `public/`
- Supabase: `supabase/`

La implementación, migraciones, CI/CD y configuración real tienen prioridad sobre cualquier afirmación documental.

## Verificación

Antes de declarar el proyecto listo:

```bash
npm ci
npm run verify:structure
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run security:audit
npm run build
```


## Gobierno e inventario del ecosistema

- [Inventario actual del repositorio](REPOSITORY-INVENTORY-LATEST.md): informe reproducible de archivos, rutas, pruebas y migraciones locales.
- [Registro canónico de rutas](../ROUTE_REGISTRY.md): páginas y Route Handlers descubiertos; no es certificación funcional.
- [Gobierno del ecosistema](ECOSYSTEM-GOVERNANCE.md): análisis estático y clasificación de dominios.
- [Trazabilidad de recorridos](CREDI-TRACEABILITY-MODEL.md): vínculo entre UI, APIs, seguridad/datos y evidencia.
- [CREDI Intelligence Control Center](CREDI-INTELLIGENCE-CONTROL-CENTER.md): catálogo de dominios y gobierno humano.
- [Ingesta de eventos operativos](CREDI-OPERATIONAL-EVENT-INGESTION.md): contrato HMAC, validación, idempotencia y panel operativo; la migración remota requiere respaldo y aprobación.
- [Checklist maestro de preparación](CREDI-MASTER-PREPARATION-CHECKLIST.md): 36 criterios, tres dimensiones y 23 jornadas; el estado inicial es NO-GO hasta aportar evidencia reproducible.
- [Inventario integral del ecosistema](CREDI-COMPLETE-ECOSYSTEM-INVENTORY.md) y [manifiesto físico](CREDI-REPOSITORY-FILE-MANIFEST.json): artefactos generados desde el árbol del repositorio.
- [Snapshot histórico del 5 de diciembre de 2026](REPOSITORY-INVENTORY-2026-12-05.md): conservar como fotografía histórica, no como estado actual.
