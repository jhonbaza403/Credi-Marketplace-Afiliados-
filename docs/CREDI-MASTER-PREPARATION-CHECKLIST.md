# CREDI MASTER PREPARATION CHECKLIST

**Propósito:** determinar, con evidencia verificable, si CREDI puede funcionar como un ecosistema integrado, seguro y sostenible sin perder las capacidades ya construidas.

**Snapshot inicial:** 5 de diciembre de 2026  
**Actualización del inventario:** 8 de diciembre de 2026  
**Commit de referencia:** `99d83b59c188e3c8ac7c555fd2fc1ba26b5204e2`  
**Rama de trabajo:** `feat/credi-master-preparation-checklist-20261208`  
**Estado inicial:** **NO APTO PARA DECLARAR GO-LIVE**. El checklist queda creado y estructurado; la certificación de las funciones requiere pruebas y evidencias por módulo y por recorrido.

## 1. Las tres dimensiones oficiales

Este checklist reutiliza las tres dimensiones existentes en `docs/CREDI-TRACEABILITY-MODEL.md`; no crea un modelo paralelo.

| Dimensión | Qué debe demostrar | Evidencia principal |
|---|---|---|
| **1. Código e implementación** | Que cada capacidad inventariada está implementada, enlazada con sus servicios/APIs y es compatible con los demás módulos. | Inventario, rutas, contratos, grafo, revisiones y pruebas de regresión. |
| **2. Seguridad, datos e integridad** | Que identidad, permisos, privacidad, RLS, aislamiento, integridad financiera y auditoría funcionan en servidor y base de datos. | Matriz de roles, pruebas negativas, pruebas RLS, conciliación, auditorías y backups. |
| **3. Recorrido de usuario y operación E2E** | Que personas reales pueden completar sus tareas y que la plataforma puede sostenerlas, observarlas, soportarlas y recuperarse. | E2E, SHA y entorno exactos, pruebas de recuperación, SLO, capacidad, coste y runbooks. |

## 2. Resultados que el checklist debe probar

**Integración:** Social, Marketplace, afiliados, B2B, LIVE, Chat, pagos, Wallet/Escrow, inventario, logística, reputación, IA y soporte completan transiciones coherentes y conservan estado y trazabilidad.

**Seguridad y confianza:** una persona o empresa solo puede acceder y actuar sobre recursos autorizados; los datos se minimizan y protegen; las operaciones monetarias son idempotentes, conciliables y auditables.

**Sostenibilidad:** capacidad, fiabilidad, recuperación, soporte, cumplimiento por jurisdicción, dependencia de proveedores y coste unitario tienen métricas, responsables y planes verificables.

## 3. Regla de preservación: no perder funciones

Esta es una condición obligatoria del checklist, no una recomendación:

1. No eliminar, reemplazar, esconder o desactivar una función por estar incompleta o no certificada.
2. Antes de tocarla, inventariar páginas, APIs, servicios, tablas, RPC, migraciones, SDK, workflows, consumidores y pruebas relacionadas.
3. Una sustitución requiere paridad funcional demostrada, compatibilidad hacia atrás cuando corresponda, migración reversible, análisis de impacto y aprobación.
4. Cada cambio debe ejecutar regresión de su módulo y de las jornadas que dependen de él.
5. Una capacidad no certificada se marca pendiente o bloqueada; nunca se presenta como si estuviera operativa.
6. No se hacen cambios destructivos, migraciones remotas, movimientos financieros, activación de R2 ni promociones de producción sin autorización explícita y backup verificable.

## 4. Estados y significado

| Estado | Significado |
|---|---|
| `NOT_ASSESSED` | Todavía no hay evaluación del criterio. |
| `IMPLEMENTATION_FOUND` | Se encontró código/contrato; no demuestra funcionamiento. |
| `IN_PROGRESS` | Hay trabajo y evidencia parcial en curso. |
| `EVIDENCE_PENDING` | Se definió la aceptación, pero falta evidencia suficiente. |
| `VERIFIED` | Prueba reproducible aprobada para un SHA y entorno concretos. |
| `CERTIFIED` | Verificado, revisado y aprobado; supera los gates del recorrido. |
| `BLOCKED` | Un defecto o dependencia impide avanzar. |
| `NOT_APPLICABLE` | Excepción justificada y aprobada; no sirve para ocultar brechas. |

Cada criterio tiene además propietario/rol responsable, prioridad, dependencias, entornos válidos, SHA, fecha y revisor. El propietario queda como `UNASSIGNED` hasta que se asigne un responsable real. Las 23 jornadas enlazan los criterios que deben superarse en cada dimensión.

**No se permite elevar estados por presencia de archivos.** Para `VERIFIED` se exige fuente, resultado, SHA, entorno y fecha. Para `CERTIFIED` se exige además revisor y referencia de aprobación.

## 5. Alcance de evaluación

El archivo machine-readable `config/credi-preparation-checklist.json` contiene los criterios, aplicabilidad, prioridad de lanzamiento, evidencia requerida, los estados iniciales y la cobertura de las **23 jornadas**.

### Dimensión 1 — Código e implementación
- Inventario físico completo y actualizado.
- Registro canónico de rutas, métodos y contratos.
- Trazabilidad de las 23 jornadas.
- Integración de transiciones entre dominios.
- Compatibilidad API/SDK y migraciones.
- Preservación de capacidades y regresión.
- Resiliencia de servicios, proveedores y entornos.
- Releases reproducibles, rollback, observabilidad, rendimiento y capacidad.

### Dimensión 2 — Seguridad, datos e integridad
- Identidad, sesiones, roles, autorización y propiedad.
- RLS y aislamiento entre usuarios, empresas y tenants.
- Validación, límites y protección de cargas.
- Privacidad, minimización, retención y borrado.
- Integridad de pagos, comisiones, Wallet, Escrow, refunds e impuestos.
- Firmas de webhooks, replay, idempotencia y eventos tardíos.
- Seguridad de migraciones, backups y restauración.
- Secretos, cadena de suministro, auditoría, antiabuso y cumplimiento internacional.
- Permisos mínimos, evaluación y supervisión humana de agentes IA.

### Dimensión 3 — Recorrido de usuario y operación E2E
- Inicio y final verificable de las 23 jornadas.
- Experiencia accesible, responsive e internacionalizada.
- Recorridos completos de comprador, vendedor, afiliado y empresa B2B.
- Interacciones sociales reales con privacidad y moderación.
- LIVE, Chat, multimedia y reproducción real.
- Soporte, administración, continuidad y recuperación.
- SLO/SLI, capacidad, costes unitarios, proveedores y contingencia.
- Go-live gradual y rollback probado.

## 6. Cobertura de los 23 recorridos

Todos los contratos actuales están incorporados como filas de evaluación: IDENTITY-001, SOCIAL-001, COMMERCE-001, PAYMENTS-001, B2B-001, LIVE-001, CHAT-001, SELLER-001, AFFILIATE-001, WALLET-001, TRUST-001, B2B-002, INVENTORY-001, DISPUTES-001, DEVELOPER-001, AUTOMATION-001, MARKETING-001, REPUTATION-001, GLOBAL-001, DISCOVERY-001, FULFILLMENT-001, CREDIT-AI-001 y SUPPLY-AI-001.

Cada recorrido conserva tres estados separados —Código, Seguridad/Datos y Recorrido E2E— y una evidencia vinculada al SHA. El baseline de madurez del registro actual se conserva como contexto; no se transforma en certificación.

## 7. Lectura inicial del repositorio

El registro existente de madurez identifica dominios **PARTIAL**, **FOUNDATION PRESENT**, **BLOCKED** y **NOT CERTIFIED**. En particular:
- CREDI LIVE / STUDIO figura **BLOCKED** hasta probar emisión, invitados/audiencia, transporte, grabación, webhook y reproducción real.
- Social, Commerce, Affiliate, B2B, Chat, Payments, Wallet/Escrow y Trust figuran **PARTIAL**.
- Inventory/FLEX/Locker, Intelligence/AI, Notifications/Marketing y Developer Platform figuran **FOUNDATION PRESENT**.
- Mobile/International/Accessibility y la capacidad objetivo 20M/100M figuran **NOT CERTIFIED**.

Esto se incorpora sin degradar ni borrar módulos. La base actual también incluye 23 contratos de jornada, inventario físico, registro de rutas, registro de madurez, grafo estático y subsistemas de eventos que deben reutilizarse. Las señales existentes no demuestran cobertura runtime ni despliegue.

## 8. Gate de salida — GO / NO-GO

CREDI solo podrá declararse preparada cuando:
1. Todos los criterios críticos de las tres dimensiones estén `CERTIFIED`.
2. Las 23 jornadas tengan E2E aprobado para el **mismo SHA** y entorno de liberación.
3. No queden bloqueos críticos/altos de seguridad, privacidad, integridad financiera o migraciones.
4. Los proveedores requeridos estén verificados y los flujos financieros estén conciliados en sandbox antes de habilitar dinero real.
5. Backup, restauración y rollback se hayan demostrado.
6. Existan SLO/SLI, límites de capacidad, costes, alertas, soporte, responsables y runbooks.
7. Inventario, rutas, esquema y despliegue estén reconciliados.
8. La aprobación de release y de operaciones protegidas esté registrada.

No se promedian dimensiones para ocultar un fallo crítico. El gate inicial queda en **NO-GO** porque el registro actual no contiene evidencias de certificación suficientes para las 23 jornadas.

## 9. Auditoría automatizada

Comando: `npm run preparation:check`

El auditor verifica que:
- El checklist tenga exactamente las tres dimensiones oficiales.
- Los 23 contratos de jornada estén cubiertos una sola vez.
- Todas las referencias UI/API/tests de los contratos existan en el repositorio.
- Los IDs sean únicos, los estados válidos y cada criterio tenga aceptación y evidencias requeridas.
- Ningún estado `VERIFIED/CERTIFIED` se acepte sin los metadatos de evidencia exigidos.

La auditoría valida la estructura y cobertura del checklist; **no convierte el resultado estructural en GO-LIVE**. El estado de preparación se calcula aparte y permanece NO-GO mientras falte evidencia crítica.

## 10. Fuentes canónicas

- `docs/CREDI-TRACEABILITY-MODEL.md` — las tres dimensiones existentes.
- `docs/CREDI-COMPLETE-ECOSYSTEM-INVENTORY.md` — inventario físico y dominios.
- `docs/MODULE-READINESS-REGISTER-2026-12-05.md` — baseline de madurez.
- `ROUTE_REGISTRY.md` — páginas y APIs.
- `config/credi-journey-contracts.json` — 23 contratos de usuario.
- `docs/ECOSYSTEM-GOVERNANCE.md` — reglas de descubrimiento y verificación.
- `docs/CREDI-OPERATIONAL-EVENT-INGESTION.md` — timeline/eventos operativos.

---
**Principio final:** el checklist no busca reducir el ecosistema a lo que ya pasó las pruebas. Busca proteger todo lo construido, identificar lo que falta y demostrar, con evidencia por SHA, qué está realmente preparado.
