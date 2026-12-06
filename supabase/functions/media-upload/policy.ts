export type UploadContext = "marketplace" | "credibusiness-chat" | "spatial-model";

export interface UploadPolicy {
  context: UploadContext;
  bucket: string;
  isPublic: boolean;
  bucketMaxBytes: number;
  bucketMimeTypes: readonly string[];
  acceptedMimeTypes: readonly string[];
}

const MiB = 1024 * 1024;
const MAX_MEDIA_BYTES = 500 * MiB;

const MARKETPLACE_MIME_TYPES = [
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "video/mp4", "video/webm", "video/quicktime",
  "audio/aac", "audio/flac", "audio/m4a", "audio/mp4", "audio/mpeg",
  "audio/ogg", "audio/opus", "audio/webm", "audio/wav", "audio/x-m4a", "audio/x-wav",
] as const;

const CHAT_MIME_TYPES = [
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "video/mp4", "video/webm", "video/quicktime",
  "audio/mpeg", "audio/mp4", "audio/ogg", "audio/webm", "audio/wav", "audio/x-wav",
  "application/pdf",
] as const;

const SPATIAL_BUCKET_MIME_TYPES = [
  "model/gltf-binary", "application/octet-stream", "image/png",
] as const;

export const UPLOAD_POLICIES: Record<UploadContext, UploadPolicy> = {
  marketplace: {
    context: "marketplace",
    bucket: "marketplace-media",
    isPublic: true,
    bucketMaxBytes: MAX_MEDIA_BYTES,
    bucketMimeTypes: MARKETPLACE_MIME_TYPES,
    acceptedMimeTypes: MARKETPLACE_MIME_TYPES,
  },
  "credibusiness-chat": {
    context: "credibusiness-chat",
    bucket: "credichat-private",
    isPublic: false,
    bucketMaxBytes: MAX_MEDIA_BYTES,
    bucketMimeTypes: CHAT_MIME_TYPES,
    acceptedMimeTypes: CHAT_MIME_TYPES,
  },
  "spatial-model": {
    context: "spatial-model",
    bucket: "product-spatial",
    isPublic: true,
    bucketMaxBytes: 50 * MiB,
    bucketMimeTypes: SPATIAL_BUCKET_MIME_TYPES,
    acceptedMimeTypes: ["model/gltf-binary"],
  },
};

export interface StorageBucketSnapshot {
  public?: unknown;
  file_size_limit?: unknown;
  allowed_mime_types?: unknown;
}

export function resolveUploadPolicy(value: unknown): UploadPolicy | null {
  if (typeof value !== "string") return null;
  const context = value.trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(UPLOAD_POLICIES, context)) return null;
  return UPLOAD_POLICIES[context as UploadContext];
}

export function isAllowedUploadMime(policy: UploadPolicy, contentType: string): boolean {
  return policy.acceptedMimeTypes.includes(contentType);
}

export function maxUploadBytes(policy: UploadPolicy, contentType: string): number {
  if (policy.context === "spatial-model") return 50 * MiB;
  if (contentType.startsWith("image/")) return 20 * MiB;
  if (policy.context === "credibusiness-chat" && contentType.startsWith("audio/")) return 50 * MiB;
  if (policy.context === "credibusiness-chat" && contentType === "application/pdf") return 100 * MiB;
  return MAX_MEDIA_BYTES;
}

export function isValidUploadSize(value: unknown, policy: UploadPolicy, contentType: string): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= Math.min(policy.bucketMaxBytes, maxUploadBytes(policy, contentType));
}

export function matchesBucketPolicy(
  bucket: StorageBucketSnapshot | null | undefined,
  policy: UploadPolicy,
): boolean {
  if (!bucket || bucket.public !== policy.isPublic) return false;
  if (Number(bucket.file_size_limit) !== policy.bucketMaxBytes) return false;
  if (!Array.isArray(bucket.allowed_mime_types)) return false;
  if (!bucket.allowed_mime_types.every((mime) => typeof mime === "string")) return false;

  const actual = new Set(bucket.allowed_mime_types as string[]);
  const expected = new Set(policy.bucketMimeTypes);
  return actual.size === expected.size && [...expected].every((mime) => actual.has(mime));
}

export function sanitizeUploadFileName(value: string): string {
  const sanitized = value.toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/\.{2,}/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(-120)
    .replace(/^[.-]+|[.-]+$/g, "");
  return sanitized || "file";
}

export function allowedUploadOrigin(origin: string | null): string | null {
  if (!origin) return null;
  try {
    const url = new URL(origin);
    if (url.origin !== origin) return null;

    const host = url.hostname.toLowerCase();
    const isProduction = host === "credi-marketplace-afiliados.vercel.app";
    const isPinnedDeployment = host === "credi-marketplace-afiliados-1owsvvxbn.vercel.app";
    const isBranchAlias =
      /^credi-marketplace-afilia-git-[a-z0-9-]+-credi-marketplace-afiliados\.vercel\.app$/i.test(host);
    const isLegacyPreview =
      /^credi-marketplace-afiliados-[a-z0-9-]+-bazwjhon-2554s-projects\.vercel\.app$/i.test(host);

    if (url.protocol === "https:" && (isProduction || isPinnedDeployment || isBranchAlias || isLegacyPreview)) {
      return origin;
    }
    if (url.protocol === "http:" && (host === "localhost" || host === "127.0.0.1") && url.port === "3000") {
      return origin;
    }
  } catch {
    return null;
  }
  return null;
}
