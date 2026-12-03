import "server-only";

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

function awsEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, char => "%" + char.charCodeAt(0).toString(16).toUpperCase());
}

async function hmac(key: ArrayBuffer | Uint8Array, value: string): Promise<ArrayBuffer> {
  const imported = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", imported, new TextEncoder().encode(value));
}

export async function createPrivateR2PlaybackUrl(objectKey: string, expiresSeconds = 900): Promise<string> {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID?.trim();
  const accessKey = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim();
  const secret = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.CLOUDFLARE_R2_BUCKET?.trim();
  if (!accountId || !accessKey || !secret || !bucket) throw new Error("R2_STORAGE_NOT_CONFIGURED");
  if (!objectKey || objectKey.startsWith("/") || objectKey.split("/").some(part => part === "..")) throw new Error("R2_OBJECT_KEY_INVALID");
  const host = accountId + ".r2.cloudflarestorage.com";
  const uri = "/" + awsEncode(bucket) + "/" + objectKey.split("/").map(awsEncode).join("/");
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const scope = dateStamp + "/auto/s3/aws4_request";
  const params: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", accessKey + "/" + scope],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(Math.max(60, Math.min(expiresSeconds, 3600)))],
    ["X-Amz-SignedHeaders", "host"],
  ];
  const canonicalQuery = params.map(([key, value]) => awsEncode(key) + "=" + awsEncode(value)).sort().join("&");
  const canonicalRequest = ["GET", uri, canonicalQuery, "host:" + host + "\n", "host", "UNSIGNED-PAYLOAD"].join("\n");
  const requestHash = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonicalRequest)));
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, requestHash].join("\n");
  const kDate = await hmac(new TextEncoder().encode("AWS4" + secret), dateStamp);
  const kRegion = await hmac(kDate, "auto");
  const kService = await hmac(kRegion, "s3");
  const kSigning = await hmac(kService, "aws4_request");
  const signature = hex(await hmac(kSigning, stringToSign));
  return "https://" + host + uri + "?" + canonicalQuery + "&X-Amz-Signature=" + signature;
}
