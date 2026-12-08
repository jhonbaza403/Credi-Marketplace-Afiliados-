import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createPrivateR2PlaybackUrl, createPrivateR2UploadUrl } from "@/lib/livekit/r2";

describe("R2 private presigned URLs", () => {
  beforeEach(() => {
    vi.stubEnv("CLOUDFLARE_R2_ACCOUNT_ID", "account-test");
    vi.stubEnv("CLOUDFLARE_R2_ACCESS_KEY_ID", "access-test");
    vi.stubEnv("CLOUDFLARE_R2_SECRET_ACCESS_KEY", "secret-test");
    vi.stubEnv("CLOUDFLARE_R2_BUCKET", "private-media");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("creates a short-lived private GET URL", async () => {
    const url = new URL(await createPrivateR2PlaybackUrl("live/recording.mp4"));
    expect(url.hostname).toBe("account-test.r2.cloudflarestorage.com");
    expect(url.pathname).toBe("/private-media/live/recording.mp4");
    expect(url.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("900");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("host");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });

  it("signs direct PUT uploads with the exact content type", async () => {
    const url = new URL(await createPrivateR2UploadUrl("uploads/image.webp", "image/webp"));
    expect(url.pathname).toBe("/private-media/uploads/image.webp");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("content-type;host");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });

  it("supports the Infrequent Access storage class", async () => {
    const url = new URL(await createPrivateR2UploadUrl("archive/audit.json", "application/json", 600, "STANDARD_IA"));
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("content-type;host;x-amz-storage-class");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("600");
  });

  it("rejects invalid object keys and missing configuration", async () => {
    await expect(createPrivateR2PlaybackUrl("../private.mp4")).rejects.toThrow("R2_OBJECT_KEY_INVALID");
    vi.stubEnv("CLOUDFLARE_R2_BUCKET", "");
    await expect(createPrivateR2PlaybackUrl("live/private.mp4")).rejects.toThrow("R2_STORAGE_NOT_CONFIGURED");
  });
});
