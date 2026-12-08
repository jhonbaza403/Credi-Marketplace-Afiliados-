import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
  verifyLiveKitWebhook: vi.fn(),
  getLiveKitViewerStats: vi.fn(),
  updatePayloads: [] as Array<Record<string, unknown>>,
  insertPayloads: [] as Array<Record<string, unknown>>,
  upsertPayloads: [] as Array<Record<string, unknown>>,
  rpcPayloads: [] as Array<{ functionName: string; args: Record<string, unknown> }>,
  updateMatched: true,
  failUpsert: false,
  claimData: { status: "claimed", claim_token: "claim-token" } as Record<string, unknown>,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: mocks.createAdminClient,
}));

vi.mock("@/lib/livekit/server", () => ({
  verifyLiveKitWebhook: mocks.verifyLiveKitWebhook,
  getLiveKitViewerStats: mocks.getLiveKitViewerStats,
}));

import { POST } from "@/app/api/live/livekit-webhook/route";

const roomId = "11111111-1111-4111-8111-111111111111";
const roomName = `credi-live-${roomId}`;

function configureRoom(overrides: Record<string, unknown> = {}) {
  const room = {
    id: roomId,
    status: "scheduled",
    started_at: null,
    metadata: {
      livekit_room_name: roomName,
      livekit_recent_event_ids: [],
    },
    ...overrides,
  };

  type QueryChain = {
    select: (...args: unknown[]) => QueryChain;
    limit: (...args: unknown[]) => QueryChain;
    eq: (...args: unknown[]) => QueryChain;
    contains: (...args: unknown[]) => QueryChain;
    maybeSingle: () => Promise<{ data: typeof room; error: null }>;
  };
  const query = {} as QueryChain;
  query.select = vi.fn(() => query);
  query.limit = vi.fn(() => query);
  query.eq = vi.fn(() => query);
  query.contains = vi.fn(() => query);
  query.maybeSingle = vi.fn(async () => ({ data: room, error: null }));

  type UpdateQuery = {
    eq: (...args: unknown[]) => UpdateQuery;
    in: (...args: unknown[]) => UpdateQuery;
    select: (...args: unknown[]) => UpdateQuery;
    maybeSingle: () => Promise<{ data: { id: string } | null; error: null }>;
  };
  const updateQuery = {} as UpdateQuery;
  updateQuery.eq = vi.fn(() => updateQuery);
  updateQuery.in = vi.fn(() => updateQuery);
  updateQuery.select = vi.fn(() => updateQuery);
  updateQuery.maybeSingle = vi.fn(async () => ({
    data: mocks.updateMatched ? { id: roomId } : null,
    error: null,
  }));
  const table = {
    ...query,
    insert: vi.fn(async (payload: Record<string, unknown>) => { mocks.insertPayloads.push(payload); return { error: null }; }),
    upsert: vi.fn(async (payload: Record<string, unknown>) => {
      mocks.upsertPayloads.push(payload);
      return { error: mocks.failUpsert ? new Error("simulated transient write failure") : null };
    }),
    update: vi.fn((payload: Record<string, unknown>) => {
      mocks.updatePayloads.push(payload);
      return updateQuery;
    }),
  };
  const supabase = {
    from: vi.fn(() => table),
    rpc: vi.fn(async (functionName: string, args: Record<string, unknown>) => {
      mocks.rpcPayloads.push({ functionName, args });
      if (functionName === "claim_livekit_webhook_event") return { data: mocks.claimData, error: null };
      return { data: true, error: null };
    }),
  };
  mocks.createAdminClient.mockReturnValue(supabase);

  return { room, supabase, table, updateQuery };
}

function request() {
  return new Request("https://credi.example/api/live/livekit-webhook", {
    method: "POST",
    headers: { "content-type": "application/webhook+json", authorization: "Bearer signed-test" },
    body: JSON.stringify({ test: true }),
  });
}

function event(overrides: Record<string, unknown> = {}) {
  return {
    id: "evt-001",
    event: "room_started",
    room: { name: roomName },
    ...overrides,
  };
}

describe("LiveKit webhook endpoint", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updatePayloads.length = 0;
    mocks.insertPayloads.length = 0;
    mocks.upsertPayloads.length = 0;
    mocks.rpcPayloads.length = 0;
    mocks.updateMatched = true;
    mocks.failUpsert = false;
    mocks.claimData = { status: "claimed", claim_token: "claim-token" };
    mocks.getLiveKitViewerStats.mockResolvedValue({ concurrentViewers: 0, participants: 1 });
  });

  it("rejects a missing or invalid signature with 401 before database access", async () => {
    mocks.verifyLiveKitWebhook.mockRejectedValue(new Error("invalid signature"));

    const response = await POST(new Request("https://credi.example/api/live/livekit-webhook", {
      method: "POST",
      body: JSON.stringify({ event: "room_started" }),
    }));

    expect(response.status).toBe(401);
    expect(mocks.createAdminClient).not.toHaveBeenCalled();
  });

  it("acknowledges a completed duplicate event without writing to the room", async () => {
    configureRoom();
    mocks.claimData = { status: "completed" };
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({ id: "evt-duplicate" }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ success: true, duplicate: true });
    expect(mocks.updatePayloads).toHaveLength(0);
    expect(mocks.rpcPayloads[0].functionName).toBe("claim_livekit_webhook_event");
  });

  it("asks the provider to retry while another delivery holds the processing lease", async () => {
    configureRoom();
    mocks.claimData = { status: "in_progress", lease_expires_at: "2026-12-07T12:00:00Z" };
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({ id: "evt-in-progress" }));

    const response = await POST(request());

    expect(response.status).toBe(503);
    expect(mocks.updatePayloads).toHaveLength(0);
    expect(mocks.rpcPayloads).toHaveLength(1);
  });

  it("rejects a signed event without an ID before database access", async () => {
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({ id: undefined }));

    const response = await POST(request());

    expect(response.status).toBe(400);
    expect(mocks.createAdminClient).not.toHaveBeenCalled();
  });

  it("records room_started but does not activate LIVE by itself", async () => {
    const { updateQuery } = configureRoom();
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({ id: "evt-room-started" }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.updatePayloads).toHaveLength(1);
    expect(updateQuery.eq).toHaveBeenCalledWith("status", "scheduled");
    const update = mocks.updatePayloads[0];
    expect(update.status).toBeUndefined();
    expect((update.metadata as Record<string, unknown>).livekit_room_state).toBe("started");
  });

  it("activates LIVE only for the expected OBS ingress_started event", async () => {
    configureRoom({
      metadata: {
        livekit_room_name: roomName,
        livekit_ingress_id: "ingress-expected",
        livekit_recent_event_ids: [],
      },
    });
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({
      id: "evt-ingress-started",
      event: "ingress_started",
      ingressInfo: { ingressId: "ingress-expected" },
    }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.updatePayloads[0].status).toBe("live");
    expect((mocks.updatePayloads[0].metadata as Record<string, unknown>).livekit_transport_state).toBe("publishing");
  });

  it("activates LIVE for track_published only when the publisher is the expected host", async () => {
    configureRoom({
      metadata: {
        livekit_room_name: roomName,
        livekit_host_identity: "credi-host-owner",
        livekit_recent_event_ids: [],
      },
    });
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({
      id: "evt-track-published",
      event: "track_published",
      participant: { identity: "credi-host-owner" },
    }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.updatePayloads[0].status).toBe("live");
  });

  it("does not activate LIVE for participant_joined alone", async () => {
    configureRoom();
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({
      id: "evt-participant-joined",
      event: "participant_joined",
      participant: { identity: "viewer-1" },
    }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.updatePayloads[0].status).toBeUndefined();
  });

  it("does not overwrite a host End transition that wins the compare-and-set race", async () => {
    const { updateQuery } = configureRoom();
    mocks.updateMatched = false;
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({
      id: "evt-late-source",
      event: "track_published",
      participant: { identity: "credi-host-owner" },
    }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ success: true, ignored: true });
    expect(updateQuery.eq).toHaveBeenCalledWith("status", "scheduled");
  });

  it("stores provider-confirmed concurrent viewer metrics on participant presence events", async () => {
    configureRoom({ viewer_peak: 1 });
    mocks.getLiveKitViewerStats.mockResolvedValue({ concurrentViewers: 2, participants: 3 });
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({
      id: "evt-viewer-joined",
      event: "participant_joined",
      participant: { identity: "credi-viewer-user-2-session" },
    }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.getLiveKitViewerStats).toHaveBeenCalledWith(roomName);
    expect(mocks.updatePayloads[0].viewer_count).toBe(2);
    expect(mocks.updatePayloads[0].viewer_peak).toBe(2);
    expect(mocks.upsertPayloads).toContainEqual(expect.objectContaining({
      room_id: roomId,
      event_id: "evt-viewer-joined",
      concurrent_viewers: 2,
      viewer_peak: 2,
    }));
    expect(mocks.upsertPayloads).toContainEqual(expect.objectContaining({
      room_id: roomId,
      event_type: "viewer_joined",
      event_key: "evt-viewer-joined",
    }));
    expect(mocks.rpcPayloads).toContainEqual({
      functionName: "claim_livekit_webhook_event",
      args: {
        p_room_id: roomId,
        p_event_id: "evt-viewer-joined",
        p_event_type: "participant_joined",
        p_received_at: expect.any(String),
      },
    });
    expect(mocks.rpcPayloads).toContainEqual({
      functionName: "complete_livekit_webhook_event",
      args: {
        p_event_id: "evt-viewer-joined",
        p_claim_token: "claim-token",
      },
    });
  });

  it("releases the durable event lease when a retryable metric write fails", async () => {
    configureRoom();
    mocks.failUpsert = true;
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({
      id: "evt-metric-retry",
      event: "participant_joined",
      participant: { identity: "credi-viewer-user-3-session" },
    }));

    const response = await POST(request());

    expect(response.status).toBe(503);
    expect(mocks.rpcPayloads).toContainEqual({
      functionName: "release_livekit_webhook_event",
      args: { p_event_id: "evt-metric-retry", p_claim_token: "claim-token" },
    });
    expect(mocks.rpcPayloads.some(call => call.functionName === "complete_livekit_webhook_event")).toBe(false);
  });
  it("persists a late Egress completion after the room has ended without reopening the room", async () => {
    configureRoom({ status: "ended", started_at: "2026-12-07T10:00:00.000Z" });
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({
      id: "evt-egress-ended-after-room-finished",
      event: "egress_ended",
      room: undefined,
      egressInfo: {
        roomName,
        egressId: "EG_credi_test_1234",
        status: "EGRESS_COMPLETE",
        fileResults: [{
          filename: "s3://credi-live-recordings/live/room-1/recording.mp4",
          duration: 125.9,
          size: 987654,
        }],
      },
    }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.updatePayloads[0]).toMatchObject({
      status: "ready",
      storage_path: "live/room-1/recording.mp4",
      duration_seconds: 125,
      size_bytes: 987654,
    });
    expect(mocks.updatePayloads[0].finished_at).toEqual(expect.any(String));
    expect(mocks.updatePayloads[1].status).toBeUndefined();
    expect(mocks.updatePayloads[1].metadata).toMatchObject({ livekit_egress_state: "ended" });
    expect(mocks.rpcPayloads.some(call => call.functionName === "complete_livekit_webhook_event")).toBe(true);
  });
  it("does not count hosts or guests as concurrent viewers", async () => {
    configureRoom();
    mocks.getLiveKitViewerStats.mockResolvedValue({ concurrentViewers: 0, participants: 2 });
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({
      id: "evt-guest-joined",
      event: "participant_joined",
      participant: { identity: "credi-guest-user-2" },
    }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.updatePayloads.find(payload => Object.prototype.hasOwnProperty.call(payload, "viewer_count"))?.viewer_count).toBe(0);
    expect(mocks.insertPayloads.some(payload => payload.event_type === "viewer_joined")).toBe(false);
  });

});
