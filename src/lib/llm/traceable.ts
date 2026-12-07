import dictionary from "@/data/number-words.json";
import { normalizeSpokenSizes } from "@/lib/normalize";

const enMap = dictionary.en as Record<string, number>;
const hiMap = dictionary.hi as Record<string, number>;
const mrMap = dictionary.mr as Record<string, number>;

function collectWordValues(): Map<number, string[]> {
  const map = new Map<number, string[]>();
  const add = (word: string, value: number) => {
    const list = map.get(value) ?? [];
    list.push(word);
    map.set(value, list);
  };
  for (const [w, v] of Object.entries(enMap)) add(w, v);
  for (const [w, v] of Object.entries(hiMap)) add(w, v);
  for (const [w, v] of Object.entries(mrMap)) add(w, v);
  return map;
}

const VALUE_WORDS = collectWordValues();

/**
 * A non-null size is traceable if the sentence contains that value as digits
 * or as a fixed number-word from the reviewed dictionary (including halves).
 */
export function isTraceableSize(sentence: string, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  const text = sentence;

  // Digit / decimal form
  const digitForms = [
    String(value),
    value % 1 === 0 ? String(Math.trunc(value)) : null,
  ].filter(Boolean) as string[];
  for (const form of digitForms) {
    const re = new RegExp(`(?<![\\d.])${form.replace(".", "\\.")}(?![\\d.])`);
    if (re.test(text)) return true;
  }

  // Devanagari digits for integer values
  if (Number.isInteger(value) && value >= 0 && value <= 999) {
    const DEV = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
    const dev = String(value)
      .split("")
      .map((d) => DEV[Number(d)] ?? d)
      .join("");
    if (text.includes(dev)) return true;
  }

  // Half forms: 7.5 from साडे सात / sade sat when normalize finds it
  if (value % 1 === 0.5) {
    const base = value - 0.5;
    const words = VALUE_WORDS.get(base) ?? [];
    const halfPrefixes = dictionary.half_prefix as string[];
    for (const pref of halfPrefixes) {
      for (const w of words) {
        if (new RegExp(`${escape(pref)}\\s+${escape(w)}`, "i").test(text)) return true;
        if (text.includes(`${pref} ${w}`)) return true;
      }
    }
  }

  const words = VALUE_WORDS.get(value) ?? [];
  const lower = text.toLowerCase();
  for (const w of words) {
    if (/[\u0900-\u097F]/.test(w)) {
      if (text.includes(w)) return true;
    } else {
      const re = new RegExp(`(?:^|[^a-z])${escape(w.toLowerCase())}(?:$|[^a-z])`, "i");
      if (re.test(lower)) return true;
    }
  }

  // Inch conversions: if sentence has inch source that normalizes to this mm
  const norm = normalizeSpokenSizes(sentence);
  if (
    norm.conversions.some((c) => c.mm === value) ||
    [norm.slots.id_mm, norm.slots.od_mm, norm.slots.width_mm].includes(value)
  ) {
    // Still require the conversion origin to be in the sentence — conversions list is enough
    if (norm.conversions.some((c) => c.mm === value)) return true;
  }

  return false;
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidMm(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= 1000;
}
