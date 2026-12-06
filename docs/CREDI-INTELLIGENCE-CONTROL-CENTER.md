# CREDI Intelligence Control Center

## Propósito

CREDI Intelligence Control Center (CICC) es la capa central de observabilidad, análisis, orquestación y gobierno del ecosistema CREDI. No es un módulo administrativo aislado ni reemplaza las interfaces de cada producto. Unifica la visión operativa y permite navegar desde un indicador global hasta la evidencia técnica y funcional que lo explica.

El alcance es extensible: los dominios actuales son el primer catálogo, no un límite del producto. Nuevos países, monedas, verticales comerciales, canales, servicios, agentes y capacidades se incorporan mediante contratos versionados y adaptadores explícitos.

La interfaz `/admin/intelligence` ya incluye el primer panel de actividad operativa de solo lectura. Su endpoint `/api/admin/intelligence/overview` consulta la timeline `operation_events` mediante una RPC que valida el rol de administrador. El panel se actualiza cada 30 segundos y deja visible el estado pendiente cuando la migración/RPC no está instalada. No implica que todos los dominios ya estén emitiendo eventos ni sustituye la certificación de los productores.

## Principios de arquitectura

1. **Un plano de control, muchos dominios:** Social, Marketplace, LIVE, B2B, Chat, Payments, Identity, Trust, Logistics, Developer Platform y nuevos dominios conservan límites y propietarios claros.
2. **Control plane separado de execution plane:** el centro observa y coordina operaciones mediante contratos; no se convierte en un punto único por el que deba pasar cada petición de usuario.
3. **Event-driven:** cambios relevantes emiten eventos versionados con identificador, tenant/contexto, actor, correlación, causación, tiempo, esquema y clasificación de datos.
4. **API-first y contract-first:** los módulos publican capacidades, permisos, eventos, métricas, SLO y dependencias con contratos verificables.
5. **Evidence-first:** cada estado se acompaña de fuente, SHA, entorno, instante, resultado y responsable. No se infiere que una capacidad está lista por tener una pantalla o archivo.
6. **Security by design:** identidad, autorización, tenant isolation, mínimo privilegio, separación de funciones, secretos, retención y auditoría se aplican transversalmente.
7. **Human oversight:** decisiones sensibles, financieras, regulatorias o irreversibles requieren políticas y aprobación humana; las recomendaciones de IA no ejecutan por sí solas acciones privilegiadas.
8. **Resiliencia y degradación controlada:** colas, reintentos, idempotencia, circuit breakers, límites, dead-letter queues, recuperación y modo degradado.
9. **Proveedor desacoplado:** adaptadores para pagos, streaming, mensajería, IA y analítica; no duplicar infraestructura ni acoplar el dominio a una marca externa.
10. **Privacidad y minimización:** no centralizar datos personales sin necesidad; el centro usa referencias, agregados y vistas autorizadas.

## Tres planos de inteligencia conectados

### A. Código y servicios
Inventario de aplicaciones, páginas, APIs, servicios, jobs, colas, webhooks, integraciones, dependencias, versiones, despliegues y propietarios. El grafo debe evolucionar de rutas declaradas a relaciones AST/import-export, llamadas, contratos y dependencias observadas.

### B. Datos, seguridad y gobierno
Catálogo de entidades y esquemas; tablas, vistas, RPC, triggers, RLS, permisos, clasificación de datos, políticas de retención, cifrado, auditoría, riesgos, vulnerabilidades, cumplimiento y cambios. La evidencia remota de Supabase debe consultarse en modo de solo lectura y nunca confundirse con el catálogo local de migraciones.

### C. Recorridos, operaciones y resultados
Journeys de usuarios y operadores, procesos comerciales, transiciones de estado, resultados, pruebas, métricas de producto, SLO, incidentes, soporte y satisfacción. Un recorrido se certifica solo con evidencia del mismo SHA y entorno.

## Capacidades del Control Center

- **Global Command Overview:** salud del ecosistema, disponibilidad por dominio, SLO, latencia, errores, colas, incidencias y evolución.
- **Domain Operations:** panel operativo por dominio, propietario, dependencias, actividad, bloqueos y nivel de evidencia.
- **Journey Intelligence:** recorridos completos, embudos, abandono, fallos, tiempos, conversiones y dependencias.
- **Commerce & Financial Operations:** pedidos, pagos, comisiones, reembolsos, wallet, conciliación y disputas mediante permisos y vistas especializadas; no ejecutar movimientos financieros sin controles específicos.
- **Trust, Safety & Compliance:** fraude, abuso, reputación, KYC/KYB, privacidad, moderación, alertas y trazabilidad de decisiones.
- **Live & Realtime Operations:** sesiones, calidad de transmisión, participantes, eventos, grabaciones, reproducción, capacidad y fallos de proveedores.
- **AI Operations:** catálogo de agentes, herramientas, modelos, versiones, evaluaciones, coste, latencia, calidad, límites, trazas y aprobaciones.
- **Automation Studio:** reglas, flujos, triggers, condiciones, simulación, aprobaciones, versiones, rollback y ejecución auditable.
- **Incident & Reliability Center:** alertas, correlación, runbooks, postmortems, SLO, error budgets y estado de recuperación.
- **Developer & Platform Governance:** inventario de APIs, contratos, claves, webhooks, integraciones, feature flags, releases y cambios.
- **Globalization:** países, idiomas, monedas, impuestos, zonas horarias, métodos de pago, restricciones y reglas comerciales por jurisdicción.
- **Impact & Change Intelligence:** archivos/cambios afectados -> símbolos -> APIs/servicios -> datos/policies -> journeys -> pruebas -> releases.

## Modelo de información

Entidades base recomendadas:

- `ControlDomain`: dominio, versión, propietario, capacidades, dependencias y estado.
- `CapabilityContract`: entradas/salidas, permisos, límites, eventos, SLO y compatibilidad.
- `Journey`: pasos, actores, resultados, variantes y criticidad.
- `EvidenceRecord`: tipo, fuente, SHA, entorno, ejecución, resultado, fecha, expiración y firmante.
- `DependencyEdge`: origen, destino, tipo de relación, origen de evidencia y confianza.
- `Policy`: ámbito, actor, recurso, acción, condiciones, aprobación y versión.
- `OperationalSignal`: métrica, traza, log, alerta, SLO y correlación.
- `Incident`: severidad, impacto, cronología, mitigación, responsable y postmortem.
- `Automation`: trigger, reglas, acciones permitidas, aprobaciones, versión y rollback.
- `AIExecution`: agente, modelo/proveedor, herramienta, versión, prompt-template id, evaluación, coste y decisión de supervisión.

Cada registro debe incluir identificadores estables y metadatos de tenant/entorno cuando correspondan. No almacenar tokens, secretos, credenciales ni datos de tarjeta en este modelo.

## Seguridad y niveles de autonomía

- **Nivel 0 — Observe:** lectura de métricas, logs, trazas, inventarios y evidencias.
- **Nivel 1 — Recommend:** diagnóstico y propuestas sin modificar sistemas.
- **Nivel 2 — Prepare:** generar cambios, planes o comandos para revisión humana.
- **Nivel 3 — Execute approved:** ejecutar acciones permitidas con autorización explícita, alcance limitado, precondiciones, idempotencia y auditoría.
- **Nivel 4 — Policy-bounded automation:** automatizaciones reversibles y de bajo riesgo dentro de políticas previamente aprobadas, con límites, alertas y kill switch.

Acciones financieras, acceso a datos sensibles, cambios de permisos, migraciones, eliminación de recursos, cambios de producción y acciones regulatorias nunca se habilitan por defecto. Deben tener controles dedicados, doble aprobación cuando proceda y un registro inmutable de quién autorizó y qué se ejecutó.

## Interfaz objetivo

1. Vista global con salud y alertas priorizadas.
2. Navegación por dominios y capacidades.
3. Grafo interactivo de dependencias e impacto.
4. Explorador de recorridos con estado de cada etapa.
5. Centro de evidencias y certificación.
6. Operaciones y observabilidad en tiempo real.
7. Centro de IA y automatizaciones.
8. Auditoría, políticas y control de acceso.
9. Vista de cambios y despliegues.
10. Búsqueda global con filtros por dominio, usuario autorizado, entorno, SHA, severidad y periodo.

La interfaz debe ser accesible, responsive, internacionalizable, legible y adaptable a grandes volúmenes de información. Los indicadores deben mostrar periodo, unidad, origen, frescura y denominador.

## Roadmap de implementación

### Fase 1 — Foundation and evidence
- Formalizar el registro de dominios y contratos.
- Resolver el drift del inventario y asegurar CI.
- Definir esquema versionado de eventos y correlación.
- Definir catálogo de métricas, SLO, owners y criticidad.
- Persistir evidencias de CI/E2E asociadas a SHA y entorno.

### Fase 2 — Dependency and journey graph
- Análisis AST de imports/exports y referencias de símbolos.
- Relación de endpoints con esquemas/contratos.
- Relación de operaciones con tablas, RPC, triggers y políticas RLS.
- Enlace de pruebas ejecutadas con rutas y journeys.
- Grafo de impacto para cada PR.

### Fase 3 — Operational control plane
- Telemetría unificada y alertas.
- Panel global y paneles por dominio.
- Incidentes, runbooks, SLO y error budgets.
- Conectores de solo lectura y adaptadores por proveedor.

### Fase 4 — Intelligence and automation
- Analítica de embudos, anomalías y predicciones.
- Agentes especializados con evaluaciones y permisos acotados.
- Simulación y aprobación de automatizaciones.
- Ejecución gradual de operaciones reversibles bajo políticas.

### Fase 5 — Global scale
- Multi-región, multi-tenant y aislamiento por jurisdicción.
- Gestión de monedas, impuestos, idiomas y reglas locales.
- Pruebas de carga, resiliencia, recuperación y continuidad.
- Gobierno de costes, capacidad y calidad por dominio.

## Criterios de aceptación

- Cada dominio tiene propietario, contrato, permisos, eventos, SLO y dependencias documentadas.
- Cada journey crítico enlaza UI/API/servicio/datos/policies/tests/evidencia.
- Cada evidencia identifica SHA, entorno, resultado y fecha.
- Los datos de observabilidad no exponen secretos ni PII innecesaria.
- Las acciones privilegiadas están separadas de las consultas y recomendaciones.
- Las automatizaciones tienen simulación, aprobación, límites, auditoría y rollback.
- Los indicadores distinguen datos reales, estimaciones y datos no disponibles.
- No se declara producción lista hasta aprobar pruebas funcionales, seguridad, operación, recuperación y capacidad.

## Estado actual

Este documento define la arquitectura objetivo. No afirma que exista ya una interfaz CICC desplegada, telemetría centralizada, un grafo AST completo, agentes autónomos certificados ni operaciones productivas integradas. La implementación debe avanzar por contratos y evidencias verificables en PRs independientes.
