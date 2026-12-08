import "server-only";

import { IngressClient, AccessToken, RoomServiceClient, WebhookReceiver, EgressClient, EncodedFileType, FileOutput, Output, StartEgressRequest, StorageConfig, S3Upload, TemplateSource } from "livekit-server-sdk";
import { IngressInput } from "@livekit/protocol";
import { hasValidLiveKitConfiguration } from "@/lib/livekit/config";

type LiveKitConfig = {
  serverUrl: string;
  apiHost: string;
  apiKey: string;
  apiSecret: string;
};

function getConfig(): LiveKitConfig {
  const rawUrl = process.env.LIVEKIT_URL?.trim();
  const apiKey = process.env.LIVEKIT_API_KEY?.trim();
  const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();

  if (!rawUrl || !apiKey || !apiSecret) {
    throw new Error("LIVEKIT_NOT_CONFIGURED");
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("LIVEKIT_URL_INVALID");
  }

  if (parsed.protocol !== "wss:" && parsed.protocol !== "ws:" && parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("LIVEKIT_URL_INVALID");
  }
  if (process.env.NODE_ENV === "production" && (parsed.protocol === "ws:" || parsed.protocol === "http:")) {
    throw new Error("LIVEKIT_TLS_REQUIRED");
  }
  if (parsed.username || parsed.password) {
    throw new Error("LIVEKIT_URL_INVALID");
  }

  const serverUrl = parsed.toString().replace(/\/$/, "");
  const apiHost = new URL(serverUrl);
  apiHost.protocol = apiHost.protocol === "wss:" ? "https:" : apiHost.protocol === "ws:" ? "http:" : apiHost.protocol;

  return { serverUrl, apiHost: apiHost.toString().replace(/\/$/, ""), apiKey, apiSecret };
}

export function isLiveKitConfigured(): boolean {
  return hasValidLiveKitConfiguration(process.env);
}

export function liveKitServerUrl(): string {
  return getConfig().serverUrl;
}

export async function createLiveKitAccessToken(input: {
  roomName: string;
  identity: string;
  displayName: string;
  canPublish: boolean;
  canSubscribe: boolean;
  ttl?: string;
}): Promise<string> {
  const { apiKey, apiSecret } = getConfig();
  const accessToken = new AccessToken(apiKey, apiSecret, {
    identity: input.identity,
    name: input.displayName,
    ttl: input.ttl ?? "10m",
  });

  accessToken.addGrant({
    roomJoin: true,
    room: input.roomName,
    canPublish: input.canPublish,
    canSubscribe: input.canSubscribe,
    canPublishData: input.canPublish,
  });

  return accessToken.toJwt();
}

export async function createOrFindObsWhipIngress(
  input: {
    roomId: string;
    roomName: string;
    roomTitle: string;
    ownerId: string;
    existingIngressId?: string;
  },
  options: { rotate?: boolean } = {},
): Promise<{ ingressId: string; participantIdentity: string; url: string; streamKey: string; created: boolean }> {
  const { apiHost, apiKey, apiSecret } = getConfig();
  const client = new IngressClient(apiHost, apiKey, apiSecret);
  const baseIdentity = `credi-obs-${input.roomId}`;
  const existingItems = await client.listIngress({ roomName: input.roomName });
  const existing =
    (input.existingIngressId
      ? existingItems.find((item) => item.ingressId === input.existingIngressId)
      : undefined) ??
    existingItems.find((item) => item.participantIdentity === baseIdentity);

  let ingress = existing;
  let created = false;
  let participantIdentity = existing?.participantIdentity || baseIdentity;

  if (options.rotate) {
    // Provision first, then invalidate the old key. Roll back the new endpoint
    // if the old endpoint cannot be removed, avoiding a half-rotated state.
    participantIdentity = `${baseIdentity}-${crypto.randomUUID().slice(0, 8)}`;
    const nextIngress = await client.createIngress(IngressInput.WHIP_INPUT, {
      name: `Credi LIVE OBS · ${input.roomTitle.slice(0, 80)}`,
      roomName: input.roomName,
      participantIdentity,
      participantName: "Credi LIVE · OBS",
      participantMetadata: JSON.stringify({
        module: "CREDI-LIVE",
        roomId: input.roomId,
        ownerId: input.ownerId,
        source: "obs-whip",
      }),
      enableTranscoding: true,
    });

    if (existing?.ingressId) {
      try {
        await client.deleteIngress(existing.ingressId);
      } catch (error) {
        await client.deleteIngress(nextIngress.ingressId).catch(() => undefined);
        throw error;
      }
    }
    ingress = nextIngress;
    created = true;
  } else if (!ingress) {
    ingress = await client.createIngress(IngressInput.WHIP_INPUT, {
      name: `Credi LIVE OBS · ${input.roomTitle.slice(0, 80)}`,
      roomName: input.roomName,
      participantIdentity,
      participantName: "Credi LIVE · OBS",
      participantMetadata: JSON.stringify({
        module: "CREDI-LIVE",
        roomId: input.roomId,
        ownerId: input.ownerId,
        source: "obs-whip",
      }),
      enableTranscoding: true,
    });
    created = true;
  }

  if (!ingress.ingressId || !ingress.url || !ingress.streamKey) {
    throw new Error("LIVEKIT_WHIP_CREDENTIALS_UNAVAILABLE");
  }

  return {
    ingressId: ingress.ingressId,
    participantIdentity,
    url: ingress.url,
    streamKey: ingress.streamKey,
    created,
  };
}

export async function deleteLiveKitIngress(ingressId: string): Promise<void> {
  const { apiHost, apiKey, apiSecret } = getConfig();
  const client = new IngressClient(apiHost, apiKey, apiSecret);
  await client.deleteIngress(ingressId);
}

export async function endLiveKitSession(input: {
  roomName: string;
  ingressId?: string | null;
  hostIdentity?: string | null;
}): Promise<void> {
  const { apiHost, apiKey, apiSecret } = getConfig();
  const roomService = new RoomServiceClient(apiHost, apiKey, apiSecret);
  const ingressClient = new IngressClient(apiHost, apiKey, apiSecret);

  // Revoke known publisher credentials and every active participant before
  // deleting the room. LiveKit Cloud accepts revokeTokenTs for disconnected identities.
  const revokeAt = Math.floor(Date.now() / 1000);
  const activeRooms = await roomService.listRooms([input.roomName]);
  if (activeRooms.some((room) => room.name === input.roomName)) {
    const participants = await roomService.listParticipants(input.roomName);
    for (const participant of participants) {
      await roomService.removeParticipant(input.roomName, participant.identity, { revokeTokenTs: BigInt(revokeAt) });
    }
    if (input.hostIdentity && !participants.some((item) => item.identity === input.hostIdentity)) {
      await roomService.removeParticipant(input.roomName, input.hostIdentity, { revokeTokenTs: BigInt(revokeAt) });
    }
    await roomService.deleteRoom(input.roomName);
  } else if (input.hostIdentity) {
    // A publisher token can exist before the first participant creates a room.
    // Create an empty room briefly so LiveKit Cloud can apply the revocation cutoff.
    await roomService.createRoom({ name: input.roomName });
    await roomService.removeParticipant(input.roomName, input.hostIdentity, { revokeTokenTs: BigInt(revokeAt) });
    await roomService.deleteRoom(input.roomName);
  }

  // Deleting the ingress invalidates the OBS WHIP endpoint for future sends.
  if (input.ingressId) {
    await ingressClient.deleteIngress(input.ingressId);
  }
}

export async function verifyLiveKitWebhook(rawBody: string, authorization: string | null) {
  if (!authorization) throw new Error("LIVEKIT_WEBHOOK_AUTH_MISSING");
  const { apiKey, apiSecret } = getConfig();
  const receiver = new WebhookReceiver(apiKey, apiSecret);
  return receiver.receive(rawBody, authorization);
}


export async function removeLiveKitParticipant(roomName: string, identity: string): Promise<void> {
  const { apiHost, apiKey, apiSecret } = getConfig();
  const roomService = new RoomServiceClient(apiHost, apiKey, apiSecret);
  await roomService.removeParticipant(roomName, identity, { revokeTokenTs: BigInt(Math.floor(Date.now() / 1000)) });
}

export async function removeLiveKitParticipantsForUser(roomName: string, userId: string): Promise<number> {
  const { apiHost, apiKey, apiSecret } = getConfig();
  const roomService = new RoomServiceClient(apiHost, apiKey, apiSecret);
  const participants = await roomService.listParticipants(roomName);
  const guestIdentity = `credi-guest-${userId}`;
  const activeViewerIdentities = participants
    .map(participant => participant.identity)
    .filter(identity => identity.startsWith(`credi-viewer-${userId}-`));
  const identities = [...new Set([guestIdentity, ...activeViewerIdentities])];
  const revokedAt = BigInt(Math.floor(Date.now() / 1000));
  await Promise.all(identities.map(identity =>
    roomService.removeParticipant(roomName, identity, { revokeTokenTs: revokedAt }),
  ));
  return identities.length;
}

export async function getLiveKitViewerStats(roomName: string): Promise<{ concurrentViewers: number; participants: number }> {
  const { apiHost, apiKey, apiSecret } = getConfig();
  const roomService = new RoomServiceClient(apiHost, apiKey, apiSecret);
  const participants = await roomService.listParticipants(roomName);
  return {
    concurrentViewers: participants.filter(participant => participant.identity.startsWith("credi-viewer-")).length,
    participants: participants.length,
  };
}


function getR2RecordingConfig() {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID?.trim();
  const accessKey = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim();
  const secret = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.CLOUDFLARE_R2_BUCKET?.trim();
  const region = process.env.CLOUDFLARE_R2_REGION?.trim() || "auto";
  if (!accountId || !accessKey || !secret || !bucket) {
    throw new Error("LIVEKIT_EGRESS_STORAGE_NOT_CONFIGURED");
  }
  return {
    accessKey,
    secret,
    bucket,
    region,
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  };
}

export async function startLiveKitRoomRecording(roomName: string, roomId: string) {
  const { apiHost, apiKey, apiSecret } = getConfig();
  const storage = getR2RecordingConfig();
  const client = new EgressClient(apiHost, apiKey, apiSecret);
  const filepath = `credi-live/${roomId}/${crypto.randomUUID()}.mp4`;
  const s3 = new S3Upload({
    accessKey: storage.accessKey,
    secret: storage.secret,
    bucket: storage.bucket,
    region: storage.region,
    endpoint: storage.endpoint,
    forcePathStyle: true,
  });
  const request = new StartEgressRequest({
    roomName,
    source: {
      case: "template",
      value: new TemplateSource({ layout: "grid" }),
    },
    outputs: [
      new Output({
        config: {
          case: "file",
          value: new FileOutput({ fileType: EncodedFileType.MP4, filepath }),
        },
      }),
    ],
    storage: new StorageConfig({
      provider: { case: "s3", value: s3 },
    }),
  });
  return client.startEgress(request);
}

export async function stopLiveKitRecording(egressId: string) {
  const { apiHost, apiKey, apiSecret } = getConfig();
  const client = new EgressClient(apiHost, apiKey, apiSecret);
  return client.stopEgress(egressId);
}
