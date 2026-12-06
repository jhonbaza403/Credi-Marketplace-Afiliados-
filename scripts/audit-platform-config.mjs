import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const failures = [];
const checks = [];

function readRequired(relativePath) {
  const absolutePath = path.join(ROOT, relativePath);
  if (!fs.existsSync(absolutePath) || !fs.statSync(absolutePath).isFile()) {
    failures.push(`Missing required file: ${relativePath}`);
    return "";
  }
  return fs.readFileSync(absolutePath, "utf8");
}

function assert(condition, message) {
  checks.push({ message, passed: Boolean(condition) });
  if (!condition) failures.push(message);
}

const packageText = readRequired("package.json");
const vercelText = readRequired("vercel.json");
const ci = readRequired(".github/workflows/ci.yml");
const deploy = readRequired(".github/workflows/deploy.yml");
const preview = readRequired(".github/workflows/preview-gate.yml");
const security = readRequired(".github/workflows/security.yml");
const stagingE2E = readRequired(".github/workflows/staging-e2e.yml");
const productionE2E = readRequired(".github/workflows/production-e2e.yml");
const productionSmoke = readRequired("tests/e2e/production-readonly.spec.ts");
const healthRoute = readRequired("src/app/api/health/route.ts");
const deploymentTargetsText = readRequired("config/credi-deployment-targets.json");
const stagingProvisioner = readRequired("scripts/provision-staging-e2e.mjs");
const stagingMigrationParity = readRequired("scripts/check-staging-migration-parity.mjs");
const stagingRunbook = readRequired("docs/E2E-STAGING-RUNBOOK.md");
const stagingPreflight = readRequired("tests/e2e/staging-environment-preflight.spec.ts");
const appUrl = readRequired("src/lib/app-url.ts");
const proxy = readRequired("src/proxy.ts");
const admin = readRequired(".github/workflows/vercel-platform-admin.yml");
const ignoreBuild = readRequired("scripts/vercel-ignore-build.mjs");

let pkg = {};
let vercel = {};
try { pkg = JSON.parse(packageText); } catch { failures.push("package.json is not valid JSON"); }
try { vercel = JSON.parse(vercelText); } catch { failures.push("vercel.json is not valid JSON"); }

const requiredWorkflowFiles = [
  ".github/workflows/ci.yml",
  ".github/workflows/deploy.yml",
  ".github/workflows/preview-gate.yml",
  ".github/workflows/staging-e2e.yml",
  ".github/workflows/production-e2e.yml",
  ".github/workflows/secrets.yml",
  ".github/workflows/security.yml",
  ".github/workflows/codeql.yml",
  ".github/workflows/dependency-review.yml",
  ".github/workflows/vercel-platform-admin.yml",
];
for (const file of requiredWorkflowFiles) readRequired(file);

assert(vercel.framework === "nextjs", "Vercel framework must remain nextjs");
assert(vercel.installCommand === "npm ci", "Vercel install command must use the lockfile via npm ci");
assert(vercel.buildCommand === "npm run build", "Vercel build command must call the canonical build script");
assert(vercel.ignoreCommand === "node scripts/vercel-ignore-build.mjs", "Vercel ignoreCommand must reference the tracked ignore script");
assert(ignoreBuild.includes('path.startsWith("scripts/")'), "Vercel should skip CI/tooling script-only changes instead of rebuilding the application");

for (const script of ["build", "audit:env", "audit:api", "audit:routes", "audit:platform", "security:audit", "test", "test:e2e", "test:e2e:ci", "test:e2e:staging", "test:e2e:production"]) {
  assert(typeof pkg.scripts?.[script] === "string", `package.json must define npm script: ${script}`);
}
assert(ci.includes("npm run audit:platform"), "CI must execute the GitHub/Vercel platform contract audit");
assert(ci.includes("npm ci --dry-run --ignore-scripts --no-audit --no-fund"), "CI must validate the committed lockfile without regenerating it");
assert(!ci.includes("npm install --package-lock-only"), "CI must not regenerate the lockfile before validating it");
assert(ci.includes("npm run test:e2e:ci") && ci.includes("npm run build"), "CI must keep fast browser E2E and production build as hard gates");
assert(ci.includes("npm run test:e2e:ci") && !ci.includes("npm run test:e2e:staging") && !ci.includes("npm run test:e2e:production"), "CI must not run environment-specific Staging or Production E2E journeys");
assert(pkg.scripts?.["test:e2e:ci"]?.includes("@staging|@production"), "Fast CI script must exclude Staging and Production-only E2E tests");
assert(pkg.scripts?.["test:e2e:production"]?.includes("--grep @production"), "Production E2E script must select only @production tests");
assert(pkg.scripts?.["test:e2e:ci"]?.includes("@staging|@production"), "Fast E2E script must exclude @staging and @production tests");
assert(pkg.scripts?.["test:e2e:staging"]?.includes("--grep @staging"), "Staging E2E script must select @staging tests");

assert(deploy.includes('workflows:\n      - "Credi Marketplace CI"'), "Deployment validation must follow the canonical Credi Marketplace CI workflow");
assert(deploy.includes("Vercel – credi-marketplace-afiliados"), "Production deployment validation must recognize the canonical Vercel status context");
assert(preview.includes("ascii_downcase | startswith(\"vercel\")") && preview.includes("/check-runs"), "Preview gate must recognize Vercel statuses and Check Runs");
assert(preview.includes('if [ -z "${STATE}" ]; then'), "A pending Vercel deployment status must not be overridden by another check run");
assert(preview.includes('contains("comment")'), "Preview gate must exclude comment-only Vercel checks");
assert(preview.includes('startswith("vercel – credi-marketplace-afiliados")'), "Fallback check runs must be constrained to the canonical Vercel project");
assert(preview.includes("build-rate-limit") && preview.includes("deployment build limit"), "Preview gate must explain provider-side Vercel build rate limits without reporting a false pass");

let deploymentTargets = {};
try { deploymentTargets = JSON.parse(deploymentTargetsText); } catch { failures.push("CREDI deployment target manifest is not valid JSON"); }
const productionTarget = deploymentTargets.production ?? {};
const stagingTarget = deploymentTargets.staging ?? {};
assert(productionTarget.appUrl === "https://credi-marketplace-afiliados.vercel.app", "Production deployment manifest must point to the canonical CREDI domain");
assert(productionTarget.supabaseUrl === "https://fusnmvmveqdzmzohhlzm.supabase.co" && productionTarget.supabaseProjectRef === "fusnmvmveqdzmzohhlzm", "Production deployment manifest must point to the verified Production Supabase project");
assert(productionTarget.writeEnabledE2E === false && productionTarget.sessionSecretsRequired === false, "Production E2E target must prohibit fixture writes and privileged session secrets");
assert(stagingTarget.supabaseUrl === "https://yjxybhpubxhblfyfzlmk.supabase.co" && stagingTarget.supabaseProjectRef === "yjxybhpubxhblfyfzlmk", "Staging deployment manifest must point to the isolated Preview Supabase project");
assert(stagingTarget.migrationParityRequired === true && stagingTarget.writeEnabledE2E === true, "Staging E2E must require migration parity before synthetic writes");
assert(productionE2E.includes("workflow_dispatch:"), "Production E2E must be manually triggered");
assert(productionE2E.includes("environment: production"), "Production E2E must bind to the production GitHub Environment");
assert(productionE2E.includes("npm run test:e2e:production"), "Production E2E must execute the read-only Production smoke suite");
assert(productionE2E.includes("config/credi-deployment-targets.json"), "Production E2E must load its immutable app and Supabase destinations from the manifest");
for (const forbidden of ["E2E_STORAGE_STATE_JSON", "E2E_OPERATION_ID", "E2E_LIVE_ROOM_ID", "E2E_USER_PASSWORD", "E2E_PEER_PASSWORD"]) {
  assert(!productionE2E.includes(forbidden), "Production E2E must not use privileged sessions or synthetic business fixtures: " + forbidden);
}
assert(productionSmoke.includes("@production") && productionSmoke.includes("CREDI_EXPECTED_SUPABASE_PROJECT_REF"), "Production smoke must verify the configured Supabase project ref");
assert(productionSmoke.includes("/api/health") && productionSmoke.includes("checks?.database"), "Production smoke must verify the live app database health");
assert(healthRoute.includes("supabaseProjectRef: supabaseProjectRef(supabaseUrl)"), "Health endpoint must report the public Supabase project ref used by the app");

assert(stagingE2E.includes("workflow_dispatch:"), "Staging E2E must support manual execution");
assert(stagingE2E.includes("cron:"), "Staging E2E must support scheduled execution");
assert(stagingE2E.includes("environment: staging"), "Staging E2E must bind to the protected staging environment");
assert(stagingE2E.includes("node scripts/provision-staging-e2e.mjs --apply"), "Staging E2E must provision dedicated fixtures before the heavy tests");
assert(stagingE2E.includes("config/credi-deployment-targets.json"), "Staging E2E must load the verified app and Supabase destinations from the manifest");
assert(stagingE2E.includes("randomBytes(32).toString(\"base64url\")"), "Staging E2E must generate fresh per-run passwords for reserved test identities");
assert(!stagingE2E.includes("secrets.E2E_STAGING_USER_PASSWORD") && !stagingE2E.includes("secrets.E2E_STAGING_PEER_PASSWORD"), "Staging account passwords must not be stored as permanent GitHub secrets");
assert(stagingE2E.includes("E2E_STAGING_SUPABASE_SERVICE_ROLE_KEY") && stagingE2E.includes("E2E_STAGING_DATABASE_URL"), "Staging E2E must require only its two privileged Staging-only secrets");
assert(deploymentTargets.staging.appUrl === "https://credi-marketplace-afilia-git-6ec9d9-credi-marketplace-afiliados.vercel.app", "Staging manifest must identify the verified branch-specific Preview URL");
assert(deploymentTargets.staging.supabasePublishableKey?.startsWith("sb_publishable_"), "Staging manifest must contain only the public publishable Supabase key, not service-role credentials");
assert(stagingE2E.includes("node scripts/check-staging-migration-parity.mjs"), "Staging E2E must enforce read-only migration parity before fixture provisioning");
assert(stagingE2E.includes("Verify the deployed Preview runtime before any Staging writes"), "Staging E2E must verify the live app Supabase target before provisioning");
assert(stagingE2E.includes("randomBytes(32).toString(\"base64url\")"), "Staging E2E must generate per-run credentials for reserved accounts");
assert(!stagingE2E.includes("secrets.E2E_STAGING_USER_PASSWORD") && !stagingE2E.includes("secrets.E2E_STAGING_PEER_PASSWORD"), "Staging user passwords must not be stored as permanent GitHub secrets");
const runtimePreflightStep = stagingE2E.indexOf("Verify the deployed Preview runtime before any Staging writes");
const parityStep = stagingE2E.indexOf("Validate Staging migration history (read-only)");
const provisionStep = stagingE2E.indexOf("Provision isolated Staging fixtures");
assert(runtimePreflightStep >= 0 && runtimePreflightStep < provisionStep, "Live Preview project verification must run before any fixture writes");
assert(parityStep >= 0 && parityStep < provisionStep, "Staging migration parity must run before any fixture writes");
assert(stagingRunbook.includes("before the first database write"), "Staging runbook must document live runtime preflight before writes");
assert(stagingMigrationParity.includes("supabase@3.5.0") && stagingMigrationParity.includes(`"migration", "list"`), "Staging parity must use the pinned Supabase CLI migration list command");
assert(stagingMigrationParity.includes("No migration, repair, push, or schema mutation was executed"), "Staging migration parity must remain read-only");
assert(stagingE2E.includes("E2E_STAGING_SUPABASE_SERVICE_ROLE_KEY"), "Staging E2E must inject a dedicated Staging service-role key into the provisioning step");
assert(!stagingE2E.includes("E2E_STAGING_STORAGE_STATE_JSON"), "Staging E2E must create test sessions from dedicated accounts rather than static storage state");
assert(stagingE2E.includes("E2E_STAGING_SUPABASE_PROJECT_REF"), "Staging E2E must explicitly select its Supabase project ref");
assert(stagingProvisioner.includes('const PRODUCTION_SUPABASE_REF = "fusnmvmveqdzmzohhlzm"'), "Staging provisioner must hard-block the known production Supabase project");
assert(stagingProvisioner.includes('normalized.endsWith(".test")'), "Staging provisioner must restrict synthetic identities to the reserved .test domain");
assert(stagingProvisioner.includes('if (!apply)'), "Staging provisioner must default to a read-only dry run");
assert(stagingProvisioner.includes('no_funds_moved: true'), "Staging financial fixtures must be synthetic and explicitly zero-funds");
assert(stagingProvisioner.includes('credi-staging-fixture://metadata-only/'), "Staging LIVE fixture must be clearly metadata-only");
assert(stagingRunbook.includes("does not certify LiveKit publication"), "Staging runbook must not overstate metadata-only LIVE coverage");
assert(stagingRunbook.includes("TWILIO_ACCOUNT_SID") && stagingRunbook.includes("TWILIO_AUTH_TOKEN"), "Staging runbook must require branch-scoped server-only TURN credentials");
assert(stagingRunbook.includes("SUPABASE_SECRET_KEY") && stagingRunbook.includes("SUPABASE_SERVICE_ROLE_KEY"), "Staging runbook must document the server-only admin key required by createAdminClient");
assert(stagingRunbook.includes("E2E_STAGING_SUPABASE_SERVICE_ROLE_KEY") && stagingRunbook.includes("E2E_STAGING_DATABASE_URL"), "Staging runbook must identify the two remaining GitHub Environment secrets");
assert(stagingRunbook.includes("fresh random passwords for the two reserved accounts"), "Staging runbook must document ephemeral per-run test account credentials");
assert(stagingRunbook.includes("/api/chat/turn"), "Staging runbook must document the authenticated TURN readiness contract");
assert(appUrl.includes('process.env.VERCEL_ENV !== "preview"'), "Staging app URL exception must be limited to Vercel Preview");
assert(appUrl.includes("CREDI_STAGING_GIT_BRANCH") && appUrl.includes("VERCEL_GIT_COMMIT_REF"), "Staging origin must require an exact Vercel Git branch match");
assert(appUrl.includes("deployedBranch !== configuredBranch"), "Staging origin must fail closed for other Preview branches");
assert(proxy.includes('import { getAppUrl } from "@/lib/app-url"'), "Canonical host enforcement must use the branch-scoped app URL resolver");
assert(!proxy.includes('import { CANONICAL_APP_URL } from "@/lib/app-url"'), "Proxy must not bypass the branch-scoped Staging origin resolver");
for (const secret of [
  "E2E_STAGING_SUPABASE_SERVICE_ROLE_KEY",
  "E2E_STAGING_DATABASE_URL",
]) {
  assert(stagingE2E.includes(`secrets.${secret}`), `Staging E2E must require its dedicated secret: ${secret}`);
}
assert(stagingE2E.includes("productionOrigins.has(target.origin)"), "Staging E2E must reject the canonical production origin");
assert(stagingE2E.includes('"https://credi-marketplace-afiliados.vercel.app"'), "Staging E2E must always block the known canonical production origin");
assert(stagingE2E.includes('target.protocol !== "https:"'), "Staging E2E must require HTTPS");
assert(stagingE2E.includes("npm run test:e2e:staging:preflight"), "Staging E2E workflow must verify the live app's Supabase target before data journeys");
assert(stagingE2E.includes("npm run test:e2e:staging"), "Staging E2E workflow must execute the Staging-only test tier");
assert(pkg.scripts?.["test:e2e:staging:preflight"]?.includes("staging-environment-preflight.spec.ts"), "Staging preflight script must run the explicit target-identity test");
assert(pkg.scripts?.["test:e2e:staging"]?.includes("--grep-invert @preflight"), "Staging domain suite must not rerun or bypass the preflight");
assert(stagingRunbook.includes("sb-<project_ref>-auth-token"), "Staging runbook must document Supabase cookie project-ref verification");
assert(stagingRunbook.includes("before any connector/catalog/finance/LIVE journey runs"), "Staging runbook must require fail-closed preflight ordering");
assert(stagingPreflight.includes('sb-${expectedProjectRef}-auth-token') && stagingPreflight.includes("otherSupabaseAuthCookies"), "Staging preflight must validate the authenticated cookie project ref without reading token values");
assert(stagingPreflight.includes("@staging @preflight"), "Staging preflight must be excluded from the fast CI tier and isolated from the nine domain journeys");
assert(stagingRunbook.includes("after this workflow file is present on the repository's default branch"), "Staging runbook must clarify workflow_dispatch/schedule default-branch availability");
assert(!ci.includes("production-e2e.yml"), "CI must not depend on the retired production-targeted E2E workflow");
assert(admin.includes("secrets.VERCEL_TOKEN"), "Vercel administration workflow must require a dedicated VERCEL_TOKEN secret");
assert(admin.includes('VERCEL_SCOPE: "bazwjhon-2554s-projects"'), "Vercel administration workflow must use the configured project scope");
assert(admin.includes('VERCEL_PROJECT: "credi-marketplace-afiliados"'), "Vercel administration workflow must use the canonical project");
assert(!security.includes("audit-360-credi-20260922"), "Security workflow must not trigger on the obsolete one-off audit branch");

const workflowsDir = path.join(ROOT, ".github", "workflows");
if (fs.existsSync(workflowsDir)) {
  const workflowFiles = fs.readdirSync(workflowsDir).filter((name) => /\.ya?ml$/i.test(name));
  for (const name of workflowFiles) {
    const content = fs.readFileSync(path.join(workflowsDir, name), "utf8");
    assert(!/\bnetlify\b/i.test(content), `GitHub workflow ${name} must not call the retired Netlify integration`);
  }
}

console.log("=== Credi GitHub + Vercel Platform Contract ===");
console.log(`Checks run: ${checks.length}`);
console.log(`Passed: ${checks.filter((x) => x.passed).length}`);
console.log(`Failed: ${checks.filter((x) => !x.passed).length}`);
for (const failure of failures) console.error(`FAIL: ${failure}`);
if (failures.length) process.exit(1);
console.log("Platform contract: PASSED");
