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
    upsert: vi.fn(async (payload: Record<string, unknown>) => { mocks.upsertPayloads.push(payload); return { error: null }; }),
    update: vi.fn((payload: Record<string, unknown>) => {
      mocks.updatePayloads.push(payload);
      return updateQuery;
    }),
  };
  const supabase = {
    from: vi.fn(() => table),
    rpc: vi.fn(async (functionName: string, args: Record<string, unknown>) => {
      mocks.rpcPayloads.push({ functionName, args });
      return { error: null };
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

  it("acknowledges a duplicate event ID without writing to the room", async () => {
    configureRoom({
      metadata: {
        livekit_room_name: roomName,
        livekit_recent_event_ids: ["evt-duplicate"],
      },
    });
    mocks.verifyLiveKitWebhook.mockResolvedValue(event({ id: "evt-duplicate" }));

    const response = await POST(request());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ success: true, duplicate: true });
    expect(mocks.updatePayloads).toHaveLength(0);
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
    expect(mocks.insertPayloads).toContainEqual(expect.objectContaining({
      room_id: roomId,
      concurrent_viewers: 2,
      viewer_peak: 2,
    }));
    expect(mocks.upsertPayloads).toContainEqual(expect.objectContaining({
      room_id: roomId,
      event_type: "viewer_joined",
      event_key: "evt-viewer-joined",
    }));
    expect(mocks.rpcPayloads).toContainEqual({
      functionName: "record_livekit_webhook_event",
      args: {
        p_room_id: roomId,
        p_event_id: "evt-viewer-joined",
        p_event_type: "participant_joined",
        p_received_at: expect.any(String),
      },
    });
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
