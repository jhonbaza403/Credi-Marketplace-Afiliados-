# CREDI Marketplace + CREDI Chat — Especificación de servicios y hoja de ruta

**Estado:** especificación técnica; no certifica funcionalidades ni proveedores en producción.  
**Fecha de auditoría:** 2 de diciembre de 2026.  
**Repositorio:** `jhonbaza403/Credi-Marketplace-Afiliados-` · rama `main`.  
**Arquitectura aprobada:** GitHub → Vercel (Next.js) → Supabase (PostgreSQL, Auth, Realtime y Storage). Las integraciones externas se encapsulan como adaptadores; Credi conserva la fuente de verdad de sus operaciones.

## 1. Objetivo del producto

Construir un único ecosistema en el que Marketplace, mensajería, pagos, confianza, soporte y LIVE compartan identidad, catálogo, pedidos, permisos y trazabilidad.

- **CREDI Marketplace:** descubrimiento y compra de productos/servicios, operación de vendedores, pagos, logística, devoluciones, publicidad y fidelización.
- **CREDI Chat:** comunicación personal y comercial en nube, multidispositivo, rápida y organizada; con mensajes, archivos, llamadas, comunidades, canales y automatizaciones.
- **CREDI INTELLIGENCE:** capa transversal para recomendaciones, detección de anomalías, automatización y auditoría. No sustituye las reglas deterministas de autorización, pagos ni custodia.

## 2. Resultado de la inspección de la base existente

La inspección estática de `main`, el esquema de ambos proyectos Supabase y los registros disponibles de Vercel encontró:

| Área | Base ya localizada | Brecha que queda por resolver |
|---|---|---|
| Catálogo y pedidos | `products`, `stores`, `categories`, `orders`, checkout y API de pedidos | Filtros completos y ranking verificable; fotos de reseñas; reglas explícitas de envío gratis |
| Inventario y vendedor | `inventory`, reservas/movimientos, panel vendedor y métricas básicas | Operador de almacén/fulfillment, despacho real, sincronización de transportistas y analítica consolidada |
| Cobros | Checkout Stripe, rails de wallet, transferencia bancaria y cripto; webhooks y ledger | Probar cada rail en sandbox y producción; cuotas/BNPL y efectivo en comercios aliados requieren proveedores y elegibilidad por país |
| Protección y disputas | `credi_escrow_cases`, `commerce_disputes`, eventos y evidencias | Custodia financiera real y conciliación del proveedor; el estado de una fila no demuestra que el dinero esté retenido |
| Reputación | `transaction_ratings` y flujo de valoración ligado a pedidos | Medios/fotos en reseñas, moderación y cálculo auditable de niveles/medallas |
| Suscripciones y anuncios | `plans`, `subscriptions`, campañas, anuncios y métricas | Puntos, cupones, reglas de acumulación/canje y beneficios de membresía |
| Chat | conversaciones, miembros, mensajes, adjuntos, reacciones, reportes, presencia, llamadas y Realtime | Sesiones/dispositivos gestionables, entrega/lectura consistente, carga reanudable, carpetas, canales, bots, mensajes programados y E2EE diseñado |
| Archivos de Chat | helper de subida firmada y bucket privado | Hoy hay límites por tipo: imagen 20 MB, vídeo 500 MB, audio 50 MB y archivo 100 MB; la ruta inspeccionada sube en una sola operación, no por partes reanudables |

### Estado de plataforma verificado

- GitHub principal: `jhonbaza403/Credi-Marketplace-Afiliados-`, rama por defecto `main`; la conexión auditada tiene permisos de lectura y escritura.
- Vercel: proyecto `credi-marketplace-afiliados` vinculado al repositorio principal. El despliegue de producción más reciente devuelto en esta revisión, del **30 de noviembre de 2026**, figura como **CANCELED**. No se declara producción certificada por el mero hecho de que exista la conexión.
- Supabase: producción `fusnmvmveqdzmzohhlzm` y Preview `yjxybhpubxhblfyfzlmk` figuran `ACTIVE_HEALTHY`.
- Esquema `public`: 165 tablas en producción y 166 en Preview; la única tabla extra observada en Preview es `product_spatial_assets`. Las tablas inspeccionadas tienen RLS habilitado.
- Historial de migraciones: 231 versiones registradas en producción y 250 en Preview, con versiones exclusivas en ambos lados. **No ejecutar nuevas migraciones, reset, promoción ni sincronización de historial** hasta reconciliar los archivos locales y las dos historias remotas.
- Los asesores de Supabase informan: protección de contraseñas filtradas desactivada, seis funciones `SECURITY DEFINER` ejecutables por `authenticated` y políticas SELECT permisivas duplicadas en cuatro tablas sociales. Revisar el cuerpo, propósito y permisos de cada función antes de cambiar ACL; no revocar a ciegas.

Esta tabla es un inventario técnico, no una certificación funcional de extremo a extremo. Cada elemento requiere pruebas con cuentas de comprador, vendedor y administración, además de pruebas de webhooks y conciliación.

## 3. CREDI Marketplace — requisitos funcionales

### 3.1 Experiencia del comprador

1. **Búsqueda y catálogo**
   - Búsqueda por texto, categoría, tipo de publicación y disponibilidad.
   - Filtros combinables: mínimo/máximo de precio, país/ciudad o distancia cuando exista ubicación autorizada, envío gratuito, condición, calificación y vendedor verificado.
   - Orden: relevancia, precio, ventas y valoración; separar anuncios patrocinados y marcarlos como publicidad.
   - Reseñas verificadas asociadas a un pedido entregado. Las fotos y vídeos de reseñas tendrán moderación, límites y almacenamiento privado/público según el caso.
   - Paginación/cursor y filtros aplicados en servidor; no cargar un catálogo fijo como sustituto de una búsqueda escalable.

2. **Compra protegida — CREDI-ESCROW**
   - Mostrar claramente quién procesa el pago, qué importe se protege, bajo qué condición se libera, plazos, excepciones y cómo iniciar una disputa.
   - Máquina de estados: `created → payment_pending → funded_verified → shipped → delivered → release_eligible → released`; ramas controladas para `disputed`, `refund_pending`, `refunded`, `cancelled` y `expired`.
   - El paso a `funded_verified` debe proceder de un webhook autenticado y conciliado del proveedor; nunca de una actualización del navegador ni de marcar una fila como financiada.
   - Liberación y devolución mediante una operación financiera idempotente, con asiento de ledger, referencia del proveedor y auditoría inmutable.
   - No presentar una autorización ordinaria de tarjeta como custodia de larga duración. La retención, separación y transferencia de fondos dependen del producto del proveedor, plazos, país y requisitos legales.

3. **Métodos de pago**
   - Tarjetas y wallets compatibles con proveedor; transferencia bancaria con conciliación y referencia; pagos locales según país.
   - Cuotas/BNPL únicamente mediante proveedor habilitado, con evaluación de elegibilidad, divulgación de coste/plazo y términos locales.
   - Efectivo en tiendas aliadas solo después de integrar una red real, conciliación, expiraciones y prevención de fraude.
   - Mostrar solo métodos habilitados para el país, moneda, vendedor, tipo de operación y usuario. Nunca marcar una orden pagada por una confirmación del cliente.

4. **Envíos, rastreo y devoluciones**
   - Servicio de envío con cotización, transportista, etiqueta, recogida, tracking number y eventos normalizados.
   - Línea temporal de eventos: confirmado, preparado, recogido, en tránsito, incidencia, disponible para retiro y entregado.
   - Solicitud de devolución con elegibilidad, motivo, evidencia, autorización, etiqueta, seguimiento, inspección y reembolso.
   - El desistimiento por cambio de opinión, la devolución por defecto y los productos excluidos son reglas distintas. Aplicar la normativa del país y condiciones comunicadas antes de la compra; no prometer devolución gratuita universal sin cubrir el coste.
   - Proveedores logísticos externos se conectan mediante adaptadores; el pedido Credi conserva el estado canónico y el histórico.

### 3.2 Herramientas del vendedor

- Alta de tienda/marca/fabricante, roles y verificación KYB cuando corresponda.
- Editor de catálogo, variantes, precios, disponibilidad, medios, atributos y ofertas B2B.
- Gestión de inventario, reservas, alertas de bajo stock y sincronización de movimientos.
- Panel de ventas, conversión, pedidos, devoluciones, comisiones, conciliación, clientes y rendimiento de campañas.
- Gestión de anuncios patrocinados con presupuesto, aprobación, disclosure, segmentación autorizada, métricas y límites.
- Bandeja de atención con respuestas rápidas y conexión directa con el pedido y el comprador.
- Fulfillment como servicio opcional: recepción de mercancía, control de almacén, preparación, empaque, despacho, devoluciones e incidencias. Se activa por centro/operador contratado; no se anuncia “bodegas Credi” sin infraestructura y contrato verificables.

### 3.3 Confianza, soporte y fidelización

- **Soporte y mediación:** casos con categoría, prioridad, responsables, SLA, mensajes, evidencia, eventos, resolución y apelación.
- **Reputación:** puntuación basada en operaciones verificadas y métricas transparentes (entrega, cancelaciones atribuibles, respuesta y resolución). No permitir autoevaluaciones, reseñas compradas ni manipulación por múltiples cuentas.
- **Medallas y niveles:** reglas publicadas, umbrales auditables, ventana de cálculo, caducidad y proceso de apelación.
- **Membresías:** plan gratuito funcional; ventajas pagadas controladas por entitlements del servidor, nunca por una constante del frontend.
- **Puntos y cupones:** libro de movimientos de puntos, acumulación por eventos verificados, caducidad, límites, reversión cuando se devuelve una compra, reglas de cupón, uso único o limitado, segmentación y protección antifraude.
- Beneficios como envío gratuito solo se ofrecen cuando la cobertura y el coste estén financiados.

## 4. CREDI Chat — requisitos funcionales

### 4.1 Nube y multidispositivo

- Historial persistente en backend y sincronización independiente del teléfono principal.
- Registro de dispositivos/sesiones por usuario: nombre del dispositivo, plataforma, última actividad, revocación individual y cierre de todas las sesiones.
- Cursor monotónico por conversación (por ejemplo, `created_at + id` o secuencia dedicada), sincronización incremental y reconciliación al reconectar.
- Realtime para cambios inmediatos; recuperación por cursor para eventos perdidos. El canal en tiempo real no es la fuente de verdad.
- Estados visibles y verificables: local, enviando, enviado al servidor, entregado a dispositivos y leído. No marcar “entregado” solo porque el servidor aceptó el insert.
- Mensaje optimista con ID cliente/idempotencia, deduplicación, reintentos y caché local cifrada cuando aplique.

### 4.2 Archivos grandes y medios

- Migrar el flujo de una sola subida a **TUS/resumable upload** con reanudación, progreso, cancelación, checksum y limpieza de cargas abandonadas.
- Configurar límites por plan, tipo MIME, tamaño, cuota total y políticas de retención. “Nube ilimitada” no se publicita: se muestran cuotas transparentes o política de uso razonable.
- Distinguir envío comprimido/previsualización de archivo original sin alteración. Las descargas se entregan mediante URLs firmadas de vida corta y autorización por conversación.
- Probar pérdida de conexión, reanudación, duplicados, archivos incompletos, cuota agotada y acceso desde otro dispositivo.
- Mantener los medios privados por defecto en conversaciones privadas; no publicar URLs permanentes de archivos privados.

### 4.3 Organización y comunidad

- Filtros/carpetas: No leídos, Personales, Trabajo, Grupos, Canales y etiquetas personalizadas; fijados y silenciados.
- Grupos con invitaciones, roles, permisos, administración, moderación, reportes, bloqueo y límites anti-spam.
- Canales de difusión con publicación controlada, suscripciones y métricas.
- Bots mediante API versionada y webhooks firmados: scopes mínimos, secreto rotatorio, rate limits, revocación, aislamiento por bot y registro de acciones.
- Mensajes programados, borradores sincronizados, temas, stickers y reacciones como capa de interfaz sincronizada entre dispositivos.
- Transcripción y traducción como funciones opt-in, con aviso de tratamiento, controles de privacidad y límites de uso.

### 4.4 Cifrado y privacidad

- No inventar un protocolo propio. Diseñar E2EE para chats personales privados usando una implementación auditada del Signal Protocol o alternativa madura, con revisión independiente.
- Diseñar desde el principio identidad criptográfica por dispositivo, intercambio/verificación de claves, recuperación segura, rotación, revocación, cambio de teléfono, multi-dispositivo y tratamiento de metadatos.
- La sincronización de historial cifrado exige una estrategia explícita de claves de usuario/dispositivos; no se puede asumir que el servidor podrá leer el contenido.
- Los canales públicos, bots y moderación tienen requisitos incompatibles con E2EE universal. Definir claramente qué modos son cifrados de extremo a extremo y cuáles son servicios en nube accesibles para moderación.
- No anunciar “E2EE por defecto” hasta superar auditoría criptográfica, pruebas de interoperabilidad y revisión del modelo de amenazas.

## 5. Arquitectura técnica y límites de responsabilidad

| Capa | Responsabilidad |
|---|---|
| Next.js / Vercel | Interfaz, Route Handlers, sesiones web, API de dominio y despliegues |
| Supabase Auth | Identidad, sesión y MFA |
| Supabase PostgreSQL | Fuente de verdad de pedidos, inventario, conversación, pagos, reputación, casos y puntos |
| Supabase Realtime | Notificación de cambios; no reemplaza persistencia ni sincronización incremental |
| Supabase Storage | Objetos y medios privados, políticas de acceso, URLs firmadas y subida reanudable |
| Adaptadores de pago | Stripe u otro proveedor habilitado: checkout, webhooks, conciliación, reembolsos y transferencias |
| Adaptadores logísticos | Cotización, etiquetas, eventos y devoluciones de transportistas/operadores contratados |
| CREDI INTELLIGENCE | Recomendaciones y decisiones explicables; nunca autoridad final de permisos o movimientos financieros |

### Reglas transversales obligatorias

- RLS y mínimo privilegio en todas las tablas expuestas; validar autorización en servidor y en RPC.
- Webhooks con verificación criptográfica, tolerancia temporal, idempotencia y protección contra replay.
- Ledger financiero inmutable y asientos compensatorios; no editar saldos como fuente de verdad.
- Idempotencia en checkout, creación de pedido, pago, devolución, puntos, cupones y bots.
- Límites de tasa, controles de abuso, bloqueo, reportes, moderación y auditoría.
- No confiar en `user_metadata` para autorización; usar claims/control de roles gestionado en servidor.
- No exponer `service_role`, claves secretas, credenciales del proveedor ni tokens de bots en el cliente.
- Integraciones externas detrás de interfaces de dominio: cambiar de proveedor sin reescribir pedidos, mensajes o el modelo de datos Credi.

## 6. Modelo de datos a evaluar (no ejecutar todavía)

Primero reutilizar y ampliar de forma compatible las entidades existentes. Solo después de reconciliar migraciones y revisar la lógica actual se propondrán migraciones para:

- Logística: `shipments`, `shipment_events`, `shipping_quotes`, `return_requests`, `return_events`, `return_labels`.
- Reseñas: `rating_media` o adjuntos moderados vinculados a `transaction_ratings`.
- Fidelización: `loyalty_accounts`, `loyalty_ledger`, `coupons`, `coupon_redemptions`, reglas y campañas.
- Chat: `chat_devices`, `chat_device_keys`, `conversation_user_preferences` (carpetas/filtros/fijados), `scheduled_messages`, `bot_apps`, `bot_scopes`, `bot_webhook_deliveries`, y cursores/receipts si no están cubiertos por las tablas/RPC existentes.
- Fulfillment: `fulfillment_locations`, `fulfillment_stock`, `fulfillment_jobs`, `fulfillment_events` para instalaciones y operadores contratados.

Los nombres son propuestas, no tablas ya existentes. Antes de crearlas hay que comprobar si una entidad equivalente existe en un esquema privado, función, migración o módulo anterior.

## 7. Secuencia de implementación

### Fase 0 — saneamiento y línea base (bloqueante)
1. Reconciliar el catálogo local de migraciones con producción y Preview; identificar cada versión exclusiva y su efecto DDL/DML.
2. Corregir las advertencias de seguridad de Supabase tras revisar el cuerpo y el uso legítimo de las funciones SECURITY DEFINER.
3. Recuperar una ejecución Vercel READY basada en el commit aprobado; ejecutar estructura, lint, typecheck, unit, E2E, seguridad y build.
4. Establecer pruebas E2E repetibles con usuarios y roles aislados.

**Criterio de salida:** historiales de migración coherentes y documentados, CI y despliegue verificados, RLS/ACL revisados, sin secretos expuestos.

### Fase 1 — comercio confiable
1. Catálogo con filtros de servidor, cursor, ubicación explícita y etiquetas de publicidad.
2. Reputación verificada con medios moderados.
3. Máquina de estados de pedido, envío y devolución; un adaptador de transportista en sandbox.
4. Flujo de CREDI-ESCROW respaldado por producto de pago apto y conciliado; pruebas de disputa, liberación y reembolso.
5. Panel vendedor y anuncios conectados con métricas reales.

**Criterio de salida:** compra, pago, envío, entrega, devolución y disputa completan E2E sin actualizar estados desde el navegador.

### Fase 2 — Chat robusto y multidispositivo
1. Dispositivos/sesiones, cursores de sincronización, estados de mensajes y deduplicación.
2. TUS resumable uploads, cuota, antivirus/validación de medios según riesgo y descarga autorizada.
3. Reconciliación de eventos y pruebas con desconexiones y múltiples dispositivos.

**Criterio de salida:** un mensaje y un archivo se sincronizan sin pérdida ni duplicado entre al menos dos clientes, con reanudación de una transferencia interrumpida.

### Fase 3 — comunidades y automatización
1. Carpetas, fijados, borradores y mensajes programados.
2. Canales, grupos escalables, roles, moderación y antispam.
3. API de bots con scopes, firma, límites, revocación y trazabilidad.
4. Evaluación de E2EE y modelo de claves multidispositivo antes de habilitarlo.

**Criterio de salida:** pruebas de aislamiento de grupos/canales, abuso, permisos de bot y auditoría de seguridad criptográfica.

### Fase 4 — fidelización y planes
1. Puntos y libro de movimientos.
2. Cupones y beneficios condicionados a elegibilidad.
3. Entitlements gratuitos/Pro en servidor y medición de consumo.
4. Fulfillment multioperador y funciones locales según contratos disponibles.

**Criterio de salida:** acumulación/canje/reversión idempotentes, conciliación económica y términos mostrados antes de contratar.

## 8. Matriz mínima de pruebas de aceptación

- Comprador: filtro y paginación combinados; reseña solo tras compra elegible; devolución según regla y país.
- Vendedor: stock concurrente, reserva, cancelación y venta; campaña con presupuesto y disclosure.
- Pagos: webhook inválido/repetido, retrasado o fuera de orden; pago incompleto; reembolso parcial/total; conciliación.
- Escrow: no liberar sin condición cumplida; bloquear liberación con disputa abierta; ledger y proveedor deben coincidir.
- Chat: dos o más dispositivos, reconexión con cursor, mensaje duplicado, recibos, revocación de dispositivo y archivo privado.
- Upload: pausa/reanudación, checksum, MIME falso, cuota excedida, archivo expirado y URL firmada vencida.
- Comunidad: usuario no miembro no lee; miembro sin rol no administra; bot sin scope no ejecuta; rate limit y reportes funcionan.
- Fidelización: doble webhook no duplica puntos; devolución revierte beneficios conforme a reglas; cupón no se reutiliza indebidamente.
- Seguridad: RLS por rol/propietario, CSRF/origin, IDOR, rate limiting, secretos, retención y logs sin datos sensibles.

## 9. Decisiones y advertencias comerciales

- No prometer millones de compradores, almacenamiento ilimitado, envío gratis universal, devolución gratuita universal o custodia financiera hasta demostrar capacidad, cobertura, contratos y costes.
- El término “compra protegida” requiere un flujo de fondos real; una tabla `credi_escrow_cases` no prueba custodia.
- Métodos como BNPL, cuotas, efectivo en tienda y fulfillment dependen de proveedores, países, contratos, cumplimiento y soporte operativo.
- “Multidispositivo real” no equivale por sí solo a E2EE; el modelo de claves se debe resolver expresamente.
- No se ejecutarán cambios DDL ni se sincronizará el historial Supabase en la Fase 0 sin un plan de promoción revisado.

## 10. Referencias técnicas

- Supabase Storage — Resumable uploads (TUS): https://supabase.com/docs/guides/storage/uploads/resumable-uploads
- Supabase Storage — Standard uploads: https://supabase.com/docs/guides/storage/uploads/standard-uploads
- Supabase Auth — Password security: https://supabase.com/docs/guides/auth/password-security
- Supabase Database — Security Advisor / linter: https://supabase.com/docs/guides/database/database-linter
- Stripe — Delayed capture / authorization window (verificar elegibilidad por método y país): https://docs.stripe.com/payments/place-a-hold-on-a-payment-method

---

**Declaración de estado:** este documento define el alcance, los riesgos y el plan de certificación. Su incorporación al repositorio no implementa por sí misma las funciones descritas ni autoriza a presentarlas como disponibles en producción.
