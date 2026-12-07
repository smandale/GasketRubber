import enWords from "@/data/number-words.en.json";
import hiWords from "@/data/number-words.hi.json";
import mrWords from "@/data/number-words.mr.json";

export type SizeSlots = {
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
};

export type NormalizeResult = {
  text: string;
  slots: SizeSlots;
  conversions: Array<{ original: string; mm: number; note: string }>;
  unknowns: string[];
  unclear: string[];
};

type WordTable = {
  units: Record<string, number>;
  teens: Record<string, number>;
  tens: Record<string, number>;
  compounds?: Record<string, number>;
  hundred: string;
  point: string[];
  half_prefix: string[];
  separators: string[];
  inch: string[];
};

const TABLES: WordTable[] = [
  enWords as WordTable,
  hiWords as WordTable,
  mrWords as WordTable,
];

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

const INCH_TO_MM = 25.4;
const MAX_MM = 1000;
/** Placeholder so parseQuery keeps later dimensions in the correct slot. */
export const UNCLEAR_SLOT = "?";

const HARD_SEPARATORS = [
  "बाय",
  "बाई",
  "by",
  "buy",
  "bye",
  "bi",
  "bai",
  "x",
  "×",
  "*",
  "एक्स",
  "गुणिले",
  "गुणा",
];

/** Soft separators: only when they form slot-sep-slot-sep-slot with no hard separators. */
const SOFT_SEPARATORS = ["बाहेर", "बाहर"];

const FILLERS = [
  "मला",
  "मुझे",
  "हवा",
  "हवे",
  "हवी",
  "पाहिजे",
  "चाहिए",
  "please",
  "ऑइल",
  "ऑयल",
  "oil",
  "सील",
  "seal",
  "sell",
  "i",
  "need",
  "want",
  "mala",
  "mujhe",
  "mi",
  "hava",
  "hawa",
  "havi",
  "pahije",
  "chahiye",
];

function normalizeDigits(input: string): string {
  return input.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

function lookupWord(token: string): number | null {
  const key = token.toLowerCase();
  for (const table of TABLES) {
    if (table.compounds && key in table.compounds) {
      const v = table.compounds[key];
      if (v !== undefined && v >= 0) return v;
    }
    if (key in table.units) return table.units[key] ?? null;
    if (key in table.teens) return table.teens[key] ?? null;
    if (key in table.tens) return table.tens[key] ?? null;
  }
  return null;
}

function isHalfPrefix(token: string): boolean {
  const key = token.toLowerCase();
  return TABLES.some((t) => t.half_prefix.map((h) => h.toLowerCase()).includes(key));
}

function isPoint(token: string): boolean {
  const key = token.toLowerCase();
  return TABLES.some((t) => t.point.map((p) => p.toLowerCase()).includes(key));
}

function isHardSeparator(token: string): boolean {
  const key = token.toLowerCase();
  if (HARD_SEPARATORS.map((s) => s.toLowerCase()).includes(key)) return true;
  return TABLES.some((t) => t.separators.map((s) => s.toLowerCase()).includes(key));
}

function isSoftSeparator(token: string): boolean {
  return SOFT_SEPARATORS.includes(token);
}

function isInch(token: string): boolean {
  const key = token.toLowerCase();
  return TABLES.some((t) => t.inch.map((i) => i.toLowerCase()).includes(key));
}

function isHundred(token: string): boolean {
  const key = token.toLowerCase();
  return TABLES.some((t) => t.hundred.toLowerCase() === key);
}

function isFiller(token: string): boolean {
  return FILLERS.includes(token.toLowerCase());
}

function isValidMm(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= MAX_MM;
}

function digitCount(raw: string): number {
  return (raw.match(/\d/g) ?? []).length;
}

type SlotValue = { value: number | null; unclear: string[]; conversions: NormalizeResult["conversions"] };

/** Parse one slot's tokens into a single mm value or unclear (never guess). */
function parseSlotTokens(tokens: string[]): SlotValue {
  const conversions: NormalizeResult["conversions"] = [];
  const unclear: string[] = [];
  if (tokens.length === 0) {
    return { value: null, unclear: [], conversions };
  }

  // Compact 35x55 style inside one slot is not a single dimension — treat as unclear content
  const joined = tokens.join(" ");

  let i = 0;
  let value: number | null = null;
  const leftover: string[] = [];

  while (i < tokens.length) {
    const tok = tokens[i] ?? "";

    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      if (digitCount(tok) > 4) {
        unclear.push(tok);
        i += 1;
        if (tokens[i] && isInch(tokens[i]!)) i += 1;
        continue;
      }
      const num = Number(tok);
      const next = tokens[i + 1] ?? "";
      if (next && isInch(next)) {
        const mm = Math.round(num * INCH_TO_MM * 1000) / 1000;
        if (isValidMm(mm)) {
          conversions.push({
            original: `${num} inch`,
            mm,
            note: `1 inch = 25.4 mm → ${mm} mm`,
          });
          if (value === null) value = mm;
          else leftover.push(tok, next);
        } else {
          unclear.push(`${tok} ${next}`);
        }
        i += 2;
        continue;
      }
      if (!isValidMm(num)) {
        unclear.push(tok);
      } else if (value === null) {
        value = num;
      } else {
        leftover.push(tok);
      }
      i += 1;
      continue;
    }

    if (isHalfPrefix(tok)) {
      const next = tokens[i + 1] ?? "";
      const base = lookupWord(next);
      if (base === null) {
        unclear.push(tok);
        i += 1;
        continue;
      }
      const mm = base + 0.5;
      if (!isValidMm(mm)) unclear.push(`${tok} ${next}`);
      else if (value === null) value = mm;
      else leftover.push(tok, next);
      i += 2;
      continue;
    }

    if (isPoint(tok) && value !== null) {
      const next = tokens[i + 1] ?? "";
      const frac = lookupWord(next) ?? (/^\d+$/.test(next) ? Number(next) : null);
      if (frac === null) {
        unclear.push(tok);
        i += 1;
        continue;
      }
      const mm = value + frac / 10;
      if (!isValidMm(mm)) {
        unclear.push(String(mm));
        value = null;
      } else {
        value = mm;
      }
      i += 2;
      continue;
    }

    const compound = lookupWord(tok);
    if (compound !== null) {
      const next = tokens[i + 1] ?? "";
      const nextVal = lookupWord(next);
      const isTens = TABLES.some((t) => tok.toLowerCase() in t.tens);
      let mm: number | null = compound;
      let consumed = 1;
      if (isTens && nextVal !== null && nextVal < 10) {
        mm = compound + nextVal;
        consumed = 2;
      } else if (isHundred(next)) {
        mm = compound * 100;
        consumed = 2;
      } else if (isHundred(tok)) {
        unclear.push(tok);
        i += 1;
        continue;
      } else if (next && isInch(next)) {
        const converted = Math.round(compound * INCH_TO_MM * 1000) / 1000;
        if (isValidMm(converted)) {
          conversions.push({
            original: `${compound} inch`,
            mm: converted,
            note: `1 inch = 25.4 mm → ${converted} mm`,
          });
          mm = converted;
          consumed = 2;
        } else {
          unclear.push(`${tok} ${next}`);
          i += 2;
          continue;
        }
      }
      if (mm === null || !isValidMm(mm)) {
        unclear.push(consumed === 2 ? `${tok} ${next}` : tok);
      } else if (value === null) {
        value = mm;
      } else {
        leftover.push(...tokens.slice(i, i + consumed));
      }
      i += consumed;
      continue;
    }

    if (isInch(tok) || isHundred(tok)) {
      unclear.push(tok);
      i += 1;
      continue;
    }

    // Never map misheard words to numbers
    unclear.push(tok);
    i += 1;
  }

  for (const t of leftover) {
    if (!unclear.includes(t)) unclear.push(t);
  }

  // Multiple competing values in one slot → keep none (unknown), list tokens
  if (leftover.length > 0 && value !== null) {
    unclear.unshift(joined);
    return { value: null, unclear: [...new Set(unclear)], conversions: [] };
  }

  return { value, unclear: [...new Set(unclear)], conversions };
}

function useSoftSeparators(tokens: string[]): boolean {
  const softCount = tokens.filter(isSoftSeparator).length;
  const hardCount = tokens.filter(isHardSeparator).length;
  if (hardCount > 0) return false;
  if (softCount !== 2) return false;
  // Pattern: slot, sep, slot, sep, slot — separators not at ends, alternating
  const indices = tokens
    .map((t, i) => (isSoftSeparator(t) ? i : -1))
    .filter((i) => i >= 0);
  if (indices.length !== 2) return false;
  const [a, b] = indices as [number, number];
  return a > 0 && b > a + 1 && b < tokens.length - 1;
}

function splitIntoSlotTokenLists(tokens: string[]): string[][] {
  const soft = useSoftSeparators(tokens);
  const slots: string[][] = [[]];
  for (const tok of tokens) {
    const sep = isHardSeparator(tok) || (soft && isSoftSeparator(tok));
    if (sep) {
      slots.push([]);
      continue;
    }
    // Soft separators when not in pattern: ignore (do not become unclear noise in a slot)
    if (isSoftSeparator(tok)) continue;
    slots[slots.length - 1]!.push(tok);
  }
  return slots;
}

function slotsFromValues(values: Array<number | null>): SizeSlots {
  return {
    id_mm: values[0] ?? null,
    od_mm: values[1] ?? null,
    width_mm: values[2] ?? null,
  };
}

function textFromSlots(slots: SizeSlots): string {
  const parts = [slots.id_mm, slots.od_mm, slots.width_mm].map((v) =>
    v === null ? UNCLEAR_SLOT : String(v),
  );
  // Keep positional text whenever any slot was identified (including all-unknown triple)
  return `${parts[0]} x ${parts[1]} x ${parts[2]}`;
}

/**
 * Convert spoken / Devanagari size phrases into ordered ID / OD / Width slots.
 * Never guesses unknown or unclear tokens (S4, L5). Positions do not shift.
 */
export function normalizeSpokenSizes(raw: string): NormalizeResult {
  let text = normalizeDigits(raw.trim());
  text = text
    .replace(/[×✕✱]/g, " x ")
    .replace(/\*/g, " x ");

  // Explicit labels: ID … OD … width …
  const labeled = text.match(
    /(?:\bid\b|\bID\b)\s*[:=]?\s*(\d+(?:\.\d+)?).*?(?:\bod\b|\bOD\b)\s*[:=]?\s*(\d+(?:\.\d+)?).*?(?:width|w)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
  );
  if (labeled) {
    const id = Number(labeled[1]);
    const od = Number(labeled[2]);
    const width = Number(labeled[3]);
    const slots = {
      id_mm: isValidMm(id) ? id : null,
      od_mm: isValidMm(od) ? od : null,
      width_mm: isValidMm(width) ? width : null,
    };
    const unclear: string[] = [];
    if (!isValidMm(id)) unclear.push(labeled[1]!);
    if (!isValidMm(od)) unclear.push(labeled[2]!);
    if (!isValidMm(width)) unclear.push(labeled[3]!);
    return {
      text: textFromSlots(slots),
      slots,
      conversions: [],
      unknowns: [],
      unclear,
    };
  }

  // Expand compact size tokens like 35x55x7 into separated tokens before slotting
  const rough = text
    .split(/[\s,\/]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const tokens: string[] = [];
  for (const t of rough) {
    if (isFiller(t)) continue;
    if (/\d/.test(t) && /[xX×*]/.test(t)) {
      const parts = t.split(/[xX×*]+/).filter(Boolean);
      for (let p = 0; p < parts.length; p += 1) {
        tokens.push(parts[p]!);
        if (p < parts.length - 1) tokens.push("x");
      }
      continue;
    }
    tokens.push(t);
  }

  // No separators: try up to three number-like tokens in order (space-separated sizes)
  const hardOrSoft =
    tokens.some(isHardSeparator) || useSoftSeparators(tokens);

  let slotLists: string[][];
  if (hardOrSoft) {
    slotLists = splitIntoSlotTokenLists(tokens);
  } else {
    // Ignore lone soft separators already filtered in split; here just group as sequential number tokens
    const filtered = tokens.filter((t) => !isSoftSeparator(t));
    // Parse as a stream of values without separators — take first three values found
    const values: Array<number | null> = [];
    const unclear: string[] = [];
    const conversions: NormalizeResult["conversions"] = [];
    let i = 0;
    while (i < filtered.length && values.length < 3) {
      const chunk: string[] = [];
      // Consume one number phrase
      if (isHalfPrefix(filtered[i]!)) {
        chunk.push(filtered[i]!, filtered[i + 1] ?? "");
        i += filtered[i + 1] ? 2 : 1;
      } else if (lookupWord(filtered[i]!) !== null) {
        const isTens = TABLES.some((t) => filtered[i]!.toLowerCase() in t.tens);
        const next = filtered[i + 1];
        const nextVal = next ? lookupWord(next) : null;
        if (isTens && nextVal !== null && nextVal < 10) {
          chunk.push(filtered[i]!, next!);
          i += 2;
        } else if (next && isHundred(next)) {
          chunk.push(filtered[i]!, next);
          i += 2;
        } else if (next && isInch(next)) {
          chunk.push(filtered[i]!, next);
          i += 2;
        } else {
          chunk.push(filtered[i]!);
          i += 1;
        }
      } else if (/^\d+(?:\.\d+)?$/.test(filtered[i]!)) {
        if (filtered[i + 1] && isInch(filtered[i + 1]!)) {
          chunk.push(filtered[i]!, filtered[i + 1]!);
          i += 2;
        } else {
          chunk.push(filtered[i]!);
          i += 1;
        }
      } else {
        unclear.push(filtered[i]!);
        i += 1;
        continue;
      }
      const parsed = parseSlotTokens(chunk.filter(Boolean));
      values.push(parsed.value);
      unclear.push(...parsed.unclear);
      conversions.push(...parsed.conversions);
    }
    while (i < filtered.length) {
      if (!isSoftSeparator(filtered[i]!)) unclear.push(filtered[i]!);
      i += 1;
    }
    const slots = slotsFromValues(values);
    const hasAny = values.some((v) => v !== null) || values.length > 0;
    return {
      text: hasAny || unclear.length ? textFromSlots(slots) : "",
      slots,
      conversions: slots.id_mm || slots.od_mm || slots.width_mm ? conversions : [],
      unknowns: [],
      unclear: [...new Set(unclear)],
    };
  }

  // Drop empty leading/trailing from accidental separator edges, but keep middle empties as unknown slots
  while (slotLists.length > 0 && slotLists[0]!.length === 0) slotLists.shift();
  while (slotLists.length > 0 && slotLists[slotLists.length - 1]!.length === 0) slotLists.pop();

  const unclear: string[] = [];
  const conversions: NormalizeResult["conversions"] = [];
  const values: Array<number | null> = [];

  for (const slotTokens of slotLists.slice(0, 3)) {
    const parsed = parseSlotTokens(slotTokens);
    values.push(parsed.value);
    unclear.push(...parsed.unclear);
    // If slot had tokens but no value, those tokens are already in unclear
    if (slotTokens.length > 0 && parsed.value === null && parsed.unclear.length === 0) {
      unclear.push(...slotTokens);
    }
    conversions.push(...parsed.conversions);
  }

  const slots = slotsFromValues(values);
  const hasDimension = [slots.id_mm, slots.od_mm, slots.width_mm].some((v) => v !== null);

  return {
    text: slotLists.length > 0 ? textFromSlots(slots) : "",
    slots,
    conversions: hasDimension ? conversions : [],
    unknowns: [],
    unclear: [...new Set(unclear)],
  };
}

export function countValidSlots(slots: SizeSlots): number {
  return [slots.id_mm, slots.od_mm, slots.width_mm].filter((v) => v !== null).length;
}

export function hasThreeValidSlots(slots: SizeSlots): boolean {
  return countValidSlots(slots) === 3;
}

/**
 * Prefer the highest-ranked alternative that parses to three valid slots.
 * Never picks an alternative that requires guessing.
 */
export function pickBestTranscript(alternatives: string[]): {
  text: string;
  result: NormalizeResult;
  index: number;
} {
  const list = alternatives.map((t) => t.trim()).filter(Boolean);
  if (list.length === 0) {
    const empty = normalizeSpokenSizes("");
    return { text: "", result: empty, index: 0 };
  }
  for (let i = 0; i < list.length; i += 1) {
    const result = normalizeSpokenSizes(list[i]!);
    if (hasThreeValidSlots(result.slots)) {
      return { text: list[i]!, result, index: i };
    }
  }
  const result = normalizeSpokenSizes(list[0]!);
  return { text: list[0]!, result, index: 0 };
}

export function looksNonEnglishSpeech(raw: string): boolean {
  if (/[\u0900-\u097F]/.test(raw)) return true;
  return /\b(mala|mujhe|mi|hava|hawa|havi|pahije|chahiye|paintees|pastis|pachpan|panchavann)\b/i.test(
    raw,
  );
}
