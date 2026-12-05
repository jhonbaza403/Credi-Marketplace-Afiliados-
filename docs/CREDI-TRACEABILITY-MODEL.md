# CREDI — Trazabilidad integral de código, seguridad/datos y recorridos

## Objetivo

Una capacidad de CREDI no se considera completa por la existencia de una página, una API o una migración aislada. Cada recorrido debe relacionar tres dimensiones con evidencias identificables:

1. **Código:** pantallas, Route Handlers, servicios y métodos HTTP.
2. **Seguridad y datos:** identidad, autorización, propiedad, aislamiento, validación, controles de abuso, políticas RLS, tablas, funciones y migraciones.
3. **Recorrido de usuario:** pasos que una persona completa, resultado esperado y pruebas unitarias, integración y E2E.

El contrato inicial de recorridos se mantiene en `config/credi-journey-contracts.json`. El analizador está en `scripts/audit-credi-traceability.mjs`.

## Comandos

- `npm run traceability:audit`: produce un informe JSON de relaciones y brechas de evidencia.
- `npm run traceability:audit:strict`: devuelve error si falta algún archivo declarado en el contrato de un recorrido.

El análisis también se ejecuta en CI después del descubrimiento general del ecosistema.

## Recorridos incluidos en el contrato actual

El contrato se amplió a **23 recorridos** para cubrir el producto unificado. Las rutas y pruebas declaradas son puntos de rastreo, no afirmaciones de que cada recorrido haya pasado E2E.

| ID | Recorrido | Código declarado | Seguridad/datos declarados | Pruebas declaradas |
|---|---|---|---|---|
| IDENTITY-001 | Registro e inicio de sesión | 2 UI / 1 API | 3 patrones / 5 señales | 3 archivos de prueba declarados |
| SOCIAL-001 | Publicar contenido social | 2 UI / 1 API | 4 patrones / 5 señales | 2 archivos de prueba declarados |
| COMMERCE-001 | Descubrir producto y completar compra | 3 UI / 3 API | 4 patrones / 6 señales | 2 archivos de prueba declarados |
| PAYMENTS-001 | Pago, confirmación y conciliación | 2 UI / 3 API | 5 patrones / 7 señales | 3 archivos de prueba declarados |
| B2B-001 | Solicitud de cotización y selección de oferta | 2 UI / 3 API | 5 patrones / 7 señales | 2 archivos de prueba declarados |
| LIVE-001 | Publicar y consumir comercio LIVE | 2 UI / 3 API | 4 patrones / 6 señales | 2 archivos de prueba declarados |
| CHAT-001 | Conversación y envío de contenido multimedia | 1 UI / 2 API | 4 patrones / 6 señales | 2 archivos de prueba declarados |
| SELLER-001 | Crear y publicar un producto para vender | 2 UI / 2 API | 5 patrones / 7 señales | 2 archivos de prueba declarados |
| AFFILIATE-001 | Atribuir una venta y calcular una comisión de afiliado | 2 UI / 2 API | 6 patrones / 6 señales | 2 archivos de prueba declarados |
| WALLET-001 | Consultar Wallet y gestionar una operación de Escrow | 2 UI / 2 API | 5 patrones / 7 señales | 2 archivos de prueba declarados |
| TRUST-001 | Verificar identidad y empresa (KYC/KYB) | 2 UI / 3 API | 5 patrones / 7 señales | 2 archivos de prueba declarados |
| B2B-002 | Negociar una oferta y convertirla en orden B2B | 2 UI / 4 API | 6 patrones / 8 señales | 2 archivos de prueba declarados |
| INVENTORY-001 | Consultar previsión, inventario y disponibilidad logística | 2 UI / 3 API | 6 patrones / 7 señales | 2 archivos de prueba declarados |
| DISPUTES-001 | Abrir una disputa, adjuntar evidencia y resolverla | 2 UI / 3 API | 5 patrones / 7 señales | 2 archivos de prueba declarados |
| DEVELOPER-001 | Registrar una aplicación, conceder OAuth y configurar webhooks | 2 UI / 4 API | 6 patrones / 8 señales | 2 archivos de prueba declarados |
| AUTOMATION-001 | Supervisar un agente y ejecutar una automatización gobernada | 2 UI / 3 API | 5 patrones / 8 señales | 2 archivos de prueba declarados |
| MARKETING-001 | Crear una campaña y publicar creatividades comerciales | 2 UI / 2 API | 5 patrones / 8 señales | 2 archivos de prueba declarados |
| REPUTATION-001 | Consultar reputación y registrar una valoración | 2 UI / 1 API | 5 patrones / 6 señales | 2 archivos de prueba declarados |
| GLOBAL-001 | Descubrir mercados y aplicar contexto internacional | 2 UI / 1 API | 6 patrones / 5 señales | 2 archivos de prueba declarados |
| DISCOVERY-001 | Buscar y descubrir productos y servicios | 2 UI / 3 API | 5 patrones / 5 señales | 3 archivos de prueba declarados |
| FULFILLMENT-001 | Gestionar una orden desde venta hasta seguimiento | 3 UI / 2 API | 6 patrones / 7 señales | 2 archivos de prueba declarados |
| CREDIT-AI-001 | Consultar señales de riesgo y decisiones asistidas de crédito | 2 UI / 3 API | 6 patrones / 8 señales | 2 archivos de prueba declarados |
| SUPPLY-AI-001 | Pronosticar demanda y emparejar proveedores | 2 UI / 3 API | 6 patrones / 8 señales | 2 archivos de prueba declarados |

Los archivos declarados son puntos de partida revisables. La existencia no significa que el recorrido esté implementado correctamente ni que la prueba haya pasado.
## Modelo de evidencia

Cada relación debe poder asociarse a:

- ID estable del recorrido.
- Archivo y símbolo fuente.
- Endpoint y métodos HTTP.
- Dominio y propietario responsable.
- Datos, tablas, funciones y migraciones implicadas.
- Controles de autenticación y autorización esperados.
- Pruebas relevantes y resultado de ejecución.
- Commit SHA exacto, entorno, fecha y artefacto de ejecución.
- Incidencias, excepciones aprobadas y responsable de resolución.

## Interpretación segura

El analizador actual es estático y deliberadamente conservador:

- La detección de texto como `auth.getUser`, `requireAuth`, `idempotency` o `create policy` es una señal de investigación, no una prueba de seguridad.
- Las coincidencias de patrones de datos en SQL identifican migraciones candidatas, no certifican el esquema desplegado.
- Encontrar un archivo de prueba no demuestra que se haya ejecutado ni aprobado.
- Los métodos HTTP se detectan mediante patrones estáticos y pueden no capturar reexportaciones o abstracciones.
- No se ejecutan migraciones, pagos, webhooks, cargas, ni operaciones de escritura.

## Estados de certificación

| Estado | Requisito |
|---|---|
| DISCOVERED | Componentes fuente localizados. |
| LINKED | Relaciones propuestas entre las tres dimensiones y revisadas. |
| SECURITY-REVIEWED | Controles y políticas examinados con evidencia específica. |
| TESTED | Pruebas relevantes aprobadas para un SHA exacto. |
| PREVIEW-VERIFIED | Recorrido crítico E2E aprobado en Preview para ese SHA. |
| PRODUCTION-READY | Seguridad, integridad, observabilidad, recuperación y operación aprobadas. |
| BLOCKED | Evidencia faltante, fallo o dependencia impide avanzar. |

Ningún estado superior se asigna por coincidencia estática. La certificación requiere resultados de ejecución y revisión autorizada.

## Próxima ampliación

1. Sustituir las señales de texto por análisis AST y referencias a símbolos/importaciones.
2. Relacionar llamadas de API con contratos OpenAPI y esquemas Zod.
3. Asociar tablas, RPC, triggers y políticas RLS con cada operación.
4. Capturar resultados de Vitest y Playwright, incluyendo artefactos y SHA.
5. Verificar recorridos con usuarios/roles de prueba y datos aislados.
6. Incorporar evidencias de Preview y producción sin ejecutar acciones financieras reales.
7. Mostrar el grafo y las brechas en el panel CREDI Intelligence.

## Criterio de aceptación

Una capacidad solo podrá considerarse certificada cuando código, seguridad/datos y recorrido de usuario estén enlazados, y las pruebas correspondientes hayan pasado en el mismo commit y entorno declarado. El informe estático no concede esa certificación.
