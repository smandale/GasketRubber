import type { ExtractedQuery, MissingField } from "@/contracts/result";
import {
  type NormalizeResult,
  normalizeSpokenSizes,
} from "@/lib/normalize";

/**
 * Parse any reasonable size query (typed or spoken) into ID / OD / Width.
 * Never guesses; uses the tokenizer in normalizeSpokenSizes.
 */
export function parseQuery(rawText: string): ExtractedQuery {
  const n = normalizeSpokenSizes(rawText);
  return { ...n.slots, raw_text: rawText };
}

export function parseQueryDetailed(rawText: string): NormalizeResult & {
  query: ExtractedQuery;
} {
  const n = normalizeSpokenSizes(rawText);
  return { ...n, query: { ...n.slots, raw_text: rawText } };
}

export function missingDimensions(query: ExtractedQuery): MissingField[] {
  const missing: MissingField[] = [];
  if (query.id_mm === null) missing.push("id_mm");
  if (query.od_mm === null) missing.push("od_mm");
  if (query.width_mm === null) missing.push("width_mm");
  return missing;
}

export function labelForMissingField(
  field: MissingField,
  labels: { id: string; od: string; width: string },
): string {
  if (field === "id_mm") return labels.id;
  if (field === "od_mm") return labels.od;
  return labels.width;
}
