# CREDI — Gobierno automatizado del ecosistema

## Propósito

El inventario de rutas es una parte del gobierno técnico. CREDI necesita un proceso repetible para descubrir, clasificar y señalar qué componentes requieren validación, sin confundir presencia de archivos con funcionalidad certificada.

El primer control se implementa en `scripts/audit-ecosystem-governance.mjs` y se ejecuta mediante:

- `npm run governance:audit`: descubrimiento estático de solo lectura.
- `npm run governance:audit:strict`: además devuelve error cuando detecta colisiones de ruta.

El proceso se incorpora al workflow principal de CI después de comprobar el inventario generado.

## Alcance actual del motor

El análisis recorre el repositorio y descubre:

1. Páginas y Route Handlers de Next.js App Router.
2. Métodos HTTP exportados estáticamente.
3. Candidatos a Server Actions mediante directivas `use server`.
4. Migraciones SQL y archivos SQL de pruebas/políticas.
5. Archivos de pruebas, scripts y workflows.
6. Dependencias que sugieren integraciones con Stripe, Supabase, Vercel, Cloudflare, LiveKit y proveedores de IA.
7. Nombres de variables de entorno, nunca sus valores.

Cada ruta se etiqueta con dominio funcional inferido, sensibilidad potencial, archivo fuente y estado de verificación. Los dominios inferidos son una ayuda de clasificación y requieren revisión humana.

## Estados y evidencias

| Estado | Significado |
|---|---|
| DISCOVERED | Se encontró el archivo fuente. |
| CLASSIFIED | Dominio, tipo y sensibilidad revisados. |
| IMPLEMENTED | La implementación fue revisada; no implica pruebas aprobadas. |
| TESTED | Pruebas relevantes aprobadas para un SHA concreto. |
| PREVIEW-VERIFIED | El SHA exacto fue probado en Preview con flujos críticos. |
| PRODUCTION-READY | Seguridad, operación, recuperación y liberación fueron aprobadas. |
| BLOCKED | Existe un defecto o dependencia que impide avanzar. |
| DEPRECATED | Hay reemplazo y plan de retirada documentados. |

El motor estático no promueve rutas a TESTED, PREVIEW-VERIFIED ni PRODUCTION-READY. Esos estados necesitan evidencias de ejecución independientes.

## Controles de seguridad

- La auditoría es de solo lectura: no cambia código de negocio, base de datos, secretos, servicios ni infraestructura.
- No imprime valores de variables de entorno.
- No ejecuta migraciones ni consultas de escritura.
- No crea pagos, sesiones, usuarios ni objetos de almacenamiento.
- No altera Vercel, Supabase, Stripe, Cloudflare Stream ni LiveKit.
- Las rutas financieras, privilegiadas y de identidad quedan señaladas para revisión de autenticación, autorización, propiedad, aislamiento por tenant, validación, auditoría y controles antiabuso.
- Una coincidencia de texto o ruta no prueba que exista una vulnerabilidad ni que la protección esté ausente.

## Límites conocidos

El análisis estático no puede demostrar por sí solo:

- que una ruta responda correctamente en runtime;
- que un guard o middleware cubra todos los caminos;
- que RLS sea correcto frente a usuarios reales;
- que una operación financiera sea idempotente y esté conciliada;
- que un webhook valide firma, timestamp y replay;
- que un proveedor externo esté disponible;
- que una prueba cubra el comportamiento real;
- que un despliegue de Preview o producción esté operativo.

Los métodos HTTP reexportados, rutas creadas mediante patrones dinámicos, rewrites, redirects, Server Actions complejas y eventos asíncronos necesitan analizadores especializados o revisión complementaria.

## Evolución prevista

1. **Discovery:** inventario físico, rutas, handlers, Server Actions, SQL, pruebas e integraciones.
2. **Classification:** catálogo explícito de dominios, propietarios, criticidad y sensibilidad.
3. **Validation:** contratos de API, esquemas, migraciones, llamadas y dependencias.
4. **Protection:** revisión de autenticación, autorización, RLS, webhooks, rate limits y aislamiento.
5. **Evidence:** asociación de pruebas unitarias, integración, E2E y despliegues al SHA probado.
6. **Governance:** políticas de merge, required checks, revisión y trazabilidad de cambios.
7. **Continuous intelligence:** detección de desviaciones en cada PR y actualización del inventario.

## Criterio de aceptación

Una auditoría satisfactoria significa que el proceso pudo descubrir y clasificar los elementos estáticos sin errores estructurales. No significa que todo CREDI esté terminado o listo para producción.

Los cambios automáticos correctivos quedan fuera del alcance inicial. Cualquier remediación debe presentarse como cambio revisable mediante pull request, con pruebas y aprobación explícita.
