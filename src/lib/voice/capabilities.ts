/**
 * Lightweight voice capability checks for the buyer page.
 * Keep this free of MediaRecorder / SpeechRecognition class bodies so the
 * mic engines can stay behind dynamic import().
 */

function isLikelyAppleMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** Prefer mp4 on iPhone Safari; webm+opus on Android Chrome. */
export function pickRecorderMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const appleFirst = ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
  const chromeFirst = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  const candidates = isLikelyAppleMobile() ? appleFirst : chromeFirst;
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "";
}

export function isAudioRecordingSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== "undefined" &&
    pickRecorderMimeType() !== null
  );
}

export function isBrowserSpeechSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as Window & {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}
