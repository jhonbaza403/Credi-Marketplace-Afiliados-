#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const ROUTE_REGISTRY = path.join(ROOT, "ROUTE_REGISTRY.md");
const INVENTORY_REPORT = path.join(ROOT, "docs", "REPOSITORY-INVENTORY-2026-12-05.md");
const CHECK_ONLY = process.argv.includes("--check");
const IGNORED = new Set([
  ".git", "node_modules", ".next", ".vercel", ".turbo", "coverage",
  "playwright-report", "test-results", "dist", "build", "out"
]);
const PAGE_FILES = new Set(["page.ts", "page.tsx", "page.js", "page.jsx"]);
const HANDLER_FILES = new Set(["route.ts", "route.tsx", "route.js", "route.jsx"]);
const CONVENTION_FILES = new Set([
  "layout.ts", "layout.tsx", "layout.js", "layout.jsx",
  "template.ts", "template.tsx", "template.js", "template.jsx",
  "default.ts", "default.tsx", "default.js", "default.jsx",
  "loading.ts", "loading.tsx", "loading.js", "loading.jsx",
  "error.ts", "error.tsx", "error.js", "error.jsx",
  "not-found.ts", "not-found.tsx", "not-found.js", "not-found.jsx",
  "global-error.ts", "global-error.tsx", "global-error.js", "global-error.jsx",
  "forbidden.ts", "forbidden.tsx", "forbidden.js", "forbidden.jsx",
  "unauthorized.ts", "unauthorized.tsx", "unauthorized.js", "unauthorized.jsx"
]);

function walk(directory, result = { files: [], directories: [] }) {
  if (!fs.existsSync(directory)) return result;
  const entries = fs.readdirSync(directory, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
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

function routeFromFile(relativeFile) {
  const directory = path.posix.dirname(relativeFile);
  const localDirectory = directory === "src/app"
    ? ""
    : directory.slice("src/app/".length);
  const parts = localDirectory ? localDirectory.split("/") : [];
  const visible = [];
  const groups = [];
  const slots = [];

  for (const part of parts) {
    if (part.startsWith("_")) return null;
    if (part.startsWith("@")) {
      slots.push(part.slice(1));
      continue;
    }
    if (/^\(\.{1,3}\)/.test(part)) {
      visible.push(part.replace(/^\(\.{1,3}\)/, ""));
      continue;
    }
    if (part.startsWith("(") && part.endsWith(")")) {
      groups.push(part);
      continue;
    }
    visible.push(part);
  }

  return {
    route: visible.length ? "/" + visible.join("/") : "/",
    groups,
    slots
  };
}

function domainFor(route) {
  const parts = route.split("/").filter(Boolean);
  const first = parts[0] === "api" ? (parts[1] || "api") : (parts[0] || "home");
  const map = {
    social: "CREDI SOCIAL",
    publish: "CREDI SOCIAL / PUBLISHING",
    historias: "CREDI SOCIAL",
    videos: "CREDI SOCIAL / MEDIA",
    marketplace: "CREDI MARKET / COMMERCE",
    products: "CREDI MARKET / COMMERCE",
    cart: "CREDI MARKET / COMMERCE",
    checkout: "CREDI PAY / COMMERCE",
    orders: "ORDERS / COMMERCE",
    sellers: "SELLER COMMERCE",
    seller: "SELLER COMMERCE",
    services: "SERVICES",
    jobs: "SERVICES / JOBS",
    b2b: "CREDI BUSINESS / B2B",
    business: "CREDI BUSINESS / B2B",
    "business-os": "CREDI BUSINESS / B2B",
    chat: "CREDI CHAT",
    live: "CREDI LIVE",
    affiliate: "CREDI AFFILIATE",
    "affiliate-ai": "CREDI AFFILIATE",
    payments: "CREDI PAY / FINANCIAL",
    billing: "CREDI PAY / BILLING",
    wallet: "CREDI PAY / WALLET",
    escrow: "CREDI ESCROW",
    pagos: "CREDI PAY / FINANCIAL",
    compliance: "TRUST / KYC / KYB",
    disputes: "TRUST / DISPUTES",
    disputas: "TRUST / DISPUTES",
    security: "SECURITY / IDENTITY",
    account: "IDENTITY / ACCOUNT",
    admin: "PLATFORM ADMIN",
    intelligence: "CREDI INTELLIGENCE",
    ai: "CREDI INTELLIGENCE",
    automation: "CREDI AUTOMATION",
    developer: "DEVELOPER PLATFORM",
    inventory: "INVENTORY / SUPPLY",
    locker: "CREDI LOCKER / LOGISTICS",
    "credi-flex": "CREDI FLEX / LOGISTICS",
    marketing: "MARKETING / GROWTH",
    analytics: "ANALYTICS",
    search: "DISCOVERY / SEARCH"
  };
  return map[first] || (first === "home" ? "PORTAL / SHARED" : "OTHER / REVIEW");
}

function cell(value) {
  return String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
}

function makeRouteRegistry(files) {
  const rows = [];
  for (const relativeFile of files) {
    if (!relativeFile.startsWith("src/app/")) continue;
    const base = path.posix.basename(relativeFile);
    let type = null;
    if (PAGE_FILES.has(base)) type = "PAGE";
    else if (HANDLER_FILES.has(base)) type = "API / ROUTE HANDLER";
    if (!type) continue;

    const routeInfo = routeFromFile(relativeFile);
    if (!routeInfo) continue;
    const notes = [];
    if (routeInfo.groups.length) notes.push("Route groups: " + routeInfo.groups.join(", "));
    if (routeInfo.slots.length) notes.push("Parallel slots: " + routeInfo.slots.join(", "));
    notes.push("File presence only; runtime behavior and authorization are not certified.");

    rows.push({
      route: routeInfo.route,
      type,
      domain: domainFor(routeInfo.route),
      file: relativeFile,
      auth: "REVIEW REQUIRED",
      roles: "REVIEW REQUIRED",
      sensitivity: "REVIEW REQUIRED",
      status: "DISCOVERED",
      evidence: "NOT LINKED",
      notes: notes.join(" ")
    });
  }

  rows.sort((a, b) =>
    a.route.localeCompare(b.route) ||
    a.type.localeCompare(b.type) ||
    a.file.localeCompare(b.file)
  );

  const duplicates = new Map();
  for (const row of rows) {
    const key = row.type + "|" + row.route;
    duplicates.set(key, (duplicates.get(key) || 0) + 1);
  }
  const duplicateCount = [...duplicates.values()].filter(count => count > 1).length;
  const pages = rows.filter(row => row.type === "PAGE").length;
  const handlers = rows.length - pages;

  const lines = [
    "# CREDI — Registro canónico de rutas",
    "",
    "Fuente: archivos reales de src/app/ en el checkout actual.",
    "Generación: npm run inventory:generate.",
    "Verificación sin escritura: npm run inventory:check.",
    "",
    "Este registro descubre páginas y Route Handlers de Next.js App Router. DISCOVERED solo significa que el archivo existe. No significa que la pantalla, API, permisos, integración externa o flujo completo funcionen.",
    "",
    "## Resumen detectado",
    "",
    "- Páginas: **" + pages + "**.",
    "- Route Handlers: **" + handlers + "**.",
    "- Entradas registradas: **" + rows.length + "**.",
    "- Posibles colisiones por ruta y tipo: **" + duplicateCount + "** (requieren revisión; no se resuelven automáticamente).",
    "",
    "## Estados permitidos",
    "",
    "- DISCOVERED: archivo presente; comportamiento aún sin verificar.",
    "- IMPLEMENTED: implementación revisada; pruebas automatizadas pendientes.",
    "- TESTED: pruebas relevantes aprobadas para un SHA registrado.",
    "- PREVIEW-VERIFIED: SHA exacto desplegado en Preview y E2E crítico aprobado.",
    "- PRODUCTION-READY: seguridad, operación, recuperación y liberación aprobadas.",
    "- DEPRECATED: reemplazo y plan de retirada documentados.",
    "- BLOCKED: defecto o dependencia impide avanzar.",
    "",
    "## Inventario detallado",
    "",
    "| Ruta | Tipo | Dominio inferido por ruta | Archivo fuente | Auth / autorización | Roles | Sensibilidad | Estado | Evidencia | Notas |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...rows.map(row =>
      "| " + [
        row.route, row.type, row.domain, row.file,
        row.auth, row.roles, row.sensitivity, row.status,
        row.evidence, row.notes
      ].map(cell).join(" | ") + " |"
    ),
    "",
    "## Reglas de certificación",
    "",
    "1. Revisar cada ruta con autenticación y autorización separadas; comprobar propietario, rol, tenant y acceso anónimo.",
    "2. Identificar validación de entrada, límites de tamaño, rate limiting, CSRF/origin y errores acotados.",
    "3. En webhooks, comprobar firma, ventana temporal, idempotencia, replay, deduplicación y validación de importe/referencia.",
    "4. Clasificar PII, KYC/KYB, pagos, billetera, documentos y otros datos sensibles.",
    "5. Enlazar pruebas unitarias, integración, API y E2E a cada ruta y al SHA probado.",
    "6. Confirmar aliases y redirects contra el destino canónico; no duplicar lógica de negocio.",
    "7. No promover ninguna ruta a PRODUCTION-READY por presencia de archivo, build verde o documentación únicamente.",
    "",
    "## Limitaciones",
    "",
    "- El dominio se infiere del pathname solo como ayuda de clasificación; debe revisarse por un responsable del dominio.",
    "- Auth, roles, sensibilidad, pruebas y estado funcional permanecen como REVIEW REQUIRED / NOT LINKED hasta contrastarlos con la implementación, RLS y evidencia de ejecución.",
    "- Los endpoints dinámicos, Server Actions, enlaces externos, rewrites, redirects y rutas generadas por proveedores necesitan revisión complementaria.",
    "- El inventario de métodos HTTP y contratos de llamadas permanece cubierto por scripts/audit-routes.mjs; este registro no sustituye esa auditoría.",
    ""
  ];

  return lines.join("\n");
}

function makeRepositoryReport(scan) {
  const files = scan.files;
  const directories = scan.directories;
  const count = prefix => files.filter(file => file.startsWith(prefix)).length;
  const routeRows = [];
  for (const relativeFile of files) {
    if (!relativeFile.startsWith("src/app/")) continue;
    const base = path.posix.basename(relativeFile);
    if (!PAGE_FILES.has(base) && !HANDLER_FILES.has(base)) continue;
    const info = routeFromFile(relativeFile);
    if (info) routeRows.push({ route: info.route, type: PAGE_FILES.has(base) ? "PAGE" : "HANDLER" });
  }

  const pages = routeRows.filter(row => row.type === "PAGE").length;
  const handlers = routeRows.length - pages;
  const testLike = list => list.filter(file => /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file));
  const featureDomains = directories
    .filter(dir => dir.startsWith("src/features/") && dir.split("/").length === 3)
    .map(dir => dir.split("/").at(-1))
    .sort();

  const rootBuckets = {};
  for (const file of files) {
    const bucket = file.includes("/") ? file.split("/")[0] : "(root)";
    rootBuckets[bucket] = (rootBuckets[bucket] || 0) + 1;
  }
  const bucketTable = Object.entries(rootBuckets)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([bucket, total]) => "| " + bucket + " | " + total + " |");

  const sqlTests = files.filter(file => file.startsWith("supabase/tests/") && file.endsWith(".sql")).length;
  const e2e = testLike(files.filter(file => file.startsWith("tests/e2e/"))).length;
  const unit = testLike(files.filter(file => file.startsWith("tests/unit/"))).length;
  const integration = testLike(files.filter(file => file.startsWith("tests/integracion/") || file.startsWith("tests/integration/"))).length;
  const conventions = files.filter(file => file.startsWith("src/app/") && CONVENTION_FILES.has(path.posix.basename(file))).length;

  const migrationPrefixCounts = new Map();
  for (const file of files.filter(file => file.startsWith("supabase/migrations/") && file.endsWith(".sql"))) {
    const name = path.posix.basename(file);
    const prefix = name.match(/^(\d{14}|\d{3,})_/);
    if (prefix) migrationPrefixCounts.set(prefix[1], (migrationPrefixCounts.get(prefix[1]) || 0) + 1);
  }
  const duplicateMigrationPrefixes = [...migrationPrefixCounts.entries()].filter(([, total]) => total > 1);

  const lines = [
    "# CREDI — Inventario integral del repositorio",
    "",
    "Repositorio auditado: jhonbaza403/Credi-Marketplace-Afiliados-.",
    "Rama base del snapshot: main.",
    "Commit base revisado: 30169d619695d35323f8d3489c495224405b4572.",
    "Objetivo: una fuente de inventario para todas las áreas del repositorio; no implica que cada módulo esté terminado.",
    "",
    "## 1. Estructura física detectada",
    "",
    "- Archivos: **" + files.length + "**.",
    "- Directorios: **" + directories.length + "**.",
    "- Entradas (archivos + directorios): **" + (files.length + directories.length) + "**.",
    "- Archivos de src/: **" + count("src/") + "**.",
    "- Archivos de docs/: **" + count("docs/") + "**.",
    "- Archivos de scripts/: **" + count("scripts/") + "**.",
    "- Archivos de supabase/: **" + count("supabase/") + "**.",
    "- Archivos de tests/: **" + count("tests/") + "**.",
    "- Archivos de public/: **" + count("public/") + "**.",
    "",
    "| Área raíz | Archivos |",
    "|---|---:|",
    ...bucketTable,
    "",
    "## 2. Aplicación y rutas",
    "",
    "- Páginas App Router detectadas: **" + pages + "**.",
    "- Route Handlers detectados: **" + handlers + "**.",
    "- Archivos de convenciones de App Router (layout, loading, error, not-found, etc.): **" + conventions + "**.",
    "- Registro detallado: ../ROUTE_REGISTRY.md.",
    "",
    "Las páginas y handlers se clasifican como DISCOVERED; la presencia no prueba autenticación, permisos, respuesta HTTP, persistencia, experiencia completa ni disponibilidad de un proveedor externo.",
    "",
    "## 3. Features y dominios",
    "",
    "Directorios inmediatos detectados bajo src/features/: " + (featureDomains.map(name => name).join(", ") || "ninguno") + ".",
    "",
    "Este listado no agota los dominios. La aplicación también organiza capacidades mediante src/app/, src/components/, src/context/, src/lib/, src/services/, src/config/, src/schemas/, src/types/, supabase/ y sdk/.",
    "",
    "Dominios funcionales que deben permanecer en el inventario integral:",
    "",
    "- CREDI SOCIAL y publicación multimedia.",
    "- Marketplace, catálogo, productos, servicios, vendedores, carrito, órdenes e inventario.",
    "- Afiliados, atribución, comisiones y liquidación.",
    "- CREDI BUSINESS / B2B: empresas, RFQ, ofertas, negociación y órdenes.",
    "- CREDI CHAT: conversaciones, grupos, mensajes, medios, presencia y llamadas.",
    "- CREDI LIVE: salas, anfitriones, invitados, transporte, moderación, productos, grabación y reproducción.",
    "- CREDI PAY, Stripe, pagos, billetera, CREDI-ESCROW, impuestos, settlement y disputas.",
    "- Identity, Credi ID, KYC/KYB, reputación, privacidad y seguridad.",
    "- CREDI INTELLIGENCE, CREDIT AI, SUPPLY AI, CATALOG AI, FLEX AI, LOCKER y AUTOMATION.",
    "- Notificaciones, marketing, analytics, Developer Platform, API, OAuth y webhooks.",
    "- Aplicación móvil/responsive, internacionalización y accesibilidad.",
    "",
    "La lista anterior es un mapa de dominios a verificar, no una declaración de que todos los recorridos estén certificados.",
    "",
    "## 4. Datos y Supabase",
    "",
    "- Migraciones activas en supabase/migrations/: **" + count("supabase/migrations/") + "** archivos.",
    "- Migraciones históricas en supabase/legacy-migrations/: **" + count("supabase/legacy-migrations/") + "** archivos.",
    "- Pruebas SQL en supabase/tests/: **" + sqlTests + "** archivos.",
    "- Prefijos de migración duplicados detectados por nombre: **" + duplicateMigrationPrefixes.length + "**.",
    "",
    "Los prefijos repetidos, si existen, deben compararse con historial remoto antes de cualquier cambio. No renombrar ni borrar migraciones aplicadas, no reparar historial con SQL inventado y no ejecutar migraciones productivas como parte del inventario.",
    "",
    "## 5. Pruebas",
    "",
    "- E2E: **" + e2e + "** archivos de prueba.",
    "- Unitarias: **" + unit + "** archivos de prueba.",
    "- Integración TypeScript/JavaScript: **" + integration + "** archivos de prueba.",
    "- SQL Supabase: **" + sqlTests + "** archivos.",
    "",
    "El número de archivos no equivale al número de casos ni demuestra cobertura de cada flujo. Debe enlazarse la evidencia por módulo y por recorrido crítico.",
    "",
    "## 6. Automatización y documentación",
    "",
    "- Workflows GitHub Actions: **" + count(".github/workflows/") + "**.",
    "- Scripts bajo scripts/: **" + count("scripts/") + "**.",
    "- Auditorías existentes: estructura, inventarios, preparación de ecosistema, rutas/API, menú, entorno, configuración de plataforma, seguridad y migraciones Supabase.",
    "- Documentación bajo docs/: **" + count("docs/") + "** archivos.",
    "",
    "Los documentos de arquitectura, auditorías, hardening, CREDI 100M, LIVE, Social, migraciones y compliance son referencias complementarias. Las afirmaciones de estado deben contrastarse con el código y los checks actuales; los snapshots históricos no deben confundirse con el estado del día.",
    "",
    "## 7. Hallazgos de gobierno externo (snapshot de GitHub, 2026-12-05)",
    "",
    "- Ramas detectadas: **63**; ramas protegidas: **0**.",
    "- main figura sin protección de rama en la consulta realizada.",
    "- PR abiertos en el snapshot: **#124, #123, #122, #114 y #52**.",
    "- PR #124 (CREDI LIVE) permanece sin fusionar y requiere resolver checks/hallazgos de revisión, incluido un hallazgo CodeQL observado en src/app/api/live/studio/route.ts.",
    "- PR #114 trata la misma línea LIVE anterior; revisar solapamiento antes de cerrar o fusionar.",
    "- Las ramas históricas feat/route-completeness-audit, feat/route-completeness-patch-final, feat/social-premium-foundation y fix/e2e-social-navigation divergen de main. Sus commits y parches requieren cherry-pick selectivo y nuevas pruebas; no fusionar ramas completas sin reconciliación.",
    "",
    "Este bloque es una fotografía externa de GitHub tomada durante la auditoría; debe actualizarse con una nueva consulta antes de tomar decisiones de merge.",
    "",
    "## 8. Brechas prioritarias de inventario y verificación",
    "",
    "1. Completar ROUTE_REGISTRY.md con cada página y handler real; revisar autenticación, autorización, roles, sensibilidad, rate limit, idempotencia y evidencia E2E ruta por ruta.",
    "2. Enlazar cada módulo y recorrido de usuario con pruebas unitarias, integración, API y E2E; no usar el recuento de archivos como indicador de finalización.",
    "3. Revalidar diferencias de migraciones Production/Preview, revisar privilegios SECURITY DEFINER y políticas RLS; backups y restauración probada son prerrequisito.",
    "4. Cerrar los defectos LIVE y sus verificaciones antes de fusionar PR #124; preservar R2 desactivado.",
    "5. Proteger main y configurar required checks/approvals mediante una operación de administración autorizada.",
    "6. Mantener el contrato de runtime y dependencias sincronizado con package.json; documentar snapshots antiguos como históricos.",
    "7. Reconciliar inventario de ramas y PRs, asignando propietario, propósito, base válida y decisión explícita de conservar, cherry-pick, cerrar o archivar.",
    "",
    "## 9. Seguridad de los cambios",
    "",
    "- Este inventario es de solo lectura sobre el estado de aplicación y datos.",
    "- No se aplican migraciones, no se escriben datos Supabase, no se crean pagos, no se rotan secretos y no se cambia Vercel.",
    "- Cloudflare R2 permanece desactivado; no se utiliza Cloudflare Workers como plataforma primaria.",
    "- No se afirma capacidad de 20 millones simultáneos ni de 100 millones hasta tener pruebas de carga reproducibles, perfil de trabajo y métricas p95/p99.",
    "",
    "## 10. Cambios propuestos tras el snapshot inicial",
    "",
    "La auditoría mantiene tres pull requests de trabajo, todos en borrador y sin integrar en `main`:",
    "",
    "| PR | Alcance | Estado y límites |",
    "|---|---|---|",
    "| [#125 — inventario verificable](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/pull/125) | Generador, `ROUTE_REGISTRY.md`, documentación integral, matriz de madurez y gate de drift en CI | Draft; inventario/contratos/estáticos aprobados en las ejecuciones observadas; CI completo sigue pendiente. Preview de Vercel bloqueado por límite del proveedor |",
    "| [#126 — interacción social](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/pull/126) | Me gusta con sesión/RLS/rate limit, estadísticas y compartir enlaces externos desde las tarjetas del muro | Draft; no fusionada; validar el SHA actual, E2E y Preview antes de integrar |",
    "| [#127 — inteligencia operativa e inventario completo](https://github.com/jhonbaza403/Credi-Marketplace-Afiliados-/pull/127) | Ingesta firmada de eventos que reutiliza `operation_events`; manifiesto completo de archivos/superficies y registro de brechas de CREDI | Draft y apilada sobre #125; migración sin aplicar. CI/seguridad deben pasar para el SHA final. Vercel Preview bloqueado por límite del proveedor |",
    "",
    "### Dependencia obligatoria antes de integrar",
    "",
    "PR #126 agrega `POST /api/social/likes` y un flujo de página/compartir que no existen en el inventario base de `main`. Por ello, antes de que ambas PR puedan quedar integradas juntas, se debe:",
    "",
    "1. Integrar primero el generador/registro de PR #125 solamente cuando todos sus gates requeridos pasen.",
    "2. Actualizar la rama de PR #126 sobre el nuevo `main`, regenerar `ROUTE_REGISTRY.md` y el informe para incluir la nueva ruta, y repetir CI, seguridad y E2E.",
    "3. No fusionar PR #126 con una comprobación `inventory:check` desactualizada.",
    "4. Si Vercel sigue con el límite de builds, mantener Preview sin certificar y no sustituirlo por una aprobación manual.",
    "",
    "La guía [CREDI-COMPLETE-ECOSYSTEM-INVENTORY.md](CREDI-COMPLETE-ECOSYSTEM-INVENTORY.md) y el [manifiesto completo](CREDI-REPOSITORY-FILE-MANIFEST.json) enumeran las superficies físicas del repositorio. Este estado registra propuestas, no funciones ya disponibles en producción.",
    ""
  ];
  return lines.join("\n");
}

const scan = walk(ROOT);
const registry = makeRouteRegistry(scan.files);
const report = makeRepositoryReport(scan);
const failures = [];

function saveOrCheck(file, content) {
  if (CHECK_ONLY) {
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (current !== content) {
      failures.push(path.relative(ROOT, file));
      console.error("INVENTORY DRIFT: " + path.relative(ROOT, file));
      const expectedLines = content.split("\n");
      const currentLines = (current ?? "").split("\n");
      let firstDifference = 0;
      while (
        firstDifference < expectedLines.length &&
        firstDifference < currentLines.length &&
        expectedLines[firstDifference] === currentLines[firstDifference]
      ) firstDifference++;
      console.error("First differing line: " + (firstDifference + 1));
      for (let offset = Math.max(0, firstDifference - 2); offset < Math.min(expectedLines.length, firstDifference + 3); offset++) {
        console.error("  generated[" + (offset + 1) + "]: " + expectedLines[offset]);
      }
      for (let offset = Math.max(0, firstDifference - 2); offset < Math.min(currentLines.length, firstDifference + 3); offset++) {
        console.error("  committed[" + (offset + 1) + "]: " + currentLines[offset]);
      }
      console.error("Generated lines: " + expectedLines.length + "; committed lines: " + currentLines.length);
    } else {
      console.log("INVENTORY OK: " + path.relative(ROOT, file));
    }
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, "utf8");
  console.log("GENERATED: " + path.relative(ROOT, file));
}

saveOrCheck(ROUTE_REGISTRY, registry);
saveOrCheck(INVENTORY_REPORT, report);

if (CHECK_ONLY && failures.length) {
  console.error("Inventory files are out of date. Run npm run inventory:generate.");
  process.exitCode = 1;
} else {
  console.log("Repository inventory: " + (CHECK_ONLY ? "PASSED" : "GENERATED"));
}
