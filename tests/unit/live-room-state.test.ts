import { describe, expect, it } from "vitest";
import { isDiscoverableLiveRoom, normalizeHostLiveRoom } from "@/lib/livekit/room-state";

const room = (overrides: Record<string, unknown> = {}) => ({
  id: "room-1",
  status: "live",
  started_at: "2026-12-08T18:00:00.000Z",
  stream_provider: "livekit",
  playback_url: null as string | null,
  ...overrides,
});

describe("normalizeHostLiveRoom", () => {
  it("preserves a webhook-confirmed LiveKit live state without an HLS URL", () => {
    const live = room({ stream_provider: "livekit", playback_url: null });
    expect(normalizeHostLiveRoom(live)).toEqual(live);
  });

  it("preserves a Cloudflare Stream live state", () => {
    const live = room({ stream_provider: "cloudflare_stream", playback_url: "https://cdn.example/live.m3u8" });
    expect(normalizeHostLiveRoom(live)).toEqual(live);
  });

  it("fails closed for an unknown or external provider", () => {
    expect(normalizeHostLiveRoom(room({ stream_provider: "external" }))).toMatchObject({
      status: "scheduled",
      started_at: null,
    });
  });

  it("does not rewrite a scheduled room", () => {
    const scheduled = room({ status: "scheduled", started_at: null });
    expect(normalizeHostLiveRoom(scheduled)).toEqual(scheduled);
  });
});

describe("isDiscoverableLiveRoom", () => {
  it("discovers active LiveKit rooms using token-based playback", () => {
    expect(isDiscoverableLiveRoom(room({ stream_provider: "livekit", playback_url: null }))).toBe(true);
  });

  it("discovers Cloudflare rooms only when a playback URL exists", () => {
    expect(isDiscoverableLiveRoom(room({
      stream_provider: "cloudflare_stream",
      playback_url: "https://cdn.example/live.m3u8",
    }))).toBe(true);
    expect(isDiscoverableLiveRoom(room({ stream_provider: "cloudflare_stream", playback_url: null }))).toBe(false);
  });

  it("does not discover unknown providers or inactive rooms", () => {
    expect(isDiscoverableLiveRoom(room({ stream_provider: "external" }))).toBe(false);
    expect(isDiscoverableLiveRoom(room({ status: "scheduled", stream_provider: "livekit" }))).toBe(false);
  });
});
