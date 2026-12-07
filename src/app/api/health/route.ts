import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type HealthBody = {
  ok: boolean;
  supabase: "ok" | "error";
  checkedAt: string;
};

function healthJson(supabase: "ok" | "error", status: number) {
  const body: HealthBody = {
    ok: supabase === "ok",
    supabase,
    checkedAt: new Date().toISOString(),
  };
  return NextResponse.json(body, { status });
}

/**
 * Server-only smoke check. Uses SUPABASE_SERVICE_ROLE_KEY inside this route only.
 * Never returns URLs, keys, or raw error text.
 */
export async function GET() {
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return healthJson("error", 500);
  }

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/health`, {
      method: "GET",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return healthJson("error", 502);
    }

    return healthJson("ok", 200);
  } catch {
    return healthJson("error", 502);
  }
}
