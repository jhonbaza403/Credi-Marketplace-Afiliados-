import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("Missing required Staging value: " + name);
  return value;
}

function readLocalVersions() {
  const directory = resolve("supabase/migrations");
  return readdirSync(directory)
    .filter((name) => name.endsWith(".sql"))
    .map((name) => {
      const match = name.match(/^(\d+)_.*\.sql$/);
      if (!match) throw new Error("Migration filename does not follow <timestamp>_<name>.sql: " + name);
      return match[1];
    })
    .sort();
}

function parseMigrationList(output) {
  const rows = [];
  for (const line of output.split(/\r?\n/)) {
    const cells = line.split("|").map((cell) => cell.trim());
    if (cells.length < 3) continue;
    const local = /^\d+$/.test(cells[0]) ? cells[0] : null;
    const remote = /^\d+$/.test(cells[1]) ? cells[1] : null;
    if (local || remote) rows.push({ local, remote });
  }
  return rows;
}

function main() {
  const expectedRef = required("E2E_STAGING_SUPABASE_PROJECT_REF");
  const databaseUrl = required("E2E_STAGING_DATABASE_URL");
  if (!/^[a-z0-9]{20}$/.test(expectedRef)) {
    throw new Error("Invalid E2E_STAGING_SUPABASE_PROJECT_REF.");
  }
  if (expectedRef === "fusnmvmveqdzmzohhlzm") {
    throw new Error("Refusing to inspect the production Supabase project.");
  }

  const target = new URL(databaseUrl);
  const targetIdentityMatches =
    target.hostname === `db.${expectedRef}.supabase.co`
    || target.username.endsWith(`.${expectedRef}`);
  if (!/^postgres(ql)?:$/.test(target.protocol) || !targetIdentityMatches) {
    throw new Error("E2E_STAGING_DATABASE_URL does not identify the explicitly selected Staging Supabase project.");
  }

  const localVersions = readLocalVersions();
  if (new Set(localVersions).size !== localVersions.length) {
    throw new Error("Local migration directory contains duplicate version prefixes.");
  }

  let output;
  try {
    output = execFileSync(
      "npx",
      ["--yes", "supabase@3.5.0", "migration", "list", `--remote=${databaseUrl}`],
      {
        cwd: process.cwd(),
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 180_000,
        maxBuffer: 8 * 1024 * 1024,
      },
    );
  } catch {
    // Do not echo the connection string or any CLI diagnostics that might include it.
    throw new Error("Supabase read-only migration history query failed. Check the Staging database connectivity and CLI permissions without exposing the connection string.");
  }

  const rows = parseMigrationList(output);
  if (!rows.length) {
    throw new Error("Supabase CLI returned no parseable migration history; refusing to seed Staging.");
  }

  const local = new Set(rows.filter((row) => row.local).map((row) => row.local));
  const remote = new Set(rows.filter((row) => row.remote).map((row) => row.remote));
  const localOnly = [...local].filter((version) => !remote.has(version)).sort();
  const remoteOnly = [...remote].filter((version) => !local.has(version)).sort();

  console.log(`Local migration versions: ${local.size}`);
  console.log(`Staging migration versions: ${remote.size}`);

  if (local.size !== localVersions.length) {
    throw new Error(
      `Supabase CLI reported ${local.size} local versions but the repository contains ${localVersions.length} migration files. Refusing to infer parity.`,
    );
  }

  if (localOnly.length || remoteOnly.length) {
    console.error("Local-only migration versions:", localOnly.join(", ") || "(none)");
    console.error("Staging-only migration versions:", remoteOnly.join(", ") || "(none)");
    throw new Error(
      "Staging migration history does not match this branch. No fixtures were written. Reconcile and review migration/schema drift before retrying.",
    );
  }

  console.log("Staging migration history matches the repository version set.");
  console.log("No migration, repair, push, or schema mutation was executed.");
}

try {
  main();
} catch (error) {
  console.error("[credi-staging-migration-parity] " + (error instanceof Error ? error.message : "Unexpected failure"));
  process.exitCode = 1;
}
