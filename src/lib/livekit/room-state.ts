export type LiveRoomProjection = {
  status: string;
  started_at: string | null;
  stream_provider: string;
  playback_url?: string | null;
};

/**
 * Only rooms whose provider has a server-confirmed media transport may remain
 * visibly live in the host's control-room list. External/unknown providers
 * fail closed until a verified transport is linked.
 */
export function normalizeHostLiveRoom<T extends LiveRoomProjection>(room: T): T {
  const hasVerifiedProvider =
    room.stream_provider === "cloudflare_stream" || room.stream_provider === "livekit";

  if (room.status === "live" && !hasVerifiedProvider) {
    return { ...room, status: "scheduled", started_at: null };
  }

  return room;
}

/**
 * LiveKit supplies playback through its authenticated viewer token instead of
 * a persisted HLS URL. Cloudflare discovery still requires an actual playback URL.
 */
export function isDiscoverableLiveRoom(
  room: LiveRoomProjection,
): boolean {
  if (room.status !== "live") return false;
  if (room.stream_provider === "livekit") return true;
  return room.stream_provider === "cloudflare_stream" && Boolean(room.playback_url);
}
