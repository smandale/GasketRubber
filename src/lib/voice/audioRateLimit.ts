/**
 * In-memory per-IP rate limit for Gemini audio transcription.
 * Server-side only. 10 requests / 10 minutes / IP.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 10 * 60 * 1000;
const MAX_CALLS = 10;

export function allowAudioTranscribe(ip: string, now = Date.now()): boolean {
  const key = ip || "unknown";
  const existing = buckets.get(key);
  if (!existing || now >= existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (existing.count >= MAX_CALLS) return false;
  existing.count += 1;
  return true;
}

/** Test helper */
export function _resetAudioRateLimitForTests(): void {
  buckets.clear();
}

export const AUDIO_RATE_LIMIT = { windowMs: WINDOW_MS, maxCalls: MAX_CALLS } as const;
