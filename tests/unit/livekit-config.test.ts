import { describe, expect, it } from "vitest";
import { hasValidLiveKitConfiguration } from "@/lib/livekit/config";

describe("hasValidLiveKitConfiguration", () => {
  it("returns false when LiveKit credentials are missing", () => {
    expect(hasValidLiveKitConfiguration({})).toBe(false);
  });

  it("accepts a complete secure LiveKit configuration", () => {
    expect(hasValidLiveKitConfiguration({
      NODE_ENV: "production",
      LIVEKIT_URL: "wss://credi-test.livekit.cloud",
      LIVEKIT_API_KEY: "test-api-key",
      LIVEKIT_API_SECRET: "test-api-secret",
    })).toBe(true);
  });

  it("fails closed for an insecure production URL", () => {
    expect(hasValidLiveKitConfiguration({
      NODE_ENV: "production",
      LIVEKIT_URL: "ws://credi-test.livekit.cloud",
      LIVEKIT_API_KEY: "test-api-key",
      LIVEKIT_API_SECRET: "test-api-secret",
    })).toBe(false);
  });

  it("rejects URLs containing embedded credentials", () => {
    expect(hasValidLiveKitConfiguration({
      LIVEKIT_URL: "wss://user:password@credi-test.livekit.cloud",
      LIVEKIT_API_KEY: "test-api-key",
      LIVEKIT_API_SECRET: "test-api-secret",
    })).toBe(false);
  });
});
