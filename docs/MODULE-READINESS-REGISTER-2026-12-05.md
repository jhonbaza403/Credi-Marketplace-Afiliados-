# CREDI — Registro de madurez de módulos

**Snapshot:** 5 de diciembre de 2026  
**Repositorio de trabajo:** jhonbaza403/Credi-Marketplace-Afiliados-  
**Regla:** la existencia de una página, API, tabla o migración no certifica el recorrido completo.

## Estados

- **FOUNDATION PRESENT:** existen componentes o contratos útiles; falta validar el ciclo completo.
- **PARTIAL:** hay código y/o pruebas parciales, pero faltan recorridos, controles o evidencia de extremo a extremo.
- **BLOCKED:** hay una dependencia o defecto concreto que impide promover el módulo.
- **NOT CERTIFIED:** no hay evidencia suficiente para afirmar operación real o capacidad.
- **READY:** reservado para el módulo que supere todos los gates de código, datos, seguridad, pruebas, Preview y operación.

## Matriz integral

| Módulo | Estado | Evidencia actual en el repositorio | Trabajo necesario para certificar |
|---|---|---|---|
| CREDI SOCIAL | PARTIAL | /social, /publish, /api/social/publish; feed, historias, reels, campañas; `feed_post_likes`, `feed_post_comments` y `get_feed_post_stats` existen con RLS; la pantalla del muro revisada muestra contenido pero no controles de interacción por publicación | Implementar y probar seguir/dejar de seguir, likes conectados a UI, comentarios moderados, enviar a amigo dentro de CREDI, compartir externo, contadores, privacidad, feed personalizado y eventos de notificación |
| CREDI MARKET / COMMERCE | PARTIAL | Páginas de marketplace, productos, carrito, checkout, pedidos, inventario y servicios; contratos de órdenes y pagos | Completar comprador y vendedor: catálogo, variantes, stock reservado, carrito, checkout, pago de prueba, webhook, pedido, fulfilment, devolución, reembolso y reputación |
| CREDI AFFILIATE | PARTIAL | PR #117 integrada; enlaces, atribución idempotente, ledger de comisiones y panel analítico según auditoría de cierre del 1 de diciembre | Cerrar los ocho ciclos; especialmente conversión Checkout→webhook→orden→ledger, snapshots de tasas, reversos, liquidación/payout y conciliación con Wallet/Stripe |
| CREDI BUSINESS / B2B | PARTIAL | Páginas B2B, solicitudes RFQ, cotizaciones, selección de oferta, negociación y contratos de orden | E2E de empresa verificada→RFQ→cotización→negociación→award→orden→pago→entrega; probar aislamiento entre empresas y roles |
| CREDI CHAT | PARTIAL | /chat, APIs de medios/asistente y migraciones de conversación, mensajes, grupos y llamadas | Probar miembro/no miembro/anónimo, invitaciones, grupos, mensajes en tiempo real, archivos privados, presencia, llamadas, bloqueos/reportes y reintentos sin relajar RLS |
| CREDI LIVE / STUDIO | BLOCKED | Existe PR #124 para consolidación LiveKit/Studio; PR #114 es una línea anterior relacionada | Resolver CI/E2E y CodeQL; validar token de emisión, autorización de sala, host/invitados/audiencia, moderación, productos, transporte, grabación, webhook y reproducción real; mantener R2 apagado |
| CREDI PAY / STRIPE | PARTIAL | Endpoints de checkout, pagos, Stripe Connect, webhooks y contratos financieros | Completar proveedor en modo test con firmas, idempotencia, importe/moneda/orden, eventos tardíos, fallos, disputas y conciliación. No declarar pagos reales operativos |
| WALLET / CREDI-ESCROW / SETTLEMENT | PARTIAL | Esquemas, RPC, journals, ledger y allocations presentes en el repositorio | Resolver permisos RPC y pruebas de concurrencia; demostrar ledger balanceado, retenciones, liberaciones, reembolsos, reversos y conciliación. Mantener fondos reales desactivados hasta certificar |
| TRUST / KYC / KYB / REPUTATION | PARTIAL | Rutas y esquemas de compliance, verificación, reputación y disputas | Probar proveedores sandbox, consentimiento, propiedad de documentos, privacidad, estados de revisión, roles, apelaciones, retención y jurisdicción |
| INVENTORY / CREDI-FLEX / LOCKER | FOUNDATION PRESENT | APIs y servicios de inventario, previsiones, rutas Flex y Locker, migraciones y prueba SQL de concurrencia | Probar reserva/liberación de inventario, asignación logística, tracking, entrega, locker, incidencias, devolución y consistencia ante reintentos |
| CREDI INTELLIGENCE / AI | FOUNDATION PRESENT | 11 códigos de módulos sembrados; tablas `credi_intelligence_modules/events/decisions`; `operation_events`, `agent_action_audit`, endpoint de ingesta HMAC, RPC de resumen admin y panel `/admin/intelligence` con refresco de 30 s. La migración de la RPC/eventos aún no se ha aplicado. | Aplicar y verificar migración en Preview con backup; conectar productores por dominio; certificar aislamiento por tenant, permisos por herramienta, límites, auditoría, fallback, evaluación, explicabilidad, coste, intervención humana y bloqueo de acciones financieras no autorizadas |
| NOTIFICATIONS / GROWTH / MARKETING | FOUNDATION PRESENT | Rutas y componentes de marketing/campañas y señales de crecimiento; dependencias de notificación en varios módulos | Certificar entrega, preferencias, deduplicación, reintentos, dead-letter, recibos del proveedor, consentimiento y métricas con denominadores definidos |
| DEVELOPER PLATFORM / OAUTH / API | FOUNDATION PRESENT | Rutas de apps, claves, OAuth authorize/token, usage, webhooks y OpenAPI | E2E PKCE, scopes, expiración/revocación, rotación, aislamiento por aplicación, SSRF, rate limits, delivery receipts y documentación de contrato |
| MOBILE / INTERNATIONAL / ACCESSIBILITY | NOT CERTIFIED | Existen diseños responsive y elementos de localización; no hay certificación de app nativa/dispositivos en la evidencia revisada | Definir clientes móviles soportados; probar dispositivos reales, idiomas, monedas, accesibilidad, localización de fechas/impuestos y soporte por país |
| CAPACIDAD 20M / 100M | NOT CERTIFIED | Existe hoja de ruta de escalabilidad y arquitectura modular | Separar registrados, MAU/DAU, sesiones simultáneas, chat, espectadores LIVE, requests/s, eventos/s y media egress; ejecutar pruebas escalonadas con p95/p99, errores, saturación, recuperación y coste |

## Auditoría ampliada de CREDI SOCIAL

### Evidencia encontrada

- La migración `20260915004800_add_feed_social_interactions.sql` define `feed_post_likes` con unicidad por `(post_id,user_id)` y `feed_post_comments` con longitud de comentario entre 1 y 2.000 caracteres.
- Las políticas RLS de inserción vinculan la operación con `auth.uid()`; las migraciones posteriores limitan los likes y comentarios a publicaciones públicas, publicadas y aprobadas. El usuario puede retirar su propio like y gestionar sus propios comentarios según las políticas existentes.
- La función `get_feed_post_stats(p_post_ids)` devuelve conteo de likes, conteo de comentarios y `liked_by_me`.
- En `main` (`30169d6`) `src/app/social/page.tsx` consulta y representa publicaciones, reels, historias y campañas; las tarjetas originales no tenían controles conectados para like, comentar, compartir ni enviar a un amigo. **PR #126** añade una implementación propuesta de Me gusta y compartir enlaces externos en una rama separada; aún no está fusionada ni certificada.
- En `main` el inventario detectaba un solo handler social dedicado: `POST /api/social/publish`. PR #126 añade `POST /api/social/likes` en su rama; todavía no está integrado en `main`. No se encontró un handler separado de follow/unfollow, comentarios o envío interno de publicaciones.
- El componente `ShareModal` ofrece Web Share, copiar enlace y destinos externos. Su propio contrato no gestiona autenticación, persistencia, relaciones entre amigos ni analítica.
- Las búsquedas de código y migraciones no localizaron una tabla de seguidores/seguidos o una relación equivalente claramente implementada.
- La migración de notificaciones define tipos de orden, pago, afiliado, B2B, empleo, servicio, seguridad y sistema; no define un evento social específico para follow, like, comment o share.
- Existe un limitador distribuido genérico, pero la ruta actual de publicación social no lo invoca. No se debe asumir que interacciones y publicación ya tienen protección uniforme contra abuso.

### Modelo pendiente para seguidores y privacidad

La migración `20261106123959_production_professional_network_and_feed_preferences.sql` crea `professional_profiles` con `visibility = private|public`, pero este modelo corresponde al perfil profesional y no configura la privacidad de todos los perfiles sociales basados en `public.profiles`. No lo reutilizaremos como si fuera el perfil social global.

Antes de implementar seguidores se necesita un contrato propio para:

- Preferencias sociales de perfil: público/privado, quién puede solicitar seguimiento y visibilidad de contadores.
- Relación seguidor→seguido con unicidad, prevención de auto-seguimiento y estados `pending` / `accepted` / `rejected` / `removed`.
- Bloqueos mutuos con denegación de seguimiento y consulta de perfil/contenido; definir qué ocurre con relaciones anteriores al bloquear.
- Conteos de seguidores y seguidos calculados solo desde relaciones aceptadas y paginación estable.
- Solicitud, aceptación, rechazo, retirada y dejar de seguir mediante endpoints autenticados con idempotencia, rate limiting y políticas RLS.
- Notificaciones para solicitudes/aceptaciones, respetando preferencias y evitando duplicados.
- Pruebas negativas: auto-seguimiento, usuario bloqueado, cuenta suspendida, perfil privado, intentos de aceptar solicitudes ajenas, acceso cruzado y carreras simultáneas.

**No se ha creado ni aplicado una migración de seguidores.** Diseño SQL, permisos y RLS deben pasar revisión y restauración en Preview aislado antes de cualquier promoción.

### Consecuencias

1. **Me gusta:** `main` contiene el modelo y las políticas iniciales; PR #126 propone conectar el muro, las estadísticas y una API idempotente con RLS. Su estado final depende de CI, E2E, build y revisión de seguridad.
2. **Comentarios:** existe el modelo y la validación de longitud en SQL; falta flujo de UI/API, moderación del texto, rate limiting, edición/borrado probado y pruebas adversariales. No se implementaron comentarios en PR #126.
3. **Seguidores:** no se certifica una relación follow/follower. Se necesita primero reconciliar el modelo de perfiles, bloqueos, privacidad y políticas; después diseñar la relación única e idempotente.
4. **Compartir con un amigo:** ShareModal y compartir enlaces externos no equivalen a enviar una publicación a un usuario o conversación CREDI. Se debe integrar con la identidad y las ACL de Chat.
5. **Notificaciones:** no se deben emitir notificaciones sociales hasta definir deduplicación, preferencias, privacidad y control de abuso.

### Secuencia técnica para cerrar Social

- Fase S1: documentar el contrato de identidad/perfiles, privacidad, bloqueos y relación de seguimiento; revisar todo el historial SQL y los catálogos remotos antes de proponer una migración.
- Fase S2: revisar y completar la propuesta de PR #126 para likes y estadísticas, con sesión autenticada, RLS, estados de carga/error y pruebas de doble clic/concurrencia. Integrar solo tras superar CI y Preview del SHA exacto.
- Fase S3: exponer comentarios mediante una ruta autenticada con CSRF, validación, rate limiting distribuido, moderación y límites de paginación.
- Fase S4: añadir follow/unfollow con unicidad, prevención de auto-seguimiento, privacidad, bloqueos y notificaciones idempotentes.
- Fase S5: implementar compartir interno mediante permisos de CREDI CHAT; mantener compartir externo como capacidad separada.
- Fase S6: certificar feed personalizado, contadores, privacidad, notificaciones, accesibilidad y carga con dos cuentas de prueba y un conjunto de pruebas de autorización negativa.

**Bloqueo de datos:** no crear ni ejecutar migraciones para este alcance hasta completar respaldo verificable de Production y Preview, reconciliar las versiones divergentes y probar restauración. No modificar RLS existente a ciegas.

---

## Detalle Affiliate — ocho ciclos

La auditoría específica de afiliación del 1 de diciembre de 2026 clasifica los ciclos así:

| Ciclo | Estado documentado | Condición de cierre |
|---|---|---|
| Captación y aprobación | PARTIAL | Máquina de estados, revisión administrativa, elegibilidad, notificaciones y auditoría E2E |
| Enlaces y destinos | PARTIAL | Destinos internos permitidos, parámetros persistentes y tasa aprobada usada en checkout |
| Distribución | PARTIAL | OAuth, publicación externa autorizada y recibos verificables |
| Atribución | IMPLEMENTED_UNVERIFIED | Integrar todas las entradas, consentimiento/sesión, first/last touch y pruebas reales |
| Conversión | BLOCKED | E2E pago→webhook→orden→ledger con fixtures de prueba |
| Comisiones | PARTIAL | Snapshot de tasa, idempotencia, reversos por reembolso/chargeback |
| Liquidación | BLOCKED | Conciliación de fondos y pruebas de payout en entorno de prueba |
| Analítica | PARTIAL | Conciliar clicks, sesiones, órdenes, comisión, Wallet, settlement y Stripe |

Fuente: docs/audits/2026-12-01-affiliate-growth-closure.md. No se debe presentar una comisión como disponible para retirar solo porque aparezca en el panel o en el ledger.

## Auditoría de infraestructura — Cloudflare Workers frente a Vercel

Consulta de solo lectura realizada el 5 de diciembre de 2026:

- En la cuenta Cloudflare consultada existe un Worker llamado `credi-marketplace-afiliados`.
- El recurso fue creado el 4 de noviembre de 2026; su modificación registrada es del 26 de noviembre de 2026.
- Cloudflare devuelve tres despliegues/versiones para ese Worker; el despliegue más reciente consultado tiene origen `wrangler`.
- La configuración consultada tiene `routes: null` y el subdominio `workers.dev` deshabilitado (`enabled: false`, `previews_enabled: false`). No se encontró una ruta de dominio personalizada asociada en el metadato del Worker.
- Los metadatos muestran bindings de Workflow y Durable Object. La existencia de esos bindings no demuestra que la aplicación principal reciba tráfico por el Worker.
- GitHub presenta además un check externo denominado `Workers Builds: credi-marketplace-afiliados` en los commits de las PR de inventario y Social. El check apunta a un build de producción de Cloudflare Workers. El repositorio no contiene un archivo `wrangler.toml`, `wrangler.json`, `wrangler.jsonc` ni un workflow de GitHub Actions que despliegue Workers; sí contiene `vercel.json` y checks de Preview de Vercel.
- El conector Cloudflare no pudo consultar la cuenta indicada en el enlace del check de GitHub (HTTP 403 / cuenta no disponible para esta conexión). La inspección se hizo en las dos cuentas visibles de esta conexión y encontró el Worker indicado en una de ellas; por tanto, el origen exacto del check externo no está completamente reconciliado.

### Límite del proveedor de despliegue (5 de diciembre de 2026)

- El workflow de validación de Vercel Preview devolvió `Deployment rate limited — retry in 24 hours` para el commit `f5a04dbc923776d120892589241ddbe876004685`.
- El propio gate confirma que se alcanzó el límite de builds del proyecto; GitHub Actions no puede liberarlo.
- Este estado no identifica una falla de código. Sí bloquea la certificación de Preview hasta que el proveedor acepte un nuevo build.
- Evitar reintentos repetidos y no cambiar el plan, facturación, dominio o configuración de producción sin una autorización separada.

### Evaluación

Este recurso representa una **deriva de arquitectura por aclarar**, no evidencia suficiente para concluir que Cloudflare Workers sea el hosting público actual. Los indicios consultados sugieren un Worker desplegado, pero con sus rutas personalizadas y subdominio público deshabilitados.

### Acción pendiente segura

1. Confirmar en Vercel el proyecto, rama de producción, dominio, deployment SHA y rollback.
2. Identificar qué integración dispara `Workers Builds` y si se trata de un pipeline de prueba, un Worker auxiliar o una ruta de tráfico.
3. Verificar Workflow/Durable Object y dependencias antes de desactivar la integración.
4. Si el Worker no tiene consumidores, preparar una retirada revisada y documentada; no eliminarlo ni desactivar bindings desde esta auditoría.

**Decisión de arquitectura:** Vercel sigue siendo el hosting principal previsto para CREDI. Cloudflare Stream se mantiene como proveedor de vídeo; Cloudflare Workers no se incorpora como plataforma primaria.

---

## Integración entre PR de inventario y Social

- [PR #125](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/pull/125) mantiene el generador de inventario y el registro canónico en una rama draft.
- [PR #126](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/pull/126) añade `POST /api/social/likes` y su interfaz propuesta.
- La ruta nueva de PR #126 no figura en el inventario de la rama de PR #125 porque esta última parte del árbol de `main`. No integrar ambas sin actualizar el registro y regenerar el informe.
- Orden técnico recomendado: aprobar e integrar primero el inventario tras los gates completos; después actualizar PR #126 sobre el `main` resultante, regenerar el inventario y volver a ejecutar todos los checks.
- No se ha fusionado ninguna de las dos PR ni se ha desplegado el cambio social a producción.

## Bloqueos transversales

1. **Rutas:** el registro actual descubre 104 páginas y 92 Route Handlers. Auth, roles, sensibilidad, pruebas y estado funcional siguen pendientes de revisión ruta por ruta.
2. **Gobierno GitHub:** el snapshot consultado contiene 63 ramas y ninguna protegida; main no tiene protección observada. Hay cinco PR abiertos en el snapshot: #124, #123, #122, #114 y #52.
3. **LIVE:** no fusionar PR #124 con checks o findings pendientes ni duplicar la línea de PR #114.
4. **Supabase:** el snapshot de auditoría del 5 de diciembre identificó 231 migraciones remotas en Production y 252 en Preview, 12 versiones exclusivas de Production y 33 exclusivas de Preview. Reconciliar cada versión y el SQL antes de promover; no aplicar migraciones desde este registro.
5. **Backups:** no existe evidencia de backup completo/restauración probada que incluya objetos de Storage; es gate previo a cambios de esquema.
6. **Seguridad:** revisar funciones SECURITY DEFINER, ACL, search_path, políticas RLS, rate limits, webhooks, permisos de Wallet y acceso a medios privados.
7. **Despliegue:** el estado actual de Vercel no se da por certificado desde esta auditoría; verificar el SHA exacto y el Preview antes de producción.
8. **Finanzas y storage:** no ejecutar pagos/payouts reales ni activar Cloudflare R2. Mantener cualquier prueba en entorno aislado/test.

## Criterio común de DONE

Un módulo solo puede pasar a READY cuando tiene:

- código integrado en el repositorio de trabajo principal;
- contratos de datos/RPC revisados y migraciones reconciliadas;
- autenticación, autorización, tenant/ownership y RLS comprobados;
- estados de UX completos: idle, loading, success, error, empty, disabled, retry y estados transaccionales;
- pruebas unitarias, integración, API y E2E con evidencia ligada al SHA;
- pruebas negativas de manipulación, acceso cruzado, duplicados, replay y fallos;
- observabilidad, recuperación y procedimiento de soporte;
- Preview saludable del SHA exacto y aprobación de release.

No se permite marcar READY por el número de archivos, rutas, tablas, pantallas o commits.
