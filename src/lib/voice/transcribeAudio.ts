/**
 * Gemini audio transcription (TC-21). SERVER-SIDE ONLY.
 * Do not import from client components. Audio stays in memory for the request only.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { detectLanguage, type DetectedLanguage } from "@/lib/detectLanguage";
import { allowAudioTranscribe } from "@/lib/voice/audioRateLimit";

export const ALLOWED_AUDIO_MIME = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
]);

export const MAX_AUDIO_BYTES = 1_000_000;
export const MAX_AUDIO_SECONDS = 20;
export const TRANSCRIBE_TIMEOUT_MS = 8_000;

export type TranscribeOk = {
  ok: true;
  transcript: string;
  detectedLanguage: DetectedLanguage;
};

export type TranscribeFail = {
  ok: false;
  status: "disabled" | "rejected" | "busy" | "rate_limited";
  message: string;
};

export type TranscribeResult = TranscribeOk | TranscribeFail;

function envFlagTrue(name: string): boolean {
  const v = process.env[name];
  return typeof v === "string" && v.trim().toLowerCase() === "true";
}

export function isAudioVoiceEnabled(): boolean {
  return envFlagTrue("VOICE_AUDIO_ENABLED");
}

export function isAudioTranscribeConfigured(): boolean {
  if (!isAudioVoiceEnabled()) return false;
  if (!process.env.GEMINI_API_KEY?.trim()) return false;
  if (!process.env.GEMINI_TRANSCRIBE_MODEL?.trim()) return false;
  return true;
}

let vocabularyCache: string[] | null = null;

export function loadVoiceVocabulary(): string[] {
  if (vocabularyCache) return vocabularyCache;
  try {
    const path = join(process.cwd(), "src/data/voice-vocabulary.json");
    const raw = JSON.parse(readFileSync(path, "utf8")) as { phrases?: string[] };
    const phrases = Array.isArray(raw.phrases) ? raw.phrases : [];
    vocabularyCache = phrases.slice(0, 1000).filter((p) => typeof p === "string" && p.trim());
    return vocabularyCache;
  } catch {
    vocabularyCache = [];
    return vocabularyCache;
  }
}

/** Test helper */
export function _clearVocabularyCacheForTests(): void {
  vocabularyCache = null;
}

export function validateAudioClip(input: {
  mimeType: string;
  byteLength: number;
}): TranscribeFail | null {
  const mime = (input.mimeType || "").split(";")[0]?.trim().toLowerCase() || "";
  if (!ALLOWED_AUDIO_MIME.has(mime)) {
    return { ok: false, status: "rejected", message: "unsupported audio type" };
  }
  if (!Number.isFinite(input.byteLength) || input.byteLength <= 0) {
    return { ok: false, status: "rejected", message: "empty audio" };
  }
  if (input.byteLength > MAX_AUDIO_BYTES) {
    return { ok: false, status: "rejected", message: "audio too large" };
  }
  return null;
}

function mapDetectedLanguage(raw: string | undefined, transcript: string): DetectedLanguage {
  const code = (raw || "").toLowerCase();
  if (code.startsWith("hi")) return "hi";
  if (code.startsWith("mr")) return "mr";
  if (code.startsWith("en")) return "en";
  return detectLanguage(transcript).language;
}

function extractTranscriptPayload(data: unknown): { text: string; language?: string } {
  const root = data as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
          audioTranscription?: { text?: string; languageCode?: string; language?: string };
        }>;
      };
    }>;
    audioTranscription?: { text?: string; languageCode?: string; language?: string };
  };

  const part = root.candidates?.[0]?.content?.parts?.[0];
  const fromPart = part?.audioTranscription;
  const fromRoot = root.audioTranscription;
  const text =
    fromPart?.text?.trim() ||
    fromRoot?.text?.trim() ||
    part?.text?.trim() ||
    "";
  const language =
    fromPart?.languageCode ||
    fromPart?.language ||
    fromRoot?.languageCode ||
    fromRoot?.language;
  return { text, language };
}

async function callGeminiTranscribeOnce(
  bytes: Uint8Array,
  mimeType: string,
  signal: AbortSignal,
): Promise<{ text: string; language?: string }> {
  const key = process.env.GEMINI_API_KEY!.trim();
  const model = process.env.GEMINI_TRANSCRIBE_MODEL!.trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  const vocabulary = loadVoiceVocabulary();
  const base64 = Buffer.from(bytes).toString("base64");
  const mime = mimeType.split(";")[0]?.trim() || "audio/webm";

  const body = {
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: mime,
              data: base64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      // Discovery / generateContent field names (Google audio transcription docs).
      // No languageCodes — Gemini auto-detects; buyers never pick a language on this path.
      audioTranscriptionConfig: {
        customVocabulary: vocabulary,
        mode: "VERBATIM",
      },
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (res.status === 429) {
    throw new Error("rate_limited");
  }
  if (!res.ok) {
    throw new Error(`gemini_http_${res.status}`);
  }
  const data = (await res.json()) as unknown;
  return extractTranscriptPayload(data);
}

export type TranscribeAudioInput = {
  bytes: Uint8Array;
  mimeType: string;
  ip: string;
  /** Optional injectable fetch for tests */
  callOnce?: typeof callGeminiTranscribeOnce;
};

/**
 * Transcribe one in-memory clip. Never writes audio to disk or logs the transcript.
 */
export async function transcribeAudio(input: TranscribeAudioInput): Promise<TranscribeResult> {
  if (!isAudioVoiceEnabled()) {
    return { ok: false, status: "disabled", message: "audio voice disabled" };
  }
  if (!process.env.GEMINI_API_KEY?.trim() || !process.env.GEMINI_TRANSCRIBE_MODEL?.trim()) {
    return { ok: false, status: "disabled", message: "audio voice not configured" };
  }

  const rejected = validateAudioClip({
    mimeType: input.mimeType,
    byteLength: input.bytes.byteLength,
  });
  if (rejected) return rejected;

  if (!allowAudioTranscribe(input.ip)) {
    return { ok: false, status: "rate_limited", message: "busy" };
  }

  const callOnce = input.callOnce ?? callGeminiTranscribeOnce;
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TRANSCRIBE_TIMEOUT_MS);
    try {
      const { text, language } = await callOnce(input.bytes, input.mimeType, controller.signal);
      clearTimeout(timer);
      const transcript = text.trim();
      if (!transcript) {
        return { ok: false, status: "busy", message: "busy" };
      }
      return {
        ok: true,
        transcript,
        detectedLanguage: mapDetectedLanguage(language, transcript),
      };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      const msg = String((err as Error)?.message || err);
      if (msg === "rate_limited" || msg.includes("429")) {
        return { ok: false, status: "busy", message: "busy" };
      }
      // one retry then busy
    }
  }

  void lastError;
  return { ok: false, status: "busy", message: "busy" };
}
