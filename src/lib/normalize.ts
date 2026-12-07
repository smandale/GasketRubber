import enWords from "@/data/number-words.en.json";
import hiWords from "@/data/number-words.hi.json";
import mrWords from "@/data/number-words.mr.json";

export type NormalizeResult = {
  text: string;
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

const EXTRA_SEPARATORS = [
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

function isSeparator(token: string): boolean {
  const key = token.toLowerCase();
  if (EXTRA_SEPARATORS.map((s) => s.toLowerCase()).includes(key)) return true;
  return TABLES.some((t) => t.separators.map((s) => s.toLowerCase()).includes(key));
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

/**
 * Convert spoken / Devanagari size phrases into digit form for parseQuery.
 * Never guesses unknown or unclear tokens (S4, L5).
 */
export function normalizeSpokenSizes(raw: string): NormalizeResult {
  const conversions: NormalizeResult["conversions"] = [];
  const unknowns: string[] = [];
  const unclear: string[] = [];
  let text = normalizeDigits(raw.trim());

  text = text
    .replace(/[×✕✱]/g, " x ")
    .replace(/\*/g, " x ");

  const tokens = text
    .split(/[\s,\/]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => !isFiller(t));

  const out: string[] = [];
  let i = 0;

  const pushValidMm = (value: number, sourceLabel?: string) => {
    if (!isValidMm(value)) {
      unclear.push(sourceLabel ?? String(value));
      out.push(UNCLEAR_SLOT);
      return;
    }
    out.push(String(value));
  };

  while (i < tokens.length) {
    const tok = tokens[i] ?? "";

    if (isSeparator(tok)) {
      out.push("x");
      i += 1;
      continue;
    }

    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      if (digitCount(tok) > 4) {
        unclear.push(tok);
        out.push(UNCLEAR_SLOT);
        i += 1;
        if (tokens[i] && isInch(tokens[i]!)) i += 1;
        continue;
      }
      const value = Number(tok);
      const next = tokens[i + 1] ?? "";
      if (next && isInch(next)) {
        const mm = Math.round(value * INCH_TO_MM * 1000) / 1000;
        if (isValidMm(mm)) {
          conversions.push({
            original: `${value} inch`,
            mm,
            note: `1 inch = 25.4 mm → ${mm} mm`,
          });
          out.push(String(mm));
        } else {
          unclear.push(`${tok} ${next}`);
          out.push(UNCLEAR_SLOT);
        }
        i += 2;
        continue;
      }
      pushValidMm(value, tok);
      i += 1;
      continue;
    }

    if (isHalfPrefix(tok)) {
      const next = tokens[i + 1] ?? "";
      const base = lookupWord(next);
      if (base === null) {
        unknowns.push(tok);
        i += 1;
        continue;
      }
      pushValidMm(base + 0.5, `${tok} ${next}`);
      i += 2;
      continue;
    }

    if (isPoint(tok)) {
      const next = tokens[i + 1] ?? "";
      const frac = lookupWord(next) ?? (/^\d+$/.test(next) ? Number(next) : null);
      const prev = out[out.length - 1];
      if (frac === null || prev === undefined || prev === UNCLEAR_SLOT || Number.isNaN(Number(prev))) {
        unknowns.push(tok);
        i += 1;
        continue;
      }
      const value = Number(prev) + frac / 10;
      if (!isValidMm(value)) {
        unclear.push(String(value));
        out[out.length - 1] = UNCLEAR_SLOT;
      } else {
        out[out.length - 1] = String(value);
      }
      i += 2;
      continue;
    }

    const compound = lookupWord(tok);
    if (compound !== null) {
      const next = tokens[i + 1] ?? "";
      const nextVal = lookupWord(next);
      const isTens = TABLES.some((t) => tok.toLowerCase() in t.tens);
      if (isTens && nextVal !== null && nextVal < 10) {
        pushValidMm(compound + nextVal, `${tok} ${next}`);
        i += 2;
        continue;
      }
      if (isHundred(next)) {
        pushValidMm(compound * 100, `${tok} ${next}`);
        i += 2;
        continue;
      }
      if (isHundred(tok)) {
        unknowns.push(tok);
        i += 1;
        continue;
      }
      const maybeInch = tokens[i + 1] ?? "";
      if (maybeInch && isInch(maybeInch)) {
        const mm = Math.round(compound * INCH_TO_MM * 1000) / 1000;
        if (isValidMm(mm)) {
          conversions.push({
            original: `${compound} inch`,
            mm,
            note: `1 inch = 25.4 mm → ${mm} mm`,
          });
          out.push(String(mm));
        } else {
          unclear.push(`${tok} ${maybeInch}`);
          out.push(UNCLEAR_SLOT);
        }
        i += 2;
        continue;
      }
      pushValidMm(compound, tok);
      i += 1;
      continue;
    }

    if (isInch(tok) || isHundred(tok)) {
      unknowns.push(tok);
      i += 1;
      continue;
    }

    if (/\d/.test(tok) && /[xX×*]/.test(tok)) {
      out.push(tok);
      i += 1;
      continue;
    }

    if (/\d/.test(tok) && digitCount(tok) > 4) {
      unclear.push(tok);
      out.push(UNCLEAR_SLOT);
      i += 1;
      continue;
    }

    if (/\d/.test(tok)) {
      out.push(tok);
      i += 1;
      continue;
    }

    unknowns.push(tok);
    i += 1;
  }

  const hasDimension = out.some((t) => /^\d+(?:\.\d+)?$/.test(t));
  // Only keep conversions when at least one valid dimension remains
  const finalConversions = hasDimension ? conversions : [];
  // If the only slots are unclear placeholders, drop them so parse sees empty
  const cleaned = hasDimension
    ? out
    : out.filter((t) => t !== UNCLEAR_SLOT && t !== "x");

  return {
    text: cleaned.join(" "),
    conversions: finalConversions,
    unknowns,
    unclear,
  };
}

export function looksNonEnglishSpeech(raw: string): boolean {
  if (/[\u0900-\u097F]/.test(raw)) return true;
  return /\b(mala|mujhe|mi|hava|hawa|havi|pahije|chahiye|paintees|pastis|pachpan|panchavann)\b/i.test(
    raw,
  );
}
