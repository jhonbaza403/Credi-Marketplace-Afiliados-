import { describe, expect, it } from "vitest";
import { socialLikeStateSchema } from "@/lib/social/interactions";

describe("CREDI social like state contract", () => {
  it("accepts an explicit desired like state", () => {
    expect(socialLikeStateSchema.parse({
      postId: "4f0e2c36-02a6-4f34-955d-d64dd77e0f1a",
      liked: true,
    })).toEqual({
      postId: "4f0e2c36-02a6-4f34-955d-d64dd77e0f1a",
      liked: true,
    });
  });

  it("accepts an unlike request without changing the contract", () => {
    expect(socialLikeStateSchema.parse({
      postId: "4f0e2c36-02a6-4f34-955d-d64dd77e0f1a",
      liked: false,
    }).liked).toBe(false);
  });

  it("rejects malformed post identifiers", () => {
    expect(socialLikeStateSchema.safeParse({
      postId: "not-a-uuid",
      liked: true,
    }).success).toBe(false);
  });

  it("rejects ambiguous requests with extra fields", () => {
    expect(socialLikeStateSchema.safeParse({
      postId: "4f0e2c36-02a6-4f34-955d-d64dd77e0f1a",
      liked: true,
      userId: "attacker-controlled",
    }).success).toBe(false);
  });

  it("requires the desired state to be a boolean", () => {
    expect(socialLikeStateSchema.safeParse({
      postId: "4f0e2c36-02a6-4f34-955d-d64dd77e0f1a",
      liked: "true",
    }).success).toBe(false);
  });
});
