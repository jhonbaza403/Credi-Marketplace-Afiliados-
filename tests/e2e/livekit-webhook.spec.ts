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
  test("keeps Studio host controls behind authenticated same-origin access", async ({ page }) => {
    await page.goto("/");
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
      const result = await page.evaluate(async (body) => {
        const response = await fetch("/api/live/studio", {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        return { status: response.status, body: await response.json() };
      }, payload);
      expect(result.status, `${payload.action}: HTTP ${result.status} ${JSON.stringify(result.body)}`).toBe(401);
      expect(result.body.success, payload.action).toBe(false);
    }
  });

  test("rejects cross-origin transport requests before authentication", async ({ request }) => {
    const response = await request.post("/api/live/transport", {
      data: { roomId: "11111111-1111-4111-8111-111111111111", mode: "viewer" },
      headers: { origin: "https://attacker.example", "content-type": "application/json" },
    });
    expect(response.status()).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ success: false, code: "CSRF_VALIDATION_FAILED" });
  });

  test("does not issue host, guest or viewer transport tokens without a session", async ({ page }) => {
    await page.goto("/");
    const result = await page.evaluate(async () => {
      const response = await fetch("/api/live/transport", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roomId: "11111111-1111-4111-8111-111111111111", mode: "viewer" }),
      });
      return { status: response.status, body: await response.json() };
    });
    expect(result.status, `Transport response: HTTP ${result.status} ${JSON.stringify(result.body)}`).toBe(401);
    expect(result.body).toMatchObject({ success: false, code: "AUTHENTICATION_ERROR" });
    expect(result.body).not.toHaveProperty("token");
  });

});
