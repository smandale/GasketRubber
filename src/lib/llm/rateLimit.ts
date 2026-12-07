/**
 * Simple in-memory per-IP rate limit for Gemini fallback calls.
 * Server-side only. Resets on process restart (acceptable for Preview).
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 10 * 60 * 1000;
const MAX_CALLS = 20;

export function allowLlmCall(ip: string, now = Date.now()): boolean {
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
export function _resetRateLimitForTests(): void {
  buckets.clear();
}
