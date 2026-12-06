import { describe, expect, it } from "vitest";
import {
  allowedUploadOrigin,
  isAllowedUploadMime,
  isValidUploadSize,
  matchesBucketPolicy,
  maxUploadBytes,
  resolveUploadPolicy,
  sanitizeUploadFileName,
} from "../../supabase/functions/media-upload/policy.ts";

describe("CREDI media upload policies", () => {
  it("allows only explicitly defined upload contexts", () => {
    expect(resolveUploadPolicy("marketplace")?.bucket).toBe("marketplace-media");
    expect(resolveUploadPolicy("credibusiness-chat")?.bucket).toBe("credichat-private");
    expect(resolveUploadPolicy("spatial-model")?.bucket).toBe("product-spatial");
    expect(resolveUploadPolicy("admin")).toBeNull();
    expect(resolveUploadPolicy(null)).toBeNull();
  });

  it("keeps marketplace MIME types aligned to the public bucket contract", () => {
    const policy = resolveUploadPolicy("marketplace")!;
    expect(isAllowedUploadMime(policy, "image/webp")).toBe(true);
    expect(isAllowedUploadMime(policy, "audio/mpeg")).toBe(true);
    expect(isAllowedUploadMime(policy, "application/pdf")).toBe(false);
    expect(isAllowedUploadMime(policy, "model/gltf-binary")).toBe(false);
  });

  it("keeps private chat MIME types aligned to the private bucket contract", () => {
    const policy = resolveUploadPolicy("credibusiness-chat")!;
    expect(isAllowedUploadMime(policy, "application/pdf")).toBe(true);
    expect(isAllowedUploadMime(policy, "audio/mpeg")).toBe(true);
    expect(isAllowedUploadMime(policy, "audio/aac")).toBe(false);
  });

  it("allows only GLB through the spatial context and caps it at 50 MiB", () => {
    const policy = resolveUploadPolicy("spatial-model")!;
    expect(isAllowedUploadMime(policy, "model/gltf-binary")).toBe(true);
    expect(isAllowedUploadMime(policy, "application/octet-stream")).toBe(false);
    expect(isAllowedUploadMime(policy, "image/png")).toBe(false);
    expect(isValidUploadSize(50 * 1024 * 1024, policy, "model/gltf-binary")).toBe(true);
    expect(isValidUploadSize(50 * 1024 * 1024 + 1, policy, "model/gltf-binary")).toBe(false);
  });

  it("enforces the client-declared size by media class before issuing a signed URL", () => {
    const marketplace = resolveUploadPolicy("marketplace")!;
    const chat = resolveUploadPolicy("credibusiness-chat")!;
    expect(maxUploadBytes(marketplace, "image/png")).toBe(20 * 1024 * 1024);
    expect(maxUploadBytes(chat, "audio/mpeg")).toBe(50 * 1024 * 1024);
    expect(maxUploadBytes(chat, "application/pdf")).toBe(100 * 1024 * 1024);
    expect(isValidUploadSize(500 * 1024 * 1024, chat, "audio/mpeg")).toBe(false);
    expect(isValidUploadSize("1024", chat, "audio/mpeg")).toBe(false);
    expect(isValidUploadSize(Number.NaN, chat, "audio/mpeg")).toBe(false);
  });

  it("accepts only the exact administratively configured bucket contract", () => {
    const policy = resolveUploadPolicy("spatial-model")!;
    const snapshot = {
      public: true,
      file_size_limit: 50 * 1024 * 1024,
      allowed_mime_types: ["model/gltf-binary", "application/octet-stream", "image/png"],
    };
    expect(matchesBucketPolicy(snapshot, policy)).toBe(true);
    expect(matchesBucketPolicy({ ...snapshot, public: false }, policy)).toBe(false);
    expect(matchesBucketPolicy({ ...snapshot, file_size_limit: 500 * 1024 * 1024 }, policy)).toBe(false);
    expect(matchesBucketPolicy({ ...snapshot, allowed_mime_types: ["model/gltf-binary"] }, policy)).toBe(false);
  });

  it("sanitizes filenames and prevents path separators", () => {
    expect(sanitizeUploadFileName("../../My Image 01.PNG")).toBe("my-image-01.png");
    expect(sanitizeUploadFileName("...")).toBe("file");
  });

  it("allows only known CREDI production, pinned Preview, branch Preview and local origins", () => {
    const production = "https://credi-marketplace-afiliados.vercel.app";
    const pinned = "https://credi-marketplace-afiliados-1owsvvxbn.vercel.app";
    const branchPreview = "https://credi-marketplace-afilia-git-feat-credi-livekit-mainline-20261205-credi-marketplace-afiliados.vercel.app";
    const legacyPreview = "https://credi-marketplace-afiliados-feat-credi-livekit-mainline-20261205-bazwjhon-2554s-projects.vercel.app";

    expect(allowedUploadOrigin(production)).toBe(production);
    expect(allowedUploadOrigin(pinned)).toBe(pinned);
    expect(allowedUploadOrigin(branchPreview)).toBe(branchPreview);
    expect(allowedUploadOrigin(legacyPreview)).toBe(legacyPreview);
    expect(allowedUploadOrigin("http://localhost:3000")).toBe("http://localhost:3000");
    expect(allowedUploadOrigin("http://127.0.0.1:3000")).toBe("http://127.0.0.1:3000");
    expect(allowedUploadOrigin("https://evil.example")).toBeNull();
    expect(allowedUploadOrigin("https://credi-marketplace-afiliados.vercel.app.evil.example")).toBeNull();
    expect(allowedUploadOrigin("https://credi-marketplace-afiliados.vercel.app/path")).toBeNull();
  });
});
