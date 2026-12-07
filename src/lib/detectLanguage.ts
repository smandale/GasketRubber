import dictionary from "@/data/number-words.json";
import { normalizeSpokenSizes } from "@/lib/normalize";

export type DetectedLanguage = "en" | "hi" | "mr" | "unknown";

export type LanguageDetection = {
  language: DetectedLanguage;
  confidence: "high" | "medium" | "low" | "none";
  reason: string;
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
  "बाय",
  "पस्तीस",
  "पंचावन्न",
  "आणि",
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
];

const MR_LATIN = ["mala", "hava", "havi", "pahije", "panchawan", "panchavan", "panchawann", "pastis", "pastees"];
const HI_LATIN = ["mujhe", "chahiye", "chahie", "paintis", "paintees", "pachpan", "pacchapan"];
const EN_PHRASES = ["i need", "i want", "please"];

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

/**
 * Detect buyer input language from tokens / markers (not page labels).
 * Never guesses sizes; only returns language + confidence.
 */
export function detectLanguage(raw: string): LanguageDetection {
  const text = raw.trim();
  if (!text) {
    return {
      language: "unknown",
      confidence: "none",
      reason: "empty",
      mixed: false,
      hiScore: 0,
      mrScore: 0,
      enScore: 0,
    };
  }

  const hasDev = HAS_DEVANAGARI.test(text);
  const hasLatin = HAS_LATIN_LETTER.test(text);

  const mrDev = countHits(text, MR_DEV);
  const hiDev = countHits(text, HI_DEV);
  const mrLat = countHits(text, MR_LATIN);
  const hiLat = countHits(text, HI_LATIN);
  const dict = scoreDictionaryTokens(text);
  const enPhrase = hasEnglishPhrase(text);

  const parsed = normalizeSpokenSizes(text);
  if (parsed.tokenLanguage === "mr") {
    dict.mr += 1;
  } else if (parsed.tokenLanguage === "hi") {
    dict.hi += 1;
  } else if (parsed.tokenLanguage === "en") {
    dict.en += 1;
  }

  const mrScore = mrDev.count + mrLat.count + dict.mr;
  const hiScore = hiDev.count + hiLat.count + dict.hi;
  const enScore =
    (enPhrase ? 2 : 0) +
    dict.en +
    (hasLatin && !hasDev && mrScore === 0 && hiScore === 0 ? 1 : 0);
  const mixed =
    parsed.mixedWording ||
    (hasLatin && (mrScore > 0 || hiScore > 0)) ||
    (mrScore > 0 && hiScore > 0);

  if (mrScore > hiScore && mrScore > 0) {
    return {
      language: "mr",
      confidence: mrScore >= 2 ? "high" : "medium",
      reason: `marathi_markers:${[...mrDev.hit, ...mrLat.hit, ...dict.hits].join(",")}`,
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
      reason: `hindi_markers:${[...hiDev.hit, ...hiLat.hit, ...dict.hits].join(",")}`,
      mixed,
      hiScore,
      mrScore,
      enScore,
    };
  }
  if (mrScore > 0 && hiScore > 0 && mrScore === hiScore) {
    // Prefer tokenizer language when tied
    if (parsed.tokenLanguage === "mr" || parsed.tokenLanguage === "hi") {
      return {
        language: parsed.tokenLanguage,
        confidence: "medium",
        reason: "tied_prefer_tokenizer",
        mixed: true,
        hiScore,
        mrScore,
        enScore,
      };
    }
    return {
      language: "unknown",
      confidence: "none",
      reason: "markers_tied",
      mixed,
      hiScore,
      mrScore,
      enScore,
    };
  }

  if (hasDev && mrScore === 0 && hiScore === 0) {
    return {
      language: "unknown",
      confidence: "none",
      reason: "devanagari_no_markers",
      mixed,
      hiScore,
      mrScore,
      enScore,
    };
  }

  if (enPhrase || (hasLatin && mrScore === 0 && hiScore === 0)) {
    return {
      language: "en",
      confidence: enPhrase ? "high" : "medium",
      reason: enPhrase ? "english_phrase" : "plain_latin",
      mixed: false,
      hiScore,
      mrScore,
      enScore: Math.max(enScore, 1),
    };
  }

  return {
    language: "unknown",
    confidence: "none",
    reason: "no_markers",
    mixed: false,
    hiScore,
    mrScore,
    enScore,
  };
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
  if (sa > sb && (da.language === "mr" || da.language === "hi" || sa > 0)) {
    return { text: a.text, language: da.language === "unknown" ? a.tag : da.language, reason: "stronger_a" };
  }
  if (sb > sa && (db.language === "mr" || db.language === "hi" || sb > 0)) {
    return { text: b.text, language: db.language === "unknown" ? b.tag : db.language, reason: "stronger_b" };
  }
  const both = detectLanguage(`${a.text} ${b.text}`);
  if (both.language === "mr" || both.language === "hi") {
    const chosen = both.language === "mr" ? a : b;
    return { text: chosen.text, language: both.language, reason: "combined" };
  }
  return { text: a.text || b.text, language: "unknown", reason: "both_unclear" };
}
