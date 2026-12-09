import type {
  AllowedAction,
  Difference,
  ExtractedQuery,
  MatchResponse,
  MatchResult,
  ResultState,
} from "@/contracts/result";
import demoCatalogue from "@/data/demo-catalogue-products.json";
import sample from "@/data/sample-oil-seals.json";
import { detectLanguage } from "@/lib/detectLanguage";
import { normalizeSpokenSizes } from "@/lib/normalize";
import { missingDimensions } from "@/lib/parseQuery";
import {
  filterCatalogueForBuyer,
  SAMPLE_BANNER_ACTIVE,
} from "@/lib/sampleBanner";

export type SampleSeal = {
  product_id: string;
  title: string;
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
  material: string | null;
  temperature: string | null;
  fluid: string | null;
  speed: string | null;
  pressure: string | null;
  cross_reference_id: string | null;
  datasheet_id: string | null;
  source_document: string;
  last_verified_at: string | null;
  data_origin?: string;
  image_id?: string | null;
  compatibility_status?: string | null;
};

const IMAGE_LABEL = "Illustration (AI-generated, not a manufacturer photo)";

/** Full in-memory working catalogue (xlsx-derived JSON + legacy sample). */
const cataloguePool: SampleSeal[] = [
  ...((Array.isArray(demoCatalogue) ? demoCatalogue : []) as SampleSeal[]),
  ...(sample as SampleSeal[]).map((row) => ({
    ...row,
    data_origin: row.data_origin ?? "SAMPLE",
  })),
];

function buyerCatalogue(): SampleSeal[] {
  // Banner is soft UI only — does not restrict which rows buyers can match.
  return filterCatalogueForBuyer(cataloguePool, SAMPLE_BANNER_ACTIVE);
}

const CHECKLIST = [
  "checklist.verify_material",
  "checklist.verify_temperature",
  "checklist.verify_fluid",
  "checklist.verify_speed",
  "checklist.verify_pressure",
];

function productMissingFields(p: SampleSeal): string[] {
  // Demo placeholders are never shown as ratings — always Not specified in buyer UI.
  if (p.data_origin === "DEMO_SYNTHETIC") {
    return ["temperature", "fluid", "speed", "pressure"];
  }
  const fields: Array<keyof SampleSeal> = [
    "material",
    "temperature",
    "fluid",
    "speed",
    "pressure",
  ];
  return fields.filter((f) => p[f] === null);
}

function differences(p: SampleSeal, q: ExtractedQuery): Difference[] {
  const diffs: Difference[] = [];
  if (q.id_mm !== null && p.id_mm !== null && p.id_mm !== q.id_mm) {
    diffs.push({ field: "id_mm", product_mm: p.id_mm, query_mm: q.id_mm });
  }
  if (q.od_mm !== null && p.od_mm !== null && p.od_mm !== q.od_mm) {
    diffs.push({ field: "od_mm", product_mm: p.od_mm, query_mm: q.od_mm });
  }
  if (q.width_mm !== null && p.width_mm !== null && p.width_mm !== q.width_mm) {
    diffs.push({
      field: "width_mm",
      product_mm: p.width_mm,
      query_mm: q.width_mm,
    });
  }
  return diffs;
}

function isExact(p: SampleSeal, q: ExtractedQuery): boolean {
  return (
    q.id_mm !== null &&
    q.od_mm !== null &&
    q.width_mm !== null &&
    p.id_mm === q.id_mm &&
    p.od_mm === q.od_mm &&
    p.width_mm === q.width_mm
  );
}

function hasEvidence(p: SampleSeal): boolean {
  // Illustrative compatibility is never approved evidence.
  if (p.data_origin === "DEMO_SYNTHETIC") return false;
  return Boolean(p.cross_reference_id || p.datasheet_id);
}

/** Near-size: not exact; each present dimension differs by at most 1 mm. */
function isNear(p: SampleSeal, q: ExtractedQuery): boolean {
  if (isExact(p, q)) return false;
  const pairs: Array<[number | null, number | null]> = [
    [p.id_mm, q.id_mm],
    [p.od_mm, q.od_mm],
    [p.width_mm, q.width_mm],
  ];
  for (const [pv, qv] of pairs) {
    if (pv === null || qv === null) return false;
    if (Math.abs(pv - qv) > 1) return false;
  }
  return true;
}

function toResult(
  p: SampleSeal,
  q: ExtractedQuery,
  actions: AllowedAction[],
  label_key?: string,
): MatchResult {
  return {
    product_id: p.product_id,
    title: p.title,
    id_mm: p.id_mm,
    od_mm: p.od_mm,
    width_mm: p.width_mm,
    differences: differences(p, q),
    evidence: {
      source_document: p.source_document,
      cross_reference_id: p.cross_reference_id,
      datasheet_id: p.datasheet_id,
    },
    verification_checklist: CHECKLIST,
    missing_fields: productMissingFields(p),
    allowed_actions: actions,
    label_key,
    data_origin: p.data_origin ?? "SAMPLE",
    image_id: p.image_id ?? null,
    image_label: p.image_id ? IMAGE_LABEL : undefined,
  };
}

/**
 * In-memory matcher implementing docs/rules/FOUR-STATES.md exactly.
 * Catalogue: demo synthetic JSON (or sample fallback). Rules unchanged.
 */
export function matchText(rawText: string): MatchResponse {
  const lang = detectLanguage(rawText);
  const normalized = normalizeSpokenSizes(rawText);
  // Ordered slots from the normalizer so unclear middle slots do not shift
  const query = { ...normalized.slots, raw_text: rawText };
  const missing = missingDimensions(query);
  if (missing.length > 0) {
    const widthOnly = missing.length === 1 && missing[0] === "width_mm";
    return {
      type: "ask",
      missing_fields: missing,
      messages: [
        widthOnly
          ? { key: "ask.please_give_width" }
          : { key: "ask.missing_dimension", params: { fields: missing.join(",") } },
      ],
      query,
      detected_language: lang.language === "mixed" ? "unknown" : lang.language,
      language_reason: lang.reason,
    };
  }

  const catalogue = buyerCatalogue();
  const exact = catalogue.filter((p) => isExact(p, query));
  if (exact.length > 0) {
    return {
      type: "results",
      state: "exact_dimensional_match",
      results: exact.map((p) =>
        toResult(p, query, ["verify_checklist"], undefined),
      ),
      messages: [{ key: "result.exact_match" }],
      query,
      rule_fired: "S2.exact_dimensional_match",
      detected_language: lang.language === "mixed" ? "unknown" : lang.language,
      language_reason: lang.reason,
    };
  }

  const near = catalogue.filter((p) => isNear(p, query));
  const verified = near.filter((p) => hasEvidence(p));
  if (verified.length > 0) {
    return {
      type: "results",
      state: "verified_alternative",
      results: verified.map((p) =>
        toResult(p, query, ["technical_review", "request_quote"], undefined),
      ),
      messages: [{ key: "result.verified_alternative" }],
      query,
      rule_fired: "S2.verified_alternative",
      detected_language: lang.language === "mixed" ? "unknown" : lang.language,
      language_reason: lang.reason,
    };
  }

  const candidates = near.filter((p) => !hasEvidence(p));
  if (candidates.length > 0) {
    return {
      type: "results",
      state: "candidate_for_review",
      results: candidates.map((p) =>
        toResult(
          p,
          query,
          ["technical_review", "callback"],
          "result.not_confirmed_fit",
        ),
      ),
      messages: [{ key: "result.candidate_for_review" }],
      query,
      rule_fired: "S2.candidate_for_review",
      detected_language: lang.language === "mixed" ? "unknown" : lang.language,
      language_reason: lang.reason,
    };
  }

  const state: ResultState = "no_confirmed_match";
  return {
    type: "results",
    state,
    results: [],
    messages: [{ key: "result.no_confirmed_match" }],
    query,
    rule_fired: "S2.no_confirmed_match",
    detected_language: lang.language === "mixed" ? "unknown" : lang.language,
    language_reason: lang.reason,
  };
}

export function matchFromCatalogueOnly(ids: string[]): boolean {
  const allowed = new Set(buyerCatalogue().map((p) => p.product_id));
  return ids.every((id) => allowed.has(id));
}

export function getCatalogueSize(): number {
  return buyerCatalogue().length;
}
