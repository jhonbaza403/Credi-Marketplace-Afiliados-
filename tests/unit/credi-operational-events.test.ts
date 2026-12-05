import { describe, expect, it } from "vitest";

import {
  operationalEventBatchSchema,
  operationalEventSchema,
  toOperationalEventRow,
} from "@/lib/intelligence/operational-events";

const validEvent = {
  eventId: "9f1c5f6a-4b9e-4e42-8c43-65db84b68f7c",
  eventType: "payments.payment_authorized",
  schemaVersion: "1.0.0",
  domain: "payments",
  occurredAt: "2026-12-05T12:00:00.000Z",
  environment: "preview",
  actorType: "service",
  service: "checkout-api",
  severity: "info",
  outcome: "success",
  dataClassification: "internal",
  attributes: { currency: "EUR" },
} as const;

describe("CREDI operational event contract", () => {
  it("accepts a valid event envelope", () => {
    expect(operationalEventSchema.safeParse(validEvent).success).toBe(true);
  });

  it("accepts bounded event batches", () => {
    expect(operationalEventBatchSchema.safeParse([validEvent]).success).toBe(true);
    expect(operationalEventBatchSchema.safeParse([]).success).toBe(false);
    expect(operationalEventBatchSchema.safeParse(Array.from({ length: 101 }, () => validEvent)).success).toBe(false);
  });

  it("rejects unknown top-level fields to prevent accidental data expansion", () => {
    expect(operationalEventSchema.safeParse({ ...validEvent, accessToken: "must-not-be-accepted" }).success).toBe(false);
  });

  it("rejects sensitive or nested attribute payloads", () => {
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { email: "person@example.com" } }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { details: { raw: "payload" } } }).success).toBe(false);
  });

  it("maps the envelope to the append-only ledger column names", () => {
    const parsed = operationalEventSchema.parse(validEvent);
    const row = toOperationalEventRow(parsed);

    expect(row.event_id).toBe(validEvent.eventId);
    expect(row.domain).toBe("payments");
    expect(row.actor_ref).toBeNull();
    expect(row.attributes).toEqual({ currency: "EUR" });
  });
});
