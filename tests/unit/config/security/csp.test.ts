import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "@/config/security/csp";

describe("Content Security Policy", () => {
  it("permits only the declared integration families needed by CREDI", () => {
    const policy = buildContentSecurityPolicy("production");
    expect(policy).toContain("wss://*.livekit.cloud");
    expect(policy).toContain("https://*.r2.cloudflarestorage.com");
    expect(policy).toContain("media-src 'self' blob:");
    expect(policy).toContain("https://*.supabase.co");
    expect(policy).toContain("https://*.cloudflarestream.com");
    expect(policy).toContain("https://videodelivery.net");
    expect(policy).toContain("https://*.videodelivery.net");
    expect(policy).toContain("frame-src 'self' https://*.supabase.co https://videodelivery.net https://*.cloudflarestream.com");
  });

  it("does not enable unsafe-eval in production", () => {
    expect(buildContentSecurityPolicy("production")).not.toContain("'unsafe-eval'");
  });

  it("allows unsafe-eval only in local development", () => {
    expect(buildContentSecurityPolicy("development")).toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy("production")).not.toContain("'unsafe-eval'");
  });
});
