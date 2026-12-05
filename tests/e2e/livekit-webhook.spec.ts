import { expect, test } from "@playwright/test";

test.describe("Credi LIVE — LiveKit webhook HTTP boundary", () => {
  test("rejects an unsigned event with 401", async ({ request }) => {
    const response = await request.post("/api/live/livekit-webhook", {
      data: {
        id: "playwright-unsigned-event",
        event: "room_started",
        room: { name: "credi-live-11111111-1111-4111-8111-111111111111" },
      },
      headers: { "content-type": "application/webhook+json" },
    });

    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ success: false });
  });

  test("rejects an oversized payload before attempting signature verification", async ({ request }) => {
    const response = await request.post("/api/live/livekit-webhook", {
      data: "x".repeat(1_000_001),
      headers: { "content-type": "application/webhook+json" },
    });

    expect(response.status()).toBe(413);
  });

  test("rejects non-POST requests", async ({ request }) => {
    const response = await request.get("/api/live/livekit-webhook");
    expect(response.status()).toBe(405);
  });
  test("keeps Studio host controls behind authenticated same-origin access", async ({ request, baseURL }) => {
    const origin = baseURL ?? "http://127.0.0.1:3000";
    const roomId = "11111111-1111-4111-8111-111111111111";
    const actions = [
      { action: "guest.invite", roomId, email: "guest@example.test" },
      { action: "guest.accept", inviteToken: "a".repeat(64) },
      { action: "poll.vote", roomId, pollId: roomId, optionId: roomId },
      { action: "question.ask", roomId, question: "Pregunta de prueba" },
      { action: "scene.activate", roomId, sceneId: roomId },
      { action: "moderation.apply", roomId, actionType: "ban", targetUserId: roomId },
    ];
    for (const payload of actions) {
      const response = await request.post("/api/live/studio", {
        data: payload,
        headers: { origin, "content-type": "application/json" },
      });
      expect(response.status(), payload.action).toBe(401);
    }
  });

  test("does not issue host, guest or viewer transport tokens without a session", async ({ request, baseURL }) => {
    const response = await request.post("/api/live/transport", {
      data: { roomId: "11111111-1111-4111-8111-111111111111", mode: "viewer" },
      headers: { origin: baseURL ?? "http://127.0.0.1:3000", "content-type": "application/json" },
    });
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ success: false, code: "UNAUTHENTICATED" });
  });

});
