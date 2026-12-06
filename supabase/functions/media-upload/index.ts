import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  allowedUploadOrigin,
  isAllowedUploadMime,
  isValidUploadSize,
  matchesBucketPolicy,
  maxUploadBytes,
  resolveUploadPolicy,
  sanitizeUploadFileName,
} from "./policy.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("MEDIA_UPLOAD_SERVER_CONFIGURATION_MISSING");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const PRIVATE_BUCKET = "credichat-private";
const STORAGE_LIST_PAGE_SIZE = 100;
const MAX_STORAGE_LIST_ENTRIES = 100_000;

const JSON_HEADERS: Record<string, string> = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-max-age": "86400",
};

function response(body: unknown, status: number, origin: string | null) {
  const headers = new Headers(JSON_HEADERS);
  const safeOrigin = allowedUploadOrigin(origin);
  if (safeOrigin) {
    headers.set("access-control-allow-origin", safeOrigin);
    headers.set("vary", "Origin");
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function planStorageLimit(userId: string): Promise<number> {
  const { data: subscription, error: subscriptionError } = await supabase
    .from("subscriptions")
    .select("plan_id,plans(code,limits)")
    .eq("user_id", userId)
    .in("status", ["active", "trialing", "past_due"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (subscriptionError) throw new Error("PLAN_STORAGE_LOOKUP_FAILED");

  if (subscription?.plans && typeof subscription.plans === "object" && !Array.isArray(subscription.plans)) {
    const limits = (subscription.plans as { limits?: unknown }).limits;
    if (limits && typeof limits === "object" && !Array.isArray(limits)) {
      const storageMb = Number((limits as Record<string, unknown>).storage_mb);
      if (Number.isFinite(storageMb) && storageMb > 0) return storageMb;
    }
  }

  const { data: freePlan, error: freePlanError } = await supabase
    .from("plans")
    .select("limits")
    .eq("code", "free")
    .eq("is_active", true)
    .maybeSingle();

  if (freePlanError) throw new Error("FREE_PLAN_STORAGE_LOOKUP_FAILED");
  if (freePlan?.limits && typeof freePlan.limits === "object" && !Array.isArray(freePlan.limits)) {
    const storageMb = Number((freePlan.limits as Record<string, unknown>).storage_mb);
    if (Number.isFinite(storageMb) && storageMb > 0) return storageMb;
  }

  return 250;
}

async function privateStorageUsedBytes(userId: string): Promise<number> {
  let offset = 0;
  let totalBytes = 0;

  while (true) {
    const { data, error } = await supabase.storage.from(PRIVATE_BUCKET).list(userId, {
      limit: STORAGE_LIST_PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });

    if (error) throw new Error("PRIVATE_STORAGE_USAGE_LOOKUP_FAILED");
    const items = data ?? [];

    for (const item of items) {
      const metadata = item.metadata as Record<string, unknown> | null;
      const size = Number(metadata?.size ?? 0);
      if (!Number.isFinite(size) || size < 0) throw new Error("PRIVATE_STORAGE_USAGE_INVALID");
      totalBytes += size;
    }

    if (items.length < STORAGE_LIST_PAGE_SIZE) break;
    offset += items.length;
    if (offset >= MAX_STORAGE_LIST_ENTRIES) throw new Error("PRIVATE_STORAGE_LIST_LIMIT_EXCEEDED");
  }

  return totalBytes;
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");
  let stage = "request";
  let context = "unknown";

  if (request.method === "OPTIONS") {
    const headers = new Headers(JSON_HEADERS);
    const safeOrigin = allowedUploadOrigin(origin);
    if (safeOrigin) {
      headers.set("access-control-allow-origin", safeOrigin);
      headers.set("vary", "Origin");
    }
    return new Response(null, { status: 204, headers });
  }

  if (request.method !== "POST") return response({ error: "METHOD_NOT_ALLOWED" }, 405, origin);

  try {
    stage = "authenticate";
    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return response({ error: "UNAUTHORIZED" }, 401, origin);
    const token = authorization.slice("Bearer ".length).trim();
    if (!token) return response({ error: "UNAUTHORIZED" }, 401, origin);

    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) return response({ error: "UNAUTHORIZED" }, 401, origin);

    stage = "parse_payload";
    let payload: Record<string, unknown>;
    try {
      const body: unknown = await request.json();
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return response({ error: "INVALID_JSON" }, 400, origin);
      }
      payload = body as Record<string, unknown>;
    } catch {
      return response({ error: "INVALID_JSON" }, 400, origin);
    }

    context = typeof payload.context === "string" ? payload.context.trim().toLowerCase() : "marketplace";
    const policy = resolveUploadPolicy(context);
    if (!policy) return response({ error: "INVALID_UPLOAD_CONTEXT" }, 400, origin);

    const fileName = typeof payload.fileName === "string" ? payload.fileName.trim() : "";
    const contentType = typeof payload.contentType === "string" ? payload.contentType.trim().toLowerCase() : "";
    if (!fileName || fileName.length > 180) return response({ error: "INVALID_FILE_NAME" }, 400, origin);
    if (!isAllowedUploadMime(policy, contentType)) return response({ error: "UNSUPPORTED_MEDIA_TYPE" }, 415, origin);
    if (!isValidUploadSize(payload.fileSize, policy, contentType)) {
      return response({ error: "FILE_TOO_LARGE_OR_INVALID_SIZE", maxBytes: maxUploadBytes(policy, contentType) }, 413, origin);
    }

    if (policy.context === "credibusiness-chat") {
      stage = "plan_storage_limit";
      const storageMb = await planStorageLimit(authData.user.id);
      const quotaBytes = Math.floor(storageMb * 1024 * 1024);
      stage = "private_storage_usage";
      const usedBytes = await privateStorageUsedBytes(authData.user.id);
      if (usedBytes + payload.fileSize > quotaBytes) {
        return response({
          error: "PLAN_STORAGE_LIMIT_REACHED",
          storageMb,
          usedBytes,
          requestedBytes: payload.fileSize,
        }, 413, origin);
      }
    }

    stage = "storage_bucket_validation";
    const { data: bucket, error: bucketError } = await supabase.storage.getBucket(policy.bucket);
    if (bucketError || !bucket) {
      console.error("[media-upload] required bucket unavailable", { stage, context, bucket: policy.bucket });
      return response({ error: "BUCKET_NOT_CONFIGURED" }, 503, origin);
    }

    if (!matchesBucketPolicy(bucket, policy)) {
      console.error("[media-upload] bucket policy mismatch", { stage, context, bucket: policy.bucket });
      return response({ error: "BUCKET_CONFIG_MISMATCH" }, 503, origin);
    }

    const safeName = sanitizeUploadFileName(fileName);
    const objectPath = `${authData.user.id}/${crypto.randomUUID()}-${safeName}`;

    // Bucket creation and policy changes are administrative operations. Never call
    // createBucket/updateBucket from the user upload path.
    stage = "storage.create_signed_upload_url";
    const { data: signed, error: signedError } = await supabase.storage
      .from(policy.bucket)
      .createSignedUploadUrl(objectPath);

    if (signedError || !signed) {
      console.error("[media-upload] signed upload URL failed", { stage, context, bucket: policy.bucket });
      return response({ error: "UPLOAD_URL_ERROR" }, 503, origin);
    }

    return response({
      bucket: policy.bucket,
      path: objectPath,
      token: signed.token,
      private: !policy.isPublic,
      maxBytes: maxUploadBytes(policy, contentType),
    }, 200, origin);
  } catch (error) {
    const code = error instanceof Error ? error.message : "MEDIA_UPLOAD_INTERNAL_ERROR";
    console.error("[media-upload] request failed", { stage, context, code });
    return response({ error: "MEDIA_UPLOAD_UNAVAILABLE", stage }, 503, origin);
  }
});
