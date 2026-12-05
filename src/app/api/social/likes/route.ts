import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { distributedRateLimit } from "@/lib/security/rate-limit";
import { getRequestIp } from "@/lib/security/auth";
import { isSameOrigin } from "@/lib/security/csrf";
import { socialLikeStateSchema } from "@/lib/social/interactions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2_048;

function response(
  body: Record<string, unknown>,
  status = 200,
) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

async function readBoundedJson(request: Request): Promise<unknown> {
  if (!request.body) throw new Error("INVALID_JSON");

  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    const length = Number(declaredLength);
    if (!Number.isFinite(length) || length < 0 || length > MAX_BODY_BYTES) {
      throw new Error("PAYLOAD_TOO_LARGE");
    }
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new Error("PAYLOAD_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const raw = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))).toString("utf8");
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Error("INVALID_JSON");
  }
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();

  if (!isSameOrigin(request)) {
    return response({ success: false, error: "Origen no autorizado.", code: "CSRF_VALIDATION_FAILED", requestId }, 403);
  }

  if (!(request.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    return response({ success: false, error: "Content-Type debe ser application/json.", code: "UNSUPPORTED_MEDIA_TYPE", requestId }, 415);
  }

  let rawBody: unknown;
  try {
    rawBody = await readBoundedJson(request);
  } catch (error) {
    const code = error instanceof Error ? error.message : "INVALID_JSON";
    const tooLarge = code === "PAYLOAD_TOO_LARGE";
    return response({
      success: false,
      error: tooLarge ? "La solicitud supera el tamaño permitido." : "El cuerpo no contiene JSON válido.",
      code,
      requestId,
    }, tooLarge ? 413 : 400);
  }

  const parsed = socialLikeStateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return response({
      success: false,
      error: "La publicación o el estado de Me gusta no son válidos.",
      code: "INVALID_SOCIAL_LIKE",
      requestId,
    }, 400);
  }

  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return response({ success: false, error: "Inicia sesión para reaccionar a una publicación.", code: "UNAUTHENTICATED", requestId }, 401);
    }

    const limit = await distributedRateLimit(
      supabase,
      "social-like:" + user.id + ":" + getRequestIp(request),
      { limit: 60, windowMs: 60_000 },
    );
    if (!limit.success) {
      return response({ success: false, error: "Has enviado demasiadas reacciones. Inténtalo más tarde.", code: "RATE_LIMITED", requestId }, 429);
    }

    const { postId, liked } = parsed.data;
    const { data: post, error: postError } = await supabase
      .from("feed_posts")
      .select("id")
      .eq("id", postId)
      .eq("status", "published")
      .eq("visibility", "public")
      .eq("moderation_status", "approved")
      .maybeSingle();

    if (postError) {
      console.error("[social-like:" + requestId + "] post lookup failed", postError.message);
      return response({ success: false, error: "No fue posible verificar la publicación.", code: "POST_LOOKUP_FAILED", requestId }, 500);
    }
    if (!post) {
      return response({ success: false, error: "La publicación no existe o no está disponible.", code: "POST_NOT_AVAILABLE", requestId }, 404);
    }

    if (liked) {
      const { error } = await supabase
        .from("feed_post_likes")
        .insert({ post_id: postId, user_id: user.id });

      // The unique (post_id, user_id) key makes a repeated desired state safe.
      if (error && error.code !== "23505") {
        console.error("[social-like:" + requestId + "] insert failed", error.message);
        return response({ success: false, error: "No fue posible registrar tu Me gusta.", code: "LIKE_WRITE_FAILED", requestId }, 500);
      }
    } else {
      const { error } = await supabase
        .from("feed_post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", user.id);

      if (error) {
        console.error("[social-like:" + requestId + "] delete failed", error.message);
        return response({ success: false, error: "No fue posible retirar tu Me gusta.", code: "LIKE_DELETE_FAILED", requestId }, 500);
      }
    }

    const { data: stats, error: statsError } = await supabase.rpc("get_feed_post_stats", {
      p_post_ids: [postId],
    });
    const row = Array.isArray(stats) ? stats[0] as {
      like_count?: number | string | null;
      comment_count?: number | string | null;
      liked_by_me?: boolean | null;
    } | undefined : undefined;

    if (statsError) {
      console.error("[social-like:" + requestId + "] stats unavailable", statsError.message);
    }

    return response({
      success: true,
      postId,
      // Reflect the persisted state returned by the database when available.
      liked: typeof row?.liked_by_me === "boolean" ? row.liked_by_me : liked,
      likeCount: row?.like_count == null ? null : Number(row.like_count),
      commentCount: row?.comment_count == null ? null : Number(row.comment_count),
      requestId,
    });
  } catch (error) {
    console.error("[social-like:" + requestId + "] request failed", error);
    return response({ success: false, error: "No fue posible actualizar la reacción.", code: "SOCIAL_LIKE_FAILED", requestId }, 500);
  }
}
