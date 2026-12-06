const CANONICAL_APP_URL = "https://credi-marketplace-afiliados.vercel.app";

const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, "");

/**
 * A Preview deployment may use a separate Staging origin only when both the
 * configured branch and Vercel's deployed Git ref match exactly. Production
 * always keeps the single canonical public origin.
 */
function getBranchScopedStagingPreviewUrl(): string | null {
  if (process.env.VERCEL_ENV !== "preview") return null;

  const configuredUrl = process.env.CREDI_STAGING_APP_URL?.trim();
  const configuredBranch = process.env.CREDI_STAGING_GIT_BRANCH?.trim();
  const deployedBranch = process.env.VERCEL_GIT_COMMIT_REF?.trim();

  if (!configuredUrl && !configuredBranch) return null;
  if (!configuredUrl || !configuredBranch || !deployedBranch) {
    throw new Error("CREDI Staging Preview requires CREDI_STAGING_APP_URL, CREDI_STAGING_GIT_BRANCH and VERCEL_GIT_COMMIT_REF.");
  }
  if (deployedBranch !== configuredBranch) return null;

  const stagingUrl = new URL(configuredUrl);
  if (
    stagingUrl.protocol !== "https:"
    || stagingUrl.username
    || stagingUrl.password
    || stagingUrl.pathname !== "/"
    || stagingUrl.search
    || stagingUrl.hash
  ) {
    throw new Error("CREDI_STAGING_APP_URL must be an HTTPS origin without credentials, path, query or fragment.");
  }

  return stagingUrl.origin;
}

/**
 * Canonical public URL for Credi Marketplace.
 *
 * Production SEO/canonical links always resolve to the single public domain.
 * A branch-scoped Preview deployment may use its explicitly configured
 * Staging origin; local development may use localhost.
 */
export function getAppUrl(): string {
  const stagingPreviewUrl = getBranchScopedStagingPreviewUrl();
  if (stagingPreviewUrl) return stagingPreviewUrl;

  if (process.env.NODE_ENV === "production") {
    return CANONICAL_APP_URL;
  }

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return trimTrailingSlash(configured);
  }

  return "http://localhost:3000";
}

export { CANONICAL_APP_URL };
