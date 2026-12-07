import { describe, expect, it } from "vitest";
import { BrowserSpeechEngine } from "./engine";
import { createVoiceEngine, createVoiceEngineWithShrutiFailure } from "./createEngine";

describe("buyer voice engine switch", () => {
  it("createVoiceEngine always returns browser speech (Shruti not on buyer path)", async () => {
    const engine = await createVoiceEngine();
    expect(engine).toBeInstanceOf(BrowserSpeechEngine);
  });

  it("falls back to browser speech when Shruti loading fails", async () => {
    const engine = await createVoiceEngineWithShrutiFailure(async () => {
      throw new Error("model checksum failed");
    });
    expect(engine).toBeInstanceOf(BrowserSpeechEngine);
  });
});
