import { pickBestTranscript } from "@/lib/normalize";

export type VoiceEngineErrorCode =
  | "unsupported"
  | "permission_denied"
  | "network"
  | "no_speech"
  | "audio_capture"
  | "language_not_supported"
  | "aborted"
  | "unknown";

export type VoiceEngineHandlers = {
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  /** Top recognition alternatives for the latest final result (highest rank first). */
  onAlternatives?: (alternatives: string[]) => void;
  onError?: (code: VoiceEngineErrorCode) => void;
  onEnd?: (hadText: boolean) => void;
  /** Model download progress (bytes). Used by on-device Shruti lab only. */
  onProgress?: (loaded: number, total: number) => void;
};

export interface VoiceEngine {
  isSupported(): boolean;
  isListening(): boolean;
  start(langCode: string, handlers: VoiceEngineHandlers): void;
  stop(): void;
  abort(): void;
}

type BrowserRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onnomatch: (() => void) | null;
};

type SpeechRecognitionAlternativeLike = { transcript: string };

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    length: number;
    [index: number]: SpeechRecognitionAlternativeLike | undefined;
  }>;
};

function getRecognitionConstructor(): (new () => BrowserRecognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: new () => BrowserRecognition;
    webkitSpeechRecognition?: new () => BrowserRecognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export class BrowserSpeechEngine implements VoiceEngine {
  private recognition: BrowserRecognition | null = null;
  private listening = false;
  private userStopped = false;
  private hadText = false;
  private restartUsed = false;
  private langCode = "en-IN";
  private handlers: VoiceEngineHandlers | null = null;
  private finals: string[] = [];
  private resultOffset = 0;
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private maxTimer: ReturnType<typeof setTimeout> | null = null;
  private stopFallbackTimer: ReturnType<typeof setTimeout> | null = null;
  private ending = false;

  isSupported(): boolean {
    return getRecognitionConstructor() !== null;
  }

  isListening(): boolean {
    return this.listening;
  }

  start(langCode: string, handlers: VoiceEngineHandlers): void {
    if (this.listening) return;
    this.handlers = handlers;
    this.langCode = langCode;
    this.userStopped = false;
    this.restartUsed = false;
    this.hadText = false;
    this.finals = [];
    this.resultOffset = 0;
    this.ending = false;
    this.beginSession(handlers, langCode);
  }

  private beginSession(handlers: VoiceEngineHandlers, langCode: string): void {
    const Ctor = getRecognitionConstructor();
    if (!Ctor) {
      handlers.onError?.("unsupported");
      return;
    }

    const recognition = new Ctor();
    this.recognition = recognition;
    recognition.lang = langCode;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;

    recognition.onresult = (event) => {
      let interim = "";
      let lastAlts: string[] = [];
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) continue;
        const slot = this.resultOffset + i;
        if (result.isFinal) {
          const alts: string[] = [];
          const altCount = Math.max(1, Math.min(Number(result.length) || 1, 5));
          for (let a = 0; a < altCount; a += 1) {
            const t = result[a]?.transcript?.trim();
            if (t) alts.push(t);
          }
          lastAlts = alts;
          // Defer pickBestTranscript import via dynamic to keep engine free of heavy deps at module init
          const picked = pickFinalAlternative(alts);
          this.finals[slot] = picked;
          if (alts.length) handlers.onAlternatives?.(alts);
        } else {
          interim += result[0]?.transcript ?? "";
        }
      }
      void lastAlts;
      const finalText = this.finals.filter(Boolean).join(" ").trim();
      const live = [finalText, interim].filter(Boolean).join(" ").trim();
      if (live) {
        this.hadText = true;
        this.resetSilenceTimer();
        handlers.onInterim?.(live);
      }
      if (finalText) {
        handlers.onFinal?.(finalText);
      }
    };

    recognition.onerror = (event) => {
      const err = event.error;
      let code: VoiceEngineErrorCode = "unknown";
      if (err === "not-allowed" || err === "service-not-allowed") code = "permission_denied";
      else if (err === "network") code = "network";
      else if (err === "no-speech") code = "no_speech";
      else if (err === "audio-capture") code = "audio_capture";
      else if (err === "language-not-supported") code = "language_not_supported";
      else if (err === "aborted") code = "aborted";
      // no-speech under continuous: let silence/max timers decide; still surface code
      if (err === "no-speech" && !this.userStopped && this.listening) {
        handlers.onError?.(code);
        return;
      }
      handlers.onError?.(code);
      if (err === "aborted" && this.userStopped) {
        // onend will finish
        return;
      }
      if (err !== "aborted" && err !== "no-speech") {
        this.userStopped = true;
      }
    };

    recognition.onnomatch = () => {
      // continuous mode: silence timer decides; idle only when finally stopped via onend
    };

    recognition.onend = () => {
      this.clearStopFallback();
      if (
        this.listening &&
        !this.userStopped &&
        !this.restartUsed &&
        !this.ending &&
        this.maxTimer !== null
      ) {
        this.restartUsed = true;
        this.resultOffset = this.finals.length;
        this.recognition = null;
        try {
          this.beginSession(handlers, this.langCode);
          return;
        } catch {
          // fall through
        }
      }
      this.finish(handlers);
    };

    try {
      recognition.start();
      this.listening = true;
      this.resetSilenceTimer();
      if (!this.maxTimer) {
        this.maxTimer = setTimeout(() => {
          this.userStopped = true;
          this.ending = true;
          this.stop();
        }, 20_000);
      }
    } catch {
      this.listening = false;
      this.recognition = null;
      handlers.onError?.("unknown");
      handlers.onEnd?.(this.hadText);
    }
  }

  stop(): void {
    this.userStopped = true;
    this.ending = true;
    if (!this.recognition || !this.listening) {
      this.listening = false;
      return;
    }
    try {
      this.recognition.stop();
    } catch {
      this.abort();
      return;
    }
    this.stopFallbackTimer = setTimeout(() => {
      if (this.listening) this.abort();
    }, 2_000);
  }

  abort(): void {
    this.userStopped = true;
    this.ending = true;
    this.clearTimers();
    if (!this.recognition) {
      this.listening = false;
      this.handlers?.onEnd?.(this.hadText);
      return;
    }
    try {
      this.recognition.abort();
    } catch {
      // ignore
    }
    this.listening = false;
    this.recognition = null;
    this.handlers?.onEnd?.(this.hadText);
  }

  private finish(handlers: VoiceEngineHandlers) {
    this.clearTimers();
    this.listening = false;
    this.recognition = null;
    this.ending = false;
    handlers.onEnd?.(this.hadText);
  }

  private resetSilenceTimer() {
    this.clearSilenceTimer();
    this.silenceTimer = setTimeout(() => {
      if (this.listening) {
        this.userStopped = true;
        this.ending = true;
        this.stop();
      }
    }, 3_000);
  }

  private clearSilenceTimer() {
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    this.silenceTimer = null;
  }

  private clearStopFallback() {
    if (this.stopFallbackTimer) clearTimeout(this.stopFallbackTimer);
    this.stopFallbackTimer = null;
  }

  private clearTimers() {
    this.clearSilenceTimer();
    this.clearStopFallback();
    if (this.maxTimer) clearTimeout(this.maxTimer);
    this.maxTimer = null;
  }
}

export function speechLangForUi(lang: "en" | "hi" | "mr"): string {
  if (lang === "hi") return "hi-IN";
  if (lang === "mr") return "mr-IN";
  return "en-IN";
}

function pickFinalAlternative(alts: string[]): string {
  if (alts.length === 0) return "";
  return pickBestTranscript(alts).text;
}
