# Credi LIVE Studio Ultra Premium — Blueprint de ejecución

Estado: documento de diseño y planificación. No representa una implementación, migración, despliegue ni certificación de funciones.

Este blueprint complementa [credi-live-studio-ultra-premium.md](./credi-live-studio-ultra-premium.md). Su propósito es convertir la visión del Studio en un plan verificable para diseño, desarrollo, seguridad, QA y lanzamiento.

## 1. Decisión de producto

Credi LIVE Studio será una experiencia integrada dentro de Credi Marketplace, no una aplicación paralela ni una colección de paneles desconectados.

**Promesa de producto:** crear, emitir, conversar y gestionar una comunidad desde un espacio claro, con controles fiables y sin ocultar el contenido principal.

### Principios no negociables

1. El vídeo o escenario es el centro visual; nunca debe quedar enterrado bajo paneles.
2. La experiencia básica de emisión funciona desde navegador y móvil; OBS es una opción profesional, no un requisito.
3. Credi conserva la orquestación de producto, identidad, permisos, comercio y experiencia.
4. Cada estado crítico procede del servidor o del proveedor verificado; el cliente no inventa estados.
5. Una función no se anuncia como disponible hasta superar sus criterios de aceptación.
6. La degradación de red debe ser visible, recuperable y no destructiva.
7. La privacidad, seguridad y protección de menores prevalecen sobre engagement y monetización.

## 2. Experiencia visual objetivo

### 2.1 Escritorio — Control Room

Diseño de referencia funcional, no maqueta implementada:

```text
┌──────────────────────────────────────────────────────────────────────┐
│ CREDI LIVE  • Estado de sala • Calidad • Guardar • Ayuda             │
├──────────────┬───────────────────────────────────────┬───────────────┤
│ PRODUCCIÓN   │                                       │ AUDIENCIA     │
│              │           ESCENARIO / PREVIEW         │               │
│ Escenas      │                                       │ Chat          │
│ Fuentes      │         vídeo siempre visible         │ Preguntas     │
│ Audio        │                                       │ Encuestas     │
│ Compartir    │                                       │ Moderación    │
│ Invitados    │                                       │               │
├──────────────┴───────────────────────────────────────┴───────────────┤
│ Cámara • Micrófono • Compartir • Invitar • Iniciar/Finalizar LIVE   │
└──────────────────────────────────────────────────────────────────────┘
```

Reglas de composición:
- Barra superior compacta con estado de conexión, sala y acciones globales.
- Escenario central con prioridad de tamaño y relación de aspecto adaptable.
- Producción y audiencia como paneles laterales redimensionables y plegables.
- Barra inferior persistente para controles de emisión.
- En pantallas estrechas, los paneles pasan a pestañas; nunca cubren permanentemente el vídeo.
- Tipografía legible, contraste AA como mínimo, áreas táctiles cómodas y estados con texto además de color.
- Evitar fondos excesivamente estratificados, desenfoques decorativos y tarjetas anidadas que resten espacio al contenido.

### 2.2 Móvil — Creator Live

- Vista previa o emisión ocupa la mayor parte de la pantalla.
- Controles esenciales en una banda inferior de fácil alcance.
- Chat y audiencia se abren como panel temporal con cierre evidente.
- Acciones destructivas (finalizar sala, expulsar invitado) requieren confirmación contextual.
- Permisos de cámara, micrófono y pantalla se solicitan justo antes de utilizarlos.
- Si el dispositivo rota, la interfaz conserva el estado y no reinicia la sesión.

### 2.3 Espectador

- Reproductor principal sin overlays que bloqueen controles.
- Chat, preguntas y productos en paneles accesibles.
- Etiqueta inequívoca de LIVE, grabación activa y contenido diferido.
- Subtítulos cuando exista una fuente fiable; no simular transcripción si no está disponible.
- Controles de reportar, bloquear y salir accesibles y discretos.

## 3. Navegación y arquitectura de información

Rutas propuestas, sujetas a reconciliación con el ROUTE_REGISTRY existente antes de implementarlas:

| Ruta conceptual | Perfil | Propósito |
|---|---|---|
| `/live` | Todos | Descubrir transmisiones disponibles |
| `/live/[roomId]` | Espectador | Ver una sala y participar |
| `/live/studio` | Creador elegible | Centro de creación y preparación |
| `/live/studio/[roomId]` | Anfitrión | Control Room de una sala |
| `/live/studio/settings` | Creador | Dispositivos, presets y preferencias |
| `/live/replays/[recordingId]` | Audiencia autorizada | Reproducir una grabación disponible |
| `/live/center` | Creador autorizado | Historial y métricas verificadas |

No crear rutas duplicadas si ya existe una ruta canónica equivalente. El registro de rutas debe definir protección, rol, estado y propietario de cada ruta.

## 4. Estados de sala y máquina de estados

El ciclo de sala debe modelarse en servidor como una máquina de estados explícita:

| Estado | Significado | Acciones permitidas |
|---|---|---|
| `draft` | Sala creada, sin preparar | Editar, programar, descartar |
| `ready` | Permisos y dispositivo comprobados | Iniciar |
| `connecting` | Transporte negociándose | Reintentar, cancelar conexión |
| `live` | Publicación confirmada | Moderar, interactuar, finalizar |
| `reconnecting` | Pérdida temporal de conectividad | Recuperar, mostrar aviso |
| `ending` | Finalización solicitada | Completar cierre, reintentar |
| `ended` | Sala finalizada | Consultar resumen |
| `failed` | Error terminal conocido | Diagnóstico y recuperación controlada |

Reglas:
- La transición debe validarse en servidor y ser idempotente.
- Los cambios de estado incluyen versión, actor, fecha y motivo.
- Una reconexión no crea una segunda sala.
- Un timeout de navegador no equivale a finalización.
- El estado de grabación se mantiene separado del estado de transmisión.
- La interfaz muestra estados de espera, error y recuperación; no usa un spinner infinito.

## 5. Contratos funcionales por módulo

Cada módulo se entrega verticalmente: UI + API + autorización + persistencia/eventos + telemetría + pruebas.

### Preparación y dispositivos
- Enumerar dispositivos solo después del permiso correspondiente.
- Probar cámara/micrófono antes de iniciar.
- Mostrar dispositivo activo y permitir cambiarlo.
- Gestionar dispositivo desconectado sin colapsar la sala.
- No almacenar audio/vídeo de prueba sin consentimiento.

### Chat y preguntas
- Identidad del emisor resuelta en servidor.
- Límites por usuario, sala y ventana temporal.
- Normalización y protección antiabuso en backend.
- Estados de pregunta: recibida, seleccionada, respondida, archivada.
- Moderación con motivo y registro auditable.
- Los eventos repetidos no duplican mensajes ni contadores.

### Invitados
- Invitación emitida por anfitrión autorizado.
- Aceptación explícita del invitado.
- Token efímero limitado a una sala y rol.
- Sala de espera y comprobación previa de dispositivos.
- Revocación efectiva al retirar al invitado.
- Prohibir invitaciones abiertas no solicitadas hacia cuentas menores.

### Encuestas y participación
- Preguntas y opciones definidas antes de abrir.
- Un voto válido por usuario elegible, garantizado en servidor.
- Cierre con resultado final persistido.
- Protección contra votos repetidos y automatización.
- No convertir participación en apuestas, azar pagado ni premio monetario.

### Producción
- Presets conservadores con selección adaptativa.
- Escenas y fuentes guardadas por creador.
- Captura de pantalla con permiso explícito del sistema.
- OBS/WHIP como entrada opcional tras validar compatibilidad.
- No prometer 60 FPS o 1080p estable sin evidencia de dispositivo y red.

### Grabación y replay
- Desactivado por defecto hasta certificar consentimiento, almacenamiento y eliminación.
- Estado de grabación independiente de la sala.
- Verificación del archivo y reproducción de extremo a extremo antes de publicarlo.
- Reintentos idempotentes y trazabilidad de cada trabajo.
- Retención, acceso y borrado documentados.

## 6. Arquitectura y límites de confianza

| Componente | Autoridad |
|---|---|
| Aplicación/API en Vercel | Orquestación de solicitudes y presentación |
| Supabase Auth | Identidad autenticada |
| Supabase Postgres + RLS | Datos, propiedad, roles y autorización de negocio |
| LiveKit | Transporte y estado técnico de participantes/pistas |
| Cloudflare Stream | Procesamiento y distribución VOD cuando se habilite |
| Stripe | Pagos elegibles cuando exista aprobación de producto y cumplimiento |

### Reglas de seguridad

- Nunca exponer secretos de proveedor ni claves de servicio al navegador.
- Tokens de LiveKit de corta duración, generados en servidor y limitados por sala, identidad, rol y permisos mínimos.
- Verificar firma, antigüedad y deduplicación de webhooks.
- Validar propiedad y rol en cada operación; ocultar un botón no es autorización.
- Aplicar límites de tamaño, frecuencia y concurrencia antes de procesar cargas costosas.
- No confiar en contadores, precios, edad, roles o estados enviados por el cliente.
- Mantener logs sin tokens, documentos de identidad, mensajes privados innecesarios ni datos financieros sensibles.
- Definir retención y eliminación para grabaciones, clips, eventos y auditoría.

### Separación de datos y elegibilidad

- Cuentas menores no acceden a compras de regalos, monedas, membresías de pago, saldo canjeable ni retiros.
- No ofrecer mecanismos de azar pagado ni premios económicos asociados a PK o cofres.
- Las restricciones se aplican en backend y se prueban intentando llamar directamente a la API.
- Las funciones financieras futuras requieren revisión legal, fiscal, de pagos y por país antes de cualquier activación.
- No recopilar documentos o fechas completas si basta una señal de elegibilidad proporcionada por un flujo aprobado.

## 7. Observabilidad y soporte operativo

Cada sesión debe poder diagnosticarse con un identificador correlacionable sin exponer datos privados.

Métricas técnicas:
- Tiempo de conexión y reconexión.
- Participantes conectados y pistas publicadas.
- RTT, jitter, pérdida, bitrate y cuadros descartados.
- Errores de permisos de dispositivo.
- Fallos de webhook, Egress, almacenamiento y reproducción.
- Duración de trabajos de procesamiento y tasa de reintentos.

Panel de diagnóstico:
- Estado actual y último cambio de estado.
- Transporte activo y región/proveedor cuando sea seguro mostrarlo.
- Dispositivo y navegador en categorías no identificables.
- Código de error accionable y recomendación segura.
- ID de correlación para soporte.

No mostrar direcciones IP, tokens, claves, identificadores privados ni datos sensibles al público.

## 8. Matriz de pruebas y certificación

| Área | Prueba mínima | Evidencia requerida |
|---|---|---|
| Permisos | Usuario sin rol intenta iniciar/moderar | Respuesta denegada y test automatizado |
| RLS | Usuario A intenta leer/modificar sala B | Test de aislamiento |
| Tokens | Token expirado o de otra sala | Rechazo del proveedor/API |
| Webhooks | Firma inválida y evento repetido | Rechazo y deduplicación |
| Red | Pérdida breve y reconexión | Misma sala, sin duplicados |
| Dispositivos | Cámara/micrófono denegados o desconectados | Estado recuperable y mensaje claro |
| Multi-guest | Invitación, aceptación, revocación | Roles y pistas verificados |
| Chat | Spam, repetición y payload grande | Rate limit y límites de tamaño |
| Encuestas | Voto duplicado y cierre concurrente | Un voto válido y resultado consistente |
| Grabación | Fallo de Egress o archivo incompleto | No publicar como replay disponible |
| Privacidad | Acceso a sala restringida | Denegación backend |
| Menores | Intento de operación financiera desde cuenta no elegible | Bloqueo server-side |
| Accesibilidad | Teclado, foco, contraste y lector de pantalla | Checklist y pruebas |
| Responsive | Móvil, tablet y escritorio | Capturas y casos Playwright |
| Rendimiento | Sesión prolongada y carga de audiencia | Informe reproducible |

### Puertas de salida

Una fase no se considera terminada si falta cualquiera de estos puntos:
1. Contrato funcional y de permisos revisado.
2. Pruebas unitarias e integración aprobadas.
3. Pruebas RLS/abuso relevantes aprobadas.
4. Playwright para flujos principales y responsive.
5. Logs y métricas suficientes para diagnosticar fallos.
6. Preview desplegado y recorrido manual completado.
7. Evidencia adjunta al PR con commit SHA y fecha.
8. Sin regresiones conocidas críticas o altas sin plan aprobado.

## 9. Secuencia de entrega recomendada

| Orden | Entrega | Dependencia | Resultado verificable |
|---|---|---|---|
| 0 | Inventario de rutas, APIs, tablas y permisos actuales | Ninguna | Matriz real vs. propuesta |
| 1 | Cerrar y certificar transporte LIVE (#114) | Inventario | Emisión real y recuperación probadas |
| 2 | Control Room base y preparación de dispositivos | Transporte | Crear, previsualizar e iniciar |
| 3 | Chat y moderación | Identidad/RLS | Mensajes y acciones auditables |
| 4 | Invitados | Tokens y roles | Invitación y revocación comprobadas |
| 5 | Encuestas y Q&A | Eventos/idempotencia | Participación consistente |
| 6 | Captura y producción PC | Permisos de navegador | Pantalla y presets probados |
| 7 | Egress, VOD y clips | Consentimiento y storage | Replay real reproducible |
| 8 | Analítica y LIVE Center | Eventos confiables | Métricas reconciliadas |
| 9 | Funciones financieras adultas, si se aprueban | Cumplimiento por país | Revisión separada y bloqueos probados |

No iniciar fases dependientes si su requisito previo no está certificado. No ejecutar migraciones en Producción como parte de este documento.

## 10. Definición de terminado

**Diseño terminado:** flujos, estados, permisos, responsive, accesibilidad y errores definidos.

**Desarrollo terminado:** código integrado en PR, APIs protegidas, persistencia y telemetría implementadas, pruebas aprobadas.

**Preview certificado:** despliegue accesible, secretos correctos, pruebas end-to-end y evidencia reproducible.

**Producción certificada:** autorización de release, respaldo/restauración cuando aplique, pruebas reales de transporte, monitoreo, rollback y revisión de seguridad.

Estos cuatro estados son distintos y no deben mezclarse en informes.

## 11. Decisiones que deben mantenerse

- Vercel + Supabase como base de aplicación y backend.
- LiveKit para transporte interactivo si #114 supera pruebas.
- Cloudflare Stream para VOD/replay si la cadena completa se verifica.
- OBS como integración profesional opcional.
- Credi como identidad y experiencia de producto.
- Ninguna migración de base de datos sin respaldo y restauración aislada.
- Ningún cambio de proveedor o arquitectura por conveniencia de un PR aislado.

**Resultado esperado:** un Studio premium por su legibilidad, fiabilidad, seguridad y calidad de producción; no por prometer funciones que todavía no existen.
