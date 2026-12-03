import "server-only";

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

function awsEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, char => "%" + char.charCodeAt(0).toString(16).toUpperCase());
}

async function hmac(key: ArrayBuffer | Uint8Array, value: string): Promise<ArrayBuffer> {
  const rawKey = key instanceof Uint8Array ? key.slice().buffer as ArrayBuffer : key;\n  const imported = await crypto.subtle.importKey("raw", rawKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", imported, new TextEncoder().encode(value));
}

function getR2Config() {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID?.trim();
  const accessKey = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim();
  const secret = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.CLOUDFLARE_R2_BUCKET?.trim();
  if (!accountId || !accessKey || !secret || !bucket) throw new Error("R2_STORAGE_NOT_CONFIGURED");
  return { accountId, accessKey, secret, bucket };
}

function validateObjectKey(objectKey: string) {
  if (!objectKey || objectKey.length > 1024 || objectKey.startsWith("/") || objectKey.split("/").some(part => part === ".." || part === ".")) {
    throw new Error("R2_OBJECT_KEY_INVALID");
  }
}

async function createPresignedObjectUrl(
  method: "GET" | "PUT",
  objectKey: string,
  options: { expiresSeconds?: number; contentType?: string; storageClass?: "STANDARD" | "STANDARD_IA" } = {},
): Promise<string> {
  const { accountId, accessKey, secret, bucket } = getR2Config();
  validateObjectKey(objectKey);
  if (method === "PUT" && (!options.contentType || options.contentType.length > 200 || /[\r\n]/.test(options.contentType))) {
    throw new Error("R2_CONTENT_TYPE_INVALID");
  }

  const host = accountId + ".r2.cloudflarestorage.com";
  const uri = "/" + awsEncode(bucket) + "/" + objectKey.split("/").map(awsEncode).join("/");
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const scope = dateStamp + "/auto/s3/aws4_request";
  const expiresSeconds = Math.max(60, Math.min(options.expiresSeconds ?? 900, 3600));
  const storageClass = options.storageClass ?? "STANDARD";
  const signedHeaders = method === "PUT"
    ? storageClass === "STANDARD_IA" ? "content-type;host;x-amz-storage-class" : "content-type;host"
    : "host";
  const params: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", accessKey + "/" + scope],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expiresSeconds)],
    ["X-Amz-SignedHeaders", signedHeaders],
  ];
  const canonicalQuery = params
    .map(([key, value]) => awsEncode(key) + "=" + awsEncode(value))
    .sort()
    .join("&");
  const canonicalHeaders = method === "PUT"
    ? "content-type:" + options.contentType!.trim() + "\nhost:" + host + "\n" + (storageClass === "STANDARD_IA" ? "x-amz-storage-class:STANDARD_IA\n" : "")
    : "host:" + host + "\n";
  const canonicalRequest = [method, uri, canonicalQuery, canonicalHeaders, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
  const requestHash = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonicalRequest)));
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, requestHash].join("\n");
  const kDate = await hmac(new TextEncoder().encode("AWS4" + secret), dateStamp);
  const kRegion = await hmac(kDate, "auto");
  const kService = await hmac(kRegion, "s3");
  const kSigning = await hmac(kService, "aws4_request");
  const signature = hex(await hmac(kSigning, stringToSign));
  return "https://" + host + uri + "?" + canonicalQuery + "&X-Amz-Signature=" + signature;
}

/** Creates a short-lived private GET URL. Call only after the application has authorized the object. */
export async function createPrivateR2PlaybackUrl(objectKey: string, expiresSeconds = 900): Promise<string> {
  return createPresignedObjectUrl("GET", objectKey, { expiresSeconds });
}

/** Creates a short-lived direct-to-R2 PUT URL. The browser must send the exact signed Content-Type header. */
export async function createPrivateR2UploadUrl(
  objectKey: string,
  contentType: string,
  expiresSeconds = 900,
  storageClass: "STANDARD" | "STANDARD_IA" = "STANDARD",
): Promise<string> {
  return createPresignedObjectUrl("PUT", objectKey, { contentType, expiresSeconds, storageClass });
}
