# CREDI Communications — Arquitectura de integración Twilio

**Fecha:** 8 de diciembre de 2026  
**Estado:** diseño de integración y primera corrección técnica en rama; no certificado para producción  
**Repositorio:** `jhonbaza403/Credi-Marketplace-Afiliados-`  
**Rama de trabajo:** `feat/credi-twilio-unified-communications`

## 1. Objetivo

Aprovechar las capacidades de Twilio que aporten valor a todo Credi Marketplace mediante una sola capa de comunicaciones, con identidad, permisos, preferencias, trazabilidad, costos y experiencia coherentes.

La meta no es instalar todos los productos indiscriminadamente. Cada producto se incorpora cuando resuelve una necesidad concreta y supera pruebas, habilitación comercial, cobertura geográfica y controles de privacidad.

CREDI Communications es una capacidad de la arquitectura más amplia **CREDI Provider Gateway**: una capa común para todos los proveedores externos ya configurados en Vercel (IA, pagos, comunicaciones, identidad, tiempo real y medios). El inventario no secreto y el mapa de capacidades se mantienen en [CREDI-PROVIDER-CAPABILITY-INVENTORY.md](./CREDI-PROVIDER-CAPABILITY-INVENTORY.md). Ningún módulo de negocio debe leer secretos de proveedores directamente ni inferir que una clave configurada acredita una integración operativa.

## 2. Principios de arquitectura

1. **Una sola identidad:** Supabase Auth continúa siendo la autoridad de cuentas, sesiones, perfiles y permisos de Credi. Twilio Verify añade verificación de canales o factores; no reemplaza el sistema de identidad.
2. **Un solo backend de Credi:** Vercel/Next.js conserva las rutas de servidor, autorización, lógica de negocio y secretos. Twilio Functions no se introduce para duplicar funciones serverless ya cubiertas por Vercel.
3. **Un solo chat interno:** las conversaciones entre usuarios de Credi siguen teniendo su modelo de datos y políticas RLS en Supabase. Twilio Conversations puede conectar canales externos (por ejemplo, SMS y WhatsApp) con la bandeja de atención, sin sustituir el chat interno.
4. **LIVE separado de videollamadas:** Cloudflare Stream conserva la distribución de Credi LIVE. Twilio Video se evalúa para reuniones privadas, salas B2B, servicios profesionales y soporte multipersona; no como sustituto de la distribución masiva HLS.
5. **Sin duplicación de tiempo real:** Supabase Realtime sigue siendo el canal interno de cambios, presencia y señalización donde ya funciona. Twilio Sync solo se habilitará para un caso de sincronización que no esté resuelto por Supabase.
6. **Credenciales solo en servidor:** ninguna API Key, Auth Token, Service SID privado o secreto puede aparecer en código cliente, variables `NEXT_PUBLIC_*`, registros o repositorios.
7. **Consentimiento y control:** preferencias por canal, finalidad, país, frecuencia, bajas, horarios y listas de supresión se aplican antes de enviar comunicaciones.
8. **Trazabilidad e idempotencia:** cada envío, intento, callback y evento externo se identifica y procesa de forma repetible sin notificaciones duplicadas.

## 3. Auditoría de la situación observada

La revisión del código de la rama principal asociada al despliegue de producción encontró:

- `src/app/api/chat/turn/route.ts` solicita credenciales temporales TURN al Network Traversal Service de Twilio.
- `src/components/chat/CrediCallManager.tsx` y `src/components/chat/CrediBusinessCallTurn.tsx` implementan flujos WebRTC y consumen `/api/chat/turn`.
- La llamada WebRTC del navegador utiliza Supabase para señalización; Twilio NTS aporta servidores STUN/TURN. Esto **no** equivale a tener Programmable Voice, Twilio Video o telefonía PSTN integrados.
- `src/env.ts` y `.env.example` contienen la configuración de entorno de Twilio.
- En Vercel Production aparecen variables de entorno con los nombres `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_API_KEY_SID` y `TWILIO_API_KEY_SECRET`. La presencia de variables no certifica que sus valores sean válidos ni que una petición haya sido aceptada por Twilio.
- La búsqueda del repositorio no encontró una integración de Twilio para Messaging, Verify, Programmable Voice, Video Rooms o SendGrid. Las opciones de compartir en WhatsApp encontradas son enlaces para compartir contenido; no constituyen WhatsApp Business API.

### Primera corrección técnica en esta rama

La ruta TURN se ha cambiado para autenticar la solicitud con `TWILIO_API_KEY_SID` y `TWILIO_API_KEY_SECRET`, manteniendo `TWILIO_ACCOUNT_SID` para identificar la cuenta en la URL de la API. Se añadieron esas dos variables al esquema de servidor y a `.env.example`. `TWILIO_AUTH_TOKEN` queda reservado para los casos que requieran validar firmas de webhooks mediante el mecanismo recomendado por Twilio.

Esta modificación está en la rama indicada; todavía requiere CI, despliegue Preview y prueba real de emisión de credenciales TURN. No se ha fusionado en `main`.

## 4. Catálogo de capacidades y destino dentro de Credi

| Capacidad Twilio | Aplicación en Credi | Regla de integración |
|---|---|---|
| Programmable Messaging: SMS/MMS | Alertas de pedidos, pagos, seguridad, soporte y actividad comercial | Envíos transaccionales y estados de entrega; segmentación y límites |
| WhatsApp Business | Atención a consumidores, comerciantes y clientes B2B | Alta del remitente, plantillas aprobadas cuando correspondan, consentimiento y ventana de conversación aplicable |
| RCS | Mensajes enriquecidos en mercados y operadores compatibles | Canal opcional con fallback a SMS |
| Conversations | Bandeja omnicanal para mensajes externos y transferencia a agentes | Adaptador de canal externo; Supabase continúa siendo fuente de verdad del chat nativo |
| Verify | Confirmación de teléfono, acciones de alto riesgo y recuperación de acceso cuando proceda | OTP, WhatsApp, voz, email, TOTP, passkeys y demás canales según cobertura y elegibilidad |
| Lookup | Normalización/validación de teléfonos y señales de riesgo | Solo cuando el caso justifique el coste; no convertir señales de operador en decisiones automáticas concluyentes |
| Programmable Voice | Llamadas PSTN entrantes/salientes, navegador/móvil, IVR, conferencias y enrutamiento | Módulo independiente de la llamada WebRTC ya presente |
| Voice Insights / Call events | Calidad, diagnóstico y métricas de llamadas | Observabilidad con datos mínimos y retención definida |
| Twilio Video | Reuniones B2B, consultas profesionales y soporte multipersona | Crear salas, tokens, participantes, callbacks y grabaciones bajo permisos de Credi |
| SendGrid Email API | Confirmaciones, recibos, avisos, recuperación, mensajes de servicio | Plantillas transaccionales; eventos de entrega, rebote y supresión |
| Marketing Campaigns | Campañas comerciales consentidas | Separar marketing de mensajes necesarios para operar una transacción |
| Flex | Centro de atención de Credi | Introducir solo cuando exista operación de agentes y necesidad real de contact center |
| TaskRouter | Distribución de casos a agentes por habilidades, prioridad y disponibilidad | Integrarlo con el modelo de tickets/atención, no duplicar asignación ya existente |
| Studio | Flujos IVR, recordatorios, respuestas y automatización de contacto | Flujos versionados, documentados y con salida de emergencia a agente |
| Conversation Relay | Agente de voz IA con el modelo de Credi | Credi AI conserva políticas, herramientas, permisos y control de acciones |
| Conversation Intelligence | Transcripción y análisis de conversaciones | Solo con aviso/consentimiento, base legal, límites y acceso restringido |
| Conversation Memory / Orchestrator | Continuidad contextual entre canales y equipos | No sustituir el historial canónico ni la memoria de producto de Credi |
| Segment Connections | Captura/entrega de eventos de producto y marketing | Enviar solo eventos permitidos y con gobierno de datos |
| Segment Unify / Engage | Perfil unificado, audiencias y activación personalizada | Fase posterior; requiere evaluar plan, coste, consentimiento y solapamiento con perfiles Credi |
| Phone Numbers / Trust Hub | Números, identidad de remitente, registros y confianza de llamadas | Alta regulatoria y comercial según país, tipo de número y canal |
| Elastic SIP Trunking / SIP Domains | Interconexión con telefonía empresarial o PBX | Solo para clientes B2B con infraestructura SIP o requisito de telefonía corporativa |
| Interconnect | Conectividad privada de red | Solo para necesidad empresarial demostrada |
| Event Streams / Data Destinations | Distribución de eventos de Twilio hacia analítica/almacenamiento | Evaluar el servicio vigente y evitar duplicar webhooks, logs y analítica ya existentes |
| Sync | Sincronización cliente-nube de baja latencia | No habilitar por defecto: Supabase Realtime ya cubre el tiempo real interno |
| Functions / Serverless | Ejecución de lógica en infraestructura Twilio | No habilitar por defecto: Vercel es el backend de Credi |

Las funciones sujetas a plan, país, operador, aprobación de remitente, disponibilidad comercial o producto adicional deberán verificarse antes de habilitarse.

## 5. Mapa funcional del ecosistema Credi

- **Auth y seguridad:** Verify para comprobar control de teléfono/canal, recuperación y acciones sensibles; Lookup como señal auxiliar de validación y riesgo.
- **Consumidor y marketplace:** confirmaciones de pedido, cambios de estado, entrega, devolución, soporte y avisos consentidos por SMS, WhatsApp o email.
- **Comercio y vendedores:** alertas de nuevos pedidos, inventario crítico, cobros y solicitudes; contacto con clientes mediante canales autorizados.
- **Afiliados y campañas:** avisos de atribución y comisiones; mensajes promocionales solo con consentimiento y preferencias separadas.
- **B2B y servicios profesionales:** llamadas Voice, salas Video, agenda y transferencia a soporte; SIP para clientes empresariales que lo requieran.
- **Credi Business Chat:** chat interno en Supabase; canales externos conectados mediante adaptadores de Conversations o mensajería.
- **Credi LIVE:** Cloudflare Stream para emisión y distribución. Twilio puede asistir con notificaciones, consultas, llamadas de soporte o reuniones privadas vinculadas al evento.
- **Credi AI:** Conversation Relay para interacción de voz cuando esté habilitado; Conversation Intelligence para análisis autorizado. Las operaciones de negocio siempre pasan por autorización y APIs Credi.
- **Administración y soporte:** Flex + TaskRouter para atención humana, colas, habilidades, SLA y escalamiento cuando el volumen operativo lo justifique.
- **Marketing/CRM:** SendGrid y, en una fase posterior, Segment para campañas, audiencias y medición, con controles de consentimiento y privacidad.

## 6. Arquitectura técnica de destino

Las interfaces de negocio no deben llamar directamente a Twilio. Deben pasar por un servicio de comunicaciones del servidor:

1. **Credi Communications Gateway:** valida sesión, permisos, límites, finalidad, país y preferencias.
2. **Dispatcher por proveedor/canal:** selecciona SMS, WhatsApp, RCS, email, Voice, Verify o Video según el caso de uso permitido.
3. **Outbox y entrega:** registra intención, clave idempotente, proveedor, estado, intentos y próxima acción. Los envíos con efectos externos no se realizan dentro de una transacción de base de datos abierta.
4. **Webhooks:** comprueban la firma Twilio, validan el tipo de evento y procesan callbacks idempotentemente.
5. **Preferencias y consentimiento:** centro único de preferencias por usuario, canal, finalidad y mercado, con bajas y supresión.
6. **Observabilidad:** métricas de éxito, entrega, errores, latencia, consumo, coste, reintentos y alertas, sin registrar secretos ni contenido sensible innecesario.

Los nombres de tablas y rutas que se definan durante la implementación deben cotejarse primero con el esquema y el inventario vigentes. No se crearán migraciones duplicadas ni nuevas tablas con el mismo propósito que entidades existentes.

## 7. Seguridad obligatoria

- API Keys de alcance mínimo para llamadas servidor-a-servidor.
- Account Auth Token fuera del navegador; utilizarlo únicamente cuando un mecanismo de validación de firma lo requiera.
- Validación oficial de `X-Twilio-Signature` en todos los webhooks que lo admitan.
- Tokens de acceso, Video y TURN de corta duración; nunca exponer credenciales permanentes al cliente.
- Autorización de Credi antes de generar tokens, iniciar llamadas o enviar mensajes.
- RLS para datos pertenecientes a cada usuario/empresa y separación por tenant.
- Rate limiting, protección antiabuso, límites de destinatarios y control de costes.
- Idempotencia en solicitudes, mensajes, eventos y webhooks.
- Registro de consentimiento, baja, finalidad, plantilla y país.
- Cifrado en tránsito y acceso mínimo a grabaciones/transcripciones.
- Avisos y consentimiento antes de grabar o analizar comunicaciones cuando las normas aplicables lo exijan.
- Políticas de retención y eliminación de datos por tipo de comunicación.

## 8. Fases de implementación

### P0 — Fundamentos y estabilización
- Completar la corrección de credenciales NTS en esta rama.
- Añadir pruebas unitarias del endpoint TURN: no autenticado, variables ausentes, error Twilio, respuesta inválida y respuesta válida.
- Ejecutar CI, typecheck, lint, auditorías, pruebas E2E y build.
- Probar emisión de credenciales TURN con una cuenta de prueba y dos clientes en redes distintas.
- Consolidar los dos flujos WebRTC existentes en un único motor reutilizable después de un análisis de consumidores, sin eliminar comportamiento válido.
- Definir contratos del gateway, eventos, preferencias, outbox y callbacks tras auditar esquema actual.

### P1 — Mensajería y verificación
- Verify para confirmación de teléfono y acciones de seguridad seleccionadas.
- SMS/MMS y WhatsApp para notificaciones transaccionales y atención.
- Webhooks de entrada y estado de entrega; plantillas, opt-out y listas de supresión.
- Pruebas de país, número, remitente, plantillas, costes y entregabilidad.

### P2 — Voice y Video
- Voice SDK/API para llamadas telefónicas y atención desde Credi.
- IVR, conferencias, grabación opcional, callback y métricas.
- Video Rooms para reuniones privadas y sesiones multipersona.
- Mantener Cloudflare Stream para Credi LIVE.

### P3 — Atención y automatización
- Conversations para canales externos.
- Studio para flujos de contacto controlados.
- TaskRouter para asignación y Flex para el centro de atención, una vez definida la operación humana.

### P4 — IA y datos
- Conversation Relay conectado a Credi AI con herramientas autorizadas.
- Conversation Intelligence y Memory/Orchestrator según disponibilidad, plan y política de consentimiento.
- Segment Connections; evaluar Unify/Engage solo con caso de negocio, requisitos de privacidad y coste aprobados.

### P5 — Servicios empresariales avanzados
- Números, Trust Hub, SIP Trunking, SIP Domains e Interconnect según países y clientes.
- Data Destinations/Event Streams para analítica si no duplican la telemetría vigente.

## 9. Criterios para declarar cada módulo operativo

Un módulo solo se declara terminado cuando existen:

1. Implementación versionada en una rama y PR revisable.
2. Contrato API, esquema de datos y permisos documentados.
3. Secretos de entorno presentes en el entorno correcto, sin exponer valores.
4. Pruebas unitarias y de integración con proveedor.
5. Validación de webhooks, idempotencia, reintentos y errores.
6. Prueba E2E con escenarios reales permitidos.
7. Evidencia del estado del proveedor y de la entrega/llamada/verificación.
8. Límites, preferencias, bajas, retención y costes definidos.
9. CI, build y despliegue Preview satisfactorios.
10. Promoción a producción controlada y verificación posterior.

## 10. Límites de lo que esta rama acredita

Esta rama no acredita todavía el envío real de SMS o WhatsApp, verificación OTP, llamadas PSTN, salas de video Twilio, entregas de SendGrid ni operación de Flex/Segment. Tampoco certifica una llamada WebRTC completa. La corrección NTS debe superar las pruebas indicadas antes de considerarse operativa.

## 11. Referencias oficiales

- Catálogo de productos: https://www.twilio.com/en-us/products
- Documentación: https://www.twilio.com/docs
- Network Traversal Service: https://www.twilio.com/docs/stun-turn
- Tokens NTS: https://www.twilio.com/docs/stun-turn/api
- Programmable Messaging: https://www.twilio.com/docs/messaging
- Messaging Webhooks: https://www.twilio.com/docs/usage/webhooks/messaging-webhooks
- Verify: https://www.twilio.com/docs/verify
- Programmable Voice: https://www.twilio.com/docs/voice/api
- Video: https://www.twilio.com/docs/video/api
- Conversations: https://www.twilio.com/docs/conversations
- Studio: https://www.twilio.com/docs/studio
- Elastic SIP Trunking: https://www.twilio.com/docs/sip-trunking
- Segment Unify: https://www.twilio.com/docs/segment/unify
