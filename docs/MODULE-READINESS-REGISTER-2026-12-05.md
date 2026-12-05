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
| CREDI SOCIAL | PARTIAL | /social, /publish, /api/social/publish; feed, historias, reels, campañas, modelos de interacciones y auditoría Social | Probar registro/perfil, seguir/dejar de seguir, contadores, Me gusta/reacciones, comentarios/respuestas, compartir, enviar a amigo, privacidad, moderación y notificaciones con usuarios de prueba |
| CREDI MARKET / COMMERCE | PARTIAL | Páginas de marketplace, productos, carrito, checkout, pedidos, inventario y servicios; contratos de órdenes y pagos | Completar comprador y vendedor: catálogo, variantes, stock reservado, carrito, checkout, pago de prueba, webhook, pedido, fulfilment, devolución, reembolso y reputación |
| CREDI AFFILIATE | PARTIAL | PR #117 integrada; enlaces, atribución idempotente, ledger de comisiones y panel analítico según auditoría de cierre del 1 de diciembre | Cerrar los ocho ciclos; especialmente conversión Checkout→webhook→orden→ledger, snapshots de tasas, reversos, liquidación/payout y conciliación con Wallet/Stripe |
| CREDI BUSINESS / B2B | PARTIAL | Páginas B2B, solicitudes RFQ, cotizaciones, selección de oferta, negociación y contratos de orden | E2E de empresa verificada→RFQ→cotización→negociación→award→orden→pago→entrega; probar aislamiento entre empresas y roles |
| CREDI CHAT | PARTIAL | /chat, APIs de medios/asistente y migraciones de conversación, mensajes, grupos y llamadas | Probar miembro/no miembro/anónimo, invitaciones, grupos, mensajes en tiempo real, archivos privados, presencia, llamadas, bloqueos/reportes y reintentos sin relajar RLS |
| CREDI LIVE / STUDIO | BLOCKED | Existe PR #124 para consolidación LiveKit/Studio; PR #114 es una línea anterior relacionada | Resolver CI/E2E y CodeQL; validar token de emisión, autorización de sala, host/invitados/audiencia, moderación, productos, transporte, grabación, webhook y reproducción real; mantener R2 apagado |
| CREDI PAY / STRIPE | PARTIAL | Endpoints de checkout, pagos, Stripe Connect, webhooks y contratos financieros | Completar proveedor en modo test con firmas, idempotencia, importe/moneda/orden, eventos tardíos, fallos, disputas y conciliación. No declarar pagos reales operativos |
| WALLET / CREDI-ESCROW / SETTLEMENT | PARTIAL | Esquemas, RPC, journals, ledger y allocations presentes en el repositorio | Resolver permisos RPC y pruebas de concurrencia; demostrar ledger balanceado, retenciones, liberaciones, reembolsos, reversos y conciliación. Mantener fondos reales desactivados hasta certificar |
| TRUST / KYC / KYB / REPUTATION | PARTIAL | Rutas y esquemas de compliance, verificación, reputación y disputas | Probar proveedores sandbox, consentimiento, propiedad de documentos, privacidad, estados de revisión, roles, apelaciones, retención y jurisdicción |
| INVENTORY / CREDI-FLEX / LOCKER | FOUNDATION PRESENT | APIs y servicios de inventario, previsiones, rutas Flex y Locker, migraciones y prueba SQL de concurrencia | Probar reserva/liberación de inventario, asignación logística, tracking, entrega, locker, incidencias, devolución y consistencia ante reintentos |
| CREDI INTELLIGENCE / AI | FOUNDATION PRESENT | Arquitectura, endpoints, módulos y registros de decisiones/eventos de inteligencia | Validar tenant isolation, permisos por herramienta, límites, auditoría, fallback, explicabilidad, intervención humana y bloqueo de acciones financieras no autorizadas |
| NOTIFICATIONS / GROWTH / MARKETING | FOUNDATION PRESENT | Rutas y componentes de marketing/campañas y señales de crecimiento; dependencias de notificación en varios módulos | Certificar entrega, preferencias, deduplicación, reintentos, dead-letter, recibos del proveedor, consentimiento y métricas con denominadores definidos |
| DEVELOPER PLATFORM / OAUTH / API | FOUNDATION PRESENT | Rutas de apps, claves, OAuth authorize/token, usage, webhooks y OpenAPI | E2E PKCE, scopes, expiración/revocación, rotación, aislamiento por aplicación, SSRF, rate limits, delivery receipts y documentación de contrato |
| MOBILE / INTERNATIONAL / ACCESSIBILITY | NOT CERTIFIED | Existen diseños responsive y elementos de localización; no hay certificación de app nativa/dispositivos en la evidencia revisada | Definir clientes móviles soportados; probar dispositivos reales, idiomas, monedas, accesibilidad, localización de fechas/impuestos y soporte por país |
| CAPACIDAD 20M / 100M | NOT CERTIFIED | Existe hoja de ruta de escalabilidad y arquitectura modular | Separar registrados, MAU/DAU, sesiones simultáneas, chat, espectadores LIVE, requests/s, eventos/s y media egress; ejecutar pruebas escalonadas con p95/p99, errores, saturación, recuperación y coste |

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
