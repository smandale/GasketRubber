export type VoiceEngineErrorCode =
  | "unsupported"
  | "permission_denied"
  | "network"
  | "no_speech"
  | "aborted"
  | "unknown";

export type VoiceEngineHandlers = {
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (code: VoiceEngineErrorCode) => void;
};

export interface VoiceEngine {
  isSupported(): boolean;
  start(langCode: string, handlers: VoiceEngineHandlers): void;
  stop(): void;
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

  isSupported(): boolean {
    return getRecognitionConstructor() !== null;
  }

  start(langCode: string, handlers: VoiceEngineHandlers): void {
    const Ctor = getRecognitionConstructor();
    if (!Ctor) {
      handlers.onError?.("unsupported");
      return;
    }

    this.stop();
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
      if (interim) handlers.onInterim?.(interim);
      if (finalText) handlers.onFinal?.(finalText.trim());
    };

    recognition.onerror = (event) => {
      const err = event.error;
      if (err === "not-allowed" || err === "service-not-allowed") {
        handlers.onError?.("permission_denied");
      } else if (err === "network") {
        handlers.onError?.("network");
      } else if (err === "no-speech") {
        handlers.onError?.("no_speech");
      } else if (err === "aborted") {
        handlers.onError?.("aborted");
      } else {
        handlers.onError?.("unknown");
      }
    };

    try {
      recognition.start();
    } catch {
      handlers.onError?.("unknown");
    }
  }

  stop(): void {
    if (!this.recognition) return;
    try {
      this.recognition.onresult = null;
      this.recognition.onerror = null;
      this.recognition.onend = null;
      this.recognition.stop();
    } catch {
      // ignore
    }
    this.recognition = null;
  }
}

export function speechLangForUi(lang: "en" | "hi" | "mr"): string {
  if (lang === "hi") return "hi-IN";
  if (lang === "mr") return "mr-IN";
  return "en-IN";
}
