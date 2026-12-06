import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

function boundedInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();

  if (authError || !auth.user) {
    return json({ error: "UNAUTHENTICATED" }, 401);
  }

  const url = new URL(request.url);
  const windowMinutes = boundedInteger(url.searchParams.get("window"), 60, 5, 43_200);
  const limit = boundedInteger(url.searchParams.get("limit"), 30, 1, 100);

  const { data, error } = await supabase.rpc("get_credi_intelligence_live_overview", {
    p_window_minutes: windowMinutes,
    p_limit: limit,
  });

  if (error) {
    if (error.code === "42501") {
      return json({ error: "FORBIDDEN", message: "El Centro de Control requiere rol de administrador." }, 403);
    }

    console.error("CREDI Intelligence overview query failed", {
      code: error.code,
      message: error.message,
    });

    return json({
      error: "INTELLIGENCE_OVERVIEW_UNAVAILABLE",
      integrationPending: error.code === "42883" || error.code === "PGRST202",
    }, 503);
  }

  return json({ success: true, data });
}
