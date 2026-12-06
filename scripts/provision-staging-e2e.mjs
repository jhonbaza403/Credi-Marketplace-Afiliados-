import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const FIXTURE_KEY = "credi-staging-e2e-v1";
const PRODUCTION_SUPABASE_REF = "fusnmvmveqdzmzohhlzm";
const UUID_NAMESPACE = Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex");

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("Missing required Staging environment variable: " + name);
  return value;
}

function deterministicUuid(name) {
  // UUIDv8 custom name-based identifier: SHA-256 is used instead of the SHA-1
  // required by UUIDv5. The namespace and fixture key provide domain separation.
  const digest = createHash("sha256")
    .update(UUID_NAMESPACE)
    .update(FIXTURE_KEY + ":" + name)
    .digest();
  const bytes = Buffer.from(digest.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join("-");
}

function assertTestIdentity(email, label) {
  const normalized = email.toLowerCase();
  if (!normalized.endsWith(".test")) {
    throw new Error(label + " must use the reserved .test email domain.");
  }
}

function ensureSuccess(result, action) {
  if (result.error) {
    throw new Error(action + " failed: " + result.error.message);
  }
  return result.data;
}

async function findAuthUserByEmail(admin, email) {
  for (let page = 1; page <= 20; page += 1) {
    const result = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    const data = ensureSuccess(result, "List Staging auth users");
    const found = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (data.users.length < 1000) return null;
  }
  throw new Error("Auth user lookup exceeded the safe pagination limit.");
}

async function ensureAdminTestUser(admin, publishableKey, supabaseUrl, email, password, fullName, apply) {
  assertTestIdentity(email, fullName);
  if (password.length < 20) {
    throw new Error(fullName + " password must contain at least 20 characters.");
  }

  let user = await findAuthUserByEmail(admin, email);
  if (!user && !apply) {
    console.log("DRY RUN: would create a dedicated Staging auth identity for " + fullName + ".");
    return null;
  }

  if (!user) {
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, credi_staging_fixture: FIXTURE_KEY },
      app_metadata: { credi_staging_e2e: true },
    });
    user = ensureSuccess(created, "Create " + fullName);
  } else {
    if (user.app_metadata?.credi_staging_e2e !== true) {
      throw new Error(
        "Refusing to modify an existing Auth user that is not already marked as a CREDI Staging E2E identity: " + fullName,
      );
    }
    const updated = await admin.auth.admin.updateUserById(user.id, {
      password,
      user_metadata: {
        ...(user.user_metadata ?? {}),
        full_name: fullName,
        credi_staging_fixture: FIXTURE_KEY,
      },
      app_metadata: {
        ...(user.app_metadata ?? {}),
        credi_staging_e2e: true,
      },
    });
    if (updated.error || !updated.data.user) {
      throw new Error("Unable to refresh the credentials for the dedicated Staging identity " + fullName + ".");
    }
    user = updated.data.user;
  }

  ensureSuccess(
    await admin.from("profiles").upsert(
      {
        id: user.id,
        email,
        full_name: fullName,
        role: "admin",
        is_active: true,
        platform_owner: false,
      },
      { onConflict: "id" },
    ),
    "Provision least-purpose Staging test profile for " + fullName,
  );

  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
  const signIn = await authClient.auth.signInWithPassword({ email, password });
  if (signIn.error || signIn.data.user?.id !== user.id) {
    throw new Error("The configured password cannot authenticate the Staging test identity " + fullName + ".");
  }
  await authClient.auth.signOut();

  const profile = await admin.from("profiles").select("id,role,is_active").eq("id", user.id).single();
  const profileData = ensureSuccess(profile, "Verify Staging test profile for " + fullName);
  if (profileData.role !== "admin" || profileData.is_active !== true) {
    throw new Error("Staging test profile does not have the required isolated test role.");
  }

  return user;
}

async function main() {
  const supabaseUrl = required("E2E_STAGING_SUPABASE_URL");
  const projectRef = required("E2E_STAGING_SUPABASE_PROJECT_REF");
  const serviceRoleKey = required("E2E_STAGING_SUPABASE_SERVICE_ROLE_KEY");
  const publishableKey = required("E2E_STAGING_SUPABASE_PUBLISHABLE_KEY");
  const userEmail = required("E2E_USER_EMAIL");
  const userPassword = required("E2E_USER_PASSWORD");
  const peerEmail = required("E2E_PEER_EMAIL");
  const peerPassword = required("E2E_PEER_PASSWORD");
  const apply = process.argv.includes("--apply");

  if (process.argv.slice(2).some((arg) => arg !== "--apply" && arg !== "--dry-run")) {
    throw new Error("Supported options are --dry-run (default) and --apply.");
  }
  if (process.argv.includes("--apply") && process.argv.includes("--dry-run")) {
    throw new Error("Choose either --apply or --dry-run, not both.");
  }

  if (!/^[a-z0-9]{20}$/.test(projectRef)) {
    throw new Error("E2E_STAGING_SUPABASE_PROJECT_REF is not a valid Supabase project ref.");
  }
  if (projectRef === PRODUCTION_SUPABASE_REF) {
    throw new Error("Refusing to provision E2E fixtures in the production Supabase project.");
  }

  const parsedUrl = new URL(supabaseUrl);
  if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== projectRef + ".supabase.co") {
    throw new Error("E2E_STAGING_SUPABASE_URL must be the HTTPS URL for the explicitly selected Staging project ref.");
  }
  if (userEmail.toLowerCase() === peerEmail.toLowerCase()) {
    throw new Error("The two Staging chat identities must be different users.");
  }
  assertTestIdentity(userEmail, "E2E_USER_EMAIL");
  assertTestIdentity(peerEmail, "E2E_PEER_EMAIL");
  if (userPassword.length < 20 || peerPassword.length < 20) {
    throw new Error("Both E2E test passwords must contain at least 20 characters.");
  }

  console.log("Staging Supabase target validated: " + projectRef);
  console.log("Fixture key: " + FIXTURE_KEY);
  if (!apply) {
    console.log("DRY RUN: no Auth users, profiles, conversations, orders, operation events or LIVE rooms were written.");
    console.log("Run with --apply only from the protected GitHub Environment named staging.");
    return;
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  const user = await ensureAdminTestUser(
    admin, publishableKey, supabaseUrl, userEmail, userPassword,
    "CREDI Staging E2E User", true,
  );
  const peer = await ensureAdminTestUser(
    admin, publishableKey, supabaseUrl, peerEmail, peerPassword,
    "CREDI Staging E2E Peer", true,
  );
  if (!user || !peer) throw new Error("Unable to provision both dedicated Staging test identities.");

  const memberIds = [user.id, peer.id].sort();
  const directKey = memberIds[0] + ":" + memberIds[1];
  let conversationResult = await admin.from("conversations")
    .select("id,metadata")
    .eq("kind", "direct")
    .eq("direct_key", directKey)
    .maybeSingle();
  let conversation = ensureSuccess(conversationResult, "Find the dedicated Staging direct conversation");

  if (!conversation) {
    const inserted = await admin.from("conversations").insert({
      id: deterministicUuid("conversation"),
      kind: "direct",
      title: "[E2E STAGING] Dedicated CREDI test conversation",
      created_by: user.id,
      direct_key: directKey,
      metadata: {
        e2e_fixture: FIXTURE_KEY,
        synthetic: true,
        purpose: "isolated automated chat and media tests",
      },
    }).select("id").single();
    conversation = ensureSuccess(inserted, "Create the dedicated Staging conversation");
  } else {
    if (conversation.metadata?.e2e_fixture !== FIXTURE_KEY) {
      throw new Error("Refusing to adopt an existing direct conversation not marked as this E2E fixture.");
    }
  }

  ensureSuccess(
    await admin.from("conversation_members").upsert(
      [
        { conversation_id: conversation.id, user_id: user.id, member_role: "member" },
        { conversation_id: conversation.id, user_id: peer.id, member_role: "member" },
      ],
      { onConflict: "conversation_id,user_id" },
    ),
    "Ensure both Staging users belong to the dedicated conversation",
  );

  const operationId = deterministicUuid("operation");
  const orderId = deterministicUuid("order");
  const liveRoomId = deterministicUuid("live-room");

  const existingOrder = ensureSuccess(
    await admin.from("orders").select("id,notes").eq("id", orderId).maybeSingle(),
    "Check deterministic Staging order fixture ID",
  );
  if (existingOrder && !String(existingOrder.notes ?? "").includes("[" + FIXTURE_KEY + "]")) {
    throw new Error("Refusing to overwrite an order that is not marked as the CREDI Staging E2E fixture.");
  }

  ensureSuccess(
    await admin.from("orders").upsert(
      {
        id: orderId,
        operation_id: operationId,
        buyer_id: user.id,
        status: "pending",
        currency: "EUR",
        subtotal_amount: 0,
        shipping_amount: 0,
        discount_amount: 0,
        tax_amount: 0,
        total_amount: 0,
        platform_commission: 0,
        seller_amount: 0,
        affiliate_commission: 0,
        region: "GLOBAL",
        payment_status: "pending",
        notes: "[credi-staging-e2e-v1] Synthetic zero-value fixture; no charge, webhook, wallet movement or settlement.",
      },
      { onConflict: "id" },
    ),
    "Upsert the zero-value Staging order fixture",
  );

  const eventTypes = [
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
  const events = eventTypes.map((eventType) => ({
    id: deterministicUuid("operation-event:" + eventType),
    operation_id: operationId,
    event_type: eventType,
    source: "staging_e2e_fixture",
    status: "success",
    severity: "low",
    entity_type: "staging_e2e_fixture",
    entity_id: orderId,
    message: "Synthetic Staging E2E trace event: " + eventType + ". No funds moved.",
    metadata: {
      e2e_fixture: FIXTURE_KEY,
      synthetic: true,
      no_funds_moved: true,
      event_type: eventType,
      operation_id: operationId,
      order_id: orderId,
    },
  }));
  const existingEvents = ensureSuccess(
    await admin.from("operation_events")
      .select("id,metadata")
      .in("id", events.map((event) => event.id)),
    "Check deterministic Staging operation event IDs",
  ) ?? [];
  if (existingEvents.some((event) => event.metadata?.e2e_fixture !== FIXTURE_KEY)) {
    throw new Error("Refusing to overwrite operation events not marked as CREDI Staging E2E fixtures.");
  }
  ensureSuccess(
    await admin.from("operation_events").upsert(events, { onConflict: "id" }),
    "Upsert synthetic Staging operation trace events",
  );

  const existingRoom = ensureSuccess(
    await admin.from("chat_live_rooms").select("id,metadata").eq("id", liveRoomId).maybeSingle(),
    "Check deterministic Staging LIVE room ID",
  );
  if (existingRoom && existingRoom.metadata?.e2e_fixture !== FIXTURE_KEY) {
    throw new Error("Refusing to overwrite a LIVE room that is not marked as this E2E fixture.");
  }

  ensureSuccess(
    await admin.from("chat_live_rooms").upsert(
      {
        id: liveRoomId,
        host_user_id: user.id,
        conversation_id: conversation.id,
        title: "[E2E STAGING] LIVE metadata fixture",
        description: "Synthetic Staging fixture only. No actual media stream or replay is running.",
        status: "live",
        viewer_count: 0,
        viewer_peak: 0,
        started_at: new Date().toISOString(),
        ended_at: null,
        scheduled_at: null,
        cover_media: [],
        replay_url: null,
        playback_url: "credi-staging-fixture://metadata-only/" + liveRoomId,
        stream_provider: "livekit",
        likes_count: 0,
        shares_count: 0,
        settings: {
          q_and_a: false,
          comments: true,
          reactions: false,
          moderation: true,
          guest_stage: false,
          record_replay: false,
          product_pinning: false,
        },
        metadata: {
          module: "CREDI-LIVE",
          e2e_fixture: FIXTURE_KEY,
          synthetic: true,
          transport_state: "metadata-only-no-provider-session",
          livekit_room_name: "credi-live-" + liveRoomId,
          replay_state: "not-recorded",
        },
      },
      { onConflict: "id" },
    ),
    "Upsert the metadata-only Staging LIVE room fixture",
  );

  const generated = {
    E2E_CONVERSATION_ID: conversation.id,
    E2E_OPERATION_ID: operationId,
    E2E_LIVE_ROOM_ID: liveRoomId,
  };
  if (process.env.GITHUB_ENV) {
    appendFileSync(
      process.env.GITHUB_ENV,
      Object.entries(generated).map(([key, value]) => key + "=" + value).join("\n") + "\n",
      { encoding: "utf8", mode: 0o600 },
    );
  }

  console.log("Staging fixture provisioned idempotently.");
  console.log("Generated E2E_CONVERSATION_ID, E2E_OPERATION_ID and E2E_LIVE_ROOM_ID for subsequent workflow steps.");
  console.log("The finance timeline is synthetic and zero-value; no payment or wallet ledger rows were created.");
  console.log("The LIVE room is metadata-only; no LiveKit publication, Cloudflare playback or replay was created.");
}

main().catch((error) => {
  console.error("[credi-staging-e2e-provision] " + (error instanceof Error ? error.message : "Unexpected failure"));
  process.exitCode = 1;
});
