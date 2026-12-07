import type { ExtractedQuery, MissingField } from "@/contracts/result";
import { UNCLEAR_SLOT, normalizeSpokenSizes } from "@/lib/normalize";

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

const MAX_MM = 1000;

function normalizeDigits(input: string): string {
  return input.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

function toNumber(raw: string | undefined): number | null {
  if (!raw || raw === UNCLEAR_SLOT || raw === "?") return null;
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) return null;
  if (n <= 0 || n > MAX_MM) return null;
  return n;
}

/**
 * Parse size queries into ordered ID / OD / Width.
 * Prefer normalizeSpokenSizes for spoken text; this also accepts already-normalized "? x ? x 7".
 */
export function parseQuery(rawText: string): ExtractedQuery {
  const raw_text = rawText;
  // If the string already looks like normalized slots, parse positionally
  let text = normalizeDigits(rawText.trim());
  text = text
    .replace(/बाई|बाय|गुणिले|गुणा|एक्स/gi, "x")
    .replace(/\b(by|buy|bye|bi|bai)\b/gi, "x")
    .replace(/[×✕✱*]/g, "x");

  const labeled = text.match(
    /(?:\bid\b|\bID\b)\s*[:=]?\s*(\d+(?:\.\d+)?|\?).*?(?:\bod\b|\bOD\b)\s*[:=]?\s*(\d+(?:\.\d+)?|\?).*?(?:width|w)\s*[:=]?\s*(\d+(?:\.\d+)?|\?)/i,
  );
  if (labeled) {
    return {
      id_mm: toNumber(labeled[1]),
      od_mm: toNumber(labeled[2]),
      width_mm: toNumber(labeled[3]),
      raw_text,
    };
  }

  const triple = text.match(
    /(\d+(?:\.\d+)?|\?)\s*[xX]\s*(\d+(?:\.\d+)?|\?)\s*[xX]\s*(\d+(?:\.\d+)?|\?)/,
  );
  if (triple) {
    return {
      id_mm: toNumber(triple[1]),
      od_mm: toNumber(triple[2]),
      width_mm: toNumber(triple[3]),
      raw_text,
    };
  }

  const pair = text.match(/(\d+(?:\.\d+)?|\?)\s*[xX]\s*(\d+(?:\.\d+)?|\?)/);
  if (pair) {
    return {
      id_mm: toNumber(pair[1]),
      od_mm: toNumber(pair[2]),
      width_mm: null,
      raw_text,
    };
  }

  // Delegate spoken / soft-separator cases to the slot normalizer (positions do not shift)
  if (/[\u0900-\u097F]/.test(rawText) || /\b(by|buy|bye|oil|seal|mala)\b/i.test(rawText)) {
    const n = normalizeSpokenSizes(rawText);
    return { ...n.slots, raw_text };
  }

  const nums = text.match(/\d+(?:\.\d+)?|\?/g) ?? [];
  if (nums.length >= 3 && nums[0] && nums[1] && nums[2]) {
    return {
      id_mm: toNumber(nums[0]),
      od_mm: toNumber(nums[1]),
      width_mm: toNumber(nums[2]),
      raw_text,
    };
  }
  if (nums.length === 2 && nums[0] && nums[1]) {
    return {
      id_mm: toNumber(nums[0]),
      od_mm: toNumber(nums[1]),
      width_mm: null,
      raw_text,
    };
  }
  if (nums.length === 1 && nums[0]) {
    return {
      id_mm: toNumber(nums[0]),
      od_mm: null,
      width_mm: null,
      raw_text,
    };
  }

  return { id_mm: null, od_mm: null, width_mm: null, raw_text };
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
