import { NextResponse } from "next/server";
import {
  countDemoProducts,
  createDemoSeedClient,
  resolveDemoSeedEnv,
  runDemoSeed,
} from "@/lib/demo/seedDemoCatalogue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Process-local latch so warm instances refuse a second casual hit. */
let seededThisInstance = false;

const EXPECTED_DEMO_ROWS = 84;

function refuseCrossSiteWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return true;
  return false;
}

function envErrorStatus(error: string): number {
  if (error.startsWith("missing_") || error === "only_SUPABASE_URL_set") {
    return 503;
  }
  return 403;
}

/**
 * One-time DEMO catalogue seed for browser-only owners.
 * POST with header: x-demo-seed: once
 * Returns counts only. Never returns or logs secret values.
 */
export async function POST(request: Request) {
  if (refuseCrossSiteWrite(request)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const once = request.headers.get("x-demo-seed")?.trim().toLowerCase();
  if (once !== "once") {
    return NextResponse.json(
      { error: "missing_header", need: "x-demo-seed: once" },
      { status: 400 },
    );
  }

  const resolved = resolveDemoSeedEnv({ requireAllowSame: true });
  if (!resolved.ok) {
    return NextResponse.json(
      { error: resolved.error },
      { status: envErrorStatus(resolved.error) },
    );
  }

  const client = createDemoSeedClient(resolved.env);

  try {
    const existing = await countDemoProducts(client);
    if (
      seededThisInstance ||
      (existing.demo_synthetic != null &&
        existing.demo_synthetic >= EXPECTED_DEMO_ROWS)
    ) {
      return NextResponse.json({
        ok: true,
        already_seeded: true,
        products_total: existing.products_total,
        demo_synthetic: existing.demo_synthetic,
        with_image_id: existing.with_image_id,
      });
    }

    const counts = await runDemoSeed(client);
    seededThisInstance = true;

    return NextResponse.json({
      ok: true,
      already_seeded: false,
      upserted_products: counts.upserted_products,
      products_total: counts.products_total,
      demo_synthetic: counts.demo_synthetic,
      with_image_id: counts.with_image_id,
    });
  } catch (err) {
    const message = String((err as Error)?.message || err);
    // Never echo env values; keep message short.
    return NextResponse.json(
      { error: "seed_failed", detail: message.slice(0, 200) },
      { status: 500 },
    );
  }
}

export async function GET() {
  return NextResponse.json(
    {
      error: "method_not_allowed",
      hint: "POST with header x-demo-seed: once",
    },
    { status: 405 },
  );
}
