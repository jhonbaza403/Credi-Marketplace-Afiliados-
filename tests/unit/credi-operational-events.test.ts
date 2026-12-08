import { describe, expect, it } from "vitest";

import {
  operationalEventBatchSchema,
  operationalEventSchema,
  toOperationalEventRow,
} from "@/lib/intelligence/operational-events";

const validEvent = {
  eventId: "9f1c5f6a-4b9e-4e42-8c43-65db84b68f7c",
  operationRef: "d3ca3e1a-8f81-4c69-a59c-e621572cc201",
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

  it("rejects sensitive keys, sensitive values, and nested attribute payloads", () => {
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { email: "person@example.com" } }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { customer_ref: "person@example.com" } }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { auth_result: "Bearer abcdefghijklmnop" } }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { contact_ref: "+1 (415) 555-0132" } }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { credential_ref: ["sb", "secret", "x".repeat(32)].join("_") } }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { payment_ref: "4111111111111111" } }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { origin: "192.168.1.24" } }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, attributes: { details: { raw: "payload" } } }).success).toBe(false);
  });

  it("accepts pseudonymous references and a parameterized relative API route", () => {
    const result = operationalEventSchema.safeParse({
      ...validEvent,
      actorRef: "user:9f1c5f6a-4b9e-4e42-8c43-65db84b68f7c",
      tenantRef: "tenant:merchant_2048",
      journeyRef: "checkout.order_authorized",
      correlationId: "corr:9f1c5f6a-4b9e-4e42-8c43-65db84b68f7c",
      causationId: "event:7a2a8d99-8541-4d7f-8f24-5a5c43b3a1f9",
      apiRoute: "/api/orders/[id]/checkout",
    });
    expect(result.success).toBe(true);
  });

  it("rejects personal data in references and query strings or raw IDs in apiRoute", () => {
    expect(operationalEventSchema.safeParse({ ...validEvent, actorRef: "buyer@example.com" }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, tenantRef: "4155550132" }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, journeyRef: "Jane Doe" }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, correlationId: "Bearer abcdefghijklmnop" }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, apiRoute: "/api/orders?email=buyer@example.com" }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, apiRoute: "https://credi.example/api/orders" }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, apiRoute: "/api/orders/1234567890" }).success).toBe(false);
    expect(operationalEventSchema.safeParse({ ...validEvent, apiRoute: "/api/orders/9f1c5f6a-4b9e-4e42-8c43-65db84b68f7c" }).success).toBe(false);
  });

  it("requires operation references to be UUIDs when supplied", () => {
    expect(operationalEventSchema.safeParse({ ...validEvent, operationRef: "not-a-uuid" }).success).toBe(false);
  });

  it("maps the envelope to the existing CREDI operation timeline columns", () => {
    const parsed = operationalEventSchema.parse(validEvent);
    const row = toOperationalEventRow(parsed);

    expect(row.event_id).toBe(validEvent.eventId);
    expect(row.operation_id).toBe(validEvent.operationRef);
    expect(row.event_type).toBe("payments.payment_authorized");
    expect(row.source).toBe("checkout-api");
    expect(row.status).toBe("success");
    expect(row.severity).toBe("normal");
    expect(row.domain).toBe("payments");
    expect(row.actor_ref).toBeNull();
    expect(row.metadata).toEqual({ currency: "EUR" });
    expect(row.data_classification).toBe("internal");
  });
});
