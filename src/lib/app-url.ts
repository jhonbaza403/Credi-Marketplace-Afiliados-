const CANONICAL_APP_URL = "https://credi-marketplace-afiliados.vercel.app";

const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, "");

/**
 * Canonical public URL for Credi Marketplace.
 *
 * Production SEO/canonical links always resolve to the single public domain.
 * Local development may still use localhost for development-only absolute URLs.
 */
export function getAppUrl(): string {
  if (process.env.NODE_ENV === "production") {
    return CANONICAL_APP_URL;
  }

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return trimTrailingSlash(configured);
  }

  return "http://localhost:3000";
}

export function shouldRedirectToCanonicalHost(input: {
  nodeEnv: string | undefined;
  vercelEnv: string | undefined;
  requestHostname: string;
  canonicalHostname: string;
}): boolean {
  if (input.nodeEnv !== "production" || input.vercelEnv === "preview") return false;

  const requestHostname = input.requestHostname.toLowerCase();
  const canonicalHostname = input.canonicalHostname.toLowerCase();
  return requestHostname !== "localhost"
    && requestHostname !== "127.0.0.1"
    && requestHostname !== canonicalHostname;
}

export { CANONICAL_APP_URL };
