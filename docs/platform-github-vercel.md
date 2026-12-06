# GitHub + Vercel: contrato operativo de Credi Marketplace

Este documento define qué configuración es canónica, qué credenciales necesita cada flujo y qué comprobaciones son realmente bloqueantes. No contiene valores secretos ni reemplaza la configuración del proyecto en Vercel, GitHub, Supabase o Stripe.

## Fuente de verdad

- **GitHub** mantiene código, revisiones, Actions, auditorías, controles de secretos y trazabilidad de cambios.
- **Vercel** ejecuta la aplicación Next.js, las vistas previas y los despliegues de producción conectados al repositorio.
- **Supabase** mantiene PostgreSQL, Auth, RLS, Storage y funciones de base de datos.
- **Stripe** mantiene los pagos que se hayan habilitado y los webhooks verificados.

La aplicación no debe depender de Netlify para compilar, desplegar o validar una versión.

## Flujos conservados

| Flujo / archivo | Propósito | Dependencias y criterio |
| --- | --- | --- |
| `.github/workflows/ci.yml` | Validación de contrato, dependencias, estructura, rutas, variables, seguridad, lint, TypeScript, pruebas unitarias, Playwright y build | Node 24, npm 11.19.1, lockfile versionado y checks de proyecto |
| `.github/workflows/preview-gate.yml` | Verificar el estado de la vista previa asociada a un PR | Estado canónico de Vercel; puede usarse como check requerido para el merge |
| `.github/workflows/deploy.yml` | Verificación posterior al CI de la señal de Vercel del mismo commit | Es observabilidad/atestación post-CI; por sí sola **no** inicia ni bloquea un despliegue Vercel |
| `.github/workflows/security.yml` | Auditoría de dependencias y política de seguridad | Push a `main`/`develop`, PR contra `main` y ejecución programada |
| `.github/workflows/secrets.yml` | Detección de secretos comprometidos | Gitleaks y GitHub Actions |
| `.github/workflows/codeql.yml` | Análisis estático de seguridad | CodeQL en JavaScript/TypeScript |
| `.github/workflows/dependency-review.yml` | Auditoría de dependencias en PR | Revisión de árbol y política de seguridad |
| `.github/workflows/production-e2e.yml` | Smoke E2E manual y de solo lectura sobre el dominio canónico y el destino Supabase real | GitHub Environment `production`; verifica `/api/health`, `database=operational` y el project ref; no crea datos ni usa sesiones privilegiadas |
| `.github/workflows/vercel-platform-admin.yml` | Tareas administrativas manuales opcionales sobre Vercel | Token dedicado y alcance mínimo; revisar cambios antes de aplicar dominios, firewall o máquinas |

## Contrato de despliegue Vercel

`vercel.json` es la configuración versionada canónica: framework `nextjs`, instalación `npm ci`, build `npm run build` e ignore command `node scripts/vercel-ignore-build.mjs`.

El ignore command permite omitir builds si el commit contiene únicamente archivos de documentación, pruebas, migraciones SQL, scripts de mantenimiento/CI o configuración de GitHub. Si el diff no se puede inspeccionar, adopta el modo seguro y permite el build. Los cambios de código, rutas, dependencias y configuración runtime deben producir un build.

La integración Git de Vercel es la encargada de crear los despliegues reales. El workflow `deploy.yml` comprueba el estado del mismo commit después del CI; no debe interpretarse como una barrera previa al despliegue. Para bloquear promoción/alias se necesitan Deployment Checks nativos de Vercel; para bloquear el merge se necesita exigir los checks en la regla de rama o ruleset de GitHub. La regla de rama no puede verificarse desde este contrato estático.

## Secretos de GitHub Actions

| Nombre | Uso | Política |
| --- | --- | --- |
| `VERCEL_TOKEN` | Workflow manual de administración Vercel | Opcional para CI estándar; crear como secret de repositorio/entorno, con acceso mínimo al scope `bazwjhon-2554s-projects` y al proyecto `credi-marketplace-afiliados` |
| `E2E_STAGING_SUPABASE_SERVICE_ROLE_KEY` | Aprovisionamiento idempotente de fixtures | Secret exclusivo del Environment `staging`; solo se inyecta al provisionador |
| `E2E_STAGING_DATABASE_URL` | Comparación del historial de migraciones | Secret exclusivo del Environment `staging`; solo se inyecta al paso de consulta de solo lectura |
| `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY` | `createAdminClient()` del backend CREDI en Staging | Pendiente de una clave administrativa del proyecto Staging, cifrada y limitada a la rama Preview; nunca copiar Producción ni usar `NEXT_PUBLIC_*` |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` | TURN para audio/vídeo E2E | Pendientes de configuración como variables server-only de Vercel Preview para la rama Staging; nunca incluir en logs ni `NEXT_PUBLIC_*` |

`GITHUB_TOKEN` lo proporciona GitHub Actions a cada ejecución. No se debe crear manualmente un token con más permisos para sustituirlo. Los workflows deben conservar permisos mínimos por archivo.

## Destinos E2E verificados

El archivo `config/credi-deployment-targets.json` define los destinos canónicos. Producción apunta a `https://credi-marketplace-afiliados.vercel.app` y Supabase `fusnmvmveqdzmzohhlzm`. Staging apunta al proyecto aislado `yjxybhpubxhblfyfzlmk` y a la rama E2E declarada en ese manifiesto.

En Vercel se han configurado para **Production** las variables públicas `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL` y `NEXT_PUBLIC_SITE_URL` con los valores canónicos del proyecto `fusnmvmveqdzmzohhlzm` y el dominio `https://credi-marketplace-afiliados.vercel.app`. No se han leído ni cambiado claves privadas de Producción.

En Vercel se han configurado para **Preview**, limitadas a la rama `feat/credi-livekit-multitransport-mainline-20261205`, `CREDI_STAGING_APP_URL`, `CREDI_STAGING_GIT_BRANCH`, `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` apuntando al proyecto aislado `yjxybhpubxhblfyfzlmk`. El despliegue Preview READY que sirvió como origen fue creado antes de estos últimos cambios; hace falta una nueva compilación para que las variables se reflejen en el runtime. Vercel sigue aplicando el límite de builds, por lo que no se declara desplegada la configuración nueva hasta verificar un deployment posterior.

El workflow `production-e2e.yml` usa el GitHub Environment `production` y solo realiza peticiones GET. Verifica que Vercel responda como Producción, que la base de datos esté operativa y que el proyecto Supabase conectado por el runtime sea el project ref canónico. No necesita `E2E_STORAGE_STATE_JSON`, cuentas, conversación, IDs de operación ni sala LIVE. Esos datos no se deben crear ni consultar en Producción para hacer pasar un test.

GitHub crea automáticamente el Environment `production` cuando un workflow que lo referencia se ejecuta por primera vez. Antes de ejecutar el workflow desde la rama por defecto, configura revisores requeridos y restringe las ramas permitidas en **Settings → Environments → production**. La conexión actual permite crear el workflow, pero no configurar ni leer secretos o reglas de protección de GitHub. Este smoke no depende de secretos.

El workflow manual estará disponible en Actions después de que `.github/workflows/production-e2e.yml` llegue a la rama por defecto. No se fusiona el PR solo para habilitarlo.
## Variables del proyecto Vercel

Las variables de la aplicación se configuran en **Vercel Project Settings → Environment Variables**, separadas por Production, Preview y Development según el uso. El template local `.env.example` contiene nombres y placeholders; no es la fuente de valores productivos.

Variables centrales:

- Públicas necesarias para conectar el cliente Supabase: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Server-only cuando cada función esté habilitada: claves de Supabase servidor, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` y claves de proveedores AI o media.
- `VERCEL_GIT_COMMIT_SHA` y `VERCEL_GIT_PREVIOUS_SHA` son datos del sistema que Vercel inyecta. No deben copiarse a GitHub Secrets ni configurarse manualmente para el ignore command.

Las variables `NEXT_PUBLIC_*` se exponen al navegador; nunca deben contener claves secretas. No se deben imprimir valores secretos en logs ni sincronizarlos mediante un commit.

## Criterios de seguridad y operación

1. El lockfile versionado se valida tal como está; CI no debe reescribirlo para luego validar una versión regenerada.
2. La prueba E2E de producción es manual y usa cuentas/datos de prueba. Checkout, webhook, comisiones y wallet requieren idempotencia y un modo de prueba seguro.
3. Cambios en SQL se despliegan y verifican en Supabase, no con un build Vercel. No reordenar ni eliminar migraciones históricas sin comparar antes el historial remoto.
4. Un workflow exitoso no prueba por sí solo que la protección de rama esté configurada ni que los secretos existan. La disponibilidad de cada secret se valida al ejecutar el workflow que lo necesita.
5. Los workflows de GitHub, la configuración Vercel, los controles de seguridad y la documentación de despliegue se conservan mientras cumplan este contrato y no dupliquen o interfieran con los despliegues canónicos.

## Auditoría reproducible

```bash
npm run audit:platform
npm run check
```

La auditoría comprueba la presencia y coherencia de workflows, comandos Vercel, nombres de scripts, los contextos canónicos de despliegue y la ausencia de referencias de Netlify en GitHub Actions. No puede consultar ni modificar valores secretos, protección de ramas ni settings privados de Vercel.
