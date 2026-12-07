import enWords from "@/data/number-words.en.json";
import hiWords from "@/data/number-words.hi.json";
import mrWords from "@/data/number-words.mr.json";

export type NormalizeResult = {
  text: string;
  conversions: Array<{ original: string; mm: number; note: string }>;
  unknowns: string[];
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
  if (key === "x" || key === "×" || key === "*") return true;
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

/**
 * Convert spoken / Devanagari size phrases into digit form for parseQuery.
 * Never guesses unknown tokens (S4, L5).
 */
export function normalizeSpokenSizes(raw: string): NormalizeResult {
  const conversions: NormalizeResult["conversions"] = [];
  const unknowns: string[] = [];
  let text = normalizeDigits(raw.trim());

  // Normalize separators early
  text = text
    .replace(/[×✕✱]/g, " x ")
    .replace(/\*/g, " x ");

  const tokens = text
    .split(/[\s,\/]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i] ?? "";

    if (isSeparator(tok)) {
      out.push("x");
      i += 1;
      continue;
    }

    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      let value = Number(tok);
      const next = tokens[i + 1] ?? "";
      if (next && isInch(next)) {
        const mm = Math.round(value * INCH_TO_MM * 1000) / 1000;
        conversions.push({
          original: `${value} inch`,
          mm,
          note: `1 inch = 25.4 mm → ${mm} mm`,
        });
        out.push(String(mm));
        i += 2;
        continue;
      }
      out.push(String(value));
      i += 1;
      continue;
    }

    if (isHalfPrefix(tok)) {
      const next = tokens[i + 1] ?? "";
      const base = lookupWord(next);
      if (base === null) {
        unknowns.push(tok);
        out.push(tok);
        i += 1;
        continue;
      }
      out.push(String(base + 0.5));
      i += 2;
      continue;
    }

    if (isPoint(tok)) {
      const next = tokens[i + 1] ?? "";
      const frac = lookupWord(next) ?? (/^\d+$/.test(next) ? Number(next) : null);
      const prev = out[out.length - 1];
      if (frac === null || prev === undefined || Number.isNaN(Number(prev))) {
        unknowns.push(tok);
        out.push(tok);
        i += 1;
        continue;
      }
      out[out.length - 1] = String(Number(prev) + frac / 10);
      i += 2;
      continue;
    }

    const compound = lookupWord(tok);
    if (compound !== null) {
      // tens + unit: thirty five
      const next = tokens[i + 1] ?? "";
      const nextVal = lookupWord(next);
      const isTens = TABLES.some((t) => tok.toLowerCase() in t.tens);
      if (isTens && nextVal !== null && nextVal < 10) {
        out.push(String(compound + nextVal));
        i += 2;
        continue;
      }
      // hundred pattern: one hundred
      if (isHundred(next)) {
        out.push(String(compound * 100));
        i += 2;
        continue;
      }
      const afterHundred = tokens[i + 1] ?? "";
      if (isHundred(tok)) {
        unknowns.push(tok);
        out.push(tok);
        i += 1;
        continue;
      }
      // inch after spoken number
      if (afterHundred && isInch(afterHundred) && !isTens) {
        // handled below via next token check after push? do now if next is inch
      }
      const maybeInch = tokens[i + 1] ?? "";
      if (maybeInch && isInch(maybeInch)) {
        const mm = Math.round(compound * INCH_TO_MM * 1000) / 1000;
        conversions.push({
          original: `${compound} inch`,
          mm,
          note: `1 inch = 25.4 mm → ${mm} mm`,
        });
        out.push(String(mm));
        i += 2;
        continue;
      }
      out.push(String(compound));
      i += 1;
      continue;
    }

    if (isInch(tok) || isHundred(tok)) {
      // stray unit words without a number
      unknowns.push(tok);
      i += 1;
      continue;
    }

    // Keep Latin product words like "oil"/"seal"; flag unknown script number-words
    if (/^[a-zA-Z]+$/.test(tok)) {
      out.push(tok);
      i += 1;
      continue;
    }

    // Devanagari or other tokens we cannot map
    unknowns.push(tok);
    out.push(tok);
    i += 1;
  }

  return {
    text: out.join(" "),
    conversions,
    unknowns,
  };
}
