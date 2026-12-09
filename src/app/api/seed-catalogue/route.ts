import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Browser seed endpoint disabled (security).
 * Catalogue load is owner-only via `npm run seed:demo` / scripts/seed-demo.ts.
 * Never uses the service role from a public HTTP path.
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "disabled",
      reason: "browser_seed_disabled",
      use: "npm run seed:demo",
    },
    { status: 410 },
  );
}

export async function GET() {
  return NextResponse.json(
    {
      error: "disabled",
      reason: "browser_seed_disabled",
      use: "npm run seed:demo",
    },
    { status: 410 },
  );
}
