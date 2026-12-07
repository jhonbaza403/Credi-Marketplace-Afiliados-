import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getLiveKitViewerStats, verifyLiveKitWebhook } from "@/lib/livekit/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ignored = () => NextResponse.json({ success: true, ignored: true });

export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > 1_000_000) {
    return NextResponse.json({ success: false, error: "Webhook demasiado grande." }, { status: 413 });
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > 1_000_000) {
    return NextResponse.json({ success: false, error: "Webhook demasiado grande." }, { status: 413 });
  }

  let event;
  try {
    event = await verifyLiveKitWebhook(rawBody, request.headers.get("authorization"));
  } catch {
    console.warn("[credi-livekit-webhook] rejected: invalid signature");
    return NextResponse.json({ success: false, error: "Firma LiveKit inválida." }, { status: 401 });
  }

  const eventType = typeof event.event === "string" ? event.event : "unknown";
  const eventId = typeof event.id === "string" ? event.id : null;
  if (!eventId || eventId.length > 255) {
    return NextResponse.json({ success: false, error: "El evento LiveKit no contiene un identificador válido." }, { status: 400 });
  }
  const egressInfo = event.egressInfo as Record<string, unknown> | undefined;
  const ingressInfo = event.ingressInfo as Record<string, unknown> | undefined;
  // Room/participant events include event.room; Egress/Ingress webhooks carry
  // their room name inside the corresponding provider info object instead.
  const roomNameCandidate = event.room?.name ?? egressInfo?.roomName ?? ingressInfo?.roomName;
  const roomName = typeof roomNameCandidate === "string" ? roomNameCandidate : undefined;
  const ingressId = typeof ingressInfo?.ingressId === "string" ? ingressInfo.ingressId : undefined;
  const egressId = typeof egressInfo?.egressId === "string" ? egressInfo.egressId : undefined;
  const participantIdentity = event.participant?.identity;
  const roomId = roomName?.startsWith("credi-live-") ? roomName.slice("credi-live-".length) : null;

  const supabase = createAdminClient();
  const roomQuery = supabase
    .from("chat_live_rooms")
    .select("id,status,started_at,metadata,viewer_count,viewer_peak")
    .limit(1);

  const { data: room, error: readError } = roomId
    ? await roomQuery.eq("id", roomId).maybeSingle()
    : ingressId
      ? await roomQuery.contains("metadata", { livekit_ingress_id: ingressId }).maybeSingle()
      : egressId
        ? await roomQuery.contains("metadata", { livekit_egress_id: egressId }).maybeSingle()
        : { data: null, error: null };

  if (readError) {
    console.error("[credi-livekit-webhook] room lookup failed", { eventType, eventId });
    return NextResponse.json({ success: false, error: "No fue posible localizar la sala." }, { status: 500 });
  }
  if (!room) {
    console.info("[credi-livekit-webhook] verified event without matching Credi room", {
      eventType,
      eventId,
      hasRoom: Boolean(roomName),
      hasIngress: Boolean(ingressId),
      hasEgress: Boolean(egressId),
    });
    return ignored();
  }

  const metadata = room.metadata && typeof room.metadata === "object"
    ? room.metadata as Record<string, unknown>
    : {};
  const expectedRoomName = `credi-live-${room.id}`;
  if (metadata.livekit_room_name !== expectedRoomName) return ignored();
  if (roomName && roomName !== expectedRoomName) return ignored();

  // Terminal sessions must not be resurrected by delayed participant/source
  // events. Egress completion is the exception: LiveKit may finish uploading the
  // recording after room_finished, and that final event must still mark the replay ready.
  const isEgressLifecycleEvent = ["egress_started", "egress_updated", "egress_ended"].includes(eventType);
  if ((room.status === "ended" || room.status === "cancelled")
    && eventType !== "room_finished"
    && !isEgressLifecycleEvent) {
    return ignored();
  }
  const isExpectedIngress = typeof metadata.livekit_ingress_id === "string"
    && metadata.livekit_ingress_id === ingressId;
  const isExpectedHost = typeof metadata.livekit_host_identity === "string"
    && metadata.livekit_host_identity === participantIdentity;

  const receivedAt = new Date().toISOString();
  const { data: claimData, error: claimError } = await supabase.rpc("claim_livekit_webhook_event", {
    p_room_id: room.id,
    p_event_id: eventId,
    p_event_type: eventType,
    p_received_at: receivedAt,
  });
  if (claimError) {
    console.error("[credi-livekit-webhook] event claim failed", { eventType, eventId, roomId: room.id });
    return NextResponse.json({ success: false, error: "No fue posible reservar el evento LIVE." }, { status: 503 });
  }
  const claim = claimData && typeof claimData === "object" ? claimData as Record<string, unknown> : {};
  if (claim.status === "completed") {
    return NextResponse.json({ success: true, duplicate: true });
  }
  if (claim.status !== "claimed" || typeof claim.claim_token !== "string") {
    // An event with an active lease is being processed elsewhere. Ask LiveKit
    // to retry instead of acknowledging a delivery whose outcome is unknown.
    return NextResponse.json({ success: false, error: "El evento LIVE ya está en procesamiento." }, { status: 503 });
  }
  const claimToken = claim.claim_token;
  const releaseClaim = async () => {
    const { error: releaseError } = await supabase.rpc("release_livekit_webhook_event", {
      p_event_id: eventId,
      p_claim_token: claimToken,
    });
    if (releaseError) {
      console.error("[credi-livekit-webhook] event lease release failed", { eventType, eventId, roomId: room.id });
    }
  };

  const isParticipantPresenceEvent = ["participant_joined", "participant_left", "participant_connection_aborted"].includes(eventType);
  let viewerStats: { concurrentViewers: number; participants: number } | null = null;
  if (isParticipantPresenceEvent) {
    try {
      viewerStats = await getLiveKitViewerStats(expectedRoomName);
    } catch {
      console.error("[credi-livekit-webhook] participant telemetry unavailable", { eventType, eventId, roomId: room.id });
      await releaseClaim();
      return NextResponse.json({ success: false, error: "No fue posible consultar la telemetría de participantes." }, { status: 503 });
    }
  }
  const nextMetadata: Record<string, unknown> = { ...metadata };
  if (eventType === "room_started") nextMetadata.livekit_room_state = "started";
  else if (eventType === "room_finished") nextMetadata.livekit_room_state = "finished";

  if (eventType === "participant_joined") {
    nextMetadata.livekit_last_participant_event = "joined";
    nextMetadata.livekit_last_participant_event_at = receivedAt;
  } else if (eventType === "participant_left") {
    nextMetadata.livekit_last_participant_event = "left";
    nextMetadata.livekit_last_participant_event_at = receivedAt;
  } else if (eventType === "participant_connection_aborted") {
    nextMetadata.livekit_last_participant_event = "connection_aborted";
    nextMetadata.livekit_last_participant_event_at = receivedAt;
  }
  if (participantIdentity?.startsWith("credi-guest-") && isParticipantPresenceEvent) {
    const guestUserId = participantIdentity.slice("credi-guest-".length);
    const joining = eventType === "participant_joined";
    const { error: guestPresenceError } = await supabase.from("chat_live_guests")
      .update(joining
        ? { stage_status: "on_stage", joined_stage_at: receivedAt, left_at: null }
        : { stage_status: "admitted", left_at: receivedAt })
      .eq("room_id", room.id)
      .eq("user_id", guestUserId)
      .in("stage_status", ["admitted", "on_stage"]);
    if (guestPresenceError) {
      console.error("[credi-livekit-webhook] guest presence sync failed", { eventType, eventId, roomId: room.id });
      await releaseClaim();
      return NextResponse.json({ success: false, error: "No fue posible sincronizar el estado del invitado." }, { status: 503 });
    }
  }

  if (eventType === "egress_started") nextMetadata.livekit_egress_state = "recording";
  else if (eventType === "egress_updated") nextMetadata.livekit_egress_state = "updating";
  else if (eventType === "egress_ended") {
    nextMetadata.livekit_egress_state = "ended";
    nextMetadata.livekit_egress_ended_at = receivedAt;
  }

  if (egressId && ["egress_started", "egress_updated", "egress_ended"].includes(eventType)) {
    const fileResults = Array.isArray(egressInfo?.fileResults) ? egressInfo.fileResults as Array<Record<string, unknown>> : [];
    const firstFile = fileResults[0];
    const fileName = typeof firstFile?.filename === "string" ? firstFile.filename : null;
    const egressFailed = Boolean(egressInfo?.error);
    const recordingStatus = eventType === "egress_started" ? "recording"
      : eventType === "egress_updated" ? "processing"
      : egressFailed ? "failed" : fileName ? "ready" : "failed";
    const recordingUpdate: Record<string, unknown> = {
      status: recordingStatus,
      metadata: { egress_status: egressInfo?.status ?? null, egress_error: egressInfo?.error ?? null },
    };
    if (fileName) recordingUpdate.storage_path = fileName.replace(/^s3:\/\/[^/]+\//, "");
    if (eventType === "egress_ended") recordingUpdate.finished_at = receivedAt;
    if (typeof firstFile?.duration === "number") recordingUpdate.duration_seconds = Math.floor(firstFile.duration);
    if (typeof firstFile?.size === "number") recordingUpdate.size_bytes = firstFile.size;
    const { error: recordingError } = await supabase.from("chat_live_recordings").update(recordingUpdate).eq("room_id", room.id).eq("egress_id", egressId);
    if (recordingError) {
      console.error("[credi-livekit-webhook] recording sync failed", { eventType, egressId, roomId: room.id });
      await releaseClaim();
      return NextResponse.json({ success: false, error: "No fue posible sincronizar la grabación." }, { status: 500 });
    }
  }

  const sourceStarted =
    (eventType === "ingress_started" && isExpectedIngress) ||
    (eventType === "track_published" && isExpectedHost);
  if (sourceStarted) nextMetadata.livekit_transport_state = "publishing";

  const updates: Record<string, unknown> = { metadata: nextMetadata };
  if (viewerStats) {
    updates.viewer_count = viewerStats.concurrentViewers;
    updates.viewer_peak = Math.max(Number(room.viewer_peak ?? 0), viewerStats.concurrentViewers);
  }
  if (sourceStarted) {
    updates.status = "live";
    if (!room.started_at) updates.started_at = receivedAt;
  } else if (
    (eventType === "ingress_ended" && isExpectedIngress) ||
    ((eventType === "participant_left" || eventType === "participant_connection_aborted") && isExpectedHost)
  ) {
    if (room.status === "live") updates.status = "scheduled";
    nextMetadata.livekit_transport_state = "awaiting-source";
  } else if (eventType === "room_finished") {
    updates.status = "ended";
    updates.ended_at = receivedAt;
    nextMetadata.livekit_transport_state = "ended";
  }

  // Compare-and-set: a concurrent host End/Cancel changes status and makes this
  // update affect zero rows instead of resurrecting a terminal session.
  const { data: updatedRoom, error: updateError } = await supabase
    .from("chat_live_rooms")
    .update(updates)
    .eq("id", room.id)
    .eq("status", room.status)
    .select("id")
    .maybeSingle();

  if (updateError) {
    console.error("[credi-livekit-webhook] room update failed", { eventType, eventId, roomId: room.id });
    await releaseClaim();
    return NextResponse.json({ success: false, error: "No fue posible sincronizar el estado LIVE." }, { status: 500 });
  }
  if (!updatedRoom) {
    const { error: completionError } = await supabase.rpc("complete_livekit_webhook_event", {
      p_event_id: eventId,
      p_claim_token: claimToken,
    });
    if (completionError) {
      console.error("[credi-livekit-webhook] stale event completion failed", { eventType, eventId, roomId: room.id });
      await releaseClaim();
      return NextResponse.json({ success: false, error: "No fue posible confirmar el evento LIVE." }, { status: 503 });
    }
    console.info("[credi-livekit-webhook] stale event ignored after concurrent room transition", { eventType, eventId, roomId: room.id });
    return ignored();
  }

  if (viewerStats) {
    const { error: snapshotError } = await supabase.from("chat_live_metric_snapshots").upsert({
      room_id: room.id,
      event_id: eventId,
      captured_at: receivedAt,
      concurrent_viewers: viewerStats.concurrentViewers,
      viewer_peak: Math.max(Number(room.viewer_peak ?? 0), viewerStats.concurrentViewers),
    }, { onConflict: "event_id", ignoreDuplicates: true });
    if (snapshotError) {
      console.error("[credi-livekit-webhook] metric snapshot write failed", { eventType, eventId, roomId: room.id });
      await releaseClaim();
      return NextResponse.json({ success: false, error: "No fue posible guardar la métrica LIVE." }, { status: 503 });
    }
    if (eventId && participantIdentity?.startsWith("credi-viewer-")) {
      const { error: metricEventError } = await supabase.from("chat_live_metric_events").upsert({
        room_id: room.id,
        event_type: eventType === "participant_joined" ? "viewer_joined" : "viewer_left",
        event_key: eventId,
        metadata: { participant_identity: participantIdentity },
      }, { onConflict: "room_id,event_key", ignoreDuplicates: true });
      if (metricEventError) {
        console.error("[credi-livekit-webhook] metric event write failed", { eventType, eventId, roomId: room.id });
        await releaseClaim();
        return NextResponse.json({ success: false, error: "No fue posible guardar el evento de audiencia." }, { status: 503 });
      }
    }
  }

  const { error: completionError } = await supabase.rpc("complete_livekit_webhook_event", {
    p_event_id: eventId,
    p_claim_token: claimToken,
  });
  if (completionError) {
    console.error("[credi-livekit-webhook] event completion failed", { eventType, eventId, roomId: room.id });
    await releaseClaim();
    return NextResponse.json({ success: false, error: "No fue posible confirmar el evento LIVE." }, { status: 503 });
  }

  console.info("[credi-livekit-webhook] accepted", { eventType, eventId, roomId: room.id });
  return NextResponse.json({ success: true, event: eventType });
}
