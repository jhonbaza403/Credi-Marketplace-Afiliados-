# CREDI — procedimiento seguro de recuperación de drift (2026-12-05)

**Estado: procedimiento preparado; respaldos/restauración NO ejecutados.** Las ocho fuentes SQL históricas recuperadas están archivadas como `.sql.disabled` en `docs/supabase/migration-archive/README.md`, fuera de `supabase/migrations/`. El mapa de versiones y SHA se mantiene en ese README y en `docs/STAGING-MIGRATION-AUDIT-2026-12-08.md`. No ejecutar `db push`, `migration repair`, `db pull`, `apply_migration` ni E2E de datos hasta cerrar las puertas de recuperación.


> **Actualización de ubicación (2026-12-08):** La ruta canónica del archivo de SQL históricos recuperados es `docs/supabase/migration-archive/`, con manifiesto `README.md`. Los archivos permanecen como `.sql.disabled` y no están en el flujo de migraciones activas. Este runbook conserva el corte original del 5 de diciembre; usa `docs/STAGING-MIGRATION-AUDIT-2026-12-08.md` para los recuentos de la rama de integración actual.

## 0. Entornos autorizados

| Uso | Proyecto | Regla |
|---|---|---|
| Captura Staging | `yjxybhpubxhblfyfzlmk` | Solo lectura remota durante captura |
| Captura Production | `fusnmvmveqdzmzohhlzm` | Solo lectura, sin escritura en ningún momento |
| Validación de restore | Supabase local en Docker, aislado | No usar los dos proyectos existentes como destino |

No crear otro proyecto remoto Supabase. Los archivos de backup deben guardarse cifrados fuera del repositorio. No subir dumps de datos, roles, Auth ni documentos de usuarios a GitHub.

**Condición de plan:** la organización Supabase asociada fue consultada y actualmente informa `Free` (`tier_free`). La documentación oficial indica backups diarios automáticos para planes Pro/Team/Enterprise; no se debe asumir una copia automática diaria en estos proyectos Free. Para la verificación actual se requiere exportación lógica manual y restauración local. Confirmar el inventario real de backups en el Dashboard antes de declarar cobertura de recuperación: [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups).

**Alcance de recuperación:** los dumps de Postgres no incluyen cuerpos de objetos Storage; la clonación/restore a un nuevo proyecto tampoco transfiere objetos Storage ni todos los ajustes Auth, Realtime, funciones Edge, secretos o extensiones. Este plan no crea otro proyecto: la prueba será en Docker/local y esos componentes se exportan/validan separadamente. Referencias: [Backup and Restore CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore), [CLI db dump reference](https://supabase.com/docs/reference/cli/supabase-db-dump) y [Restore to a new project](https://supabase.com/docs/guides/platform/clone-project).

## 1. Qué significan los 14 registros remotos

Los 8 registros Staging y 6 Production sin archivo local exacto son **filas del historial remoto**, no necesariamente 14 cambios manuales independientes. Pueden representar migraciones eliminadas, renombradas, reversiones parciales o cambios cuyo SQL ya fue absorbido por otros archivos. No crear 14 archivos vacíos ni asumir que cada fila representa un DDL distinto.

La fuente de verdad debe triangular:
1. fila de historial y timestamp;
2. SQL histórico recuperado de Git/artefactos/backup, si existe;
3. catálogo actual del proyecto;
4. diff entre catálogo remoto y shadow local reconstruido desde migraciones;
5. efectos y permisos esperados.

## 1A. Recuperación histórica del SQL — completada

La recuperación original de los 14 registros remotos sin archivo exacto en la rama está cerrada a nivel de procedencia: 8 SQL únicos fueron recuperados desde ramas históricas y archivados en `docs/supabase/migration-archive/`, fuera de `supabase/migrations/`. Los seis pares Production/Staging tienen el mismo Git blob SHA y contenido byte a byte; los otros dos archivos son las fuentes Staging-only de Storage y Spatial Assets. La tabla de correspondencia está en `docs/supabase/migration-archive/README.md`.

Esto prueba el origen del SQL, no que todos sus efectos sigan aplicados ni que deban repetirse. No mover los archivos al directorio activo ni ejecutarlos directamente. La comparación de efectos debe ocurrir sobre las restauraciones locales.

## 2. Preparación local sin vincular un destino por defecto

Usar un checkout limpio de la rama del PR y verificar CLI/Docker:

```powershell
git status --short
supabase --version
docker version
```

Autenticar el CLI localmente con `supabase login` (el token queda gestionado por el CLI) y definir solo los IDs de proyecto como variables de entorno. No cargar connection strings con contraseña si se puede seleccionar el proyecto por ID; nunca imprimir contraseñas, tokens o claves.

```powershell
$env:CREDI_STAGING_PROJECT_REF = "yjxybhpubxhblfyfzlmk"
$env:CREDI_PRODUCTION_PROJECT_REF = "fusnmvmveqdzmzohhlzm"

if ($env:CREDI_STAGING_PROJECT_REF -eq $env:CREDI_PRODUCTION_PROJECT_REF) {
  throw "Los dos destinos no pueden ser iguales."
}
```

No usar `supabase link` en esta fase. La CLI actual permite seleccionar cada destino con `--remote=<project-ref|URL>`; también imprime una línea `Target:` en stderr. Antes de guardar cualquier salida, comprobar que el destino nombrado coincide con el proyecto esperado. En CLI v3, `--db-url` y `--linked` siguen funcionando pero están obsoletos; CLI v4 los elimina. Usa `--remote` para evitar instrucciones que dependan de una versión antigua. Si el CLI pide la contraseña de base de datos, introducirla únicamente en el prompt local, no como argumento ni en el historial del shell.

## 3. Puerta A — respaldos previos a cualquier diff de esquema

Para cada proyecto, ejecutar localmente y en directorios privados separados. No commitear los archivos. La CLI actual admite `--remote=<project-ref>`; no se requiere `supabase link`.

### A. Dump de roles y esquemas/datos de aplicación

```powershell
# STAGING
supabase db dump --remote=$env:CREDI_STAGING_PROJECT_REF --role-only -f staging-roles.sql
supabase db dump --remote=$env:CREDI_STAGING_PROJECT_REF -f staging-schema.sql
supabase db dump --remote=$env:CREDI_STAGING_PROJECT_REF --data-only --use-copy -f staging-data.sql -x "storage.buckets_vectors" -x "storage.vector_indexes"

# PRODUCTION — consultas de exportación solamente; nunca restaurar sobre Production
supabase db dump --remote=$env:CREDI_PRODUCTION_PROJECT_REF --role-only -f production-roles.sql
supabase db dump --remote=$env:CREDI_PRODUCTION_PROJECT_REF -f production-schema.sql
supabase db dump --remote=$env:CREDI_PRODUCTION_PROJECT_REF --data-only --use-copy -f production-data.sql -x "storage.buckets_vectors" -x "storage.vector_indexes"
```

### B. Comprobar explícitamente los esquemas administrados Auth/Storage

La referencia actual de `supabase db dump` dice que el dump estándar excluye los esquemas administrados por Supabase, incluidos `auth` y `storage`, además de los esquemas de extensiones. Por ello, **no considerar los seis archivos anteriores como una copia completa de Auth/Storage**.

Primero ejecutar solo `--dry-run` para comprobar qué incluiría exactamente la versión instalada cuando se seleccionan ambos esquemas:

```powershell
supabase db dump --remote=$env:CREDI_STAGING_PROJECT_REF --schema=auth,storage --dry-run
supabase db dump --remote=$env:CREDI_PRODUCTION_PROJECT_REF --schema=auth,storage --dry-run
```

Revisar el comando `pg_dump` mostrado en cada salida. Debe seleccionar expresamente los esquemas esperados y no excluirlos. No publicar la salida completa si incluye datos sensibles. Si el CLI no incluye realmente los esquemas gestionados, detenerse y elegir un método de exportación soportado por Supabase para el alcance requerido; no improvisar con un dump que omita tablas.

Solo si el dry-run confirma el alcance, ejecutar los dumps gestionados en ficheros separados y protegidos:

```powershell
supabase db dump --remote=$env:CREDI_STAGING_PROJECT_REF --schema=auth,storage -f staging-managed-schema.sql
supabase db dump --remote=$env:CREDI_STAGING_PROJECT_REF --schema=auth,storage --data-only --use-copy -f staging-managed-data.sql -x "storage.buckets_vectors" -x "storage.vector_indexes"

supabase db dump --remote=$env:CREDI_PRODUCTION_PROJECT_REF --schema=auth,storage -f production-managed-schema.sql
supabase db dump --remote=$env:CREDI_PRODUCTION_PROJECT_REF --schema=auth,storage --data-only --use-copy -f production-managed-data.sql -x "storage.buckets_vectors" -x "storage.vector_indexes"
```

Los ficheros Auth pueden contener PII, identidades y datos de acceso; los metadatos de Storage pueden contener nombres y rutas privadas. Mantener todos los archivos cifrados y fuera de GitHub. Los passwords de roles personalizados no se incluyen en el dump de roles; deberán definirse de nuevo en el entorno local de recuperación, nunca copiarse a texto plano.

### C. Storage, configuración de plataforma y funciones

Incluso si el dump contiene filas de `storage.objects`, **no contiene los cuerpos binarios almacenados mediante Storage API**. Exportar por separado el inventario de cada bucket y descargar sus objetos usando un proceso local autorizado de solo lectura, generando manifiesto de ruta, tamaño, MIME y SHA-256. No basta con conservar solo las filas metadata.

Capturar por separado:
- configuración de buckets (public/private, tamaño, MIME), políticas de `storage.objects` y publicaciones Realtime;
- fuentes de Edge Functions, versiones, configuración JWT y hashes de despliegue (las fuentes actuales se han archivado en `docs/recovered-edge-functions/`);
- Auth providers, redirect URLs, SMTP y otros ajustes de Dashboard; registrar valores no secretos y guardar credenciales únicamente en un gestor de secretos;
- inventario de secrets por nombre (nunca valores), dominios, webhooks y configuración externa necesaria para recuperar el servicio.

Validar tamaño, fecha, checksums SHA-256, ausencia de errores y acceso restringido a todos los archivos. Conservarlos cifrados. No basta con que los comandos terminen: restaurar cada conjunto en un destino local aislado y comprobar tablas, constraints, funciones, políticas, triggers, roles y recuentos de datos de control. La restauración de Auth/Storage administrados debe respetar las versiones locales de los servicios Supabase y probarse por separado antes de incorporar esos esquemas a la stack local.

**Alcance del CLI:** la documentación actual de `supabase db dump` especifica que los esquemas gestionados `auth` y `storage` se excluyen por defecto. El flag `--schema` permite seleccionar esquemas, pero hay que verificar el SQL real con `--dry-run` en la versión CLI instalada; no asumir que la selección supera todos los filtros internos. Storage API object bodies, Edge Functions, provider settings, secrets, Realtime y demás configuración de plataforma requieren captura/validación separada.

La prueba de restauración debe ser independiente para Staging y Production. No restaurar Production encima de Staging ni viceversa. Si no se puede restaurar con éxito, detener el plan.

## 4. Fase 1A — diff de Staging, sin aplicar DDL

Con Docker y el shadow DB local disponibles:

```powershell
supabase db diff --remote=$env:CREDI_STAGING_PROJECT_REF -f hotfix_staging_catalog_drift
```

El diff compara el esquema remoto con el shadow DB construido aplicando las migraciones locales. Es un diff agregado de estado, no una recuperación cronológica de las ocho filas históricas. Puede incluir diferencias de múltiples migraciones y proponer operaciones destructivas. Revisar el archivo línea por línea; nunca ejecutarlo automáticamente.

Complementar con consultas específicas para:
- `public`, `private`, `auth`, `storage` y extensiones permitidas;
- columnas, tipos, defaults, constraints y secuencias;
- índices, políticas RLS, triggers, funciones, vistas y ACL;
- `storage.buckets`, políticas de `storage.objects`, objetos almacenados y límites MIME;
- publicaciones Realtime y miembros de `supabase_realtime`;
- roles, grants y default privileges.

La CLI actual usa pg-delta como motor de diff por defecto; no agregar flags de versiones antiguas salvo que la versión instalada los documente. `db diff` es un diff de esquema contra una shadow DB y no es una exportación de datos ni de objetos binarios de Storage. Incluso si el diff incluye políticas personalizadas de `storage.objects`/`auth`, no reemplaza la exportación de los objetos binarios ni los ajustes de plataforma.

## 5. Fase 1B — diff de Production, solo lectura

Ejecutar de forma independiente, sin cambiar `supabase/config.toml` ni enlazar el proyecto por defecto:

```powershell
supabase db diff --remote=$env:CREDI_PRODUCTION_PROJECT_REF -f hotfix_production_catalog_drift
```

Production permanece sin escrituras. No ejecutar `db push`, `migration repair`, `db pull`, SQL DDL, seed ni provisionamiento contra Production.

Las dos funciones de liquidación exclusivas de Production son críticas: capturar definición, dependencias, ACL, propietario, search_path, llamadas y tablas afectadas. No recrearlas automáticamente a partir del diff sin revisión financiera y de seguridad.

## 6. Clasificación y generación de migraciones históricas

Cada sentencia de diff debe etiquetarse como:
- `ADD`: objeto ausente del shadow y presente en remoto;
- `ALTER`: definición diferente;
- `DROP`: objeto local esperado que falta en remoto (no aplicar sin demostrar que es intencional);
- `ACL/RLS`: permisos/políticas;
- `PLATFORM`: buckets, objetos, Auth, Realtime o configuración no capturada de forma fiable por el diff.

Crear archivos SQL solo después de separar cambios que ya están representados por migraciones locales. No duplicar objetos, no borrar objetos exclusivos de Staging y no copiar RPC financieros a ciegas. El SQL recuperado debe ser idempotente cuando sea razonable, tener precondiciones explícitas y pruebas de regresión.

## 7. Puerta B — normalización del historial

No editar directamente `supabase_migrations.schema_migrations`. No corregir el nombre LIVE cambiando filas manualmente.

`supabase migration repair --status applied` inserta una fila en el historial remoto; no ejecuta ni verifica el SQL. Solo se puede usar después de demostrar, con catálogo y definición exacta, que el efecto completo de esa migración ya existe. Si la versión/name mismatch tiene el mismo timestamp pero etiqueta distinta, documentar el caso y probar el comportamiento de CLI en un clon local antes de decidir cualquier reparación.

No reparar las 30 entradas Production como bloque. Cada versión requiere una evidencia y una decisión individual. Production no recibe escrituras durante este proyecto de reconciliación.

## 8. Puerta C — Staging después de backup y revisión

Solo después de:
- restauración local demostrada;
- diffs clasificados y revisados;
- SQL histórico recuperado o reconstruido y revisado;
- objetos exclusivos de Staging formalizados;
- migraciones locales reproducibles desde cero;
- aprobación explícita del usuario.

Aplicar primero en un destino local desechable y después diseñar un plan de Staging con pasos pequeños, snapshot previo y rollback documentado. No usar `supabase db push` sobre el Staging actual hasta tener un plan exacto por versión, porque podría ejecutar operaciones destructivas o duplicar DDL. E2E sigue bloqueado hasta verificar la paridad posterior y la capacidad de recuperación.

## 9. Decisión sobre las 14 tablas exclusivas de Staging

La decisión provisional es **preservar las 14 tablas**, no limpiarlas. Las 13 tablas LIVE y `product_spatial_assets` son parte del trabajo funcional que se está auditando. No eliminarlas por diferencias de paridad.

Formalizar cada objeto con migración versionada y políticas/índices/triggers/grants correspondientes. El bucket `product-spatial` y sus objetos/políticas requieren un plan Storage aparte. No promover a Production hasta certificar permisos, retención, acceso y flujo de carga.

## 9A. Prueba de integración REST local

El repositorio incluye una prueba de integración de solo lectura que consulta la tabla pública `categories` y comprueba que un cliente anónimo no obtenga filas de `kyc_cases` ni `wallet_ledger`. La prueba rechaza hosts remotos y solo acepta loopback en el puerto local 54321.

Con la stack local ya iniciada y sus variables locales en el entorno de la terminal:

```powershell
$env:SUPABASE_TEST_URL = "http://127.0.0.1:54321"
# Definir SUPABASE_TEST_ANON_KEY a partir del valor local de Supabase;
# no pegarlo en el repositorio ni en este chat.
npm run test:integration
```

No usar URL de Production o Staging. La suite no crea usuarios ni filas; solo realiza SELECTs. El comando requiere ambas variables y falla explícitamente si faltan. La prueba todavía debe ejecutarse en el entorno local y guardarse como evidencia antes de desbloquear E2E completo.

## 10. Criterios de desbloqueo E2E

- Backup de ambos entornos creado y restaurado en local sin errores.
- Diff Staging/Production archivado y revisado.
- SQL original recuperado y archivado para los 14 registros remotos, con procedencia y hashes Git comprobados.
- Catálogo completo y políticas/ACL comparadas.
- Historial sin discrepancias no explicadas.
- Staging actualizado y re-auditado con evidencia.
- E2E limitado a Staging, con fixtures sintéticos y secretos de Staging.

Hasta cumplirlos, E2E permanece bloqueado y Production permanece sin escritura.
