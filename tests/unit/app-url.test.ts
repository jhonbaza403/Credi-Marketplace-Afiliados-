import { describe, expect, it } from "vitest";
import { shouldRedirectToCanonicalHost } from "@/lib/app-url";

describe("shouldRedirectToCanonicalHost", () => {
  const canonicalHostname = "credi-marketplace-afiliados.vercel.app";

  it("keeps Vercel Preview requests on their isolated deployment hostname", () => {
    expect(shouldRedirectToCanonicalHost({
      nodeEnv: "production",
      vercelEnv: "preview",
      requestHostname: "credi-marketplace-preview.vercel.app",
      canonicalHostname,
    })).toBe(false);
  });

  it("keeps the canonical Production hostname unchanged", () => {
    expect(shouldRedirectToCanonicalHost({
      nodeEnv: "production",
      vercelEnv: "production",
      requestHostname: canonicalHostname,
      canonicalHostname,
    })).toBe(false);
  });

  it("redirects non-canonical Production hostnames", () => {
    expect(shouldRedirectToCanonicalHost({
      nodeEnv: "production",
      vercelEnv: "production",
      requestHostname: "legacy.credi.example",
      canonicalHostname,
    })).toBe(true);
  });

  it("does not redirect local development hosts", () => {
    expect(shouldRedirectToCanonicalHost({
      nodeEnv: "development",
      vercelEnv: "development",
      requestHostname: "localhost",
      canonicalHostname,
    })).toBe(false);
  });
});
