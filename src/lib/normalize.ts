import dictionary from "@/data/number-words.json";
import ignoredWordsData from "@/data/ignored-words.json";

export type SizeSlots = {
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
};

export type SlotSourceKind = "label" | "order" | "none";

export type SlotMeta = {
  value: number | null;
  source: SlotSourceKind;
  /** Human-readable source, e.g. from 'ID' / from order, please confirm / not given */
  sourceLabel: string;
};

export type UnassignedNumber = {
  value: number;
  raw: string;
};

export type SizeRun = {
  slots: SizeSlots;
  cells: Array<{ value: number | null; raw: string; insideUnknown?: string }>;
  text: string;
};

export type ParseExtras = {
  product: string[];
  material: string[];
  profile: string[];
};

export type TokenLanguage = "en" | "hi" | "mr" | "unknown";

export type NormalizeResult = {
  text: string;
  slots: SizeSlots;
  slotMeta: { id: SlotMeta; od: SlotMeta; width: SlotMeta };
  conversions: Array<{ original: string; mm: number; note: string }>;
  /** Unknown words inside a size run (never mapped to a number). */
  unknowns: string[];
  /** Out-of-range + unknowns inside the size run (red UI). */
  unclear: string[];
  /** Filler words outside the size run (grey UI only). */
  ignored: string[];
  unassigned: UnassignedNumber[];
  sizeRuns: SizeRun[];
  needsConfirm: boolean;
  askWhich: boolean;
  multipleRuns: boolean;
  extras: ParseExtras;
  tokenLanguage: TokenLanguage;
  mixedWording: boolean;
};

/** Placeholder so positional text can show unknown slots. */
export const UNCLEAR_SLOT = "?";

const MAX_MM = 1000;
const INCH_TO_MM = 25.4;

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

type Dict = typeof dictionary;

const enMap = dictionary.en as Record<string, number>;
const hiMap = dictionary.hi as Record<string, number>;
const mrMap = dictionary.mr as Record<string, number>;

function normalizeDigits(input: string): string {
  return input.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

function isValidMm(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= MAX_MM;
}

function escapeReg(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function lookupExact(word: string): { value: number; lang: TokenLanguage } | null {
  const key = word.toLowerCase();
  if (key in mrMap) return { value: mrMap[key]!, lang: "mr" };
  if (key in hiMap) return { value: hiMap[key]!, lang: "hi" };
  if (key in enMap) return { value: enMap[key]!, lang: "en" };
  // Devanagari keys are case-sensitive as stored
  if (word in mrMap) return { value: mrMap[word]!, lang: "mr" };
  if (word in hiMap) return { value: hiMap[word]!, lang: "hi" };
  if (word in enMap) return { value: enMap[word]!, lang: "en" };
  return null;
}

/**
 * Roman "do" is both Hindi 2 and the Hinglish verb in "de do" (give).
 * Only treat it as a size number when it sits in size context (sep / unit / neighbor number).
 * Devanagari "दो" is unambiguous and always allowed.
 */
const AMBIGUOUS_ROMAN_NUMBER_WORDS = new Set(["do"]);

function isAmbiguousRomanNumberWord(tok: string): boolean {
  return AMBIGUOUS_ROMAN_NUMBER_WORDS.has(tok.toLowerCase());
}

function neighborLooksNumeric(tok: string | undefined): boolean {
  if (!tok) return false;
  if (/^\d+(?:\.\d+)?$/.test(tok)) return true;
  if (isHalfPrefix(tok)) return true;
  const hit = lookupExact(tok);
  return Boolean(hit) && !isAmbiguousRomanNumberWord(tok);
}

function ambiguousNumberHasSizeContext(tokens: string[], i: number): boolean {
  const prev = tokens[i - 1];
  const next = tokens[i + 1];
  // "de do" / "dedo" style imperative — never a size
  if ((prev ?? "").toLowerCase() === "de") return false;
  if (next && (isInchUnit(next) || isMmUnit(next))) return true;
  if (next && isSizeSepToken(next)) return true;
  if (prev && isSizeSepToken(prev)) return true;
  if (neighborLooksNumeric(prev) || neighborLooksNumeric(next)) return true;
  return false;
}

function isHalfPrefix(tok: string): boolean {
  const key = tok.toLowerCase();
  return dictionary.half_prefix.some((h) => h.toLowerCase() === key || h === tok);
}

function isMmUnit(tok: string): boolean {
  const key = tok.toLowerCase();
  return dictionary.units_mm.some((u) => u.toLowerCase() === key || u === tok);
}

function isInchUnit(tok: string): boolean {
  const key = tok.toLowerCase();
  return dictionary.units_inch.some((u) => u.toLowerCase() === key || u === tok);
}

function isProduct(tok: string): boolean {
  const key = tok.toLowerCase();
  return dictionary.product_words.some((p) => p.toLowerCase() === key || p === tok);
}

function isMaterial(tok: string): boolean {
  return dictionary.material_words.some((m) => m.toLowerCase() === tok.toLowerCase());
}

function isProfile(tok: string): boolean {
  return dictionary.profile_words.some((p) => p.toLowerCase() === tok.toLowerCase());
}

function isFiller(tok: string): boolean {
  return dictionary.fillers.some((f) => f.toLowerCase() === tok.toLowerCase() || f === tok);
}

const IGNORED_SET = new Set(
  (ignoredWordsData.words as string[]).map((w) => w.toLowerCase()),
);
const IGNORED_DEV = new Set(
  (ignoredWordsData.words as string[]).filter((w) => /[\u0900-\u097F]/.test(w)),
);
const COND_SEPS = new Set(
  ((dictionary as { conditional_separators?: string[] }).conditional_separators ?? [
    "and",
    "और",
    "आणि",
    "ani",
    "aur",
  ]).map((s) => s.toLowerCase()),
);

function isIgnoredWord(tok: string): boolean {
  if (IGNORED_DEV.has(tok)) return true;
  if (IGNORED_SET.has(tok.toLowerCase())) return true;
  return dictionary.fillers.some((f) => f.toLowerCase() === tok.toLowerCase() || f === tok);
}

function isAlwaysSep(tok: string): boolean {
  const key = tok.toLowerCase();
  return dictionary.separators.some((s) => s.toLowerCase() === key || s === tok);
}

function isCondSep(tok: string): boolean {
  return COND_SEPS.has(tok.toLowerCase()) || COND_SEPS.has(tok);
}

/** Always-separators, or soft seps when the soft pattern applies. */
function isHardSep(tok: string): boolean {
  return isAlwaysSep(tok);
}

function isSoftSep(tok: string): boolean {
  return dictionary.soft_separators.includes(tok);
}

/** Size separator: always-sep, or conditional only when between numberish neighbors. */
function isSizeSepToken(tok: string): boolean {
  return isAlwaysSep(tok) || isCondSep(tok) || isSoftSep(tok);
}

type LabelKind = "id" | "od" | "width";

const LABEL_PHRASES: Array<{ kind: LabelKind; phrase: string }> = (() => {
  const items: Array<{ kind: LabelKind; phrase: string }> = [];
  for (const [kind, list] of Object.entries(dictionary.labels) as Array<
    [LabelKind, string[]]
  >) {
    for (const phrase of list) items.push({ kind, phrase });
  }
  return items.sort((a, b) => b.phrase.length - a.phrase.length);
})();

function matchLabelAt(tokens: string[], i: number): { kind: LabelKind; len: number; raw: string } | null {
  for (const { kind, phrase } of LABEL_PHRASES) {
    const parts = phrase.toLowerCase().split(/\s+/);
    if (i + parts.length > tokens.length) continue;
    let ok = true;
    for (let p = 0; p < parts.length; p += 1) {
      if ((tokens[i + p] ?? "").toLowerCase() !== parts[p]) {
        ok = false;
        break;
      }
    }
    if (ok) return { kind, len: parts.length, raw: phrase };
  }
  return null;
}

type FoundNumber = {
  value: number | null;
  raw: string;
  outOfRange: boolean;
  conversion?: { original: string; mm: number; note: string };
  langs: TokenLanguage[];
};

function composeEnglishTens(tokens: string[], i: number): { value: number; len: number; lang: TokenLanguage } | null {
  const a = lookupExact(tokens[i] ?? "");
  if (!a || a.lang !== "en") return null;
  // tens word like thirty (value multiple of 10, 20-90) + unit
  if (a.value >= 20 && a.value <= 90 && a.value % 10 === 0) {
    const b = lookupExact(tokens[i + 1] ?? "");
    if (b && b.lang === "en" && b.value >= 1 && b.value <= 9) {
      return { value: a.value + b.value, len: 2, lang: "en" };
    }
  }
  // hundred composition: "one" "hundred" optional rest already in flat map mostly
  if (a.value >= 1 && a.value <= 9 && (tokens[i + 1] ?? "").toLowerCase() === "hundred") {
    let value = a.value * 100;
    let len = 2;
    const next = composeEnglishTens(tokens, i + 2);
    if (next) {
      value += next.value;
      len += next.len;
    } else {
      const u = lookupExact(tokens[i + 2] ?? "");
      if (u && u.lang === "en" && u.value < 100) {
        value += u.value;
        len += 1;
      }
    }
    return { value, len, lang: "en" };
  }
  return null;
}

function readNumberAt(tokens: string[], i: number): { found: FoundNumber; len: number } | null {
  const tok = tokens[i] ?? "";
  if (!tok) return null;

  // half prefix + number
  if (isHalfPrefix(tok)) {
    const next = readNumberAt(tokens, i + 1);
    if (!next || next.found.value === null) {
      return {
        found: { value: null, raw: tok, outOfRange: false, langs: [] },
        len: 1,
      };
    }
    const base = next.found.value;
    const value = base + 0.5;
    const raw = `${tok} ${next.found.raw}`;
    const outOfRange = !isValidMm(value);
    return {
      found: {
        value: outOfRange ? null : value,
        raw,
        outOfRange,
        langs: next.found.langs,
        conversion: next.found.conversion,
      },
      len: 1 + next.len,
    };
  }

  // explicit unknown slot placeholder from a prior normalize pass
  if (tok === "?" || tok === UNCLEAR_SLOT) {
    return {
      found: { value: null, raw: tok, outOfRange: false, langs: [] },
      len: 1,
    };
  }

  // digits
  if (/^\d+(?:\.\d+)?$/.test(tok)) {
    let value = Number(tok);
    let raw = tok;
    let len = 1;
    let conversion: FoundNumber["conversion"];
    const next = tokens[i + 1] ?? "";
    if (next && isInchUnit(next)) {
      const mm = Math.round(value * INCH_TO_MM * 1000) / 1000;
      raw = `${tok} ${next}`;
      len = 2;
      if (isValidMm(mm)) {
        conversion = {
          original: `${Number(tok)} inch`,
          mm,
          note: `1 inch = 25.4 mm → ${mm} mm`,
        };
        value = mm;
      } else {
        // absurd inch conversion — keep out of range, no conversion note
        return {
          found: {
            value: null,
            raw: tok,
            outOfRange: true,
            langs: [],
          },
          len: 2,
        };
      }
    } else if (next && isMmUnit(next)) {
      raw = `${tok} ${next}`;
      len = 2;
    }
    const outOfRange = !isValidMm(value);
    return {
      found: {
        value: outOfRange ? null : value,
        raw: outOfRange ? tok : raw,
        outOfRange,
        langs: [],
        conversion,
      },
      len,
    };
  }

  // multi-word english compounds already in map ("thirty five" as two tokens)
  const two = `${tok} ${tokens[i + 1] ?? ""}`.toLowerCase();
  const three = `${tok} ${tokens[i + 1] ?? ""} ${tokens[i + 2] ?? ""}`.toLowerCase();
  if (tokens[i + 2] && three in enMap) {
    let value = enMap[three]!;
    let raw = `${tok} ${tokens[i + 1]} ${tokens[i + 2]}`;
    let len = 3;
    let conversion: FoundNumber["conversion"];
    const next = tokens[i + 3] ?? "";
    if (next && isInchUnit(next)) {
      const mm = Math.round(value * INCH_TO_MM * 1000) / 1000;
      conversion = { original: `${value} inch`, mm, note: `1 inch = 25.4 mm → ${mm} mm` };
      value = mm;
      raw = `${raw} ${next}`;
      len = 4;
    }
    const outOfRange = !isValidMm(value);
    return {
      found: {
        value: outOfRange ? null : value,
        raw,
        outOfRange,
        langs: ["en"],
        conversion,
      },
      len,
    };
  }
  if (tokens[i + 1] && two in enMap) {
    let value = enMap[two]!;
    let raw = `${tok} ${tokens[i + 1]}`;
    let len = 2;
    let conversion: FoundNumber["conversion"];
    const next = tokens[i + 2] ?? "";
    if (next && isInchUnit(next)) {
      const mm = Math.round(value * INCH_TO_MM * 1000) / 1000;
      conversion = { original: `${value} inch`, mm, note: `1 inch = 25.4 mm → ${mm} mm` };
      value = mm;
      raw = `${raw} ${next}`;
      len = 3;
    }
    const outOfRange = !isValidMm(value);
    return {
      found: {
        value: outOfRange ? null : value,
        raw,
        outOfRange,
        langs: ["en"],
        conversion,
      },
      len,
    };
  }

  const composed = composeEnglishTens(tokens, i);
  if (composed) {
    let value = composed.value;
    let raw = tokens.slice(i, i + composed.len).join(" ");
    let len = composed.len;
    let conversion: FoundNumber["conversion"];
    const next = tokens[i + len] ?? "";
    if (next && isInchUnit(next)) {
      const mm = Math.round(value * INCH_TO_MM * 1000) / 1000;
      conversion = { original: `${value} inch`, mm, note: `1 inch = 25.4 mm → ${mm} mm` };
      value = mm;
      raw = `${raw} ${next}`;
      len += 1;
    }
    const outOfRange = !isValidMm(value);
    return {
      found: {
        value: outOfRange ? null : value,
        raw,
        outOfRange,
        langs: [composed.lang],
        conversion,
      },
      len,
    };
  }

  const hit = lookupExact(tok);
  if (hit) {
    if (isAmbiguousRomanNumberWord(tok) && !ambiguousNumberHasSizeContext(tokens, i)) {
      return null;
    }
    let value = hit.value;
    let raw = tok;
    let len = 1;
    let conversion: FoundNumber["conversion"];
    // Hindi/Marathi hundred: एक सौ
    const nextTok = tokens[i + 1] ?? "";
    if (
      (nextTok === "सौ" || nextTok.toLowerCase() === "sau" || nextTok === "शंभर" || nextTok.toLowerCase() === "shambhar") &&
      hit.value >= 1 &&
      hit.value <= 9
    ) {
      value = hit.value * 100;
      raw = `${tok} ${nextTok}`;
      len = 2;
    }
    const unitTok = tokens[i + len] ?? "";
    if (unitTok && isInchUnit(unitTok)) {
      const mm = Math.round(value * INCH_TO_MM * 1000) / 1000;
      conversion = { original: `${value} inch`, mm, note: `1 inch = 25.4 mm → ${mm} mm` };
      value = mm;
      raw = `${raw} ${unitTok}`;
      len += 1;
    } else if (unitTok && isMmUnit(unitTok)) {
      raw = `${raw} ${unitTok}`;
      len += 1;
    }
    const outOfRange = !isValidMm(value);
    return {
      found: {
        value: outOfRange ? null : value,
        raw,
        outOfRange,
        langs: [hit.lang],
        conversion,
      },
      len,
    };
  }

  return null;
}

function tokenize(raw: string): string[] {
  let text = normalizeDigits(raw.trim());
  text = text.replace(/[×✕✱]/g, " x ");
  text = text.replace(/\*/g, " x ");
  // Keep slash/comma/dash as separators by spacing them
  text = text.replace(/[,/–—]/g, " $& ");
  text = text.replace(/(?<!\d)-(?!\d)/g, " - ");
  // Expand compact 35x55x7
  text = text.replace(/(\d+(?:\.\d+)?)[xX×*](\d+(?:\.\d+)?)(?:[xX×*](\d+(?:\.\d+)?))?/g, (_, a, b, c) =>
    c ? `${a} x ${b} x ${c}` : `${a} x ${b}`,
  );
  // Split on whitespace; also peel trailing punctuation
  const rough = text
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => t.replace(/^[:.=]+|[:.=]+$/g, ""))
    .filter(Boolean);

  // Collapse runs of separators into one
  const out: string[] = [];
  for (const t of rough) {
    if (isHardSep(t) || isSoftSep(t)) {
      if (out.length && (isHardSep(out[out.length - 1]!) || isSoftSep(out[out.length - 1]!))) {
        // keep first hard if any; soft may stay if first
        if (isHardSep(t) && isSoftSep(out[out.length - 1]!)) {
          out[out.length - 1] = t;
        }
        continue;
      }
    }
    out.push(t);
  }
  return out;
}

function useSoftSeparators(tokens: string[]): boolean {
  const softCount = tokens.filter(isSoftSep).length;
  const hardCount = tokens.filter(isHardSep).length;
  if (hardCount > 0) return false;
  if (softCount !== 2) return false;
  const indices = tokens.map((t, i) => (isSoftSep(t) ? i : -1)).filter((i) => i >= 0);
  if (indices.length !== 2) return false;
  const [a, b] = indices as [number, number];
  return a > 0 && b > a + 1 && b < tokens.length - 1;
}

function sourceLabelFor(kind: SlotSourceKind, labelRaw?: string): string {
  if (kind === "label" && labelRaw) return `from '${labelRaw}'`;
  if (kind === "order") return "from order, please confirm";
  return "not given";
}

function textFromSlots(slots: SizeSlots): string {
  const parts = [slots.id_mm, slots.od_mm, slots.width_mm].map((v) =>
    v === null ? UNCLEAR_SLOT : String(v),
  );
  return `${parts[0]} x ${parts[1]} x ${parts[2]}`;
}

function pickTokenLanguage(scores: { en: number; hi: number; mr: number }): {
  language: TokenLanguage;
  mixed: boolean;
} {
  const { en, hi, mr } = scores;
  const total = en + hi + mr;
  if (total === 0) return { language: "unknown", mixed: false };
  const ranked = (
    [
      ["mr", mr],
      ["hi", hi],
      ["en", en],
    ] as Array<[TokenLanguage, number]>
  ).sort((a, b) => b[1] - a[1]);
  const top = ranked[0]!;
  const second = ranked[1]!;
  const mixed = second[1] > 0 && top[0] !== "en" && (en > 0 || second[1] > 0);
  // Prefer mr/hi markers over English when present
  if (mr > 0 || hi > 0) {
    const lang: TokenLanguage = mr >= hi ? "mr" : "hi";
    const mixedWording = en > 0 || (mr > 0 && hi > 0);
    return { language: lang, mixed: mixedWording };
  }
  if (en > 0) return { language: "en", mixed: false };
  return { language: top[0] === "unknown" ? "unknown" : top[0], mixed };
}

type RunCell = {
  value: number | null;
  raw: string;
  outOfRange: boolean;
  insideUnknown?: string;
  conversion?: { original: string; mm: number; note: string };
  langs: TokenLanguage[];
};

function prevNumberish(tokens: string[], idx: number): boolean {
  for (let p = idx - 1; p >= 0; p -= 1) {
    const t = tokens[p]!;
    if (isIgnoredWord(t) || isProduct(t) || isMaterial(t) || isProfile(t) || isFiller(t)) continue;
    if (isMmUnit(t) || isInchUnit(t)) continue;
    if (isSizeSepToken(t)) continue;
    if (matchLabelAt(tokens, p)) return true;
    const n = readNumberAt(tokens, p);
    return Boolean(n && (n.found.value !== null || n.found.outOfRange || n.found.raw === "?"));
  }
  return false;
}

function nextNumberish(tokens: string[], idx: number): boolean {
  for (let p = idx + 1; p < tokens.length; p += 1) {
    const t = tokens[p]!;
    if (isIgnoredWord(t) || isProduct(t) || isMaterial(t) || isProfile(t) || isFiller(t)) continue;
    if (isMmUnit(t) || isInchUnit(t)) continue;
    if (isSizeSepToken(t)) continue;
    if (matchLabelAt(tokens, p)) return true;
    const n = readNumberAt(tokens, p);
    return Boolean(n && (n.found.value !== null || n.found.outOfRange || n.found.raw === "?"));
  }
  return false;
}

/** Conditional seps only between numbers/labels; always-seps always count. Soft only if soft mode. */
function isActiveSizeSep(tokens: string[], idx: number, soft: boolean): boolean {
  const tok = tokens[idx]!;
  if (isAlwaysSep(tok)) return true;
  if (soft && isSoftSep(tok)) return true;
  if (isCondSep(tok)) return prevNumberish(tokens, idx) && nextNumberish(tokens, idx);
  if (isSoftSep(tok)) return false;
  return false;
}

function readRunCell(tokens: string[], i: number): { cell: RunCell; len: number } | null {
  const num = readNumberAt(tokens, i);
  if (num) {
    return {
      cell: {
        value: num.found.value,
        raw: num.found.raw,
        outOfRange: num.found.outOfRange,
        conversion: num.found.conversion,
        langs: num.found.langs,
      },
      len: num.len,
    };
  }
  const tok = tokens[i];
  if (!tok) return null;
  if (
    isIgnoredWord(tok) ||
    isProduct(tok) ||
    isMaterial(tok) ||
    isProfile(tok) ||
    isFiller(tok) ||
    isSizeSepToken(tok) ||
    matchLabelAt(tokens, i)
  ) {
    return null;
  }
  // Unknown word as a slot cell (inside a run)
  return {
    cell: {
      value: null,
      raw: tok,
      outOfRange: false,
      insideUnknown: tok,
      langs: [],
    },
    len: 1,
  };
}

/**
 * If a 2-cell "by" run is preceded by a broken lead (unknown / incomplete compound
 * then sep), expand to a 3-cell run with a null first slot so we ask instead of
 * shifting OD/Width into ID/OD (S4 — never invent a size).
 */
function brokenLeadBeforeRun(
  tokens: string[],
  runStart: number,
  soft: boolean,
): { start: number; cell: RunCell } | null {
  let j = runStart - 1;
  if (j < 0 || !isActiveSizeSep(tokens, j, soft)) return null;
  while (j >= 0 && isActiveSizeSep(tokens, j, soft)) j -= 1;
  if (j < 0) return null;
  const end = j;
  while (
    j >= 0 &&
    !isActiveSizeSep(tokens, j, soft) &&
    !isIgnoredWord(tokens[j]!) &&
    !isFiller(tokens[j]!) &&
    !isProduct(tokens[j]!) &&
    !isMaterial(tokens[j]!) &&
    !isProfile(tokens[j]!) &&
    !matchLabelAt(tokens, j)
  ) {
    j -= 1;
  }
  const leadStart = j + 1;
  if (leadStart > end) return null;
  const num = readNumberAt(tokens, leadStart);
  // Complete number covering the lead → not broken (should have been part of a longer run).
  if (num && num.found.value !== null && leadStart + num.len - 1 === end) return null;
  const raw = tokens.slice(leadStart, end + 1).join(" ");
  return {
    start: leadStart,
    cell: {
      value: null,
      raw,
      outOfRange: false,
      insideUnknown: raw,
      langs: [],
    },
  };
}

/**
 * Find size runs: number (sep number){1,2} with only active separators between cells.
 * Words outside the run do not break the search.
 */
function findSizeRuns(
  tokens: string[],
  soft: boolean,
): { runs: Array<{ cells: RunCell[]; start: number; end: number }>; covered: Set<number> } {
  const runs: Array<{ cells: RunCell[]; start: number; end: number }> = [];
  const covered = new Set<number>();
  let i = 0;
  while (i < tokens.length) {
    if (covered.has(i)) {
      i += 1;
      continue;
    }
    const first = readNumberAt(tokens, i);
    if (!first || (first.found.value === null && !first.found.outOfRange && first.found.raw !== "?")) {
      i += 1;
      continue;
    }
    const cells: RunCell[] = [
      {
        value: first.found.value,
        raw: first.found.raw,
        outOfRange: first.found.outOfRange,
        conversion: first.found.conversion,
        langs: first.found.langs,
      },
    ];
    let j = i + first.len;
    while (cells.length < 3 && j < tokens.length) {
      if (!isActiveSizeSep(tokens, j, soft)) break;
      j += 1;
      // collapse repeated seps
      while (j < tokens.length && isActiveSizeSep(tokens, j, soft)) j += 1;
      const next = readRunCell(tokens, j);
      if (!next) break;
      cells.push(next.cell);
      j += next.len;
    }
    // A run needs at least two cells linked by a sep (N sep N) or three.
    // Prefer runs that used a separator (cells.length >= 2).
    if (cells.length >= 2) {
      if (cells.length === 2) {
        const lead = brokenLeadBeforeRun(tokens, i, soft);
        if (lead) {
          cells.unshift(lead.cell);
          i = lead.start;
        }
      }
      runs.push({ cells, start: i, end: j });
      for (let k = i; k < j; k += 1) covered.add(k);
      i = j;
      continue;
    }
    i += 1;
  }
  return { runs, covered };
}

/** Imperative “give me” frames — never sizes. Other ignored phrases stay word-level. */
const STRIP_PHRASES = ["de do bus", "de do", "दे दो बस", "दे दो"].sort(
  (a, b) => b.length - a.length,
);

function stripGivePhrases(raw: string): string {
  let text = raw;
  for (const phrase of STRIP_PHRASES) {
    const re = new RegExp(`(?:^|\\s+)${escapeReg(phrase)}(?=\\s+|$)`, "gi");
    text = text.replace(re, " ");
  }
  return text;
}

/**
 * Tokenize and parse size phrases into ID / OD / Width without guessing.
 * Finds the size run first; filler words outside the run are ignored (grey), not errors.
 */
export function normalizeSpokenSizes(raw: string): NormalizeResult {
  const tokens = tokenize(stripGivePhrases(raw));
  const soft = useSoftSeparators(tokens);

  const conversions: NormalizeResult["conversions"] = [];
  const unknowns: string[] = [];
  const unclear: string[] = [];
  const ignored: string[] = [];
  const extras: ParseExtras = { product: [], material: [], profile: [] };
  const langScores = { en: 0, hi: 0, mr: 0 };

  type Labeled = { kind: LabelKind; value: number; raw: string; labelRaw: string };
  const labeled: Labeled[] = [];

  // Pass 1: labels + extras + language markers
  let i = 0;
  let pendingLabel: { kind: LabelKind; raw: string } | null = null;
  while (i < tokens.length) {
    const tok = tokens[i]!;
    if (isCondSep(tok) && !isActiveSizeSep(tokens, i, soft)) {
      // conjunction used as filler — ignore
      i += 1;
      continue;
    }
    if (isSoftSep(tok) && !soft) {
      i += 1;
      continue;
    }
    if (isAlwaysSep(tok) || (soft && isSoftSep(tok))) {
      pendingLabel = null;
      i += 1;
      continue;
    }
    if (isCondSep(tok) && isActiveSizeSep(tokens, i, soft)) {
      pendingLabel = null;
      i += 1;
      continue;
    }
    const label = matchLabelAt(tokens, i);
    if (label) {
      pendingLabel = { kind: label.kind, raw: label.raw };
      i += label.len;
      continue;
    }
    if (isProduct(tok) || isMaterial(tok) || isProfile(tok)) {
      if (isProduct(tok) && !extras.product.includes(tok)) extras.product.push(tok);
      if (isMaterial(tok) && !extras.material.includes(tok.toUpperCase())) {
        extras.material.push(tok.toUpperCase());
      }
      if (isProfile(tok) && !extras.profile.includes(tok.toUpperCase())) {
        extras.profile.push(tok.toUpperCase());
      }
      i += 1;
      continue;
    }
    if (isIgnoredWord(tok) || isFiller(tok)) {
      i += 1;
      continue;
    }
    if (isMmUnit(tok) || isInchUnit(tok)) {
      i += 1;
      continue;
    }
    const num = readNumberAt(tokens, i);
    if (num) {
      for (const lang of num.found.langs) {
        if (lang === "en" || lang === "hi" || lang === "mr") langScores[lang] += 1;
      }
      const afterLab = pendingLabel ? null : matchLabelAt(tokens, i + num.len);
      const kind = pendingLabel?.kind ?? afterLab?.kind ?? null;
      const labelRaw = pendingLabel?.raw ?? afterLab?.raw;
      if (kind && num.found.value !== null) {
        if (num.found.conversion) conversions.push(num.found.conversion);
        labeled.push({
          kind,
          value: num.found.value,
          raw: num.found.raw,
          labelRaw: labelRaw ?? kind.toUpperCase(),
        });
      }
      let advance = num.len;
      if (afterLab) advance += afterLab.len;
      pendingLabel = null;
      i += advance;
      continue;
    }
    pendingLabel = null;
    i += 1;
  }

  const slotMeta: NormalizeResult["slotMeta"] = {
    id: { value: null, source: "none", sourceLabel: sourceLabelFor("none") },
    od: { value: null, source: "none", sourceLabel: sourceLabelFor("none") },
    width: { value: null, source: "none", sourceLabel: sourceLabelFor("none") },
  };

  for (const L of labeled) {
    const key = L.kind === "id" ? "id" : L.kind === "od" ? "od" : "width";
    slotMeta[key] = {
      value: L.value,
      source: "label",
      sourceLabel: sourceLabelFor("label", L.labelRaw),
    };
  }

  let needsConfirm = false;
  let askWhich = false;
  let multipleRuns = false;
  const unassigned: UnassignedNumber[] = [];
  const sizeRuns: SizeRun[] = [];
  const anyLabel = labeled.length > 0;

  const { runs, covered } = anyLabel
    ? { runs: [], covered: new Set<number>() }
    : findSizeRuns(tokens, soft);

  if (!anyLabel && runs.length > 1) {
    multipleRuns = true;
    askWhich = true;
    for (const run of runs) {
      const vals = [0, 1, 2].map((idx) => run.cells[idx]?.value ?? null);
      const slots: SizeSlots = {
        id_mm: vals[0] ?? null,
        od_mm: vals[1] ?? null,
        width_mm: vals[2] ?? null,
      };
      sizeRuns.push({
        slots,
        cells: run.cells.map((c) => ({
          value: c.value,
          raw: c.raw,
          insideUnknown: c.insideUnknown,
        })),
        text: textFromSlots(slots),
      });
      for (const c of run.cells) {
        if (c.value !== null) unassigned.push({ value: c.value, raw: c.raw });
        if (c.insideUnknown) {
          unknowns.push(c.insideUnknown);
          unclear.push(c.insideUnknown);
        }
        if (c.outOfRange) unclear.push(c.raw.split(/\s+/)[0] ?? c.raw);
        if (c.conversion) conversions.push(c.conversion);
        for (const lang of c.langs) {
          if (lang === "en" || lang === "hi" || lang === "mr") langScores[lang] += 1;
        }
      }
    }
  } else if (!anyLabel && runs.length === 1) {
    const run = runs[0]!;
    const keys: Array<"id" | "od" | "width"> = ["id", "od", "width"];
    needsConfirm = true;
    for (let c = 0; c < 3; c += 1) {
      const cell = run.cells[c];
      if (!cell) {
        slotMeta[keys[c]!] = {
          value: null,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
        continue;
      }
      if (cell.conversion) conversions.push(cell.conversion);
      for (const lang of cell.langs) {
        if (lang === "en" || lang === "hi" || lang === "mr") langScores[lang] += 1;
      }
      if (cell.insideUnknown) {
        unknowns.push(cell.insideUnknown);
        unclear.push(cell.insideUnknown);
      }
      if (cell.outOfRange) unclear.push(cell.raw.split(/\s+/)[0] ?? cell.raw);
      slotMeta[keys[c]!] = {
        value: cell.value,
        source: "order",
        sourceLabel: sourceLabelFor("order"),
      };
    }
    sizeRuns.push({
      slots: {
        id_mm: slotMeta.id.value,
        od_mm: slotMeta.od.value,
        width_mm: slotMeta.width.value,
      },
      cells: run.cells.map((c) => ({
        value: c.value,
        raw: c.raw,
        insideUnknown: c.insideUnknown,
      })),
      text: textFromSlots({
        id_mm: slotMeta.id.value,
        od_mm: slotMeta.od.value,
        width_mm: slotMeta.width.value,
      }),
    });
  } else if (!anyLabel && soft) {
    // Soft separator pattern (बाहेर/बाहर ×2): three positional slots, unclear stay put
    const groups: string[][] = [[]];
    for (const t of tokens) {
      if (isSoftSep(t)) {
        groups.push([]);
        continue;
      }
      if (isIgnoredWord(t) || isProduct(t) || isFiller(t)) continue;
      groups[groups.length - 1]!.push(t);
    }
    while (groups.length && groups[0]!.length === 0) groups.shift();
    while (groups.length && groups[groups.length - 1]!.length === 0) groups.pop();
    if (groups.length >= 3) {
      needsConfirm = true;
      const keys: Array<"id" | "od" | "width"> = ["id", "od", "width"];
      for (let g = 0; g < 3; g += 1) {
        const gTokens = groups[g]!;
        const n = readNumberAt(gTokens, 0);
        if (n && n.found.value !== null && n.len === gTokens.length) {
          if (n.found.conversion) conversions.push(n.found.conversion);
          for (const lang of n.found.langs) {
            if (lang === "en" || lang === "hi" || lang === "mr") langScores[lang] += 1;
          }
          slotMeta[keys[g]!] = {
            value: n.found.value,
            source: "order",
            sourceLabel: sourceLabelFor("order"),
          };
        } else if (n && n.found.outOfRange) {
          unclear.push(n.found.raw.split(/\s+/)[0] ?? n.found.raw);
          slotMeta[keys[g]!] = {
            value: null,
            source: "order",
            sourceLabel: sourceLabelFor("order"),
          };
        } else {
          for (const w of gTokens) {
            unknowns.push(w);
            unclear.push(w);
          }
          slotMeta[keys[g]!] = {
            value: null,
            source: "order",
            sourceLabel: sourceLabelFor("order"),
          };
        }
      }
    }
  } else if (!anyLabel) {
    // No separator run: bare numbers (e.g. "35 55 7") or single number word (panchawan)
    const bare: RunCell[] = [];
    for (let p = 0; p < tokens.length; ) {
      if (covered.has(p)) {
        p += 1;
        continue;
      }
      const tok = tokens[p]!;
      if (
        isIgnoredWord(tok) ||
        isProduct(tok) ||
        isMaterial(tok) ||
        isProfile(tok) ||
        isFiller(tok) ||
        isSizeSepToken(tok) ||
        matchLabelAt(tokens, p)
      ) {
        p += 1;
        continue;
      }
      const num = readNumberAt(tokens, p);
      if (num) {
        bare.push({
          value: num.found.value,
          raw: num.found.raw,
          outOfRange: num.found.outOfRange,
          conversion: num.found.conversion,
          langs: num.found.langs,
        });
        for (const lang of num.found.langs) {
          if (lang === "en" || lang === "hi" || lang === "mr") langScores[lang] += 1;
        }
        p += num.len;
        continue;
      }
      p += 1;
    }
    const validBare = bare.filter((b) => b.value !== null);
    if (bare.length >= 3) {
      needsConfirm = true;
      const keys: Array<"id" | "od" | "width"> = ["id", "od", "width"];
      for (let k = 0; k < 3; k += 1) {
        const cell = bare[k]!;
        if (cell.conversion) conversions.push(cell.conversion);
        if (cell.outOfRange) unclear.push(cell.raw.split(/\s+/)[0] ?? cell.raw);
        slotMeta[keys[k]!] = {
          value: cell.value,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
      }
    } else if (validBare.length === 2) {
      // Two bare numbers → ID then OD in order; width unknown (never guess).
      needsConfirm = true;
      const [a, b] = validBare;
      if (a!.conversion) conversions.push(a!.conversion);
      if (b!.conversion) conversions.push(b!.conversion);
      slotMeta.id = {
        value: a!.value,
        source: "order",
        sourceLabel: sourceLabelFor("order"),
      };
      slotMeta.od = {
        value: b!.value,
        source: "order",
        sourceLabel: sourceLabelFor("order"),
      };
      slotMeta.width = {
        value: null,
        source: "order",
        sourceLabel: sourceLabelFor("none"),
      };
    } else if (validBare.length === 1) {
      askWhich = true;
      for (const b of validBare) {
        if (b.conversion) conversions.push(b.conversion);
        unassigned.push({ value: b.value!, raw: b.raw });
      }
    } else {
      for (const b of bare) {
        if (b.outOfRange) unclear.push(b.raw.split(/\s+/)[0] ?? b.raw);
        if (b.conversion) conversions.push(b.conversion);
      }
    }
  }

  // Collect ignored words outside covered size-run tokens
  for (let p = 0; p < tokens.length; p += 1) {
    if (covered.has(p)) continue;
    const tok = tokens[p]!;
    if (isProduct(tok) || isMaterial(tok) || isProfile(tok)) continue;
    if (isAlwaysSep(tok) || isSoftSep(tok)) continue;
    if (isCondSep(tok)) {
      // ignored when not acting as size sep
      if (!isActiveSizeSep(tokens, p, soft)) ignored.push(tok);
      continue;
    }
    if (matchLabelAt(tokens, p)) continue;
    if (readNumberAt(tokens, p)) continue;
    if (isIgnoredWord(tok) || isFiller(tok)) {
      ignored.push(tok);
      continue;
    }
    if (isMmUnit(tok) || isInchUnit(tok)) continue;
    // True unknown outside a run — still ignore (do not red-error)
    if (!anyLabel) ignored.push(tok);
  }

  // When labels present, leftover unlabelled numbers from a run shouldn't apply;
  // also gather ignored fillers.
  if (anyLabel) {
    // already set slotMeta from labels; needsConfirm false
    needsConfirm = false;
  }

  const uniq = (xs: string[]) => [...new Set(xs)];

  const slots: SizeSlots = {
    id_mm: slotMeta.id.value,
    od_mm: slotMeta.od.value,
    width_mm: slotMeta.width.value,
  };

  if (
    slots.id_mm === null &&
    slots.od_mm === null &&
    slots.width_mm === null &&
    unassigned.length === 0 &&
    !multipleRuns
  ) {
    slotMeta.id = { value: null, source: "none", sourceLabel: sourceLabelFor("none") };
    slotMeta.od = { value: null, source: "none", sourceLabel: sourceLabelFor("none") };
    slotMeta.width = { value: null, source: "none", sourceLabel: sourceLabelFor("none") };
    needsConfirm = false;
  }

  const { language, mixed } = pickTokenLanguage(langScores);

  const hasAny =
    slots.id_mm !== null ||
    slots.od_mm !== null ||
    slots.width_mm !== null ||
    unassigned.length > 0 ||
    unclear.length > 0 ||
    multipleRuns;

  let text = hasAny ? textFromSlots(slots) : "";
  if (unassigned.length > 0 && !multipleRuns) {
    const vals = unassigned.map((u) => String(u.value)).join(", ");
    if (!text.includes(vals.split(", ")[0]!)) {
      text = text ? `${text} [${vals}]` : vals;
    }
  }
  if (multipleRuns) {
    text = sizeRuns.map((r) => r.text).join(" | ");
  }

  return {
    text,
    slots,
    slotMeta,
    conversions: uniq(conversions.map((c) => c.note)).map(
      (note) => conversions.find((c) => c.note === note)!,
    ),
    unknowns: uniq(unknowns),
    unclear: uniq(unclear),
    ignored: uniq(ignored),
    unassigned,
    sizeRuns,
    needsConfirm,
    askWhich: askWhich || unassigned.length > 0,
    multipleRuns,
    extras,
    tokenLanguage: language,
    mixedWording: mixed,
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
  const n = normalizeSpokenSizes(raw);
  return n.tokenLanguage === "hi" || n.tokenLanguage === "mr";
}

void (null as unknown as Dict);
void escapeReg;
