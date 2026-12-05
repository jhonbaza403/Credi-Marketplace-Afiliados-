#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import ts from "typescript";

const ROOT = process.cwd();
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs"]);
const SKIP = new Set(["node_modules", ".next", ".git", ".vercel", "coverage", "dist", "build", "out", "playwright-report", "test-results"]);
const args = new Set(process.argv.slice(2));
const strict = args.has("--strict");
const summaryOnly = args.has("--summary");
const outIndex = process.argv.indexOf("--out");
const outputPath = outIndex >= 0 ? process.argv[outIndex + 1] : null;

function walk(dir, output = []) {
  if (!fs.existsSync(dir)) return output;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a,b)=>a.name.localeCompare(b.name))) {
    if (entry.isDirectory() && SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, output);
    else if (entry.isFile() && EXTENSIONS.has(path.extname(entry.name))) output.push(full);
  }
  return output;
}
function rel(file) { return path.relative(ROOT, file).split(path.sep).join("/"); }
function addNode(id, kind, attributes = {}) {
  if (!nodes.has(id)) nodes.set(id, { id, kind, ...attributes });
}
function addEdge(from, to, kind, evidence) {
  const key = [from,to,kind,evidence || ""].join("|");
  if (!edgeKeys.has(key)) {
    edgeKeys.add(key);
    edges.push({ from, to, kind, evidence: evidence || "static-analysis" });
  }
}
function stringArgument(node) {
  return ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node) ? node.text : null;
}
function parseSqlEntities(file, source) {
  const patterns = [
    { type: "table", regex: /\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:(["\w]+)\s*\.\s*)?["\w]+/gi },
    { type: "policy", regex: /\bcreate\s+policy\s+["\w]+\s+on\s+(?:(["\w]+)\s*\.\s*)?["\w]+/gi },
    { type: "alter-table", regex: /\balter\s+table\s+(?:if\s+exists\s+)?(?:(["\w]+)\s*\.\s*)?["\w]+/gi }
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern.regex)) {
      const statement = match[0];
      const tail = statement.match(/(?:table|on)\s+(?:if\s+(?:not\s+)?exists\s+)?(?:(?:"?([\w]+)"?)\s*\.\s*)?"?([\w]+)"?$/i);
      if (!tail) continue;
      const schema = tail[1] || "public";
      const name = tail[2];
      const id = "data:" + schema + "." + name;
      addNode(id, pattern.type === "policy" ? "rls-policy-target" : "database-table", { schema, name });
      addEdge("file:" + file, id, pattern.type === "policy" ? "declares-policy-for" : "declares-or-alters", pattern.type);
    }
  }
}

const files = [...walk(path.join(ROOT,"src")), ...walk(path.join(ROOT,"tests")), ...walk(path.join(ROOT,"sdk"))]
  .map(rel).sort();
const sqlFiles = walk(path.join(ROOT,"supabase")).filter(file=>file.endsWith(".sql")).map(rel).sort();
const absoluteFiles = new Set(files.map(file=>path.resolve(ROOT,file)));
const tsconfigPath = path.join(ROOT,"tsconfig.json");
let compilerOptions = { allowJs:true, jsx:ts.JsxEmit.Preserve, moduleResolution:ts.ModuleResolutionKind.Bundler };
if (fs.existsSync(tsconfigPath)) {
  const config = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
  if (!config.error) compilerOptions = { ...compilerOptions, ...ts.parseJsonConfigFileContent(config.config, ts.sys, ROOT).options };
}
const nodes = new Map();
const edges = [];
const edgeKeys = new Set();
const diagnostics = [];
const sourceByFile = new Map();
const journeyManifestPath = path.join(ROOT,"config","credi-journey-contracts.json");
const journeys = fs.existsSync(journeyManifestPath) ? JSON.parse(fs.readFileSync(journeyManifestPath,"utf8")).journeys || [] : [];
const declaredMissing = [];

for (const file of files) {
  const absolute = path.resolve(ROOT,file);
  const sourceText = fs.readFileSync(absolute,"utf8");
  const source = ts.createSourceFile(file,sourceText,ts.ScriptTarget.Latest,true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  sourceByFile.set(file,source);
  const isRoute = file.startsWith("src/app/") && /\/(?:page|route)\.[cm]?[jt]sx?$/.test(file);
  const kind = isRoute ? (path.basename(file).startsWith("page.") ? "app-page" : "route-handler") : file.startsWith("tests/") ? "test-file" : "source-file";
  addNode("file:"+file,"source-file",{path:file,role:kind});
  for (const diagnostic of source.parseDiagnostics) {
    diagnostics.push({file,message:ts.flattenDiagnosticMessageText(diagnostic.messageText," ")});
  }
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const spec = node.moduleSpecifier && stringArgument(node.moduleSpecifier);
      if (spec) {
        const resolved = ts.resolveModuleName(spec,absolute,compilerOptions,ts.sys).resolvedModule?.resolvedFileName;
        if (resolved) {
          const target = rel(resolved);
          if (absoluteFiles.has(path.resolve(resolved))) addEdge("file:"+file,"file:"+target,ts.isImportDeclaration(node)?"imports":"reexports",spec);
        }
      }
    }
    if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments.length) {
        const spec = stringArgument(node.arguments[0]);
        if (spec) {
          const resolved = ts.resolveModuleName(spec,absolute,compilerOptions,ts.sys).resolvedModule?.resolvedFileName;
          if (resolved && absoluteFiles.has(path.resolve(resolved))) addEdge("file:"+file,"file:"+rel(resolved),"dynamic-import",spec);
        }
      }
      if (ts.isPropertyAccessExpression(node.expression)) {
        const method = node.expression.name.text;
        if ((method === "from" || method === "rpc") && node.arguments.length) {
          const name = stringArgument(node.arguments[0]);
          if (name) {
            const id = "data:" + (method === "rpc" ? "rpc." : "table.") + name;
            addNode(id,method === "rpc" ? "database-rpc" : "database-table-reference",{name});
            addEdge("file:"+file,id,method === "rpc" ? "calls-rpc" : "queries-table", "TypeScript AST");
          }
        }
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
  if (isRoute) {
    const httpMethods = new Set(["GET","POST","PUT","PATCH","DELETE","OPTIONS","HEAD"]);
    for (const statement of source.statements) {
      const exported = statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword);
      if (!exported) continue;
      if (ts.isFunctionDeclaration(statement) && statement.name && httpMethods.has(statement.name.text)) {
        const id = "api:"+file+"#"+statement.name.text;
        addNode(id,"http-operation",{method:statement.name.text,path:file});
        addEdge("file:"+file,id,"exports-http-method","TypeScript AST");
      }
      if (ts.isVariableStatement(statement)) {
        for (const declaration of statement.declarationList.declarations) {
          if (ts.isIdentifier(declaration.name) && httpMethods.has(declaration.name.text)) {
            const id = "api:"+file+"#"+declaration.name.text;
            addNode(id,"http-operation",{method:declaration.name.text,path:file});
            addEdge("file:"+file,id,"exports-http-method","TypeScript AST");
          }
        }
      }
    }
  }
}

for (const file of sqlFiles) {
  const sourceText = fs.readFileSync(path.join(ROOT,file),"utf8");
  addNode("file:"+file,"sql-migration-or-test",{path:file});
  parseSqlEntities(file,sourceText);
}

for (const journey of journeys) {
  const journeyId = "journey:"+journey.id;
  addNode(journeyId,"user-journey",{name:journey.name,domain:journey.domain});
  for (const [field,edgeKind] of [["ui","journey-ui"],["api","journey-api"],["tests","journey-test"]]) {
    for (const declared of journey[field] || []) {
      const normalized = declared.replaceAll("\\","/");
      if (!fs.existsSync(path.join(ROOT,normalized))) declaredMissing.push({journey:journey.id,path:normalized});
      addNode("file:"+normalized,"declared-file",{path:normalized,declaredBy:journey.id});
      addEdge(journeyId,"file:"+normalized,edgeKind,"journey-contract-manifest");
    }
  }
  for (const signal of journey.securitySignals || []) {
    const foundIn = (journey.api || []).filter(file => {
      const content = fs.existsSync(path.join(ROOT,file)) ? fs.readFileSync(path.join(ROOT,file),"utf8").toLowerCase() : "";
      return content.includes(signal.toLowerCase());
    });
    const signalId = "security-signal:"+journey.id+":"+signal;
    addNode(signalId,"security-review-signal",{journey:journey.id,signal,detectedIn:foundIn});
    addEdge(journeyId,signalId,"requires-security-review","string-match-only");
  }
}

const kinds = {};
for (const node of nodes.values()) kinds[node.kind]=(kinds[node.kind]||0)+1;
const report = {
  schemaVersion:"1.0.0",
  repository:process.env.GITHUB_REPOSITORY || "local-checkout",
  commit:process.env.CREDI_SOURCE_SHA || process.env.GITHUB_SHA || "local-unpinned",
  mode:"READ_ONLY_STATIC_AST_AND_SQL_DISCOVERY",
  totals:{sourceFiles:files.length,sqlFiles:sqlFiles.length,nodes:nodes.size,edges:edges.length,parseDiagnostics:diagnostics.length,journeys:journeys.length,declaredJourneyFilesMissing:declaredMissing.length},
  nodeKinds:kinds,
  limitations:[
    "Import edges are statically resolved using the repository TypeScript configuration; runtime/dynamic dependency injection may not be visible.",
    "Supabase table/RPC calls and SQL declarations are discovery hints, not proof of deployed schema, RLS enforcement or runtime access.",
    "Journey links are manifest declarations; test-file presence is not test execution or a passing result.",
    "No production, Preview, payment, storage, streaming or database state is changed by this audit."
  ],
  nodes:[...nodes.values()].sort((a,b)=>a.id.localeCompare(b.id)),
  edges:edges.sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to)||a.kind.localeCompare(b.kind)),
  declaredJourneyFilesMissing:declaredMissing,
  parseDiagnostics:diagnostics
};
if (outputPath) {
  fs.mkdirSync(path.dirname(path.resolve(ROOT, outputPath)), { recursive: true });
  fs.writeFileSync(path.resolve(ROOT, outputPath), JSON.stringify(report, null, 2), "utf8");
}
if (summaryOnly) {
  console.log("CREDI INTELLIGENCE GRAPH: "+JSON.stringify(report.totals));
  console.log("NODE KINDS: "+JSON.stringify(kinds));
  if (outputPath) console.log("GRAPH EVIDENCE: "+outputPath);
} else {
  console.log(JSON.stringify(report,null,2));
}
if (strict && (declaredMissing.length || diagnostics.length)) process.exitCode=1;
