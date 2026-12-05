#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const SKIP = new Set([".git", "node_modules", ".next", ".vercel", ".turbo", "coverage", "dist", "build", "out", "playwright-report", "test-results"]);
const SOURCE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"];
const args = new Set(process.argv.slice(2));
const strict = args.has("--strict");

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.isDirectory() && SKIP.has(entry.name)) continue;
    const abs = path.join(dir, entry.name);
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    if (entry.isDirectory()) walk(abs, out);
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}
function read(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { return ""; }
}
function routeFromFile(file) {
  const dir = path.posix.dirname(file);
  const local = dir === "src/app" ? "" : dir.slice("src/app/".length);
  const visible = [];
  for (const part of (local ? local.split("/") : [])) {
    if (part.startsWith("_")) return null;
    if (part.startsWith("@")) continue;
    if (part.startsWith("(") && part.endsWith(")")) continue;
    visible.push(part);
  }
  return "/" + visible.join("/");
}
function domainFor(route) {
  const p = route.split("/").filter(Boolean);
  const first = p[0] === "api" ? (p[1] || "api") : (p[0] || "portal");
  const domains = {
    social: "CREDI_SOCIAL", publish: "CREDI_SOCIAL", historias: "CREDI_SOCIAL", videos: "CREDI_SOCIAL",
    marketplace: "MARKETPLACE", products: "MARKETPLACE", productos: "MARKETPLACE", cart: "MARKETPLACE",
    checkout: "FINANCIAL", billing: "FINANCIAL", payments: "FINANCIAL", wallet: "FINANCIAL", pagos: "FINANCIAL", escrow: "FINANCIAL",
    b2b: "CREDI_B2B", business: "CREDI_B2B", "business-os": "CREDI_B2B",
    live: "CREDI_LIVE", chat: "CREDI_CHAT", affiliate: "AFFILIATES",
    compliance: "TRUST", disputes: "TRUST", security: "TRUST", account: "IDENTITY",
    admin: "PLATFORM_GOVERNANCE", intelligence: "CREDI_INTELLIGENCE", ai: "CREDI_INTELLIGENCE",
    automation: "AUTOMATION", developer: "DEVELOPER_PLATFORM", inventory: "SUPPLY",
    marketing: "GROWTH", analytics: "ANALYTICS", search: "DISCOVERY"
  };
  return domains[first] || (first === "portal" ? "PORTAL_SHARED" : "UNCLASSIFIED");
}
function sensitivityFor(route) {
  if (/(payment|billing|wallet|escrow|checkout|payout|refund|settlement|stripe)/i.test(route)) return "FINANCIAL";
  if (/(kyc|kyb|compliance|identity|verification|document)/i.test(route)) return "IDENTITY_OR_REGULATED";
  if (/(admin|security|operations|developer\/.*keys|oauth)/i.test(route)) return "PRIVILEGED";
  if (/(chat|message|profile|account|social|upload|media)/i.test(route)) return "PERSONAL_OR_USER_CONTENT";
  return "REVIEW_REQUIRED";
}
function methodsFor(source) {
  const found = new Set();
  for (const method of HTTP_METHODS) {
    const re = new RegExp("export\\\\s+(?:(?:async)\\\\s+)?(?:function\\\\s+" + method + "\\\\b|(?:const|let|var)\\\\s+" + method + "\\\\s*=)", "g");
    if (re.test(source)) found.add(method);
  }
  return [...found];
}
function routeEntries(files) {
  const entries = [];
  for (const file of files) {
    if (!file.startsWith("src/app/")) continue;
    const base = path.posix.basename(file);
    const isPage = /^page\\.(ts|tsx|js|jsx)$/.test(base);
    const isHandler = /^route\\.(ts|tsx|js|jsx)$/.test(base);
    if (!isPage && !isHandler) continue;
    const route = routeFromFile(file);
    if (route === null) continue;
    const source = read(file);
    entries.push({
      route,
      kind: isPage ? "PAGE" : "HTTP_HANDLER",
      domain: domainFor(route),
      source: file,
      methods: isHandler ? methodsFor(source) : [],
      sensitivity: sensitivityFor(route),
      authzReview: "REQUIRED",
      runtimeVerification: "NOT_VERIFIED",
      evidence: []
    });
  }
  return entries.sort((a, b) => a.route.localeCompare(b.route) || a.kind.localeCompare(b.kind) || a.source.localeCompare(b.source));
}
function namesOnlyEnvKeys(files) {
  const keys = new Set();
  for (const file of files.filter(f => /(^|\\/)\\.env(?:\\.[^/]+)?$/.test(f) || f.endsWith(".env.example"))) {
    for (const line of read(file).split(/\\r?\\n/)) {
      const match = line.match(/^\\s*(?:export\\s+)?([A-Z][A-Z0-9_]*)\\s*=/);
      if (match) keys.add(match[1]);
    }
  }
  return [...keys].sort();
}

const files = walk(ROOT);
const entries = routeEntries(files);
const counts = {
  files: files.length,
  sourceFiles: files.filter(f => SOURCE_EXT.has(path.posix.extname(f))).length,
  pages: entries.filter(e => e.kind === "PAGE").length,
  routeHandlers: entries.filter(e => e.kind === "HTTP_HANDLER").length,
  serverActionCandidates: files.filter(f => SOURCE_EXT.has(path.posix.extname(f)) && /["']use server["']/.test(read(f))).length,
  sqlMigrations: files.filter(f => /^supabase\\/(migrations|legacy-migrations)\\/.*\\.sql$/.test(f)).length,
  sqlPoliciesOrTests: files.filter(f => /^supabase\\/(tests|policies)\\/.*\\.sql$/.test(f)).length,
  tests: files.filter(f => /\\.(test|spec)\\.[cm]?[jt]sx?$/.test(f)).length,
  workflows: files.filter(f => /^\\.github\\/workflows\\/.*\\.ya?ml$/.test(f)).length,
  scripts: files.filter(f => /^scripts\\/.*\\.(mjs|cjs|js|ts)$/.test(f)).length
};
const collisions = new Map();
for (const e of entries) {
  const key = e.kind + "|" + e.route;
  collisions.set(key, (collisions.get(key) || 0) + 1);
}
const duplicateRoutes = [...collisions.entries()].filter(([, n]) => n > 1).map(([key, count]) => ({ key, count }));
const missingMethods = entries.filter(e => e.kind === "HTTP_HANDLER" && e.methods.length === 0).map(e => e.source);
const unclassified = entries.filter(e => e.domain === "UNCLASSIFIED").map(e => e.source);
const integrationCandidates = [];
const pkg = JSON.parse(read("package.json") || "{}");
const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
const providers = [
  ["Stripe", /stripe/i], ["Supabase", /supabase/i], ["Vercel", /vercel/i],
  ["Cloudflare Stream", /cloudflare/i], ["LiveKit", /livekit/i],
  ["OpenAI", /^openai$/i], ["Google GenAI", /@google\\/genai/i]
];
for (const [provider, pattern] of providers) {
  const packages = Object.keys(deps).filter(name => pattern.test(name));
  if (packages.length) integrationCandidates.push({ provider, packages });
}
const findings = [];
if (duplicateRoutes.length) findings.push({ severity: "ERROR", code: "DUPLICATE_ROUTE", count: duplicateRoutes.length, detail: "Same route and kind are declared by multiple App Router files." });
if (missingMethods.length) findings.push({ severity: "REVIEW", code: "HANDLER_METHODS_UNDISCOVERED", count: missingMethods.length, detail: "Route Handler has no statically discoverable HTTP method export; inspect re-exports or dynamic patterns." });
if (unclassified.length) findings.push({ severity: "REVIEW", code: "UNCLASSIFIED_DOMAIN", count: unclassified.length, detail: "Route domain requires explicit classification." });
const sensitive = entries.filter(e => ["FINANCIAL", "IDENTITY_OR_REGULATED", "PRIVILEGED"].includes(e.sensitivity));
if (sensitive.length) findings.push({ severity: "REVIEW", code: "SENSITIVE_ROUTE_REVIEW", count: sensitive.length, detail: "Static path classification only; inspect authn, authz, ownership, tenant isolation, validation, audit and abuse controls." });
findings.push({ severity: "INFO", code: "STATIC_ANALYSIS_LIMIT", detail: "Discovery is not proof of runtime behavior, authorization, RLS correctness, provider availability or production readiness." });

const report = {
  schemaVersion: "1.0.0",
  generatedAt: new Date().toISOString(),
  repository: process.env.GITHUB_REPOSITORY || "local-checkout",
  commit: process.env.GITHUB_SHA || "local-unpinned",
  mode: "READ_ONLY_STATIC_DISCOVERY",
  counts,
  routes: entries,
  integrations: integrationCandidates,
  environmentVariableNamesOnly: namesOnlyEnvKeys(files),
  duplicateRoutes,
  routeHandlersWithoutDetectedMethods: missingMethods,
  unclassifiedRoutes: unclassified,
  findings,
  certification: {
    discovered: entries.length,
    tested: 0,
    previewVerified: 0,
    productionReady: 0,
    note: "No route is promoted by static discovery. Evidence must be linked by a separate test/deployment/security process."
  }
};
console.log(JSON.stringify(report, null, 2));
if (strict && duplicateRoutes.length) process.exitCode = 1;
