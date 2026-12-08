import { afterEach, describe, expect, it, vi } from "vitest";
import { isLiveKitConfigured } from "@/lib/livekit/server";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isLiveKitConfigured", () => {
  it("returns false when the LiveKit credentials are missing", () => {
    vi.stubEnv("LIVEKIT_URL", "");
    vi.stubEnv("LIVEKIT_API_KEY", "");
    vi.stubEnv("LIVEKIT_API_SECRET", "");
    expect(isLiveKitConfigured()).toBe(false);
  });

  it("returns true for a complete secure LiveKit configuration", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("LIVEKIT_URL", "wss://credi-test.livekit.cloud");
    vi.stubEnv("LIVEKIT_API_KEY", "test-api-key");
    vi.stubEnv("LIVEKIT_API_SECRET", "test-api-secret");
    expect(isLiveKitConfigured()).toBe(true);
  });

  it("fails closed for an insecure production URL", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("LIVEKIT_URL", "ws://credi-test.livekit.cloud");
    vi.stubEnv("LIVEKIT_API_KEY", "test-api-key");
    vi.stubEnv("LIVEKIT_API_SECRET", "test-api-secret");
    expect(isLiveKitConfigured()).toBe(false);
  });
});
