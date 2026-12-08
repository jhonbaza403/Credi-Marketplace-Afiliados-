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

## Recorridos incluidos inicialmente

| ID | Recorrido | Código | Seguridad/datos | Pruebas |
|---|---|---|---|---|
| IDENTITY-001 | Registro e inicio de sesión | UI y callback | Identidad, perfiles, acceso | Cuenta, registro, seguridad |
| SOCIAL-001 | Publicar contenido social | Social y publicación | Propiedad, medios, RLS | Publicación social, journey |
| COMMERCE-001 | Descubrir y comprar | Catálogo, carrito, checkout, pedidos | Productos, inventario, pedidos, idempotencia | Journey, contratos API |
| PAYMENTS-001 | Pago y confirmación | Pago y webhooks | Firma, idempotencia, ledger | Journey, seguridad, contratos |
| B2B-001 | Cotización y selección | Portal B2B y RFQ | Roles, comprador/vendedor, RLS | Integración y journey |
| LIVE-001 | Comercio LIVE | LIVE y stream | Identidad, webhooks, políticas | LIVE API e integraciones |
| CHAT-001 | Conversación y multimedia | Chat y media | Propiedad, privacidad, RLS | Chat multimedia y seguridad |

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
