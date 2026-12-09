import { NextResponse } from "next/server";

/** Legacy path — use POST /api/seed-catalogue with x-seed-catalogue: once */
export async function POST() {
  return NextResponse.json(
    {
      error: "moved",
      use: "/api/seed-catalogue",
      header: "x-seed-catalogue: once",
    },
    { status: 410 },
  );
}

export async function GET() {
  return NextResponse.json(
    {
      error: "moved",
      use: "/api/seed-catalogue",
      header: "x-seed-catalogue: once",
    },
    { status: 410 },
  );
}
