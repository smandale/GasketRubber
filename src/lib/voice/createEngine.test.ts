import { describe, expect, it, vi } from "vitest";
import { BrowserSpeechEngine } from "./engine";
import {
  createVoiceEngine,
  createVoiceEngineWithShrutiFailure,
  PreferShrutiEngine,
} from "./createEngine";

describe("voice engine switch", () => {
  it("falls back to browser speech when Shruti loading fails", async () => {
    const engine = await createVoiceEngineWithShrutiFailure(async () => {
      throw new Error("model checksum failed");
    });
    expect(engine).toBeInstanceOf(BrowserSpeechEngine);
    expect(engine.isSupported()).toBeTypeOf("boolean");
  });

  it("forceBrowser returns BrowserSpeechEngine", async () => {
    const engine = await createVoiceEngine({ forceBrowser: true });
    expect(engine).toBeInstanceOf(BrowserSpeechEngine);
  });

  it("PreferShrutiEngine reports browser when Shruti unsupported", () => {
    const orig = globalThis.window;
    vi.stubGlobal("window", undefined);
    // In node test env ShrutiSpeechEngine.isSupported is false
    const engine = new PreferShrutiEngine();
    expect(engine.isUsingBrowserSpeech()).toBe(true);
    vi.stubGlobal("window", orig);
  });
});
