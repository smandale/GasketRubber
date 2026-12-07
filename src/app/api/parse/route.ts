import { NextResponse } from "next/server";
import { extractSizes } from "@/lib/llm/extract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { text?: string };

function clientIp(request: Request): string {
  const xf = request.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function refuseCrossSiteWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return true;
  return false;
}

export async function POST(request: Request) {
  if (refuseCrossSiteWrite(request)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json(
      {
        source: "manual",
        aiAssisted: false,
        conflict: false,
        result: {
          slots: { id_mm: null, od_mm: null, width_mm: null },
          slotMeta: {
            id: { value: null, source: "none", sourceLabel: "not given" },
            od: { value: null, source: "none", sourceLabel: "not given" },
            width: { value: null, source: "none", sourceLabel: "not given" },
          },
          ignored: [],
          unclear: [],
          unknowns: [],
          unassigned: [],
          needsConfirm: false,
          askWhich: false,
          multipleRuns: false,
          sizeRuns: [],
          conversions: [],
          extras: { product: [], material: [], profile: [] },
          text: "",
          tokenLanguage: "unknown",
          mixedWording: false,
        },
        ruleSlots: { id_mm: null, od_mm: null, width_mm: null },
        aiSlots: null,
      },
      { status: 400 },
    );
  }

  const text = typeof body.text === "string" ? body.text : "";
  const outcome = await extractSizes(text, { ip: clientIp(request) });

  return NextResponse.json({
    source: outcome.source,
    aiAssisted: outcome.aiAssisted,
    conflict: outcome.conflict,
    skippedReason: outcome.skippedReason,
    result: outcome.result,
    ruleSlots: outcome.ruleSlots,
    aiSlots: outcome.aiSlots,
  });
}
