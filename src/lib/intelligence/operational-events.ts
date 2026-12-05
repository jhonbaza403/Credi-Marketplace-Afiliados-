import { z } from "zod";

const reference = z.string().trim().min(1).max(200).optional();
const slug = z.string().trim().min(2).max(80).regex(/^[a-z0-9][a-z0-9._-]*$/);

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
  operationRef: reference,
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
  attributes: z.record(z.string(), z.unknown()).default({}),
}).strict();

export const operationalEventBatchSchema = z.array(operationalEventSchema).min(1).max(100);

export type OperationalEvent = z.infer<typeof operationalEventSchema>;

export function toOperationalEventRow(event: OperationalEvent) {
  return {
    event_id: event.eventId,
    event_type: event.eventType,
    schema_version: event.schemaVersion,
    domain: event.domain,
    occurred_at: event.occurredAt,
    environment: event.environment,
    actor_type: event.actorType,
    actor_ref: event.actorRef ?? null,
    tenant_ref: event.tenantRef ?? null,
    service: event.service,
    api_route: event.apiRoute ?? null,
    operation_ref: event.operationRef ?? null,
    journey_ref: event.journeyRef ?? null,
    correlation_id: event.correlationId ?? null,
    causation_id: event.causationId ?? null,
    release_sha: event.releaseSha ?? null,
    agent_id: event.agentId ?? null,
    agent_version: event.agentVersion ?? null,
    severity: event.severity,
    outcome: event.outcome,
    data_classification: event.dataClassification,
    duration_ms: event.durationMs ?? null,
    attributes: event.attributes,
  };
}
