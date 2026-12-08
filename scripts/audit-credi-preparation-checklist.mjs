#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { access } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const checklistPath = path.join(root, "config/credi-preparation-checklist.json");
const journeysPath = path.join(root, "config/credi-journey-contracts.json");
const manifestPath = path.join(root, "docs/CREDI-REPOSITORY-FILE-MANIFEST.json");

function fail(message) {
  console.error(`[preparation:check] ERROR: ${message}`);
  process.exitCode = 1;
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, "utf8"));
}

const checklist = await readJson(checklistPath);
const journeyRegistry = await readJson(journeysPath);
const manifest = await readJson(manifestPath);
const expectedDimensions = ["code", "security_data", "user_journey"];
const allowedStatuses = new Set(checklist.statusModel?.allowed ?? []);
const dimensions = checklist.dimensions ?? [];
const checks = checklist.checks ?? [];
const assessments = checklist.journeyAssessments ?? [];
const contracts = journeyRegistry.journeys ?? [];
const dimensionIds = dimensions.map((dimension) => dimension.id);
const checkIds = new Set();
const assessmentIds = new Set();
let brokenReferences = 0;
let certifiedChecks = 0;
let blockingUncertified = 0;

if (checklist.checklistId !== "CREDI-MASTER-PREPARATION-CHECKLIST") {
  fail("checklistId no coincide con CREDI MASTER PREPARATION CHECKLIST.");
}
if (expectedDimensions.some((id) => !dimensionIds.includes(id)) ||
    dimensionIds.length !== expectedDimensions.length) {
  fail("Deben existir exactamente las tres dimensiones: code, security_data y user_journey.");
}
const manifestFiles = manifest.files ?? [];
const manifestPaths = new Set(manifestFiles.map((file) => file.path));
const requiredManifestPaths = [
  "config/credi-preparation-checklist.json",
  "config/credi-journey-contracts.json",
  "docs/CREDI-MASTER-PREPARATION-CHECKLIST.md",
  "scripts/audit-credi-preparation-checklist.mjs",
];
if (manifest.counts?.files !== manifestFiles.length) {
  fail("El contador de archivos del manifiesto no coincide con su lista.");
}
if (manifest.counts?.entries !== manifest.counts?.files + manifest.counts?.directories) {
  fail("El total de entradas del manifiesto no coincide con archivos + directorios.");
}
for (const requiredPath of requiredManifestPaths) {
  if (!manifestPaths.has(requiredPath)) {
    fail(`El manifiesto integral no registra ${requiredPath}.`);
  }
}

if (contracts.length !== 23) {
  fail(`Se esperaban 23 contratos de jornada y se encontraron ${contracts.length}.`);
}
if (assessments.length !== contracts.length) {
  fail(`La matriz de evaluación contiene ${assessments.length} filas; se esperaban ${contracts.length}.`);
}

for (const check of checks) {
  if (!check.id || checkIds.has(check.id)) fail(`ID de criterio vacío o duplicado: ${check.id ?? "(vacío)"}.`);
  checkIds.add(check.id);
  if (!expectedDimensions.includes(check.dimension)) fail(`Dimensión inválida en ${check.id}.`);
  if (!allowedStatuses.has(check.status)) fail(`Estado inválido en ${check.id}: ${check.status}.`);
  if (typeof check.acceptanceCriteria !== "string" || check.acceptanceCriteria.trim().length === 0) {
    fail(`Criterio de aceptación ausente o vacío en ${check.id}; debe ser texto no vacío.`);
  }
  if (!Array.isArray(check.evidenceRequired) || check.evidenceRequired.length === 0) {
    fail(`Evidencia requerida ausente en ${check.id}.`);
  }
  if (!check.owner || !check.ownerRole) fail(`Propietario o rol responsable ausente en ${check.id}.`);
  if (!["P0", "P1", "P2", "P3"].includes(check.priority)) fail(`Prioridad inválida en ${check.id}.`);
  if (!Array.isArray(check.validationEnvironments) || check.validationEnvironments.length === 0) {
    fail(`Entornos de validación ausentes en ${check.id}.`);
  }
  if (!Array.isArray(check.dependencyIds) || check.dependencyIds.some((id) => !checks.some((candidate) => candidate.id === id))) {
    fail(`Dependencia inexistente en ${check.id}.`);
  }
  if (check.dependencyIds.includes(check.id)) fail(`El criterio ${check.id} depende de sí mismo.`);
  const evidence = check.evidence ?? [];
  if (["VERIFIED", "CERTIFIED"].includes(check.status)) {
    certifiedChecks += 1;
    const required = checklist.statusModel.evidenceRequiredForVerified;
    if (!Array.isArray(evidence) || evidence.length === 0) {
      fail(`${check.id} aparece ${check.status} sin evidencia.`);
    } else for (const [index, item] of evidence.entries()) {
      for (const field of required) {
        if (!item?.[field]) fail(`${check.id} evidencia ${index + 1} carece de ${field}.`);
      }
      if (item?.result !== "PASS") fail(`${check.id} evidencia ${index + 1} no tiene result=PASS.`);
      if (check.status === "CERTIFIED") {
        for (const field of checklist.statusModel.evidenceRequiredForCertified) {
          if (!item?.[field]) fail(`${check.id} evidencia certificada carece de ${field}.`);
        }
      }
    }
  }
  if (check.blockingForLaunch && check.status !== "CERTIFIED") blockingUncertified += 1;
}

for (const assessment of assessments) {
  const id = assessment.journeyId;
  if (!id || assessmentIds.has(id)) fail(`Jornada vacía o duplicada: ${id ?? "(vacía)"}.`);
  assessmentIds.add(id);
  const contract = contracts.find((item) => item.id === id);
  if (!contract) {
    fail(`La jornada ${id} no existe en config/credi-journey-contracts.json.`);
    continue;
  }
  if (!assessment.owner || !assessment.ownerRole) fail(`Propietario o rol de jornada ausente en ${id}.`);
  for (const dimensionId of expectedDimensions) {
    const requiredChecks = assessment.requiredChecksByDimension?.[dimensionId] ?? [];
    const expectedChecks = checks.filter((check) => check.dimension === dimensionId).map((check) => check.id);
    if (JSON.stringify([...requiredChecks].sort()) !== JSON.stringify([...expectedChecks].sort())) {
      fail(`La jornada ${id} no enlaza todos los criterios de ${dimensionId}.`);
    }
  }
  for (const dimensionId of expectedDimensions) {
    const dimensionStatus = assessment.dimensionStatus?.[dimensionId];
    if (!dimensionStatus) {
      fail(`La jornada ${id} no tiene estado para ${dimensionId}.`);
    } else if (!allowedStatuses.has(dimensionStatus)) {
      fail(`La jornada ${id} tiene estado inválido en ${dimensionId}: ${dimensionStatus}.`);
    }
  }
  if (!allowedStatuses.has(assessment.status) && assessment.status !== "NOT_CERTIFIED") {
    fail(`Estado de jornada inválido para ${id}: ${assessment.status}.`);
  }
  for (const category of ["ui", "api", "tests"]) {
    const references = contract[category] ?? [];
    if (!references.length) fail(`La jornada ${id} no declara referencias ${category}.`);
    for (const reference of references) {
      try {
        await access(path.join(root, reference));
      } catch {
        brokenReferences += 1;
        fail(`Referencia ausente en ${id} (${category}): ${reference}`);
      }
    }
  }
}

for (const contract of contracts) {
  if (!assessmentIds.has(contract.id)) fail(`La jornada ${contract.id} no tiene fila de checklist.`);
}

for (const dimensionId of expectedDimensions) {
  if (!checks.some((check) => check.dimension === dimensionId)) {
    fail(`La dimensión ${dimensionId} no tiene criterios.`);
  }
}

console.log("[preparation:check] CREDI MASTER PREPARATION CHECKLIST");
console.log(`[preparation:check] Dimensiones: ${dimensionIds.length}/3`);
console.log(`[preparation:check] Criterios: ${checks.length}; certificados: ${certifiedChecks}`);
console.log(`[preparation:check] Jornadas cubiertas: ${assessmentIds.size}/${contracts.length}`);
console.log(`[preparation:check] Referencias rotas: ${brokenReferences}`);
console.log(`[preparation:check] Criterios bloqueantes no certificados: ${blockingUncertified}`);
console.log(`[preparation:check] Preparación de lanzamiento: ${checklist.readiness ?? "NOT_READY"}`);
console.log("[preparation:check] NOTA: el éxito de esta auditoría solo valida la estructura y trazabilidad del checklist; no certifica el runtime.");
