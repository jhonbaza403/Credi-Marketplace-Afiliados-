import { describe, expect, it } from "vitest";
import { deterministicUuid } from "../../scripts/lib/deterministic-uuid.mjs";

describe("CREDI Staging deterministic UUIDv8 fixtures", () => {
  it("generates the same UUIDv8 for the same fixture name", () => {
    expect(deterministicUuid("conversation")).toBe("642c626d-de5d-8e9b-a88b-d01c4914330a");
    expect(deterministicUuid("conversation")).toBe(deterministicUuid("conversation"));
  });

  it("separates fixture names into distinct identifiers", () => {
    expect(deterministicUuid("conversation")).not.toBe(deterministicUuid("operation"));
    expect(deterministicUuid("operation")).not.toBe(deterministicUuid("order"));
  });

  it("sets the UUIDv8 version and RFC variant bits", () => {
    const uuid = deterministicUuid("live-room");
    expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("rejects empty or non-string fixture names", () => {
    expect(() => deterministicUuid("")).toThrow("A non-empty fixture name is required.");
    expect(() => deterministicUuid(null as unknown as string)).toThrow(TypeError);
  });
});
