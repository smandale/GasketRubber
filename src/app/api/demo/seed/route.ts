import { NextResponse } from "next/server";

/** Legacy path — browser seed removed; use CLI `npm run seed:demo` only. */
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
