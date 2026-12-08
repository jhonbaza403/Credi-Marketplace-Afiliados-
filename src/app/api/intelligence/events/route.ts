import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import {
  operationalEventBatchSchema,
  toOperationalEventRow,
} from "@/lib/intelligence/operational-events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_CLOCK_SKEW_SECONDS = 300;

async function readBodyWithinLimit(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function isValidSignature(timestamp: string, signature: string, rawBody: string): boolean {
  const secret = process.env.CREDI_EVENTS_SIGNING_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32 || !/^\d{10}$/.test(timestamp) || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  const sentAt = Number(timestamp);
  if (!Number.isSafeInteger(sentAt) || Math.abs(now - sentAt) > MAX_CLOCK_SKEW_SECONDS) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(timestamp + "." + rawBody).digest();
  const supplied = Buffer.from(signature, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function POST(request: Request) {
  const timestamp = request.headers.get("x-credi-timestamp") ?? "";
  const signature = request.headers.get("x-credi-signature") ?? "";
  const rawBody = await readBodyWithinLimit(request);

  if (rawBody === null) {
    return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  }
  if (!isValidSignature(timestamp, signature, rawBody)) {
    return NextResponse.json({ error: "invalid_event_signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = operationalEventBatchSchema.safeParse(Array.isArray(payload) ? payload : [payload]);
  if (!parsed.success) {
    return NextResponse.json({
      error: "invalid_event_contract",
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        code: issue.code,
      })),
    }, { status: 422 });
  }

  const runtimeEnvironment = process.env.VERCEL_ENV === "production"
    ? "production"
    : process.env.VERCEL_ENV === "preview"
      ? "preview"
      : process.env.NODE_ENV === "production"
        ? "production"
        : "development";
  if (parsed.data.some((event) => event.environment !== runtimeEnvironment)) {
    return NextResponse.json({ error: "event_environment_mismatch" }, { status: 422 });
  }

  try {
    const rows = parsed.data.map(toOperationalEventRow);
    const { data, error } = await createAdminClient()
      .from("operation_events")
      .upsert(rows, { onConflict: "event_id", ignoreDuplicates: true })
      .select("event_id");

    if (error) {
      console.error("CREDI operational event persistence failed", {
        code: error.code || "unknown_database_error",
      });
      return NextResponse.json({ error: "event_persistence_failed" }, { status: 503 });
    }

    return NextResponse.json({
      accepted: data?.length ?? 0,
      received: rows.length,
      duplicatesIgnored: rows.length - (data?.length ?? 0),
    }, { status: 202 });
  } catch (error) {
    console.error("CREDI operational event ingestion unavailable", {
      errorType: error instanceof Error ? error.name : "unknown_error",
    });
    return NextResponse.json({ error: "event_ingestion_unavailable" }, { status: 503 });
  }
}
