import { afterEach, describe, expect, it, vi } from "vitest";
import { CANONICAL_APP_URL, getAppUrl } from "./app-url";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getAppUrl", () => {
  it("uses the canonical public domain in Production even when Staging values exist", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("CREDI_STAGING_APP_URL", "https://staging.example.test");
    vi.stubEnv("CREDI_STAGING_GIT_BRANCH", "staging");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "staging");

    expect(getAppUrl()).toBe(CANONICAL_APP_URL);
  });

  it("uses the configured Staging origin only for the exact Preview branch", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("CREDI_STAGING_APP_URL", "https://staging.example.test/");
    vi.stubEnv("CREDI_STAGING_GIT_BRANCH", "feat/credi-livekit-multitransport-mainline-20261205");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "feat/credi-livekit-multitransport-mainline-20261205");

    expect(getAppUrl()).toBe("https://staging.example.test");
  });

  it("keeps other Preview branches on the canonical public domain", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("CREDI_STAGING_APP_URL", "https://staging.example.test");
    vi.stubEnv("CREDI_STAGING_GIT_BRANCH", "staging");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "feat/unrelated-change");

    expect(getAppUrl()).toBe(CANONICAL_APP_URL);
  });

  it("fails closed when the Staging deployment cannot identify its Vercel branch", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("CREDI_STAGING_APP_URL", "https://staging.example.test");
    vi.stubEnv("CREDI_STAGING_GIT_BRANCH", "staging");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "");

    expect(() => getAppUrl()).toThrow("VERCEL_GIT_COMMIT_REF");
  });

  it("rejects a non-HTTPS Staging origin for the configured branch", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("CREDI_STAGING_APP_URL", "http://staging.example.test");
    vi.stubEnv("CREDI_STAGING_GIT_BRANCH", "staging");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "staging");

    expect(() => getAppUrl()).toThrow("HTTPS origin");
  });
});
