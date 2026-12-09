import dictionary from "@/data/number-words.json";
import { normalizeSpokenSizes } from "@/lib/normalize";

export type DetectedLanguage = "en" | "hi" | "mr" | "mixed" | "unknown";

export type LanguageDetection = {
  language: DetectedLanguage;
  confidence: "high" | "medium" | "low" | "none";
  reason: string;
  /** Matching marker tokens found in the sentence (for UI explanation). */
  markers: string[];
  /** True when Latin/English content sits next to a hi/mr marker. */
  mixed: boolean;
  hiScore: number;
  mrScore: number;
  enScore: number;
};

const MR_DEV = [
  "मला",
  "हवा",
  "हवी",
  "हवे",
  "पाहिजे",
  "गुणिले",
  "पस्तीस",
  "पंचावन्न",
  "आणि",
  "त्यांची",
  "साईज",
  "आहेत",
  "आहे",
];

const HI_DEV = [
  "मुझे",
  "चाहिए",
  "बाई",
  "पैंतीस",
  "पचपन",
  "गुणा",
  "और",
  "है",
  "हैं",
  "क्या",
  "आप",
  "मेरे",
  "लिए",
  "दोगे",
  "दोगी",
  "का",
  "की",
  "के",
  "को",
];

/** Shared Devanagari separators — weak for both hi and mr. */
const SHARED_DEV = ["बाय"];

const MR_LATIN = [
  "mala",
  "hawe",
  "hava",
  "havi",
  "hawa",
  "ahet",
  "ahe",
  "aahe",
  "aahet",
  "ani",
  "tyanchi",
  "tyachi",
  "tyanchya",
  "pahije",
  "pahiye",
  "panchawan",
  "panchavan",
  "panchawann",
  "pastis",
  "pastees",
  "pastish",
];

const HI_LATIN = [
  "mujhe",
  "chahiye",
  "chahie",
  "hai",
  "hain",
  "aur",
  "ka",
  "ki",
  "ke",
  "ko",
  "paintis",
  "paintees",
  "pachpan",
  "pacchapan",
  "kya",
  "aap",
  "mere",
  "liye",
  "doge",
  "dogi",
];

const EN_PHRASES = ["i need", "i want", "please", "oil seal"];

const HAS_DEVANAGARI = /[\u0900-\u097F]/;
const HAS_LATIN_LETTER = /[A-Za-z]/;

const hiWordSet = new Set(
  Object.keys(dictionary.hi).filter((k) => /^[a-z]/i.test(k)).map((k) => k.toLowerCase()),
);
const mrWordSet = new Set(
  Object.keys(dictionary.mr).filter((k) => /^[a-z]/i.test(k)).map((k) => k.toLowerCase()),
);
const enWordSet = new Set(Object.keys(dictionary.en).map((k) => k.toLowerCase()));

function countHits(text: string, markers: string[]): { count: number; hit: string[] } {
  const hit: string[] = [];
  const lower = text.toLowerCase();
  for (const m of markers) {
    const needle = m.toLowerCase();
    if (HAS_DEVANAGARI.test(m)) {
      if (text.includes(m)) hit.push(m);
    } else {
      const re = new RegExp(`(?:^|[^a-z])${escapeReg(needle)}(?:$|[^a-z])`, "i");
      if (re.test(lower) || lower.split(/\s+/).includes(needle)) hit.push(m);
    }
  }
  return { count: hit.length, hit };
}

function escapeReg(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasEnglishPhrase(text: string): boolean {
  const lower = text.toLowerCase();
  return EN_PHRASES.some((p) => lower.includes(p));
}

function scoreDictionaryTokens(text: string): { hi: number; mr: number; en: number; hits: string[] } {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z\u0900-\u097F0-9.+-]+/i)
    .filter(Boolean);
  let hi = 0;
  let mr = 0;
  let en = 0;
  const hits: string[] = [];
  for (const tok of tokens) {
    const inMr = mrWordSet.has(tok) || tok in dictionary.mr;
    const inHi = hiWordSet.has(tok) || tok in dictionary.hi;
    const inEn = enWordSet.has(tok);
    // Prefer exclusive mr/hi Roman markers over shared saat/sat
    if (inMr && !inEn) {
      mr += 1;
      hits.push(tok);
    } else if (inHi && !inEn) {
      hi += 1;
      hits.push(tok);
    } else if (inEn && !inMr && !inHi) {
      en += 1;
    } else if (inMr && inHi && !inEn) {
      // shared Indic roman — weak both
      mr += 0.5;
      hi += 0.5;
      hits.push(tok);
    }
  }
  return { hi, mr, en, hits };
}

function emptyDetection(
  partial: Partial<LanguageDetection> & Pick<LanguageDetection, "language" | "reason">,
): LanguageDetection {
  return {
    confidence: "none",
    markers: [],
    mixed: false,
    hiScore: 0,
    mrScore: 0,
    enScore: 0,
    ...partial,
  };
}

export type DetectLanguageOptions = {
  /** Last successful input language on this device (never the page label). */
  lastDeviceLanguage?: "en" | "hi" | "mr" | null;
};

/**
 * Detect buyer input language from tokens / markers (not page labels).
 * Never guesses sizes; only returns language + confidence + markers.
 * Size parsing stays in normalizeSpokenSizes — numbers always win over language.
 */
export function detectLanguage(
  raw: string,
  opts?: DetectLanguageOptions,
): LanguageDetection {
  const text = raw.trim();
  if (!text) {
    return emptyDetection({ language: "unknown", reason: "empty" });
  }

  const hasDev = HAS_DEVANAGARI.test(text);
  const hasLatin = HAS_LATIN_LETTER.test(text);

  const mrDev = countHits(text, MR_DEV);
  const hiDev = countHits(text, HI_DEV);
  const sharedDev = countHits(text, SHARED_DEV);
  const mrLat = countHits(text, MR_LATIN);
  const hiLat = countHits(text, HI_LATIN);
  const dict = scoreDictionaryTokens(text);
  const enPhrase = hasEnglishPhrase(text);

  // Number / size parsing is independent; tokenLanguage is a weak hint only.
  const parsed = normalizeSpokenSizes(text);
  if (parsed.tokenLanguage === "mr") {
    dict.mr += 0.5;
  } else if (parsed.tokenLanguage === "hi") {
    dict.hi += 0.5;
  } else if (parsed.tokenLanguage === "en") {
    dict.en += 0.5;
  }

  // Shared बाय is a weak +0.5 to both, never alone decisive.
  const mrScore = mrDev.count + mrLat.count + dict.mr + sharedDev.count * 0.5;
  const hiScore = hiDev.count + hiLat.count + dict.hi + sharedDev.count * 0.5;
  const enScore =
    (enPhrase ? 2 : 0) +
    dict.en +
    (hasLatin && !hasDev && mrScore === 0 && hiScore === 0 ? 1 : 0);

  const markers = uniq([
    ...hiDev.hit,
    ...mrDev.hit,
    ...sharedDev.hit,
    ...hiLat.hit,
    ...mrLat.hit,
    ...dict.hits,
  ]);

  const mixed =
    parsed.mixedWording ||
    (hasLatin && (mrScore > 0 || hiScore > 0)) ||
    (mrScore > 0 && hiScore > 0 && Math.abs(mrScore - hiScore) < 0.75);

  // Clear winner keeps that language; "mixed" only when scores are tied/near-tied.
  const nearTie =
    mrScore > 0 && hiScore > 0 && Math.abs(mrScore - hiScore) < 0.75;

  if (nearTie) {
    return {
      language: "mixed",
      confidence: "low",
      reason: "markers_tied",
      markers,
      mixed: true,
      hiScore,
      mrScore,
      enScore,
    };
  }
  if (mrScore > hiScore && mrScore > 0) {
    return {
      language: "mr",
      confidence: mrScore >= 2 ? "high" : "medium",
      reason: `marathi_markers:${markers.join(",")}`,
      markers,
      mixed,
      hiScore,
      mrScore,
      enScore,
    };
  }
  if (hiScore > mrScore && hiScore > 0) {
    return {
      language: "hi",
      confidence: hiScore >= 2 ? "high" : "medium",
      reason: `hindi_markers:${markers.join(",")}`,
      markers,
      mixed,
      hiScore,
      mrScore,
      enScore,
    };
  }

  // Digits / separators only (or Devanagari product words without language markers):
  // use last successful device language, else English. Never the page label.
  const noLanguageMarkers =
    mrScore === 0 && hiScore === 0 && !enPhrase && markers.length === 0;

  if (noLanguageMarkers || (hasDev && mrScore === 0 && hiScore === 0)) {
    const last = opts?.lastDeviceLanguage;
    if (last === "en" || last === "hi" || last === "mr") {
      return {
        language: last,
        confidence: "low",
        reason: "last_device_language",
        markers: [],
        mixed: false,
        hiScore,
        mrScore,
        enScore: last === "en" ? Math.max(enScore, 1) : enScore,
      };
    }
    return {
      language: "en",
      confidence: "low",
      reason: noLanguageMarkers ? "no_markers_default_en" : "devanagari_no_markers_default_en",
      markers: [],
      mixed: false,
      hiScore,
      mrScore,
      enScore: Math.max(enScore, 1),
    };
  }

  if (enPhrase || (hasLatin && mrScore === 0 && hiScore === 0)) {
    return {
      language: "en",
      confidence: enPhrase ? "high" : "medium",
      reason: enPhrase ? "english_phrase" : "plain_latin",
      markers,
      mixed: false,
      hiScore,
      mrScore,
      enScore: Math.max(enScore, 1),
    };
  }

  return emptyDetection({
    language: "unknown",
    reason: "no_markers",
    hiScore,
    mrScore,
    enScore,
  });
}

function uniq(items: string[]): string[] {
  return [...new Set(items)];
}

/** Pick stronger marker match between two candidate transcripts. */
export function preferTranscriptByMarkers(
  a: { text: string; tag: "hi" | "mr" },
  b: { text: string; tag: "hi" | "mr" },
): { text: string; language: DetectedLanguage; reason: string } {
  const da = detectLanguage(a.text);
  const db = detectLanguage(b.text);
  const score = (d: LanguageDetection, tag: "hi" | "mr") =>
    tag === "mr" ? d.mrScore * 2 + (d.language === "mr" ? 3 : 0) : d.hiScore * 2 + (d.language === "hi" ? 3 : 0);

  const sa = score(da, a.tag);
  const sb = score(db, b.tag);
  if (sa > sb && (da.language === "mr" || da.language === "hi" || da.language === "mixed" || sa > 0)) {
    return {
      text: a.text,
      language: da.language === "unknown" || da.language === "mixed" ? a.tag : da.language,
      reason: "stronger_a",
    };
  }
  if (sb > sa && (db.language === "mr" || db.language === "hi" || db.language === "mixed" || sb > 0)) {
    return {
      text: b.text,
      language: db.language === "unknown" || db.language === "mixed" ? b.tag : db.language,
      reason: "stronger_b",
    };
  }
  const both = detectLanguage(`${a.text} ${b.text}`);
  if (both.language === "mr" || both.language === "hi") {
    const chosen = both.language === "mr" ? a : b;
    return { text: chosen.text, language: both.language, reason: "combined" };
  }
  return { text: a.text || b.text, language: "unknown", reason: "both_unclear" };
}
