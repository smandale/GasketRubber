import { BrowserSpeechEngine, type VoiceEngine } from "@/lib/voice/engine";

export type CreateEngineOptions = {
  onProgress?: (loaded: number, total: number) => void;
  forceBrowser?: boolean;
};

/**
 * Buyer voice factory: browser speech only.
 * Shruti lives on `/lab/voice` and must not be loaded from the buyer page.
 */
export async function createVoiceEngine(_options: CreateEngineOptions = {}): Promise<VoiceEngine> {
  return new BrowserSpeechEngine();
}

/** When Shruti loading fails (lab), fall back to browser speech. */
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
