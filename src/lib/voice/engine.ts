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

export type EngineTimelineEvent = {
  t_ms: number;
  type: string;
  detail?: string;
};

export type VoiceEngineHandlers = {
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  /** Top recognition alternatives for the latest final result (highest rank first). */
  onAlternatives?: (alternatives: string[]) => void;
  onError?: (code: VoiceEngineErrorCode) => void;
  onEnd?: (hadText: boolean) => void;
  /** Model download progress (bytes). Used by on-device Shruti lab only. */
  onProgress?: (loaded: number, total: number) => void;
  /** Lab diagnostics: SpeechRecognition + engine lifecycle events. */
  onTimeline?: (event: EngineTimelineEvent) => void;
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
  onaudiostart: (() => void) | null;
  onsoundstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onsoundend: (() => void) | null;
  onaudioend: (() => void) | null;
  onstart: (() => void) | null;
};

type SpeechRecognitionAlternativeLike = { transcript: string; confidence?: number };

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    length: number;
    [index: number]: SpeechRecognitionAlternativeLike | undefined;
  }>;
};

const SILENCE_MS = 5_000;
const MAX_MS = 30_000;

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
  private langCode = "en-IN";
  private handlers: VoiceEngineHandlers | null = null;
  /** Final transcript segments in order (never replaced wholesale). */
  private finals: string[] = [];
  /** Absolute index offset so a new recognition session appends after prior finals. */
  private resultOffset = 0;
  private currentInterim = "";
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private maxTimer: ReturnType<typeof setTimeout> | null = null;
  private stopFallbackTimer: ReturnType<typeof setTimeout> | null = null;
  private ending = false;
  private fatal = false;
  private startedAt = 0;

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
    this.hadText = false;
    this.finals = [];
    this.resultOffset = 0;
    this.currentInterim = "";
    this.ending = false;
    this.fatal = false;
    this.startedAt = Date.now();
    this.emit("engine_start", `lang=${langCode}`);
    this.beginSession(handlers, langCode);
  }

  private emit(type: string, detail?: string) {
    const t_ms = this.startedAt ? Date.now() - this.startedAt : 0;
    this.handlers?.onTimeline?.({ t_ms, type, detail });
  }

  private liveText(): string {
    const finalText = this.finals.filter(Boolean).join(" ").trim();
    return [finalText, this.currentInterim].filter(Boolean).join(" ").trim();
  }

  private publishLive() {
    const live = this.liveText();
    if (live) {
      this.hadText = true;
      this.handlers?.onInterim?.(live);
    }
    const finalText = this.finals.filter(Boolean).join(" ").trim();
    if (finalText) this.handlers?.onFinal?.(finalText);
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

    recognition.onstart = () => this.emit("start");
    recognition.onaudiostart = () => this.emit("audiostart");
    recognition.onsoundstart = () => {
      this.emit("soundstart");
      this.resetSilenceTimer();
    };
    recognition.onspeechstart = () => {
      this.emit("speechstart");
      this.resetSilenceTimer();
    };
    recognition.onspeechend = () => this.emit("speechend");
    recognition.onsoundend = () => this.emit("soundend");
    recognition.onaudioend = () => this.emit("audioend");

    recognition.onresult = (event) => {
      this.resetSilenceTimer();
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) continue;
        const slot = this.resultOffset + i;
        const top = result[0];
        const conf = typeof top?.confidence === "number" ? top.confidence : undefined;
        const alts: string[] = [];
        const altCount = Math.max(1, Math.min(Number(result.length) || 1, 5));
        for (let a = 0; a < altCount; a += 1) {
          const t = result[a]?.transcript?.trim();
          if (t) alts.push(t);
        }
        this.emit(
          "result",
          `index=${i} abs=${slot} isFinal=${result.isFinal} text=${JSON.stringify(alts[0] ?? "")} confidence=${conf ?? "n/a"}`,
        );
        if (result.isFinal) {
          const picked = pickFinalAlternative(alts);
          // Keep earlier absolute finals; only fill/update this slot
          this.finals[slot] = picked;
          if (alts.length) handlers.onAlternatives?.(alts);
          interim = "";
        } else {
          interim += result[0]?.transcript ?? "";
        }
      }
      this.currentInterim = interim.trim();
      this.publishLive();
    };

    recognition.onerror = (event) => {
      const err = event.error;
      this.emit("error", err);
      let code: VoiceEngineErrorCode = "unknown";
      if (err === "not-allowed" || err === "service-not-allowed") code = "permission_denied";
      else if (err === "network") code = "network";
      else if (err === "no-speech") code = "no_speech";
      else if (err === "audio-capture") code = "audio_capture";
      else if (err === "language-not-supported") code = "language_not_supported";
      else if (err === "aborted") code = "aborted";

      const fatal =
        code === "permission_denied" ||
        code === "audio_capture" ||
        code === "language_not_supported";

      if (err === "no-speech" && !this.userStopped && this.listening) {
        handlers.onError?.(code);
        return;
      }
      handlers.onError?.(code);
      if (fatal) {
        this.fatal = true;
        this.userStopped = true;
        this.ending = true;
      } else if (err === "aborted" && this.userStopped) {
        return;
      } else if (err !== "aborted" && err !== "no-speech" && err !== "network") {
        // non-fatal network: allow restart path via onend
      }
    };

    recognition.onnomatch = () => {
      this.emit("nomatch");
    };

    recognition.onend = () => {
      this.emit("end");
      this.clearStopFallback();
      if (this.shouldRestart()) {
        this.emit("restart", `offset=${this.finals.length}`);
        this.resultOffset = this.finals.length;
        this.currentInterim = "";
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
          this.emit("max_limit", `${MAX_MS}ms`);
          this.userStopped = true;
          this.ending = true;
          this.stop();
        }, MAX_MS);
      }
    } catch {
      this.listening = false;
      this.recognition = null;
      handlers.onError?.("unknown");
      handlers.onEnd?.(this.hadText);
    }
  }

  private shouldRestart(): boolean {
    if (!this.listening) return false;
    if (this.userStopped || this.ending || this.fatal) return false;
    if (this.maxTimer === null) return false;
    // Restart for browser-ended sessions (with or without speech yet) until silence/max
    return true;
  }

  stop(): void {
    this.emit("stop");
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
    this.emit("abort");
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
        this.emit("silence_limit", `${SILENCE_MS}ms`);
        this.userStopped = true;
        this.ending = true;
        this.stop();
      }
    }, SILENCE_MS);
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

export const VOICE_SILENCE_MS = SILENCE_MS;
export const VOICE_MAX_MS = MAX_MS;
