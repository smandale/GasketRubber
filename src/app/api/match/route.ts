import { NextResponse } from "next/server";
import { matchFromCatalogueOnly, matchText } from "@/lib/matcher";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { text?: string };

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json(
      { type: "ask", missing_fields: ["id_mm", "od_mm", "width_mm"], messages: [{ key: "ask.invalid_body" }], query: { id_mm: null, od_mm: null, width_mm: null, raw_text: "" } },
      { status: 400 },
    );
  }

  const text = typeof body.text === "string" ? body.text : "";
  const result = matchText(text);

  if (result.type === "results") {
    const ids = result.results.map((r) => r.product_id);
    if (!matchFromCatalogueOnly(ids)) {
      return NextResponse.json(
        {
          type: "results",
          state: "no_confirmed_match",
          results: [],
          messages: [{ key: "result.no_confirmed_match" }],
          query: result.query,
          rule_fired: "guard.sample_ids_only",
        },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(result);
}
