import dictionary from "@/data/number-words.json";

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
  /** Unknown / not-understood words (never mapped to a number). */
  unknowns: string[];
  /** Alias used by older UI/tests — out-of-range + unknowns. */
  unclear: string[];
  unassigned: UnassignedNumber[];
  needsConfirm: boolean;
  askWhich: boolean;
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

function isHardSep(tok: string): boolean {
  const key = tok.toLowerCase();
  return dictionary.separators.some((s) => s.toLowerCase() === key || s === tok);
}

function isSoftSep(tok: string): boolean {
  return dictionary.soft_separators.includes(tok);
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

function splitSepGroups(tokens: string[], soft: boolean): string[][] | null {
  const hasHard = tokens.some(isHardSep);
  if (!hasHard && !soft) return null;
  const groups: string[][] = [[]];
  for (const t of tokens) {
    if (isSoftSep(t) && !soft) continue;
    if (isHardSep(t) || (soft && isSoftSep(t))) {
      groups.push([]);
      continue;
    }
    groups[groups.length - 1]!.push(t);
  }
  while (groups.length && groups[0]!.length === 0) groups.shift();
  while (groups.length && groups[groups.length - 1]!.length === 0) groups.pop();
  return groups.length > 0 ? groups : null;
}

function stripNoise(group: string[]): string[] {
  // Keep units — readNumberAt consumes "3 inch" as one value with conversion.
  return group.filter(
    (t) => !isFiller(t) && !isProduct(t) && !isMaterial(t) && !isProfile(t),
  );
}


/**
 * Tokenize and parse size phrases into ID / OD / Width without guessing.
 */
export function normalizeSpokenSizes(raw: string): NormalizeResult {
  const tokens = tokenize(raw);
  const soft = useSoftSeparators(tokens);

  const conversions: NormalizeResult["conversions"] = [];
  const unknowns: string[] = [];
  const unclear: string[] = [];
  const extras: ParseExtras = { product: [], material: [], profile: [] };
  const langScores = { en: 0, hi: 0, mr: 0 };

  type Labeled = { kind: LabelKind; value: number; raw: string; labelRaw: string };
  const labeled: Labeled[] = [];
  const streamNumbers: Array<{
    value: number | null;
    raw: string;
    outOfRange: boolean;
  }> = [];

  let i = 0;
  let pendingLabel: { kind: LabelKind; raw: string } | null = null;

  while (i < tokens.length) {
    const tok = tokens[i]!;
    if (isSoftSep(tok) && !soft) {
      i += 1;
      continue;
    }
    if (isHardSep(tok) || (soft && isSoftSep(tok))) {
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
    if (isFiller(tok) || isProduct(tok) || isMaterial(tok) || isProfile(tok)) {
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
    if (isMmUnit(tok) || isInchUnit(tok)) {
      i += 1;
      continue;
    }
    const num = readNumberAt(tokens, i);
    if (num) {
      for (const lang of num.found.langs) {
        if (lang === "en" || lang === "hi" || lang === "mr") langScores[lang] += 1;
      }
      if (num.found.conversion) conversions.push(num.found.conversion);
      if (num.found.outOfRange) {
        unclear.push(num.found.raw.split(/\s+/)[0] ?? num.found.raw);
      }
      // Label before number takes precedence; trailing label only when none pending ("35 ID")
      const afterLab = pendingLabel ? null : matchLabelAt(tokens, i + num.len);
      const kind = pendingLabel?.kind ?? afterLab?.kind ?? null;
      const labelRaw = pendingLabel?.raw ?? afterLab?.raw;
      if (kind && num.found.value !== null) {
        labeled.push({
          kind,
          value: num.found.value,
          raw: num.found.raw,
          labelRaw: labelRaw ?? kind.toUpperCase(),
        });
      } else {
        streamNumbers.push({
          value: num.found.value,
          raw: num.found.raw,
          outOfRange: num.found.outOfRange,
        });
      }
      let advance = num.len;
      if (afterLab) advance += afterLab.len;
      pendingLabel = null;
      i += advance;
      continue;
    }
    unknowns.push(tok);
    unclear.push(tok);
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
  const unassigned: UnassignedNumber[] = [];
  const anyLabel = labeled.length > 0;
  const sepGroups = !anyLabel ? splitSepGroups(tokens, soft) : null;

  if (anyLabel) {
    const leftover = streamNumbers.filter((n) => n.value !== null) as Array<{
      value: number;
      raw: string;
    }>;
    if (leftover.length > 0) {
      askWhich = true;
      for (const n of leftover) unassigned.push({ value: n.value, raw: n.raw });
    }
  } else if (sepGroups && sepGroups.length >= 3) {
    // Two+ separators → three ordered slots (empty / unclear stay in position)
    const keys: Array<"id" | "od" | "width"> = ["id", "od", "width"];
    needsConfirm = true;
    unknowns.length = 0;
    for (let g = 0; g < Math.min(3, sepGroups.length); g += 1) {
      const cleaned = stripNoise(sepGroups[g]!);
      if (cleaned.length === 0) {
        slotMeta[keys[g]!] = {
          value: null,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
        continue;
      }
      const n = readNumberAt(cleaned, 0);
      if (n && n.found.conversion && !conversions.some((c) => c.note === n.found.conversion!.note)) {
        conversions.push(n.found.conversion);
      }
      for (const lang of n?.found.langs ?? []) {
        if (lang === "en" || lang === "hi" || lang === "mr") langScores[lang] += 1;
      }
      if (n && n.found.value !== null && n.len === cleaned.length) {
        slotMeta[keys[g]!] = {
          value: n.found.value,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
      } else if (n && n.found.outOfRange) {
        slotMeta[keys[g]!] = {
          value: null,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
        unclear.push(n.found.raw.split(/\s+/)[0] ?? n.found.raw);
      } else if (n && (cleaned[0] === "?" || n.found.raw === "?") && n.len === cleaned.length) {
        slotMeta[keys[g]!] = {
          value: null,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
      } else if (n && n.found.value !== null) {
        // Number plus unknown tokens in the same slot group (e.g. "xyzzy 35")
        slotMeta[keys[g]!] = {
          value: n.found.value,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
        for (const w of cleaned.slice(n.len)) {
          unknowns.push(w);
          unclear.push(w);
        }
        // Unknowns before the number
        for (let p = 0; p < cleaned.length; ) {
          const at = readNumberAt(cleaned, p);
          if (at && at.found.value !== null) break;
          if (cleaned[p] && cleaned[p] !== "?" ) {
            unknowns.push(cleaned[p]!);
            unclear.push(cleaned[p]!);
          }
          p += 1;
        }
      } else {
        // Try to find a number anywhere in the group; list other words as unknown
        let foundVal: number | null = null;
        let foundConv = false;
        for (let p = 0; p < cleaned.length; ) {
          const at = readNumberAt(cleaned, p);
          if (at && at.found.value !== null && foundVal === null) {
            foundVal = at.found.value;
            if (at.found.conversion && !conversions.some((c) => c.note === at.found.conversion!.note)) {
              conversions.push(at.found.conversion);
              foundConv = true;
            }
            void foundConv;
            p += at.len;
            continue;
          }
          if (at && at.found.outOfRange) {
            unclear.push(at.found.raw.split(/\s+/)[0] ?? at.found.raw);
            p += at.len;
            continue;
          }
          if (cleaned[p] && cleaned[p] !== "?") {
            unknowns.push(cleaned[p]!);
            unclear.push(cleaned[p]!);
          }
          p += 1;
        }
        slotMeta[keys[g]!] = {
          value: foundVal,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
      }
    }
    if (sepGroups.length > 3) {
      askWhich = true;
      for (const g of sepGroups.slice(3)) {
        const cleaned = stripNoise(g);
        const n = readNumberAt(cleaned, 0);
        if (n && n.found.value !== null) unassigned.push({ value: n.found.value, raw: n.found.raw });
      }
    }
  } else if (sepGroups && sepGroups.length === 2) {
    // One separator only → at most two values; never auto-fill three slots
    askWhich = true;
    unknowns.length = 0;
    for (const g of sepGroups) {
      const cleaned = stripNoise(g);
      if (cleaned.length === 0) continue;
      const n = readNumberAt(cleaned, 0);
      if (n && n.found.value !== null && n.len === cleaned.length) {
        unassigned.push({ value: n.found.value, raw: n.found.raw });
      } else if (n && n.found.outOfRange) {
        unclear.push(n.found.raw.split(/\s+/)[0] ?? n.found.raw);
      } else {
        for (const w of cleaned) {
          unknowns.push(w);
          unclear.push(w);
        }
      }
    }
  } else {
    const nums = streamNumbers;
    const valid = nums.filter((n) => n.value !== null) as Array<{ value: number; raw: string }>;
    if (nums.length >= 3) {
      const keys: Array<"id" | "od" | "width"> = ["id", "od", "width"];
      needsConfirm = true;
      for (let k = 0; k < 3; k += 1) {
        const cell = nums[k];
        slotMeta[keys[k]!] = {
          value: cell?.value ?? null,
          source: "order",
          sourceLabel: sourceLabelFor("order"),
        };
      }
      if (nums.length > 3) {
        askWhich = true;
        for (const extra of nums.slice(3)) {
          if (extra.value !== null) unassigned.push({ value: extra.value, raw: extra.raw });
        }
      }
    } else if (valid.length === 1 || valid.length === 2) {
      askWhich = true;
      for (const n of valid) unassigned.push({ value: n.value, raw: n.raw });
    }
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
    unassigned.length === 0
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
    unclear.length > 0;

  let text = hasAny ? textFromSlots(slots) : "";
  if (unassigned.length > 0) {
    const vals = unassigned.map((u) => String(u.value)).join(", ");
    if (!text.includes(vals.split(", ")[0]!)) {
      text = text ? `${text} [${vals}]` : vals;
    }
  }

  return {
    text,
    slots,
    slotMeta,
    conversions: uniq(conversions.map((c) => c.note)).map(
      (note) => conversions.find((c) => c.note === note)!,
    ),
    unknowns: uniq(unknowns),
    unclear: uniq([...unclear, ...unknowns]),
    unassigned,
    needsConfirm,
    askWhich: askWhich || unassigned.length > 0,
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
