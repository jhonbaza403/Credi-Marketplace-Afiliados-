import { z } from "zod";

const reference = z.string().trim().min(1).max(200).optional();
const slug = z.string().trim().min(2).max(80).regex(/^[a-z0-9][a-z0-9._-]*$/);
const operationalAttributesSchema = z.record(
  z.string().regex(/^[a-z][a-z0-9_.-]{0,63}$/),
  z.union([z.string().max(200), z.number().finite(), z.boolean(), z.null()]),
).superRefine((attributes, context) => {
  const sensitiveKey = /(email|phone|mobile|password|secret|token|authorization|cookie|card|iban|account|address|full.?name|first.?name|last.?name|prompt|message|content|body|ip.?address)/i;
  const sensitiveValuePatterns = [
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
    /\b(?:bearer|basic)\s+[A-Za-z0-9._~+/=-]{8,}/i,
    /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
    /\b(?:sk_(?:live|test)_|sb_secret_|gh[pousr]_|xox[baprs]-)[A-Za-z0-9_-]{12,}\b/i,
    /\b(?:\d{1,3}\.){3}\d{1,3}\b/,
    /\+\d[\d ().-]{6,}\d/,
    /\(\d{3}\)\s*\d{3}[- ]?\d{4}/,
    /\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/,
  ];

  for (const [key, value] of Object.entries(attributes)) {
    if (sensitiveKey.test(key)) {
      context.addIssue({ code: "custom", path: [key], message: "Sensitive attribute keys are not permitted" });
      continue;
    }
    if (typeof value !== "string") continue;

    const digits = value.replace(/\D/g, "");
    const looksLikePaymentCard = /^[\d -]+$/.test(value) && digits.length >= 13 && digits.length <= 19;
    if (looksLikePaymentCard || sensitiveValuePatterns.some((pattern) => pattern.test(value))) {
      context.addIssue({ code: "custom", path: [key], message: "Potentially sensitive attribute values are not permitted" });
    }
  }
});

export const operationalEventSchema = z.object({
  eventId: z.uuid(),
  eventType: slug,
  schemaVersion: z.string().regex(/^\d+\.\d+\.\d+$/).default("1.0.0"),
  domain: slug,
  occurredAt: z.string().datetime({ offset: true }),
  environment: z.enum(["development", "preview", "production"]),
  actorType: z.enum(["user", "service", "agent", "system"]),
  actorRef: reference,
  tenantRef: reference,
  service: slug,
  apiRoute: z.string().trim().max(300).optional(),
  operationRef: z.uuid().optional(),
  journeyRef: reference,
  correlationId: reference,
  causationId: reference,
  releaseSha: z.string().regex(/^[a-f0-9]{7,64}$/i).optional(),
  agentId: slug.optional(),
  agentVersion: z.string().trim().max(80).optional(),
  severity: z.enum(["debug", "info", "warning", "error", "critical"]).default("info"),
  outcome: z.enum(["success", "failure", "unknown"]).default("unknown"),
  dataClassification: z.enum(["public", "internal", "confidential", "restricted"]).default("internal"),
  durationMs: z.number().int().nonnegative().max(86_400_000).optional(),
  attributes: operationalAttributesSchema.default({}),
}).strict();

export const operationalEventBatchSchema = z.array(operationalEventSchema).min(1).max(100);

export type OperationalEvent = z.infer<typeof operationalEventSchema>;

export function toOperationalEventRow(event: OperationalEvent) {
  const status = event.outcome === "success"
    ? "success"
    : event.outcome === "failure"
      ? "error"
      : "info";
  const severity = event.severity === "debug"
    ? "low"
    : event.severity === "warning"
      ? "high"
      : event.severity === "error" || event.severity === "critical"
        ? "critical"
        : "normal";

  return {
    event_id: event.eventId,
    operation_id: event.operationRef ?? null,
    event_type: event.eventType,
    source: event.service,
    status,
    severity,
    message: event.eventType,
    error_code: typeof event.attributes.error_code === "string"
      ? event.attributes.error_code
      : null,
    metadata: event.attributes,
    occurred_at: event.occurredAt,
    domain: event.domain,
    schema_version: event.schemaVersion,
    environment: event.environment,
    actor_type: event.actorType,
    actor_ref: event.actorRef ?? null,
    tenant_ref: event.tenantRef ?? null,
    service: event.service,
    api_route: event.apiRoute ?? null,
    journey_ref: event.journeyRef ?? null,
    correlation_id: event.correlationId ?? null,
    causation_id: event.causationId ?? null,
    release_sha: event.releaseSha ?? null,
    agent_id: event.agentId ?? null,
    agent_version: event.agentVersion ?? null,
    outcome: event.outcome,
    data_classification: event.dataClassification,
    duration_ms: event.durationMs ?? null,
  };
}
