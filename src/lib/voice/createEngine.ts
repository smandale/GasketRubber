import { BrowserSpeechEngine, type VoiceEngine, type VoiceEngineHandlers } from "@/lib/voice/engine";
import { ShrutiSpeechEngine } from "@/lib/voice/shrutiEngine";

export type CreateEngineOptions = {
  onProgress?: (loaded: number, total: number) => void;
  forceBrowser?: boolean;
};

/**
 * Prefer on-device Shruti; fall back to browser speech if unsupported or load fails.
 */
export class PreferShrutiEngine implements VoiceEngine {
  private shruti: ShrutiSpeechEngine | null = null;
  private browser: BrowserSpeechEngine;
  private active: VoiceEngine;
  private usingBrowser = false;
  private onProgress: ((loaded: number, total: number) => void) | undefined;
  private failedShruti = false;

  constructor(onProgress?: (loaded: number, total: number) => void) {
    this.onProgress = onProgress;
    this.browser = new BrowserSpeechEngine();
    if (ShrutiSpeechEngine.isSupported()) {
      this.shruti = new ShrutiSpeechEngine();
      this.active = this.shruti;
    } else {
      this.usingBrowser = true;
      this.active = this.browser;
    }
  }

  isUsingBrowserSpeech(): boolean {
    return this.usingBrowser;
  }

  isSupported(): boolean {
    return Boolean(this.shruti?.isSupported() || this.browser.isSupported());
  }

  isListening(): boolean {
    return this.active.isListening();
  }

  start(langCode: string, handlers: VoiceEngineHandlers): void {
    if (this.failedShruti || !this.shruti) {
      this.usingBrowser = true;
      this.active = this.browser;
      this.active.start(langCode, handlers);
      return;
    }

    let loadFailed = false;
    const wrapped: VoiceEngineHandlers = {
      ...handlers,
      onProgress: (loaded, total) => {
        this.onProgress?.(loaded, total);
        handlers.onProgress?.(loaded, total);
      },
      onError: (code) => {
        if (!loadFailed && !this.browser.isListening() && (code === "unknown" || code === "network")) {
          loadFailed = true;
          this.failedShruti = true;
          this.usingBrowser = true;
          this.shruti?.dispose();
          this.shruti = null;
          this.active = this.browser;
          this.active.start(langCode, handlers);
          return;
        }
        handlers.onError?.(code);
      },
      onEnd: (hadText) => {
        if (loadFailed) return;
        handlers.onEnd?.(hadText);
      },
    };

    this.active = this.shruti;
    this.active.start(langCode, wrapped);
  }

  stop(): void {
    this.active.stop();
  }

  abort(): void {
    this.active.abort();
  }
}

export async function createVoiceEngine(options: CreateEngineOptions = {}): Promise<VoiceEngine> {
  if (options.forceBrowser) {
    return new BrowserSpeechEngine();
  }
  return new PreferShrutiEngine(options.onProgress);
}

/** When Shruti loading fails, return browser speech. */
export async function createVoiceEngineWithShrutiFailure(
  fail: () => Promise<never>,
): Promise<VoiceEngine> {
  try {
    await fail();
    throw new Error("expected failure");
  } catch {
    return new BrowserSpeechEngine();
  }
}
