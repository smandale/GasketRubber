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
  onError?: (code: VoiceEngineErrorCode) => void;
  onEnd?: (hadText: boolean) => void;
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

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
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
  private hadText = false;
  private handlers: VoiceEngineHandlers | null = null;
  private noSpeechTimer: ReturnType<typeof setTimeout> | null = null;
  private maxTimer: ReturnType<typeof setTimeout> | null = null;
  private stopFallbackTimer: ReturnType<typeof setTimeout> | null = null;

  isSupported(): boolean {
    return getRecognitionConstructor() !== null;
  }

  isListening(): boolean {
    return this.listening;
  }

  start(langCode: string, handlers: VoiceEngineHandlers): void {
    if (this.listening) {
      // Never call start() while already listening.
      return;
    }

    const Ctor = getRecognitionConstructor();
    if (!Ctor) {
      handlers.onError?.("unsupported");
      return;
    }

    this.handlers = handlers;
    this.hadText = false;
    const recognition = new Ctor();
    this.recognition = recognition;
    recognition.lang = langCode;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i]?.[0]?.transcript ?? "";
        if (event.results[i]?.isFinal) finalText += piece;
        else interim += piece;
      }
      if (interim) {
        this.hadText = true;
        this.resetNoSpeechTimer();
        handlers.onInterim?.(interim);
      }
      if (finalText) {
        this.hadText = true;
        this.clearNoSpeechTimer();
        handlers.onFinal?.(finalText.trim());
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
      handlers.onError?.(code);
    };

    recognition.onnomatch = () => {
      handlers.onError?.("no_speech");
    };

    recognition.onend = () => {
      this.clearTimers();
      const hadText = this.hadText;
      this.listening = false;
      this.recognition = null;
      handlers.onEnd?.(hadText);
    };

    try {
      recognition.start();
      this.listening = true;
      this.resetNoSpeechTimer();
      this.maxTimer = setTimeout(() => {
        this.stop();
      }, 20_000);
    } catch {
      this.listening = false;
      this.recognition = null;
      handlers.onError?.("unknown");
    }
  }

  stop(): void {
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
    // If stop does not end within 2 seconds, abort.
    this.stopFallbackTimer = setTimeout(() => {
      if (this.listening) this.abort();
    }, 2_000);
  }

  abort(): void {
    this.clearTimers();
    if (!this.recognition) {
      this.listening = false;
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

  private resetNoSpeechTimer() {
    this.clearNoSpeechTimer();
    this.noSpeechTimer = setTimeout(() => {
      if (this.listening && !this.hadText) this.stop();
    }, 8_000);
  }

  private clearNoSpeechTimer() {
    if (this.noSpeechTimer) clearTimeout(this.noSpeechTimer);
    this.noSpeechTimer = null;
  }

  private clearTimers() {
    this.clearNoSpeechTimer();
    if (this.maxTimer) clearTimeout(this.maxTimer);
    this.maxTimer = null;
    if (this.stopFallbackTimer) clearTimeout(this.stopFallbackTimer);
    this.stopFallbackTimer = null;
  }
}

export function speechLangForUi(lang: "en" | "hi" | "mr"): string {
  if (lang === "hi") return "hi-IN";
  if (lang === "mr") return "mr-IN";
  return "en-IN";
}
