/**
 * Strip personal data before any LLM call. Server-side only.
 * Never log or return the raw uncleansed PII.
 */

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE =
  /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}\b/g;
/** Digit runs longer than 5 that are not decimal size tokens like 35.5 */
const LONG_DIGIT_RE = /(?<![.\d])\d{6,}(?![.\d])/g;

export function stripPersonalData(raw: string): string {
  let text = raw;
  text = text.replace(EMAIL_RE, " ");
  text = text.replace(PHONE_RE, (match) => {
    // Keep short size-like numbers (already excluded by length in LONG_DIGIT);
    // phone patterns of 10+ digits get blanked; shorter matches that look like sizes stay.
    const digits = match.replace(/\D/g, "");
    if (digits.length >= 8) return " ";
    return match;
  });
  text = text.replace(LONG_DIGIT_RE, " ");
  return text.replace(/\s+/g, " ").trim();
}
