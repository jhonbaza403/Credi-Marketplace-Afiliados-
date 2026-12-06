import { expect, test } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL;
const userEmail = process.env.E2E_USER_EMAIL;
const userPassword = process.env.E2E_USER_PASSWORD;
const operationId = process.env.E2E_OPERATION_ID;
const liveRoomId = process.env.E2E_LIVE_ROOM_ID;

const ready = Boolean(
  baseURL && userEmail && userPassword && operationId && liveRoomId,
);

const FIXTURE_KEY = "credi-staging-e2e-v1";

test.describe("Credi Staging journey — synthetic operation and LIVE metadata", () => {
  test.skip(
    !ready,
    "Requires Staging base URL, a dedicated E2E user/password, operation ID and LIVE room ID.",
  );

  async function signIn(page: import("@playwright/test").Page) {
    await page.goto("/login?next=/chat", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Correo electrónico").fill(userEmail!);
    await page.getByLabel("Contraseña").fill(userPassword!);
    await page.getByRole("button", { name: "Ingresar al portal" }).click();
    await page.waitForURL(/\\/chat(?:\\?|$)/);
  }

  test("verifies the synthetic zero-value financial trace without posting funds @staging", async ({ page }) => {
    await signIn(page);
    const response = await page.request.get(`/api/operations/${encodeURIComponent(operationId!)}`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);

    const timeline = Array.isArray(body.data?.timeline) ? body.data.timeline : [];
    const required = [
      "order.created",
      "order.status_changed",
      "payment.orchestration",
      "stripe.webhook",
      "affiliate.attribution",
      "affiliate.commission",
      "settlement.allocation",
      "wallet.ledger",
      "notification.emitted",
      "commerce.event",
    ];

    for (const eventType of required) {
      const fixtureEvent = timeline.find((event: {
        event_type?: unknown;
        metadata?: Record<string, unknown>;
      }) =>
        event.event_type === eventType
        && event.metadata?.e2e_fixture === FIXTURE_KEY,
      );
      expect(fixtureEvent, `Missing synthetic Staging trace event: ${eventType}`).toBeTruthy();
      if (!fixtureEvent) throw new Error(`Missing synthetic Staging trace event: ${eventType}`);
      expect(fixtureEvent.status).toBe("success");
      expect(fixtureEvent.metadata.synthetic).toBe(true);
      expect(fixtureEvent.metadata.no_funds_moved).toBe(true);
    }

    const failures = timeline.filter((event: { status?: unknown }) =>
      ["error", "failed"].includes(String(event.status ?? "")),
    );
    expect(failures, "The synthetic operation contains failed/error stages").toHaveLength(0);
    expect(body.data?.order_id).toBeTruthy();
  });

  test("verifies the metadata-only Staging LIVE fixture and chat response shape @staging", async ({ page }) => {
    await signIn(page);
    const liveResponse = await page.request.get("/api/live");
    expect(liveResponse.status()).toBe(200);

    const liveBody = await liveResponse.json();
    const rooms = [...(liveBody.rooms ?? []), ...(liveBody.discovery ?? [])];
    const room = rooms.find((item: { id?: string }) => item.id === liveRoomId);

    expect(room, "The dedicated Staging LIVE metadata fixture was not returned").toBeTruthy();
    if (!room) throw new Error("The dedicated Staging LIVE metadata fixture was not returned.");

    expect(room.title).toBe("[E2E STAGING] LIVE metadata fixture");
    expect(room.status).toBe("live");
    expect(room.stream_provider).toBe("livekit");
    expect(room.playback_url).toBe(`credi-staging-fixture://metadata-only/${liveRoomId}`);
    expect(room.replay_url).toBeNull();
    expect(room.cover_media).toEqual([]);

    const chatResponse = await page.request.get(`/api/live/chat?roomId=${encodeURIComponent(liveRoomId!)}`);
    expect(chatResponse.status()).toBe(200);
    const chatBody = await chatResponse.json();
    expect(Array.isArray(chatBody.messages)).toBe(true);
  });
});
