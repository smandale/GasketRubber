/**
 * Gemini free-tier size extraction fallback. SERVER-SIDE ONLY.
 * Do not import this module from client components.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  hasThreeValidSlots,
  normalizeSpokenSizes,
  type NormalizeResult,
  type SizeSlots,
} from "@/lib/normalize";
import { allowLlmCall } from "@/lib/llm/rateLimit";
import { stripPersonalData } from "@/lib/llm/sanitize";
import { isTraceableSize, isValidMm } from "@/lib/llm/traceable";

export type LlmSizeJson = {
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
  product_type: string | null;
  material: string | null;
  unclear: string[];
};

export type ExtractOutcome = {
  result: NormalizeResult;
  source: "rules" | "ai" | "rules_ai_conflict" | "manual";
  aiAssisted: boolean;
  conflict: boolean;
  ruleSlots: SizeSlots;
  aiSlots: SizeSlots | null;
  skippedReason?: string;
};

const TIMEOUT_MS = 4000;

function envFlagTrue(name: string): boolean {
  const v = process.env[name];
  return typeof v === "string" && v.trim().toLowerCase() === "true";
}

export function isLlmFallbackEnabled(): boolean {
  if (!envFlagTrue("LLM_FALLBACK_ENABLED")) return false;
  if (!process.env.GEMINI_API_KEY?.trim()) return false;
  if (!process.env.GEMINI_MODEL?.trim()) return false;
  return true;
}

function loadFewshot(): Array<{ text: string; expected: SizeSlots }> {
  try {
    const path = join(process.cwd(), "docs/qa/gold-set/queries.jsonl");
    const raw = readFileSync(path, "utf8");
    return raw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => JSON.parse(l) as { split: string; text: string; expected: SizeSlots })
      .filter((r) => r.split === "fewshot")
      .slice(0, 20)
      .map((r) => ({ text: r.text, expected: r.expected }));
  } catch {
    return [];
  }
}

function needsFallback(rule: NormalizeResult): boolean {
  if (rule.multipleRuns) return true;
  if (!hasThreeValidSlots(rule.slots)) return true;
  // Conflicting / extra numbers left unassigned while slots filled
  if (rule.unassigned.length > 0 && hasThreeValidSlots(rule.slots)) return true;
  return false;
}

function buildSystemInstruction(fewshot: Array<{ text: string; expected: SizeSlots }>): string {
  const examples = fewshot
    .map(
      (f) =>
        `Input: ${JSON.stringify(f.text)}\nOutput: ${JSON.stringify({
          id_mm: f.expected.id_mm,
          od_mm: f.expected.od_mm,
          width_mm: f.expected.width_mm,
          product_type: null,
          material: null,
          unclear: [],
        })}`,
    )
    .join("\n\n");
  return [
    "You extract oil-seal / gasket sizes from a buyer search sentence.",
    "Return ONLY JSON matching the schema.",
    "Extract only sizes literally present in the sentence (digits or number words).",
    "Use null when unsure. Never invent numbers. Never guess.",
    "Never output product ids, catalogue links, prices, availability, or match advice.",
    "id_mm is inner diameter, od_mm outer diameter, width_mm width/thickness in millimetres.",
    "If a unit is inch, convert to mm (1 inch = 25.4 mm) only when the inch figure is present.",
    "Examples:",
    examples,
  ].join("\n");
}

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    id_mm: { type: "NUMBER", nullable: true },
    od_mm: { type: "NUMBER", nullable: true },
    width_mm: { type: "NUMBER", nullable: true },
    product_type: { type: "STRING", nullable: true },
    material: { type: "STRING", nullable: true },
    unclear: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["id_mm", "od_mm", "width_mm", "unclear"],
};

async function callGeminiOnce(
  cleaned: string,
  system: string,
  signal: AbortSignal,
): Promise<LlmSizeJson> {
  const key = process.env.GEMINI_API_KEY!.trim();
  const model = process.env.GEMINI_MODEL!.trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;

  const body = {
    system_instruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: cleaned }] }],
    generationConfig: {
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    throw new Error(`gemini_http_${res.status}`);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("gemini_empty");
  return JSON.parse(text) as LlmSizeJson;
}

async function callGeminiWithRetry(cleaned: string, system: string): Promise<LlmSizeJson> {
  let last: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const out = await callGeminiOnce(cleaned, system, controller.signal);
      clearTimeout(timer);
      return out;
    } catch (err) {
      clearTimeout(timer);
      last = err;
    }
  }
  throw last instanceof Error ? last : new Error("gemini_failed");
}

function sanitizeAiValue(
  value: number | null | undefined,
  sentence: string,
): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (!isValidMm(value)) return null;
  if (!isTraceableSize(sentence, value)) return null;
  return value;
}

function slotsConflict(a: SizeSlots, b: SizeSlots): boolean {
  const keys: Array<keyof SizeSlots> = ["id_mm", "od_mm", "width_mm"];
  for (const k of keys) {
    if (a[k] !== null && b[k] !== null && a[k] !== b[k]) return true;
  }
  return false;
}

function applyAiToResult(
  rule: NormalizeResult,
  ai: SizeSlots,
  sentence: string,
  conflict: boolean,
): NormalizeResult {
  const sourceLabel = "AI-assisted, please confirm";
  const merge = (ruleVal: number | null, aiVal: number | null): number | null => {
    if (conflict) return null;
    if (ruleVal !== null && aiVal !== null && ruleVal !== aiVal) return null;
    return aiVal ?? ruleVal;
  };
  const slots: SizeSlots = {
    id_mm: merge(rule.slots.id_mm, ai.id_mm),
    od_mm: merge(rule.slots.od_mm, ai.od_mm),
    width_mm: merge(rule.slots.width_mm, ai.width_mm),
  };
  return {
    ...rule,
    slots,
    slotMeta: {
      id: {
        value: slots.id_mm,
        source: slots.id_mm !== null ? "order" : "none",
        sourceLabel: slots.id_mm !== null ? sourceLabel : "not given",
      },
      od: {
        value: slots.od_mm,
        source: slots.od_mm !== null ? "order" : "none",
        sourceLabel: slots.od_mm !== null ? sourceLabel : "not given",
      },
      width: {
        value: slots.width_mm,
        source: slots.width_mm !== null ? "order" : "none",
        sourceLabel: slots.width_mm !== null ? sourceLabel : "not given",
      },
    },
    needsConfirm: true,
    text: `${slots.id_mm ?? "?"} x ${slots.od_mm ?? "?"} x ${slots.width_mm ?? "?"}`,
    // Keep rule unclear; do not invent
    ignored: rule.ignored,
  };
}

/**
 * Rules first; Gemini free-tier fallback when enabled and needed.
 */
export async function extractSizes(
  rawText: string,
  opts?: { ip?: string },
): Promise<ExtractOutcome> {
  const rule = normalizeSpokenSizes(rawText);
  const ruleSlots = { ...rule.slots };

  if (!needsFallback(rule)) {
    return {
      result: rule,
      source: "rules",
      aiAssisted: false,
      conflict: false,
      ruleSlots,
      aiSlots: null,
    };
  }

  if (!isLlmFallbackEnabled()) {
    return {
      result: rule,
      source: "manual",
      aiAssisted: false,
      conflict: false,
      ruleSlots,
      aiSlots: null,
      skippedReason: "fallback_off",
    };
  }

  if (!allowLlmCall(opts?.ip ?? "unknown")) {
    return {
      result: rule,
      source: "manual",
      aiAssisted: false,
      conflict: false,
      ruleSlots,
      aiSlots: null,
      skippedReason: "rate_limited",
    };
  }

  const cleaned = stripPersonalData(rawText);
  if (!cleaned) {
    return {
      result: rule,
      source: "manual",
      aiAssisted: false,
      conflict: false,
      ruleSlots,
      aiSlots: null,
      skippedReason: "empty_after_strip",
    };
  }

  try {
    const fewshot = loadFewshot();
    const system = buildSystemInstruction(fewshot);
    const parsed = await callGeminiWithRetry(cleaned, system);
    const aiSlots: SizeSlots = {
      id_mm: sanitizeAiValue(parsed.id_mm, cleaned),
      od_mm: sanitizeAiValue(parsed.od_mm, cleaned),
      width_mm: sanitizeAiValue(parsed.width_mm, cleaned),
    };

    const conflict = slotsConflict(ruleSlots, aiSlots);
    if (conflict) {
      return {
        result: {
          ...rule,
          needsConfirm: true,
          askWhich: true,
        },
        source: "rules_ai_conflict",
        aiAssisted: true,
        conflict: true,
        ruleSlots,
        aiSlots,
      };
    }

    const merged = applyAiToResult(rule, aiSlots, cleaned, false);
    return {
      result: merged,
      source: "ai",
      aiAssisted: true,
      conflict: false,
      ruleSlots,
      aiSlots,
    };
  } catch {
    return {
      result: rule,
      source: "manual",
      aiAssisted: false,
      conflict: false,
      ruleSlots,
      aiSlots: null,
      skippedReason: "provider_error",
    };
  }
}

/** Exposed for unit tests with a mock Gemini payload. */
export function validateAiPayload(
  sentence: string,
  payload: LlmSizeJson,
  ruleSlots: SizeSlots,
): { aiSlots: SizeSlots; conflict: boolean } {
  const aiSlots: SizeSlots = {
    id_mm: sanitizeAiValue(payload.id_mm, sentence),
    od_mm: sanitizeAiValue(payload.od_mm, sentence),
    width_mm: sanitizeAiValue(payload.width_mm, sentence),
  };
  return { aiSlots, conflict: slotsConflict(ruleSlots, aiSlots) };
}
