#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const CHECK_ONLY = process.argv.includes("--check");
const REPORT = path.join(ROOT, "docs", "CREDI-COMPLETE-ECOSYSTEM-INVENTORY.md");
const MANIFEST = path.join(ROOT, "docs", "CREDI-REPOSITORY-FILE-MANIFEST.json");
const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const IGNORED = new Set([
  ".git", "node_modules", ".next", ".vercel", ".turbo", "coverage",
  "playwright-report", "test-results", "dist", "build", "out"
]);

function walk(directory, result = { files: [], directories: [] }) {
  if (!fs.existsSync(directory)) return result;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })
    .sort((a, b) => compareText(a.name, b.name))) {
    if (entry.isDirectory() && IGNORED.has(entry.name)) continue;
    const absolute = path.join(directory, entry.name);
    const relative = path.relative(ROOT, absolute).split(path.sep).join("/");
    if (entry.isDirectory()) {
      result.directories.push(relative);
      walk(absolute, result);
    } else if (entry.isFile()) {
      result.files.push(relative);
    }
  }
  return result;
}

function rootOf(value) {
  return value.includes("/") ? value.split("/")[0] : "(root)";
}

function extensionOf(value) {
  const name = path.posix.basename(value);
  return name.match(/\.[^.]+$/)?.[0].toLowerCase() ?? "[no-extension]";
}

function surfaceOf(value) {
  const p = value.toLowerCase();
  if (p.startsWith(".github/workflows/")) return "ci-security-deploy";
  if (p.startsWith("src/app/api/")) return "application-api";
  if (p.startsWith("src/app/")) return "application-route-or-page";
  if (p.startsWith("src/components/")) return "ui-component";
  if (p.startsWith("src/features/")) return "feature-module";
  if (p.startsWith("src/services/")) return "application-service";
  if (p.startsWith("src/lib/")) return "shared-library";
  if (p.startsWith("src/schemas/")) return "validation-schema";
  if (p.startsWith("src/types/")) return "domain-types";
  if (p.startsWith("src/context/")) return "application-context";
  if (p.startsWith("src/hooks/")) return "application-hook";
  if (p.startsWith("src/i18n/")) return "internationalization";
  if (p.startsWith("src/styles/")) return "styles";
  if (p.startsWith("supabase/migrations/")) return "database-migration";
  if (p.startsWith("supabase/legacy-migrations/")) return "legacy-database-migration";
  if (p.startsWith("supabase/functions/")) return "edge-function";
  if (p.startsWith("supabase/tests/")) return "database-test";
  if (p.startsWith("tests/e2e/")) return "e2e-test";
  if (p.startsWith("tests/unit/")) return "unit-test-or-setup";
  if (p.startsWith("tests/integracion/") || p.startsWith("tests/integration/")) return "integration-test";
  if (p.startsWith("sdk/")) return "developer-sdk";
  if (p.startsWith("scripts/") || p === "scripts-verify.mjs") return "engineering-tooling";
  if (p.startsWith("docs/")) return "documentation-or-audit";
  if (p.startsWith("config/")) return "domain-contract-or-configuration";
  if (p.startsWith("public/")) return "public-asset-or-well-known";
  if (p === "package.json" || p === "package-lock.json") return "dependency-contract";
  if (p === ".env.example") return "environment-variable-contract";
  return "repository-governance-or-build-config";
}

const domainHints = [
  ["CREDI IDENTITY & ACCESS", /(?:identity|auth|account|profile|security|passkey|register|login)/i],
  ["CREDI SOCIAL", /(?:social|feed|follow|publish|historias|stories|reels|post|comment)/i],
  ["CREDI MARKETPLACE & COMMERCE", /(?:marketplace|catalog|product|seller|store|cart|checkout|order|search)/i],
  ["CREDI AFFILIATE", /(?:affiliate|affiliat|commission|referral|attribution)/i],
  ["CREDI BUSINESS / B2B", /(?:b2b|business|rfq|quote|negotiat|settlement)/i],
  ["CREDI CHAT", /(?:chat|conversation|message|presence|call|group)/i],
  ["CREDI LIVE", /(?:live|stream|recording|replay|room|media-upload)/i],
  ["CREDI PAY / WALLET / ESCROW / TAX", /(?:payment|billing|wallet|escrow|refund|tax|stripe|coinbase|webhook)/i],
  ["TRUST / KYC / KYB / REPUTATION", /(?:compliance|kyc|kyb|reputation|dispute|risk|verification)/i],
  ["SUPPLY / INVENTORY / FLEX / LOCKER", /(?:inventory|supply|supplier|forecast|fulfillment|locker|credi-flex|shipping)/i],
  ["CREDI INTELLIGENCE / AI", /(?:intelligence|\bai\b|agent|model|decision|analytics|recommend)/i],
  ["AUTOMATION", /(?:automation|workflow|agent_action|business_automation)/i],
  ["GROWTH / MARKETING / NOTIFICATIONS", /(?:marketing|campaign|notification|audience|growth|ads)/i],
  ["DEVELOPER PLATFORM / SDK / API", /(?:developer|oauth|sdk|openapi|webhook|api\/v1)/i],
  ["GLOBALIZATION / EXPERIENCE", /(?:i18n|locale|region|language|currency|country|international|accessibility)/i],
  ["OBSERVABILITY / SUPPORT / QUALITY", /(?:observability|operation|quality|support|incident|telemetry|logger|metrics)/i]
];

function buildManifest(scan) {
  const roots = {};
  const extensions = {};
  for (const file of scan.files) {
    const root = rootOf(file);
    roots[root] ??= { files: 0, directories: 0 };
    roots[root].files += 1;
    const extension = extensionOf(file);
    extensions[extension] = (extensions[extension] || 0) + 1;
  }
  for (const directory of scan.directories) {
    const root = rootOf(directory);
    roots[root] ??= { files: 0, directories: 0 };
    roots[root].directories += 1;
  }

  return JSON.stringify({
    schemaVersion: "1.0.0",
    generatedBy: "scripts/generate-credi-complete-inventory.mjs",
    purpose: "Manifiesto físico completo. La presencia de un archivo prueba descubrimiento, no funcionalidad ni certificación.",
    counts: {
      files: scan.files.length,
      directories: scan.directories.length,
      entries: scan.files.length + scan.directories.length
    },
    roots: Object.fromEntries(Object.entries(roots).sort(([a], [b]) => compareText(a, b))),
    extensions: Object.fromEntries(Object.entries(extensions).sort(([a], [b]) => compareText(a, b))),
    directories: scan.directories,
    files: scan.files.map(file => ({
      path: file,
      root: rootOf(file),
      extension: extensionOf(file),
      surface: surfaceOf(file)
    }))
  }, null, 2) + "\n";
}

function buildReport(scan) {
  const { files, directories } = scan;
  const countFiles = prefix => files.filter(file => file.startsWith(prefix)).length;
  const countDirs = prefix => directories.filter(dir => dir.startsWith(prefix)).length;
  const roots = {};
  for (const file of files) {
    const root = rootOf(file);
    roots[root] ??= { files: 0, directories: 0 };
    roots[root].files += 1;
  }
  for (const directory of directories) {
    const root = rootOf(directory);
    roots[root] ??= { files: 0, directories: 0 };
    roots[root].directories += 1;
  }
  const rootRows = Object.entries(roots).sort(([a], [b]) => compareText(a, b))
    .map(([name, value]) => "| " + name + " | " + value.files + " | " + value.directories + " | " + (value.files + value.directories) + " |");
  const layers = [
    ["App Router (páginas, handlers y convenciones)", "src/app/"],
    ["Componentes de interfaz", "src/components/"],
    ["Features", "src/features/"],
    ["Servicios de aplicación", "src/services/"],
    ["Bibliotecas compartidas", "src/lib/"],
    ["Contextos", "src/context/"],
    ["Hooks", "src/hooks/"],
    ["Internacionalización", "src/i18n/"],
    ["Esquemas de validación", "src/schemas/"],
    ["Tipos", "src/types/"],
    ["Estilos", "src/styles/"],
    ["Funciones Supabase", "supabase/functions/"],
    ["Migraciones activas", "supabase/migrations/"],
    ["Migraciones históricas", "supabase/legacy-migrations/"],
    ["Pruebas SQL", "supabase/tests/"],
    ["SDK", "sdk/"],
    ["Pruebas E2E", "tests/e2e/"],
    ["Pruebas unitarias y setup", "tests/unit/"],
    ["Pruebas de integración", "tests/integracion/"],
    ["Workflows", ".github/workflows/"],
    ["Scripts", "scripts/"],
    ["Documentación", "docs/"],
    ["Assets públicos", "public/"]
  ];
  const layerRows = layers.map(([name, prefix]) =>
    "| " + name + " | " + countFiles(prefix) + " | " + countDirs(prefix) + " |");
  const featureAreas = directories
    .filter(dir => dir.startsWith("src/features/") && dir.split("/").length === 3)
    .map(dir => dir.split("/").at(-1))
    .sort();
  const domainRows = domainHints.map(([name, pattern]) => {
    const matches = files.filter(file => pattern.test(file));
    const rootsFound = [...new Set(matches.map(file => file.split("/").slice(0, 3).join("/")))].slice(0, 8);
    return "| " + name + " | " + matches.length + " | " + (rootsFound.join(", ") || "Sin coincidencias") + " |";
  });
  const directoryTree = directories.map(directory => directory + "/").join("\n");

  const lines = [
    "# CREDI — Inventario completo del ecosistema y del repositorio",
    "",
    "**Objetivo de producto:** plataforma internacional unificada de comercio y conexión social. Las personas deben poder conectarse, crear comunidades, compartir contenido, descubrir productos, comprar, vender, transmitir en directo y operar comercialmente dentro de CREDI.",
    "",
    "Este informe se genera desde el árbol físico completo del repositorio; no se limita a páginas o APIs. El manifiesto JSON enlazado contiene cada archivo y directorio del checkout. Una coincidencia de nombre/ruta prueba presencia, no funcionamiento ni disponibilidad externa.",
    "",
    "## 1. Alcance físico detectado",
    "",
    "- Archivos: **" + files.length + "**.",
    "- Directorios: **" + directories.length + "**.",
    "- Entradas totales: **" + (files.length + directories.length) + "**.",
    "- App Router: **" + countFiles("src/app/") + "** archivos fuente.",
    "- Features bajo src/features: **" + featureAreas.length + "** áreas (" + featureAreas.join(", ") + ").",
    "- Migraciones activas: **" + countFiles("supabase/migrations/") + "**; históricas: **" + countFiles("supabase/legacy-migrations/") + "**.",
    "- Pruebas SQL: **" + countFiles("supabase/tests/") + "**.",
    "- Workflows GitHub Actions: **" + countFiles(".github/workflows/") + "**.",
    "",
    "## 2. Distribución por área raíz",
    "",
    "| Área | Archivos | Directorios | Entradas |",
    "|---|---:|---:|---:|",
    ...rootRows,
    "",
    "## 3. Capas de implementación realmente presentes",
    "",
    "| Capa | Archivos | Directorios |",
    "|---|---:|---:|",
    ...layerRows,
    "",
    "### Superficies creadas que el resumen anterior no enumeraba individualmente",
    "",
    "- **Contextos y estado global:** AuthContext, CartContext, LanguageContext y RegionContext; hooks de autenticación, carrito, productos y usuario.",
    "- **Feature modules:** account, affiliate, ai, auth, marketing, marketplace, payments, recommendation, social y subscriptions.",
    "- **Servicios de dominio:** affiliates, AI, auth, B2B, cart, checkout, inventory, notifications, orders, payments, products y users.",
    "- **Bibliotecas transversales:** agents, AI, API contracts, auth, billing, cache, Cloudflare, compliance, database, intelligence, logging, observability, OAuth, orders, payments, portal, search, security, social, storage, Supabase, taxation, utilities y validación.",
    "- **Developer SDK:** SDKs/entrypoints para JavaScript, Python y TypeScript.",
    "- **Funciones Edge:** health y media-upload, además de políticas compartidas de carga.",
    "- **Presentación y recursos:** estilos de lectura/superficies premium, assets SVG/PNG, manifest PWA, robots/sitemap y archivos .well-known.",
    "- **Ingeniería y seguridad:** workflows CI, deployment, Preview, E2E de producción, CodeQL, dependency review, secret detection y security audit; scripts de inventario, preparación de ecosistema, rutas, API, menú, entorno, migraciones, seguridad, trazabilidad, gobierno y grafo.",
    "",
    "## 4. Dominios del producto detectados por huella de archivos",
    "",
    "Los recuentos se calculan por coincidencia de rutas/archivos y pueden solaparse. No representan cantidad de funciones terminadas.",
    "",
    "| Dominio | Archivos coincidentes | Algunas superficies encontradas |",
    "|---|---:|---|",
    ...domainRows,
    "",
    "## 5. Subsistemas de eventos e inteligencia que ya estaban creados",
    "",
    "La revisión de migraciones y rutas confirmó varias fuentes que deben integrarse, no duplicarse:",
    "",
    "- public.operation_events: timeline de operaciones existente; enlazado con pedidos, pagos, afiliados, settlement, Wallet, notificaciones y eventos comerciales mediante operation_id.",
    "- public.commerce_events: señales del funnel comercial, incluidas vistas, carrito, checkout, órdenes y RFQ.",
    "- public.credi_intelligence_modules, public.credi_intelligence_events y public.credi_intelligence_decisions: catálogo de módulos y registros de señales/decisiones de inteligencia.",
    "- El registro de inteligencia contiene 11 códigos sembrados: CREDI-INTELLIGENCE, CREDI-CREDIT-AI, CREDI-SUPPLY-AI, CREDI-CATALOG-AI, CREDI-FLEX-AI, CREDI-LOCKER, CREDI-ESCROW, CREDI-LIVE, CREDI-AFFILIATE-AI, CREDI-REPUTATION y CREDI-AUTOMATION. Esto confirma registros/contratos SQL, no que todos los agentes estén ejecutándose.",
    "- public.commerce_events registra product_view, add_to_cart, checkout_started, order_created, order_paid, order_refunded, search, rfq_created y rfq_awarded.",
    "- public.inventory_forecasts y public.supplier_performance_daily ya existen para pronósticos de demanda y métricas diarias de proveedores; requieren verificar su población, calidad y recorridos de consumo.",
    "- public.agent_action_audit y public.business_automation_rules: auditoría de acciones de agentes y reglas de automatización presentes en el código/migraciones.",
    "- public.webhook_events: eventos de proveedores de pago, con operation_id para reconstrucción de timeline.",
    "- public.operation_events será la fuente común enriquecida para eventos transversales. No crear un segundo event ledger con el mismo propósito.",
    "- La migración de este trabajo amplía esa timeline y añade get_credi_intelligence_live_overview, una RPC de solo lectura que valida el rol admin y devuelve agregados y proyecciones minimizadas; el endpoint /api/admin/intelligence/overview y el panel refrescado cada 30 segundos ya están en el código. La vista depende de aplicar la migración en el entorno destino.",
    "",
    "Otras superficies ya encontradas: /api/operations/[operation_id], /api/commerce-events, /api/intelligence/overview, /api/admin/intelligence/overview, /api/intelligence/events, /api/agents/identity, /api/ai/agent, /api/automation/run, /automation y /admin/intelligence. La presencia de estas rutas no certifica que los flujos estén conectados de extremo a extremo.",
    "",
    "## 6. Inventario de rutas, datos y evidencias",
    "",
    "- ROUTE_REGISTRY.md: lista las páginas y Route Handlers detectados, con tipo, archivo y estado DISCOVERED.",
    "- MODULE-READINESS-REGISTER-2026-12-05.md: evaluación de madurez por dominio y recorridos aún no certificados.",
    "- CREDI-TRACEABILITY-MODEL.md: relación propuesta entre módulos, recorridos y evidencias.",
    "- CREDI-INTELLIGENCE-GRAPH.md: grafo estático de imports, APIs, tablas y contratos; no equivale a grafo de dependencias observado en producción.",
    "- CREDI-OPERATIONAL-EVENT-INGESTION.md: contrato de eventos firmado e integración prevista con la timeline existente.",
    "- CREDI-REPOSITORY-FILE-MANIFEST.json: manifiesto machine-readable de cada archivo y directorio.",
    "",
    "## 7. Lo que todavía no se debe declarar como terminado",
    "",
    "| Capacidad | Lo que ya está creado | Lo que falta para certificarla |",
    "|---|---|---|",
    "| Ingesta transversal | contrato versionado, endpoint HMAC firmado, idempotencia por event_id y extensión propuesta de operation_events | aplicar migración con respaldo en Preview, configurar secretos por entorno/productor y conectar productores por dominio con delivery/retry |",
    "| Grafo dinámico de operaciones | grafo estático de código y campos de correlación en timeline | correlación de eventos observados con servicios, tablas, journeys, release SHA y confianza de enlace |",
    "| Métricas live | API/admin RPC de resumen operativo y panel que refresca cada 30 segundos, más métricas en memoria y eventos comerciales | aplicar migración en entorno controlado, conectar productores por dominio, monitorización de disponibilidad y SLO/denominadores verificados |",
    "| Alertas y anomalías | severidad de eventos, errores y quality findings | reglas, umbrales, baseline, detección, deduplicación, routing, ack/escalation y runbooks |",
    "| Supervisión de agentes | agent identity, agent_action_audit, permisos y decisions | catálogo de runs, modelos/versiones, tool traces, evaluación, coste, límites, approvals y panel central |",
    "| Automatizaciones | reglas de negocio y endpoint /api/automation/run con auditoría | dry-run, validación de acciones, policy engine, aprobación por riesgo, idempotencia robusta, rollback y kill switch |",
    "| Evidencia por journey/release | contracts de 23 journeys y graph artifacts ligados a SHA en CI | cobertura real de todos los flujos, pruebas negativas, evidencia de Preview, historial durable y retención |",
    "| Operación global | Vercel + Next.js y Supabase descritos en la constitución | Preview/Production verificados, backups/restores, alertas infra, recuperación y observabilidad remota |",
    "| CREDI LIVE | rutas, UI y migraciones; línea de trabajo de LiveKit/Stream | resolver defectos/checks, emisión real, transporte, grabación, replay y E2E; mantener R2 apagado |",
    "| App móvil | responsive/i18n en el frontend web | cliente nativo o PWA instalada certificada en dispositivos reales, push y offline si el alcance lo exige |",
    "| Capacidad global | diseño modular y plan de escalabilidad | pruebas de carga por concurrencia, requests/s, eventos/s, LIVE viewers, p95/p99, coste y recuperación |",
    "",
    "### Brechas arquitectónicas adicionales",
    "",
    "- Matriz de propiedad/responsables por dominio, servicio, tabla, API y workflow.",
    "- Catálogo de contratos públicos, eventos versionados y compatibilidad hacia atrás.",
    "- Matriz de permisos por rol/organización/tenant y certificación RLS por tabla.",
    "- Mapa real de integraciones externas, entornos, credenciales configuradas y health checks (sin exponer secretos).",
    "- Catálogo de datos personales, retención, residencia, exportación y borrado por jurisdicción.",
    "- SLO/SLI, error budgets, alertas, runbooks, incident response y disaster recovery.",
    "- Certificación de recorridos completos: cuenta, social, publicación, descubrimiento, compra, venta, afiliación, B2B, chat, LIVE, pagos, soporte y disputas.",
    "- Pruebas de concurrencia/consistencia para carrito, inventario, comisiones, Wallet, settlement, webhooks y eventos.",
    "- Registro y revisión de features duplicadas, páginas paralelas, aliases, legacy migrations y proveedores no elegidos.",
    "",
    "## 8. Índice completo de directorios",
    "",
    "La lista siguiente se genera desde el árbol del repositorio. El manifiesto JSON incluye además todos los archivos, con su ruta completa y clasificación de superficie.",
    "",
    "```text",
    directoryTree,
    "```",
    "",
    "## 9. Criterio de interpretación",
    "",
    "Este inventario demuestra qué artefactos existen en el checkout analizado. No demuestra conexión de producción, datos reales, cobertura completa, disponibilidad de proveedores, autorización correcta, ausencia de errores ni escalabilidad. La única promoción válida a probado/Preview/producción debe usar evidencia reproducible para un SHA y un entorno concreto.",
    ""
  ];
  return lines.join("\n");
}

function saveOrCheck(file, expected) {
  if (CHECK_ONLY) {
    const actual = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (actual !== expected) {
      console.error("INVENTORY DRIFT: " + path.relative(ROOT, file));
      process.exitCode = 1;
      return;
    }
    console.log("INVENTORY OK: " + path.relative(ROOT, file));
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, expected, "utf8");
  console.log("GENERATED: " + path.relative(ROOT, file));
}

const scan = walk(ROOT);
const manifest = buildManifest(scan);
const report = buildReport(scan);
saveOrCheck(REPORT, report);
saveOrCheck(MANIFEST, manifest);

if (CHECK_ONLY && process.exitCode) {
  console.error("Complete ecosystem inventory is out of date. Run npm run inventory:generate.");
  process.exitCode = 1;
} else {
  console.log("Complete ecosystem inventory: " + (CHECK_ONLY ? "PASSED" : "GENERATED"));
}
