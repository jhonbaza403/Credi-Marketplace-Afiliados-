import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();

const requiredFiles = [
  ".gitignore",
  ".nvmrc",
  ".node-version",
  ".vercelignore",
  ".env.example",
  "package.json",
  "package-lock.json",
  "next-env.d.ts",
  "next.config.ts",
  "eslint.config.mjs",
  "postcss.config.mjs",
  "playwright.config.ts",
  "vitest.config.ts",
  "tsconfig.json",
  "README.md",
  "SECURITY.md",
];

const requiredDirectories = [
  "src/app",
  "src/components",
  "src/config",
  "src/context",
  "src/features",
  "src/hooks",
  "src/i18n",
  "src/lib",
  "src/schemas",
  "src/services",
  "src/types",
  "supabase/migrations",
  "supabase/tests",
  "tests/unit",
  "tests/e2e",
];

const errors = [];

function checkFile(relativePath) {
  const target = path.resolve(root, relativePath);
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    errors.push(`Archivo faltante o inválido: ${relativePath}`);
    return false;
  }
  console.log(`✅ ${relativePath}`);
  return true;
}

function checkDirectory(relativePath) {
  const target = path.resolve(root, relativePath);
  if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
    errors.push(`Directorio faltante o inválido: ${relativePath}`);
    return false;
  }
  console.log(`✅ ${relativePath}/`);
  return true;
}

for (const file of requiredFiles) checkFile(file);
for (const directory of requiredDirectories) checkDirectory(directory);

const nodeMajor = Number.parseInt(process.versions.node.split(".")[0] ?? "0", 10);
if (nodeMajor !== 26) {
  errors.push(`Node.js debe ser 26.x; versión detectada: ${process.versions.node}`);
} else {
  console.log(`✅ Node.js ${process.versions.node}`);
}

for (const runtimeFile of [".nvmrc", ".node-version"]) {
  const value = fs.readFileSync(path.resolve(root, runtimeFile), "utf8").trim().replace(/^v/, "");
  if (value !== "26.14.0") {
    errors.push(`${runtimeFile} debe declarar Node.js 26.14.0; valor detectado: ${value || "vacío"}`);
  } else {
    console.log(`✅ ${runtimeFile} = 26.14.0`);
  }
}

const packageJson = JSON.parse(
  fs.readFileSync(path.resolve(root, "package.json"), "utf8"),
);

if (packageJson.packageManager !== "npm@11.19.1") {
  errors.push(
    `packageManager esperado: npm@11.19.1; detectado: ${packageJson.packageManager ?? "ausente"}`,
  );
}

if (packageJson.engines?.node !== ">=26.0.0 <27.0.0") {
  errors.push("package.json debe declarar engines.node >=26.0.0 <27.0.0");
}

if (packageJson.engines?.npm !== ">=11.0.0 <12.0.0") {
  errors.push("package.json debe declarar engines.npm >=11.0.0 <12.0.0");
}

if (packageJson.dependencies?.next !== "16.5.0") {
  errors.push(
    `Next.js esperado: 16.5.0; detectado: ${packageJson.dependencies?.next ?? "ausente"}`,
  );
}

if (packageJson.dependencies?.react !== "19.2.8") {
  errors.push(
    `React esperado: 19.2.8; detectado: ${packageJson.dependencies?.react ?? "ausente"}`,
  );
}

if (packageJson.dependencies?.["react-dom"] !== "19.2.8") {
  errors.push(
    `React DOM esperado: 19.2.8; detectado: ${packageJson.dependencies?.["react-dom"] ?? "ausente"}`,
  );
}

const packageLock = JSON.parse(
  fs.readFileSync(path.resolve(root, "package-lock.json"), "utf8"),
);

if (packageLock.name !== packageJson.name) {
  errors.push("package-lock.json no coincide con package.json en name");
}

if (packageLock.version !== packageJson.version) {
  errors.push("package-lock.json no coincide con package.json en version");
}

if (packageLock.lockfileVersion !== 3) {
  errors.push(
    `package-lock.json debe usar lockfileVersion 3; detectado: ${packageLock.lockfileVersion ?? "ausente"}`,
  );
}

if (!packageLock.packages || typeof packageLock.packages !== "object") {
  errors.push("package-lock.json debe contener el árbol packages completo");
}

if (!packageLock.packages?.[""]) {
  errors.push("package-lock.json no contiene el paquete raíz");
}

if (errors.length > 0) {
  console.error("\n❌ Verificación estructural fallida:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("\n🚀 Estructura raíz, runtime y contratos principales verificados.");
