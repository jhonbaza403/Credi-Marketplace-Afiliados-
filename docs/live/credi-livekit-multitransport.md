# Credi LIVE — arquitectura de transporte LiveKit

## Topología

Credi LIVE utiliza una única sala LiveKit por sesión. Hay tres caminos de publicación:

1. **Aplicación móvil — WebRTC/TWCC:** `POST /api/live/transport` con `mode: "mobile"` emite un token de publicación de sala. El panel actual valida el flujo en navegador móvil/PWA. Un cliente iOS/Android nativo puede consumir el mismo contrato con el SDK nativo, pero no existe todavía un proyecto iOS/Android en este repositorio. LiveKit usa TWCC/control de congestión en la negociación WebRTC; simulcast y la recuperación ICE son gestionados por el SDK.
2. **PC / Electron — WebRTC:** `mode: "desktop"` emite un token de publicación para la sala. El panel existente prueba la ruta WebRTC en el navegador de escritorio. Un renderer Electron puede reutilizar el mismo endpoint y `livekit-client`, sin pasar por RTMPS; sin embargo, el binario/paquete Electron todavía no está incluido ni certificado en este repositorio. El secreto de API nunca llega al renderer.
3. **OBS — WHIP:** el host solicita `mode: "obs"`. Credi crea o recupera un Ingress WHIP ligado a la sala, con `enableTranscoding: true`; LiveKit genera capas simulcast para los espectadores. OBS recibe el endpoint y la clave en una respuesta `no-store`; la clave no se persiste en Supabase.

## Variables de entorno

Configurar exclusivamente como variables privadas de Vercel (Production y Preview):

- `LIVEKIT_URL` — URL segura `wss://...` del proyecto LiveKit Cloud.
- `LIVEKIT_API_KEY` — API key del proyecto.
- `LIVEKIT_API_SECRET` — API secret del proyecto.

No utilizar prefijos `NEXT_PUBLIC_`, no introducir credenciales en el código, ni añadir valores reales a `.env.example`.

## Webhook

Registrar en LiveKit Cloud el destino:

`https://credi-marketplace-afiliados.vercel.app/api/live/livekit-webhook`

En el campo **Signing API key**, seleccionar exactamente la API key cuyo identificador coincide con `LIVEKIT_API_KEY` en Vercel; el servidor valida la firma con ese par `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET`. Si se usa otra clave de firma, el webhook será rechazado.

Seleccionar estos eventos:

- Sala: `room_started`, `room_finished`.
- Participantes: `participant_joined`, `participant_left`, `participant_connection_aborted`.
- Publicación: `track_published`.
- Ingress OBS: `ingress_started`, `ingress_ended`.
- Grabación futura: `egress_started`, `egress_updated`, `egress_ended`.

El endpoint verifica el JWT/firma y el hash del cuerpo mediante `WebhookReceiver`, requiere el cuerpo HTTP sin parsear, registra el tipo/ID de evento sin guardar el encabezado Authorization y reconoce reintentos duplicados usando los últimos 50 IDs. Los eventos válidos que no pertenecen a una sala Credi de esta arquitectura responden `200` como ignorados; los eventos asociados se guardan en la metadata. `room_started` y `participant_joined` se registran para observabilidad, pero no activan LIVE por sí solos: se exige `track_published` del identity del anfitrión o `ingress_started` del Ingress esperado. No se acepta el estado LIVE desde el navegador.

### Comprobación inicial del webhook

1. En LiveKit Cloud, abre **Settings → Webhooks → Create new webhook**.
2. Nombre sugerido: `Credi Marketplace Production`.
3. URL: `https://credi-marketplace-afiliados.vercel.app/api/live/livekit-webhook`.
4. En **Signing API key**, elige el ID de la API key que corresponde a `LIVEKIT_API_KEY` en Vercel. El secreto asociado se conserva solo en Vercel como `LIVEKIT_API_SECRET`; no se pega en el campo Signing API key ni en la URL.
5. Guarda y pulsa **Actions → Send a test event**.
6. En Vercel, abre el proyecto `credi-marketplace-afiliados` → **Logs**, filtra la ruta `/api/live/livekit-webhook` o el texto `credi-livekit-webhook`. Un test firmado sin una sala Credi asociada puede devolver `200` con `ignored: true`; eso confirma recepción y firma, no una emisión real.
7. Después crea una sala Credi y publica una fuente real. Para OBS espera `ingress_started`; para móvil/PC espera `track_published` del identity anfitrión. Debe aparecer el log `[credi-livekit-webhook] accepted` y el estado de sala debe pasar a `live`.

Interpretación de respuestas: `200` = evento firmado aceptado o ignorado por no corresponder a Credi; `401` = firma/API key-secret no coinciden o falta Authorization; `413` = cuerpo supera el límite; `500` = error al consultar/actualizar Supabase. No publiques capturas que incluyan claves o el encabezado Authorization.

## Estado de la sala

- Nueva sesión: `scheduled` / esperando fuente.
- OBS: `ingress_started` válido para el Ingress asociado activa LIVE.
- Móvil o PC: `track_published` del identity de host asociado activa LIVE.
- OBS: `ingress_ended` del Ingress asociado cambia el estado a `awaiting-source` para permitir una reconexión; no se considera por sí solo un cierre definitivo.
- `participant_left` o `participant_connection_aborted` del anfitrión también deja la sala recuperable.
- `room_finished` finaliza definitivamente la sesión LiveKit correspondiente.
- La acción Finalizar/Cancelar de Credi elimina la sala LiveKit, desconecta participantes y elimina el Ingress WHIP asociado; el webhook descarta eventos tardíos si la sala ya está finalizada.

La desconexión temporal del publicador WebRTC no finaliza por sí sola la sala; evita falsos cierres durante la recuperación ICE.

## Protocolo de pruebas de campo

### 1. Móvil: Wi-Fi → datos móviles → Wi-Fi

Usar un teléfono físico con el panel web/PWA de esta rama. El proyecto todavía no contiene una aplicación nativa iOS/Android.

1. Iniciar una sesión real con cámara y micrófono, y confirmar que un segundo cliente ve audio y vídeo.
2. Desactivar Wi-Fi para forzar datos móviles. Mantener el flujo 15–20 segundos.
3. Volver a activar Wi-Fi y repetir el cambio en sentido inverso.
4. Registrar hora de cada cambio, tiempo hasta recuperar vídeo/audio, eventos del SDK (`ConnectionQualityChanged`, `Reconnecting`, `Reconnected`) y estado de sala en Credi.
5. Repetir al menos 10 veces en ubicaciones/señales distintas. Objetivo de producto: recuperar en 3–5 segundos en condiciones normales; no se trata de una garantía fija del protocolo. LiveKit intenta primero reanudar y hacer ICE restart; si no es posible, hace una reconexión completa y emite `Reconnecting`/`Reconnected`.

**Aprobación:** el audio/vídeo regresa sin volver a crear la sala, Credi no marca la sesión como finalizada durante la interrupción, la UI refleja la calidad de red y el anfitrión puede finalizar manualmente aun durante la recuperación.

### 2. Latencia, ancho de banda y pérdida

- Usar las DevTools del navegador para limitar ancho de banda y aumentar latencia.
- Para pérdida de paquetes real (por ejemplo, 5 %, 10 % y 20 %), usar un perfil de network conditioner que permita definir pérdida; el perfil estándar de throttling del navegador no equivale por sí mismo a un control de packet loss.
- Mantener una sesión con un publicador y al menos un espectador. Comprobar `ConnectionQualityChanged`, continuidad prioritaria del audio, adaptación de calidad/capas y recuperación al retirar la limitación.
- Anotar bitrate de subida/bajada, RTT/latencia, pérdida, jitter, calidad del participante y cortes visibles. No aprobar solo porque el WebSocket siga conectado: debe restablecerse el flujo multimedia.

### 3. Corte completo

1. Durante una emisión, activar modo avión durante 10 segundos.
2. Desactivarlo y esperar la recuperación automática.
3. Confirmar que la interfaz muestra pérdida/reconexión cuando corresponda, que las pistas vuelven a publicarse y que el espectador recupera la señal.
4. Si el SDK termina en desconexión definitiva, volver a conectar explícitamente; la sala no debe reactivarse por un webhook antiguo después de que el anfitrión la haya finalizado.

### 4. OBS WHIP y rotación

1. Configurar OBS con **Service: WHIP**, servidor Credi y clave temporal WHIP.
2. Comenzar con H.264 + audio Opus como perfil de referencia; guardar el log de OBS y verificar `ingress_started`, el estado LIVE y la reproducción en dos espectadores.
3. Probar resolución/FPS/bitrate crecientes por separado. VP9 y AV1 son códecs WebRTC compatibles con LiveKit en escenarios soportados, pero la compatibilidad de una combinación OBS→WHIP→Ingress depende también del encoder, la versión y la transcodificación. No asumir que todos los codecs funcionan igual en todas las rutas.
4. Probar bitrate dinámico en **Settings → Advanced → Network** de OBS si la versión instalada ofrece esa opción para WHIP; registrar bitrate y dropped frames antes/después.
5. Con OBS desconectado, pulsar **Rotar clave WHIP** en Credi. Confirmar que la clave anterior deja de publicar y que la nueva sí conecta. No compartir ambas claves ni capturas completas.
6. Finalizar la sesión desde Credi y comprobar que la sala LiveKit y el Ingress dejan de aceptar participantes/publicaciones.

### 5. Egress y replays

La rama incorpora operaciones autenticadas para iniciar y detener Egress, guardar el registro de grabación, sincronizar el ciclo de vida mediante webhooks firmados y reproducir MP4 privados con URL temporal. La implementación utiliza la API unificada `StartEgress` con `TemplateSource`, `FileOutput` y almacenamiento S3-compatible R2; las API source-specific antiguas de Egress están obsoletas en LiveKit.

R2 está deliberadamente pendiente en esta entrega. El servidor rechaza `recording.start` mientras `CREDI_LIVE_R2_RECORDING_ENABLED` no sea exactamente `true`; la interfaz también oculta el control de inicio y muestra el estado desactivado. No se ha iniciado Egress ni se ha intentado escribir en un bucket.

Cuando se autorice configurar R2, el proceso será:
1. Configurar las variables R2 exclusivamente en Vercel Preview.
2. Confirmar `CREDI_LIVE_R2_RECORDING_ENABLED=true` solo en Preview.
3. Iniciar una sala LiveKit real y comenzar Egress desde Studio.
4. Confirmar `egress_started`, `egress_ended`, objeto MP4 en el bucket privado y metadatos de tamaño/duración.
5. Obtener la URL firmada desde Studio y reproducir el archivo completo en navegador.

El código de Egress y reproducción está preparado, pero permanece desactivado y no certificado. No declarar replay listo sin evidencia del objeto y reproducción completa.


## OBS

En OBS:

1. Abrir **Settings → Stream**.
2. Seleccionar **Service: WHIP**.
3. Pegar el servidor WHIP de Credi en **Server** y la clave temporal en **Bearer Token**.
4. En **Settings → Advanced → Network**, activar **Dynamically change bitrate to manage congestion (Beta)** si está disponible en la versión instalada.
5. Iniciar la emisión y comprobar que el Ingress quede en estado publishing.

OBS documenta el ajuste de bitrate dinámico como una medida que baja el bitrate cuando la conexión de subida no puede sostenerlo; no sustituye una conexión estable. En esta arquitectura Credi habilita `enableTranscoding: true` en LiveKit Ingress, por lo que LiveKit genera las capas simulcast para espectadores. Se mantiene la entrada WHIP simple y se evita depender de una función de multitrack simulcast de OBS para producir esas capas. Credi no puede activar el ajuste interno de OBS desde la aplicación.

Credi ofrece una acción autenticada para eliminar el Ingress anterior y rotar la clave si se expone.

## Seguridad y límites

- Los tokens WebRTC se generan en el servidor, ligados a una sala e identidad y con caducidad.
- El endpoint de transporte y las rutas de sala exigen sesión Supabase autenticada y controles de cuenta. El navegador usa cookies HttpOnly + same-origin; clientes iOS/Android/Electron pueden usar `Authorization: Bearer <Supabase access token>` validado en el servidor.
- Las solicitudes de transporte aplican rate limit. Los tokens LiveKit se limitan a la sala y a los permisos necesarios.
- Los datos de acceso WHIP se recuperan/provisionan desde el backend y no se guardan en Supabase.
- El endpoint antiguo `/api/live/stream` queda retirado (410); el webhook Cloudflare legado permanece separado para conservar compatibilidad de sesiones históricas/replays existentes.
- La creación de salas marca `record_replay: false` mientras no exista destino de grabación LiveKit Egress configurado. No se debe prometer replay de sesiones nuevas. El pipeline de grabación/reproducción requiere credenciales privadas de almacenamiento, configuración Egress, webhooks de finalización y pruebas de reproducción antes de activarse.

## Alcance de clientes nativos y grabación

El endpoint de token ya está separado del cliente web para permitir clientes LiveKit nativos. La aplicación iOS/Android y el binario Electron requieren proyectos/targets propios y pruebas en dispositivos/entornos reales; su ausencia no se presenta como entrega completada. El panel web de esta rama es una implementación verificable del mismo contrato backend.

La grabación no se activa en esta entrega. `recording.start` permanece bloqueado por servidor hasta que R2 esté configurado y se habilite expresamente la variable de control. Los LIVE ya históricos de Cloudflare conservan su webhook separado; no se eliminan sus metadatos ni sus replays históricos.

## Contrato para clientes nativos

Los clientes nativos usan su sesión Supabase existente, nunca las claves maestras LiveKit:

```http
POST /api/live/transport
Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
Content-Type: application/json

{"roomId":"<UUID_DE_LA_SALA>","mode":"mobile"}
```

Para PC/Electron se usa `"mode":"desktop"`; para visualizar una sala activa, `"mode":"viewer"`. El backend valida el access token Supabase con Auth, comprueba el estado de seguridad/cuenta y emite un JWT LiveKit con los grants mínimos. No enviar `LIVEKIT_API_KEY` ni `LIVEKIT_API_SECRET` desde ningún cliente.

Para cerrar una sesión, el anfitrión llama `PATCH /api/live` con su mismo bearer token y `{"roomId":"<UUID>","action":"end"}`. Credi elimina la sala LiveKit y el Ingress WHIP asociados antes de confirmar el estado final.


## Grabación Egress y replay privado

La ruta autenticada `POST /api/live/studio` admite `recording.start` y `recording.stop`. Solo el anfitrión de una sala LiveKit en estado `live` puede iniciar una grabación compuesta de sala. El servidor utiliza LiveKit Egress y envía el MP4 a un bucket privado R2 mediante el endpoint S3-compatible; las claves nunca llegan al navegador.

Variables privadas requeridas en Vercel Preview cuando se retome R2:
- `CLOUDFLARE_R2_ACCOUNT_ID`
- `CLOUDFLARE_R2_ACCESS_KEY_ID`
- `CLOUDFLARE_R2_SECRET_ACCESS_KEY`
- `CLOUDFLARE_R2_BUCKET`
- `CLOUDFLARE_R2_REGION=auto`
- `CREDI_LIVE_R2_RECORDING_ENABLED=true` (solo después de validar el bucket y las credenciales)

Los webhooks firmados `egress_started`, `egress_updated` y `egress_ended` sincronizan el estado y el nombre del objeto en `chat_live_recordings`. Cuando Egress confirma un archivo, Studio genera una URL S3 SigV4 de corta duración para reproducir el objeto privado. No se marca un replay como listo si el webhook no informa un archivo.

**Límites de esta entrega:** el archivo MP4 completo puede reproducirse con URL temporal; el editor de clips con recorte y exportación de segmentos independientes aún no está implementado. El acceso a los objetos requiere que el bucket R2 permanezca privado. Configura y prueba primero en Preview, no en Production.


## Credi LIVE Studio · módulos persistentes

- **Invitados:** enlaces de un solo uso, aceptación autenticada, sala de espera, admisión/revocación y publicación WebRTC con identidad de invitado. El webhook refleja la presencia real del invitado en el escenario.
- **Encuestas:** creación, publicación, cierre y votos persistentes. El RPC transaccional valida sala, encuesta, opción y modalidad de voto.
- **Preguntas y respuestas:** el público envía preguntas; el anfitrión aprueba, oculta y responde; el público ve solo preguntas aprobadas/respondidas.
- **Moderación:** timeout y ban persistentes por sala, revocación de participantes activos, bloqueo de nuevas conexiones según la restricción, filtros de palabras, retirada de mensajes y auditoría.
- **Escenas y fuentes:** creación/activación de escenas y alta, pausa/reanudación y eliminación de fuentes persistidas. La composición visual real de múltiples fuentes en una única salida WebRTC todavía requiere el mixer del cliente de producción.
- **Métricas:** los eventos firmados de presencia LiveKit consultan participantes actuales, actualizan el contador/pico y guardan snapshots. No se considera certificado hasta observar eventos de una sala real.

### Estado de base de datos

Las migraciones Studio y hardening se aplicaron exclusivamente a Supabase Preview:
- `20261203030943_credi_live_studio_modules`
- `20261203031117_live_studio_advisor_hardening`

Las tablas Studio tienen RLS; los helpers SECURITY DEFINER viven en `private`, mientras los wrappers públicos son SECURITY INVOKER. Production no se ha modificado.

### R2 fuera de alcance temporal

La grabación Egress y el replay privado permanecen desactivados. El servidor rechaza `recording.start` mientras `CREDI_LIVE_R2_RECORDING_ENABLED` no sea exactamente `true`; el valor de plantilla es `false`. No se inicia Egress ni se escribe en almacenamiento hasta que R2 se configure y se autorice.
