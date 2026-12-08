import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createBearerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSameOrigin } from "@/lib/security/csrf";
import { requireApiAccountAccess } from "@/lib/auth/api-account-access";
import { distributedRateLimit } from "@/lib/security/rate-limit";
import { getRequestIp } from "@/lib/security/auth";
import { startLiveKitRoomRecording, stopLiveKitRecording } from "@/lib/livekit/server";
import { createPrivateR2PlaybackUrl } from "@/lib/livekit/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("guest.invite"), roomId: z.string().uuid(), email: z.string().email().max(320).optional(), userId: z.string().uuid().optional() }).refine(v => !!v.email || !!v.userId),
  z.object({ action: z.literal("guest.accept"), inviteToken: z.string().regex(/^[a-f0-9]{64}$/i) }),
  z.object({ action: z.literal("guest.revoke"), roomId: z.string().uuid(), inviteId: z.string().uuid() }),
  z.object({ action: z.literal("guest.admit"), roomId: z.string().uuid(), guestId: z.string().uuid(), admitted: z.boolean() }),
  z.object({ action: z.literal("poll.create"), roomId: z.string().uuid(), question: z.string().trim().min(3).max(500), options: z.array(z.string().trim().min(1).max(200)).min(2).max(12), allowMultiple: z.boolean().default(false) }),
  z.object({ action: z.literal("poll.publish"), roomId: z.string().uuid(), pollId: z.string().uuid() }),
  z.object({ action: z.literal("poll.close"), roomId: z.string().uuid(), pollId: z.string().uuid() }),
  z.object({ action: z.literal("poll.vote"), roomId: z.string().uuid(), pollId: z.string().uuid(), optionId: z.string().uuid() }),
  z.object({ action: z.literal("question.ask"), roomId: z.string().uuid(), question: z.string().trim().min(3).max(1200) }),
  z.object({ action: z.literal("question.moderate"), roomId: z.string().uuid(), questionId: z.string().uuid(), status: z.enum(["approved","hidden"]), pinned: z.boolean().optional() }),
  z.object({ action: z.literal("question.answer"), roomId: z.string().uuid(), questionId: z.string().uuid(), answer: z.string().trim().min(1).max(2000) }),
  z.object({ action: z.literal("scene.create"), roomId: z.string().uuid(), name: z.string().trim().min(1).max(120) }),
  z.object({ action: z.literal("scene.activate"), roomId: z.string().uuid(), sceneId: z.string().uuid() }),
  z.object({ action: z.literal("scene.source.add"), roomId: z.string().uuid(), sceneId: z.string().uuid(), sourceType: z.enum(["camera","screen","image","video","browser","text","guest"]), label: z.string().trim().min(1).max(120), config: z.record(z.string(), z.unknown()).default({}) }),
  z.object({ action: z.literal("scene.source.toggle"), roomId: z.string().uuid(), sourceId: z.string().uuid(), enabled: z.boolean() }),
  z.object({ action: z.literal("scene.source.remove"), roomId: z.string().uuid(), sourceId: z.string().uuid() }),
  z.object({ action: z.literal("moderation.apply"), roomId: z.string().uuid(), actionType: z.enum(["timeout","ban","unban","delete_message","block_keyword","unblock_keyword"]), targetUserId: z.string().uuid().optional(), messageId: z.string().uuid().optional(), keyword: z.string().trim().min(1).max(80).optional(), reason: z.string().max(1000).optional(), durationSeconds: z.number().int().min(1).max(604800).optional() }).refine(v => v.actionType === "delete_message" ? !!v.messageId : ["block_keyword","unblock_keyword"].includes(v.actionType) ? !!v.keyword : !!v.targetUserId),
  z.object({ action: z.literal("moderation.audit"), roomId: z.string().uuid(), targetUserId: z.string().uuid().optional(), actionType: z.enum(["timeout","ban","unban","delete_message","approve_question","hide_question","remove_guest","admit_guest","block_keyword","unblock_keyword"]), reason: z.string().max(1000).optional(), durationSeconds: z.number().int().min(1).max(604800).optional(), metadata: z.record(z.string(), z.unknown()).default({}) }),
  z.object({ action: z.literal("metric.track"), roomId: z.string().uuid(), eventType: z.enum(["viewer_joined","viewer_left","reaction","message","product_click","question","poll_vote","guest_joined","stream_started","stream_ended"]), eventKey: z.string().max(200).optional(), value: z.number().finite().optional(), metadata: z.record(z.string(), z.unknown()).default({}) }),
  z.object({ action: z.literal("recording.start"), roomId: z.string().uuid() }),
  z.object({ action: z.literal("recording.stop"), roomId: z.string().uuid(), egressId: z.string().min(4).max(160) }),
]);

const fail = (error: string, status: number, code: string) =>
  NextResponse.json({ success: false, error, code }, { status, headers: { "Cache-Control": "no-store" } });

async function auth(request: Request) {
  const bearer = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  const supabase = bearer ? createBearerClient(bearer) : await createClient();
  const { data: { user }, error } = bearer ? await supabase.auth.getUser(bearer) : await supabase.auth.getUser();
  return { supabase, user, error, bearer };
}

async function ownedRoom(supabase: Awaited<ReturnType<typeof createClient>>, roomId: string, userId: string) {
  const { data, error } = await supabase.from("chat_live_rooms").select("id,host_user_id,status,viewer_count,viewer_peak,started_at,ended_at,title,metadata,stream_provider").eq("id", roomId).eq("host_user_id", userId).maybeSingle();
  if (error) throw new Error("LIVE_ROOM_LOOKUP_FAILED");
  if (!data) throw new Error("LIVE_ROOM_FORBIDDEN");
  return data;
}

export async function GET(request: Request) {
  try {
    const { supabase, user, error } = await auth(request);
    if (error || !user) return fail("Debes iniciar sesión.", 401, "UNAUTHENTICATED");
    const access = await requireApiAccountAccess(supabase, user.id);
    if (!access.ok) return fail("La cuenta no cumple los requisitos de seguridad.", access.status, access.code);
    const roomId = new URL(request.url).searchParams.get("roomId");
    if (!roomId || !z.string().uuid().safeParse(roomId).success) return fail("roomId no válido.", 400, "INVALID_ROOM");
    if (new URL(request.url).searchParams.get("guest") === "1") {
      const { data: guest, error: guestError } = await supabase
        .from("chat_live_guests")
        .select("id,room_id,stage_status,admitted_at,joined_stage_at")
        .eq("room_id", roomId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (guestError) return fail("No fue posible consultar tu estado de invitado.", 503, "LIVE_GUEST_STATUS_UNAVAILABLE");
      if (!guest) return fail("No tienes una invitación aceptada para esta sala.", 404, "LIVE_GUEST_NOT_FOUND");
      return NextResponse.json({ success: true, guest }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (new URL(request.url).searchParams.get("audience") === "1") {
      const { data: audienceRoom, error: audienceRoomError } = await supabase
        .from("chat_live_rooms")
        .select("id,title,status,viewer_count,viewer_peak,stream_provider")
        .eq("id", roomId)
        .eq("status", "live")
        .maybeSingle();
      if (audienceRoomError || !audienceRoom) return fail("La sala no está disponible para espectadores.", 404, "LIVE_AUDIENCE_ROOM_UNAVAILABLE");
      const [{ data: audiencePolls, error: pollsError }, { data: audienceQuestions, error: questionsError }] = await Promise.all([
        supabase.from("chat_live_polls").select("id,question,status,allow_multiple,opened_at").eq("room_id", roomId).eq("status", "open").order("opened_at", { ascending: false }),
        supabase.from("chat_live_questions").select("id,question,status,answer,answered_at,created_at").eq("room_id", roomId).in("status", ["approved", "answered"]).order("created_at", { ascending: false }).limit(50),
      ]);
      if (pollsError || questionsError) return fail("No fue posible cargar la participación LIVE.", 503, "LIVE_AUDIENCE_DATA_UNAVAILABLE");
      const pollIds = (audiencePolls ?? []).map(poll => poll.id);
      const [{ data: audienceOptions, error: optionsError }, { data: myVotes, error: votesError }] = pollIds.length
        ? await Promise.all([
            supabase.from("chat_live_poll_options").select("id,poll_id,label,position").in("poll_id", pollIds).order("position"),
            supabase.from("chat_live_poll_votes").select("poll_id,option_id").eq("user_id", user.id).in("poll_id", pollIds),
          ])
        : [{ data: [], error: null }, { data: [], error: null }];
      if (optionsError || votesError) return fail("No fue posible cargar las opciones de participación.", 503, "LIVE_AUDIENCE_OPTIONS_UNAVAILABLE");
      return NextResponse.json({ success: true, audience: true, room: audienceRoom, polls: audiencePolls ?? [], options: audienceOptions ?? [], myVotes: myVotes ?? [], questions: audienceQuestions ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
    }
    const room = await ownedRoom(supabase, roomId, user.id);
    const queries = [
      supabase.from("chat_live_guest_invites").select("*").eq("room_id", roomId).order("created_at", { ascending: false }).limit(100),
      supabase.from("chat_live_guests").select("*").eq("room_id", roomId).order("created_at", { ascending: false }).limit(100),
      supabase.from("chat_live_polls").select("*").eq("room_id", roomId).order("created_at", { ascending: false }).limit(100),
      supabase.from("chat_live_questions").select("*").eq("room_id", roomId).order("created_at", { ascending: false }).limit(100),
      supabase.from("chat_live_scenes").select("*").eq("room_id", roomId).order("position").limit(100),
      supabase.from("chat_live_recordings").select("*").eq("room_id", roomId).order("created_at", { ascending: false }).limit(100),
      supabase.from("chat_live_metric_snapshots").select("*").eq("room_id", roomId).order("captured_at", { ascending: false }).limit(100),
      supabase.from("chat_live_moderation_actions").select("*").eq("room_id", roomId).order("created_at", { ascending: false }).limit(100),
    ];
    const results = await Promise.all(queries);
    const failed = results.find(result => result.error);
    if (failed?.error) return fail("No fue posible cargar los módulos LIVE. Comprueba que la migración de Studio esté aplicada en el entorno de desarrollo.", 503, "STUDIO_SCHEMA_UNAVAILABLE");
    const [invites, guests, polls, questions, scenes, rawRecordings, metrics, moderation] = results.map(result => result.data ?? []);
    const recordings = await Promise.all(rawRecordings.map(async (recording: Record<string, unknown>) => {
      if (recording.status !== "ready" || typeof recording.storage_path !== "string") return recording;
      try {
        return { ...recording, signed_playback_url: await createPrivateR2PlaybackUrl(recording.storage_path) };
      } catch {
        return { ...recording, signed_playback_url: null };
      }
    }));
    const [{ data: chatMessages, error: chatMessagesError }, { data: blockedKeywords, error: blockedKeywordsError }, { data: restrictions, error: restrictionsError }] = await Promise.all([
      supabase.from("chat_live_messages").select("id,sender_id,body,created_at").eq("room_id", roomId).is("deleted_at", null).order("created_at", { ascending: false }).limit(40),
      supabase.from("chat_live_blocked_keywords").select("keyword").eq("room_id", roomId).order("keyword"),
      supabase.from("chat_live_moderation_restrictions").select("id,user_id,restriction_type,expires_at,reason,created_at").eq("room_id", roomId).order("created_at", { ascending: false }).limit(100),
    ]);
    if (chatMessagesError || blockedKeywordsError || restrictionsError) return fail("No fue posible cargar los controles de moderación.", 503, "MODERATION_DATA_UNAVAILABLE");
    const pollIds = polls.map((poll: { id: string }) => poll.id);
    const [{ data: pollOptions, error: pollOptionsError }, { data: pollVotes, error: pollVotesError }] = pollIds.length
      ? await Promise.all([
          supabase.from("chat_live_poll_options").select("*").in("poll_id", pollIds).order("position"),
          supabase.from("chat_live_poll_votes").select("poll_id,option_id").in("poll_id", pollIds),
        ])
      : [{ data: [], error: null }, { data: [], error: null }];
    if (pollOptionsError || pollVotesError) return fail("No fue posible cargar los resultados de encuestas.", 503, "POLL_RESULTS_UNAVAILABLE");
    const pollResults = (pollOptions ?? []).map((option: { id: string; poll_id: string; label: string; position: number }) => ({
      ...option,
      votes: (pollVotes ?? []).filter((vote: { option_id: string }) => vote.option_id === option.id).length,
    }));
    const sceneIds = scenes.map((scene: { id: string }) => scene.id);
    const { data: sources, error: sourceError } = sceneIds.length
      ? await supabase.from("chat_live_scene_sources").select("*").in("scene_id", sceneIds).order("position")
      : { data: [], error: null };
    if (sourceError) return fail("No fue posible cargar las fuentes de producción.", 503, "SCENE_SOURCES_UNAVAILABLE");
    return NextResponse.json({
      success: true,
      room,
      recordingEnabled: process.env.CREDI_LIVE_R2_RECORDING_ENABLED === "true",
      invites,
      guests,
      polls,
      pollResults,
      questions,
      scenes,
      sources: sources ?? [],
      recordings,
      metrics,
      moderation,
      chatMessages: chatMessages ?? [],
      blockedKeywords: blockedKeywords ?? [],
      restrictions: restrictions ?? [],
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const code = error instanceof Error ? error.message : "STUDIO_LOAD_FAILED";
    return fail(code === "LIVE_ROOM_FORBIDDEN" ? "No tienes acceso de anfitrión a esta sala." : "No fue posible cargar Credi LIVE Studio.", code === "LIVE_ROOM_FORBIDDEN" ? 403 : 500, code);
  }
}

export async function POST(request: Request) {
  try {
    const { supabase, user, error, bearer } = await auth(request);
    if (!bearer && !isSameOrigin(request)) return fail("Origen no autorizado.", 403, "CSRF_VALIDATION_FAILED");
    if (error || !user) return fail("Debes iniciar sesión.", 401, "UNAUTHENTICATED");
    const access = await requireApiAccountAccess(supabase, user.id);
    if (!access.ok) return fail("La cuenta no cumple los requisitos de seguridad.", access.status, access.code);
    const rate = await distributedRateLimit(supabase, "live-studio:" + user.id + ":" + getRequestIp(request), { limit: 60, windowMs: 60_000 });
    if (!rate.success) return fail("Demasiadas solicitudes.", 429, "RATE_LIMITED");
    const parsed = actionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("La operación o sus datos no son válidos.", 400, "INVALID_STUDIO_ACTION");
    const input = parsed.data;
    if (input.action === "guest.accept") {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input.inviteToken));
      const tokenHash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
      const { data, error: acceptError } = await supabase.rpc("credi_live_accept_guest_invite", { p_token_hash: tokenHash });
      if (acceptError || !data) return fail("La invitación no existe, expiró o no corresponde a tu cuenta.", 403, "GUEST_INVITE_INVALID");
      return NextResponse.json({ success: true, result: data }, { headers: { "Cache-Control": "no-store" } });
    }
    const publicAction = input.action === "poll.vote" || input.action === "question.ask" || input.action === "metric.track";
    if (publicAction) {
      const { data: restriction, error: restrictionError } = await supabase
        .from("chat_live_moderation_restrictions")
        .select("restriction_type,expires_at")
        .eq("room_id", input.roomId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (restrictionError) throw new Error("MODERATION_STATUS_UNAVAILABLE");
      const restricted = restriction?.restriction_type === "ban"
        || (restriction?.restriction_type === "timeout" && restriction.expires_at && new Date(restriction.expires_at).getTime() > Date.now());
      if (restricted) return fail("Tu participación está temporalmente restringida por la moderación de esta sala.", 403, "LIVE_PARTICIPATION_RESTRICTED");
    }
    const room = publicAction
      ? await (async () => {
          const { data, error: roomError } = await supabase.from("chat_live_rooms").select("id,host_user_id,status,viewer_count,viewer_peak,started_at,ended_at,title,stream_provider").eq("id", input.roomId).maybeSingle();
          if (roomError || !data) throw new Error("LIVE_ROOM_LOOKUP_FAILED");
          if (data.status !== "live") throw new Error("LIVE_ROOM_NOT_LIVE");
          return data;
        })()
      : await ownedRoom(supabase, input.roomId, user.id);
    let result: unknown = null;

    switch (input.action) {
      case "guest.invite": {
        const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
        const tokenHash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
        const { data, error: insertError } = await supabase.from("chat_live_guest_invites").insert({ room_id: input.roomId, inviter_id: user.id, invitee_email: input.email ?? null, invitee_user_id: input.userId ?? null, token_hash: tokenHash }).select("id,status,expires_at").single();
        if (insertError) throw new Error("GUEST_INVITE_CREATE_FAILED");
        result = { invite: data, inviteToken: token, inviteUrl: new URL("/live/guest?invite=" + token, request.url).toString() };
        break;
      }
      case "guest.revoke": {
        const { data, error: updateError } = await supabase.from("chat_live_guest_invites").update({ status: "revoked", responded_at: new Date().toISOString() }).eq("id", input.inviteId).eq("room_id", input.roomId).eq("status", "pending").select("id,status").maybeSingle();
        if (updateError || !data) throw new Error("GUEST_INVITE_REVOKE_FAILED");
        result = data; break;
      }
      case "guest.admit": {
        const { data, error: updateError } = await supabase.from("chat_live_guests").update({ stage_status: input.admitted ? "admitted" : "removed", admitted_at: input.admitted ? new Date().toISOString() : null, left_at: input.admitted ? null : new Date().toISOString() }).eq("id", input.guestId).eq("room_id", input.roomId).select("*").maybeSingle();
        if (updateError || !data) throw new Error("GUEST_ADMISSION_FAILED");
        if (!input.admitted) {
          const { removeLiveKitParticipant } = await import("@/lib/livekit/server");
          await removeLiveKitParticipant("credi-live-" + input.roomId, "credi-guest-" + data.user_id);
        }
        result = data; break;
      }
      case "poll.create": {
        const { data: poll, error: pollError } = await supabase.from("chat_live_polls").insert({ room_id: input.roomId, created_by: user.id, question: input.question, allow_multiple: input.allowMultiple }).select("*").single();
        if (pollError || !poll) throw new Error("POLL_CREATE_FAILED");
        const { data: options, error: optionsError } = await supabase.from("chat_live_poll_options").insert(input.options.map((label, position) => ({ poll_id: poll.id, label, position }))).select("*");
        if (optionsError) throw new Error("POLL_OPTIONS_CREATE_FAILED");
        result = { ...poll, options }; break;
      }
      case "poll.publish": {
        const { data, error: updateError } = await supabase.from("chat_live_polls").update({ status: "open", opened_at: new Date().toISOString(), closed_at: null }).eq("id", input.pollId).eq("room_id", input.roomId).eq("status", "draft").select("*").maybeSingle();
        if (updateError || !data) throw new Error("POLL_PUBLISH_FAILED");
        result = data; break;
      }
      case "poll.close": {
        const { data, error: updateError } = await supabase.from("chat_live_polls").update({ status: "closed", closed_at: new Date().toISOString() }).eq("id", input.pollId).eq("room_id", input.roomId).eq("status", "open").select("*").maybeSingle();
        if (updateError || !data) throw new Error("POLL_CLOSE_FAILED");
        result = data; break;
      }
      case "poll.vote": {
        if (room.status !== "live") throw new Error("POLL_ROOM_NOT_LIVE");
        // The SECURITY DEFINER RPC serializes votes per poll and enforces
        // poll status, option ownership, and single/multiple-choice semantics.
        const { error: voteError } = await supabase.rpc("cast_live_poll_vote", {
          p_poll_id: input.pollId,
          p_option_id: input.optionId,
        });
        if (voteError) throw new Error("POLL_VOTE_FAILED");
        result = { pollId: input.pollId, optionId: input.optionId, accepted: true };
        break;
      }
      case "question.ask": {
        if (room.status !== "live") throw new Error("QNA_ROOM_NOT_LIVE");
        const { data, error: insertError } = await supabase.from("chat_live_questions").insert({ room_id: input.roomId, user_id: user.id, question: input.question }).select("*").single();
        if (insertError) throw new Error("QUESTION_CREATE_FAILED");
        result = data; break;
      }
      case "question.moderate": {
        const { data, error: updateError } = await supabase.from("chat_live_questions").update({ status: input.status, ...(input.pinned === undefined ? {} : { pinned: input.pinned }) }).eq("id", input.questionId).eq("room_id", input.roomId).select("*").maybeSingle();
        if (updateError || !data) throw new Error("QUESTION_MODERATION_FAILED");
        result = data; break;
      }
      case "question.answer": {
        const { data, error: updateError } = await supabase.from("chat_live_questions").update({ status: "answered", answer: input.answer, answered_by: user.id, answered_at: new Date().toISOString() }).eq("id", input.questionId).eq("room_id", input.roomId).select("*").maybeSingle();
        if (updateError || !data) throw new Error("QUESTION_ANSWER_FAILED");
        result = data; break;
      }
      case "scene.create": {
        const { count } = await supabase.from("chat_live_scenes").select("id", { count: "exact", head: true }).eq("room_id", input.roomId);
        const { data, error: insertError } = await supabase.from("chat_live_scenes").insert({ room_id: input.roomId, name: input.name, position: count ?? 0 }).select("*").single();
        if (insertError) throw new Error("SCENE_CREATE_FAILED");
        result = data; break;
      }
      case "scene.activate": {
        const { data: target, error: targetError } = await supabase.from("chat_live_scenes").select("id").eq("id", input.sceneId).eq("room_id", input.roomId).maybeSingle();
        if (targetError || !target) throw new Error("SCENE_NOT_FOUND");
        const { error: clearError } = await supabase.from("chat_live_scenes").update({ is_active: false }).eq("room_id", input.roomId);
        if (clearError) throw new Error("SCENE_DEACTIVATE_FAILED");
        const { data, error: activateError } = await supabase.from("chat_live_scenes").update({ is_active: true, updated_at: new Date().toISOString() }).eq("id", input.sceneId).select("*").single();
        if (activateError) throw new Error("SCENE_ACTIVATE_FAILED");
        result = data; break;
      }
      case "scene.source.add": {
        const { data, error: insertError } = await supabase.from("chat_live_scene_sources").insert({ scene_id: input.sceneId, source_type: input.sourceType, label: input.label, config: input.config }).select("*").single();
        if (insertError) throw new Error("SCENE_SOURCE_CREATE_FAILED");
        result = data; break;
      }
      case "scene.source.toggle": {
        const { data, error: updateError } = await supabase
          .from("chat_live_scene_sources")
          .update({ enabled: input.enabled })
          .eq("id", input.sourceId)
          .in("scene_id", (await supabase.from("chat_live_scenes").select("id").eq("room_id", input.roomId)).data?.map(scene => scene.id) ?? [])
          .select("*")
          .maybeSingle();
        if (updateError || !data) throw new Error("SCENE_SOURCE_UPDATE_FAILED");
        result = data; break;
      }
      case "scene.source.remove": {
        const { data: roomScenes, error: sceneError } = await supabase.from("chat_live_scenes").select("id").eq("room_id", input.roomId);
        if (sceneError) throw new Error("SCENE_LOOKUP_FAILED");
        const sceneIds = (roomScenes ?? []).map(scene => scene.id);
        const { data, error: deleteError } = await supabase.from("chat_live_scene_sources")
          .delete().eq("id", input.sourceId).in("scene_id", sceneIds).select("id").maybeSingle();
        if (deleteError || !data) throw new Error("SCENE_SOURCE_DELETE_FAILED");
        result = data; break;
      }
      case "moderation.apply": {
        if (input.targetUserId === user.id) throw new Error("MODERATION_CANNOT_TARGET_HOST");
        const action = input.actionType;
        if (action === "timeout" || action === "ban") {
          const { data: currentRestriction, error: currentRestrictionError } = await supabase
            .from("chat_live_moderation_restrictions")
            .select("restriction_type")
            .eq("room_id", input.roomId)
            .eq("user_id", input.targetUserId!)
            .maybeSingle();
          if (currentRestrictionError) throw new Error("MODERATION_STATUS_UNAVAILABLE");
          if (currentRestriction?.restriction_type === "ban" && action === "timeout") {
            throw new Error("MODERATION_BAN_ALREADY_ACTIVE");
          }
          const expiresAt = action === "timeout"
            ? new Date(Date.now() + (input.durationSeconds ?? 300) * 1000).toISOString()
            : null;
          const { data: restriction, error: restrictionError } = await supabase
            .from("chat_live_moderation_restrictions")
            .upsert({
              room_id: input.roomId,
              user_id: input.targetUserId!,
              restriction_type: action,
              expires_at: expiresAt,
              reason: input.reason ?? null,
              created_by: user.id,
            }, { onConflict: "room_id,user_id" })
            .select("*")
            .single();
          if (restrictionError || !restriction) throw new Error("MODERATION_RESTRICTION_SAVE_FAILED");
          const { removeLiveKitParticipantsForUser } = await import("@/lib/livekit/server");
          const removedParticipants = await removeLiveKitParticipantsForUser("credi-live-" + input.roomId, input.targetUserId!);
          result = { restriction, removedParticipants };
        } else if (action === "unban") {
          const { error: deleteError } = await supabase.from("chat_live_moderation_restrictions")
            .delete().eq("room_id", input.roomId).eq("user_id", input.targetUserId!);
          if (deleteError) throw new Error("MODERATION_UNBAN_FAILED");
          result = { userId: input.targetUserId, restriction: "cleared" };
        } else if (action === "delete_message") {
          const { data: deleted, error: deleteError } = await supabase.from("chat_live_messages")
            .delete().eq("room_id", input.roomId).eq("id", input.messageId!).select("id").maybeSingle();
          if (deleteError || !deleted) throw new Error("MODERATION_DELETE_MESSAGE_FAILED");
          result = deleted;
        } else if (action === "block_keyword") {
          const { error: keywordError } = await supabase.from("chat_live_blocked_keywords")
            .upsert({ room_id: input.roomId, keyword: input.keyword! }, { onConflict: "room_id,keyword", ignoreDuplicates: true });
          if (keywordError) throw new Error("MODERATION_BLOCK_KEYWORD_FAILED");
          result = { keyword: input.keyword, blocked: true };
        } else {
          const { error: keywordError } = await supabase.from("chat_live_blocked_keywords")
            .delete().eq("room_id", input.roomId).eq("keyword", input.keyword!);
          if (keywordError) throw new Error("MODERATION_UNBLOCK_KEYWORD_FAILED");
          result = { keyword: input.keyword, blocked: false };
        }
        const { data: audit, error: auditError } = await supabase.from("chat_live_moderation_actions").insert({
          room_id: input.roomId,
          actor_id: user.id,
          target_user_id: input.targetUserId ?? null,
          target_message_id: input.messageId ?? null,
          action,
          reason: input.reason ?? null,
          duration_seconds: input.durationSeconds ?? null,
          metadata: { keyword: input.keyword ?? null },
        }).select("id,action,created_at").single();
        if (auditError) throw new Error("MODERATION_AUDIT_FAILED");
        result = { ...(result as Record<string, unknown>), audit };
        break;
      }
      case "moderation.audit": {
        const { data, error: insertError } = await supabase.from("chat_live_moderation_actions").insert({ room_id: input.roomId, actor_id: user.id, target_user_id: input.targetUserId ?? null, action: input.actionType, reason: input.reason ?? null, duration_seconds: input.durationSeconds ?? null, metadata: input.metadata }).select("*").single();
        if (insertError) throw new Error("MODERATION_AUDIT_FAILED");
        result = data; break;
      }
      case "metric.track": {
        const { data, error: insertError } = await supabase.from("chat_live_metric_events").insert({ room_id: input.roomId, event_type: input.eventType, actor_id: user.id, event_key: input.eventKey ?? null, value: input.value ?? null, metadata: input.metadata }).select("*").single();
        if (insertError) throw new Error("METRIC_EVENT_CREATE_FAILED");
        result = data; break;
      }
      case "recording.start": {
        if (process.env.CREDI_LIVE_R2_RECORDING_ENABLED !== "true") throw new Error("LIVE_RECORDING_DISABLED_UNTIL_R2_SETUP");
        if (room.status !== "live" || room.stream_provider !== "livekit") throw new Error("RECORDING_REQUIRES_LIVE_LIVEKIT_ROOM");
        const info = await startLiveKitRoomRecording("credi-live-" + input.roomId, input.roomId);
        const { data, error: insertError } = await supabase.from("chat_live_recordings").insert({
          room_id: input.roomId,
          egress_id: info.egressId,
          status: "starting",
          storage_bucket: process.env.CLOUDFLARE_R2_BUCKET ?? null,
          started_at: new Date().toISOString(),
          metadata: { egress_status: info.status, source: "livekit-room-composite" },
        }).select("*").single();
        if (insertError) {
          await stopLiveKitRecording(info.egressId).catch(() => undefined);
          throw new Error("RECORDING_PERSISTENCE_FAILED");
        }
        result = data; break;
      }
      case "recording.stop": {
        const { data: existing, error: readError } = await supabase.from("chat_live_recordings").select("id,status").eq("room_id", input.roomId).eq("egress_id", input.egressId).maybeSingle();
        if (readError || !existing) throw new Error("RECORDING_NOT_FOUND");
        if (existing.status === "ready" || existing.status === "failed" || existing.status === "deleted") throw new Error("RECORDING_NOT_ACTIVE");
        const info = await stopLiveKitRecording(input.egressId);
        // The authenticated host was verified by ownedRoom() above. Keep lifecycle
        // fields server-controlled: authenticated clients must not update them directly.
        const admin = createAdminClient();
        const { data, error: updateError } = await admin.from("chat_live_recordings")
          .update({ status: "processing", metadata: { egress_status: info.status, stop_requested_at: new Date().toISOString() } })
          .eq("id", existing.id)
          .eq("room_id", input.roomId)
          .eq("egress_id", input.egressId)
          .select("*")
          .single();
        if (updateError) throw new Error("RECORDING_STOP_PERSISTENCE_FAILED");
        result = data; break;
      }
    }
    return NextResponse.json({ success: true, result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error instanceof Error ? error.message : "STUDIO_ACTION_FAILED";
    const status = code.includes("FORBIDDEN") ? 403 : code.includes("NOT_LIVE") ? 409 : code.endsWith("_FAILED") ? 503 : 400;
    return fail("No se pudo completar la operación LIVE (" + code + ").", status, code);
  }
}
