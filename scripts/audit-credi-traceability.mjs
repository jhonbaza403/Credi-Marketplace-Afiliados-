#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const strict = process.argv.includes("--strict");
const manifestPath = "config/credi-journey-contracts.json";
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, manifestPath), "utf8"));

function read(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { return ""; }
}
function exists(rel) {
  try { return fs.statSync(path.join(ROOT, rel)).isFile(); } catch { return false; }
}
function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(path.relative(ROOT, full).split(path.sep).join("/"));
  }
  return out;
}

const sqlFiles = walk("supabase").filter(file => file.endsWith(".sql"));
const sqlCorpus = sqlFiles.map(file => read(file)).join("\n");
const results = manifest.journeys.map(journey => {
  const ui = journey.ui.map(file => ({ file, present: exists(file) }));
  const api = journey.api.map(file => {
    const source = read(file);
    const methods = [...source.matchAll(/export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\b|export\s+(?:const|let|var)\s+(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\s*=/g)]
      .map(match => match[1] || match[2]);
    return { file, present: Boolean(source), detectedMethods: [...new Set(methods)] };
  });
  const tests = journey.tests.map(file => ({ file, present: exists(file) }));
  const apiCorpus = api.filter(item => item.present).map(item => read(item.file)).join("\n");
  const securityCorpus = apiCorpus + "\n" + sqlCorpus;
  const securitySignals = journey.securitySignals.map(signal => ({
    signal,
    detected: securityCorpus.toLowerCase().includes(signal.toLowerCase())
  }));
  const dataEvidence = journey.dataPatterns.map(pattern => ({
    pattern,
    migrationFiles: sqlFiles.filter(file =>
      file.toLowerCase().includes(pattern.toLowerCase()) ||
      read(file).toLowerCase().includes(pattern.toLowerCase())
    ).slice(0, 20)
  }));
  const missingFiles = [...ui, ...api, ...tests].filter(item => !item.present).map(item => item.file);
  const apiWithoutDetectedMethods = api.filter(item => item.present && item.detectedMethods.length === 0).map(item => item.file);
  const missingSecuritySignals = securitySignals.filter(item => !item.detected).map(item => item.signal);
  const dataWithoutMigrationMatches = dataEvidence.filter(item => item.migrationFiles.length === 0).map(item => item.pattern);
  return {
    id: journey.id,
    name: journey.name,
    domain: journey.domain,
    dimensions: {
      code: { ui, api, sourceFilesPresent: ui.filter(x => x.present).length + api.filter(x => x.present).length },
      securityAndData: {
        securitySignals,
        securitySignalsNotStaticallyDetected: missingSecuritySignals,
        dataEvidence,
        dataPatternsWithoutMigrationMatch: dataWithoutMigrationMatches
      },
      userJourney: {
        tests,
        testFilesPresent: tests.filter(x => x.present).length,
        executionStatus: "NOT_EXECUTED_BY_STATIC_AUDIT"
      }
    },
    findings: {
      missingDeclaredFiles: missingFiles,
      apiWithoutDetectedMethods,
      reviewRequired: true
    },
    status: missingFiles.length ? "INCOMPLETE_EVIDENCE" : "DISCOVERED_REQUIRES_RUNTIME_VALIDATION"
  };
});
const totals = {
  journeys: results.length,
  completeDeclaredFileSets: results.filter(item => item.findings.missingDeclaredFiles.length === 0).length,
  missingDeclaredFiles: results.reduce((sum, item) => sum + item.findings.missingDeclaredFiles.length, 0),
  apiWithoutDetectedMethods: results.reduce((sum, item) => sum + item.findings.apiWithoutDetectedMethods.length, 0),
  securitySignalsNotDetected: results.reduce((sum, item) => sum + item.dimensions.securityAndData.securitySignalsNotStaticallyDetected.length, 0),
  dataPatternsWithoutMigrationMatch: results.reduce((sum, item) => sum + item.dimensions.securityAndData.dataPatternsWithoutMigrationMatch.length, 0),
  e2eTestFilesPresent: results.reduce((sum, item) => sum + item.dimensions.userJourney.testFilesPresent, 0),
  e2eTestFilesDeclared: results.reduce((sum, item) => sum + item.dimensions.userJourney.tests.length, 0)
};
const report = {
  schemaVersion: "1.0.0",
  generatedAt: new Date().toISOString(),
  repository: process.env.GITHUB_REPOSITORY || "local-checkout",
  commit: process.env.GITHUB_SHA || "local-unpinned",
  mode: "STATIC_CROSS_DIMENSION_TRACEABILITY",
  manifest: manifestPath,
  totals,
  journeys: results,
  interpretation: {
    code: "File presence and statically detected exports only; not proof of correct behavior.",
    securityAndData: "Text and migration-name matches are investigation leads; not proof that controls are correct, enabled, or applied in the target database.",
    userJourney: "Test file presence is not test execution or a passing result. Runtime evidence must be tied to the exact commit SHA and environment.",
    certification: "This report never grants TESTED, PREVIEW_VERIFIED, or PRODUCTION_READY."
  }
};
console.log(JSON.stringify(report, null, 2));
if (strict && totals.missingDeclaredFiles > 0) process.exitCode = 1;
