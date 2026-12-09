import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { normalizeSpokenSizes } from "@/lib/normalize";
import { _resetAudioRateLimitForTests } from "./audioRateLimit";
import {
  _clearVocabularyCacheForTests,
  loadVoiceVocabulary,
  MAX_AUDIO_BYTES,
  transcribeAudio,
  validateAudioClip,
} from "./transcribeAudio";

describe("Gemini audio transcription (mocked)", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    _resetAudioRateLimitForTests();
    _clearVocabularyCacheForTests();
    delete process.env.VOICE_AUDIO_ENABLED;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_TRANSCRIBE_MODEL;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    _resetAudioRateLimitForTests();
  });

  it("flag off returns disabled and makes no Gemini call", async () => {
    process.env.VOICE_AUDIO_ENABLED = "false";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
    const callOnce = vi.fn();
    const result = await transcribeAudio({
      bytes: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm",
      ip: "1.1.1.1",
      callOnce,
    });
    expect(result).toEqual({
      ok: false,
      status: "disabled",
      message: "audio voice disabled",
    });
    expect(callOnce).not.toHaveBeenCalled();
  });

  it("rejects oversize and wrong mime types without calling Gemini", async () => {
    process.env.VOICE_AUDIO_ENABLED = "true";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
    const callOnce = vi.fn();

    expect(validateAudioClip({ mimeType: "video/mp4", byteLength: 100 })?.status).toBe(
      "rejected",
    );
    expect(
      validateAudioClip({ mimeType: "audio/webm", byteLength: MAX_AUDIO_BYTES + 1 })?.status,
    ).toBe("rejected");

    const badMime = await transcribeAudio({
      bytes: new Uint8Array([1]),
      mimeType: "audio/wav",
      ip: "2.2.2.2",
      callOnce,
    });
    expect(badMime.ok).toBe(false);
    if (!badMime.ok) expect(badMime.status).toBe("rejected");

    const oversize = await transcribeAudio({
      bytes: new Uint8Array(MAX_AUDIO_BYTES + 1),
      mimeType: "audio/webm",
      ip: "2.2.2.3",
      callOnce,
    });
    expect(oversize.ok).toBe(false);
    if (!oversize.ok) expect(oversize.status).toBe("rejected");
    expect(callOnce).not.toHaveBeenCalled();
  });

  it("rate limit allows 10 then busy", async () => {
    process.env.VOICE_AUDIO_ENABLED = "true";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
    const callOnce = vi.fn(async () => ({ text: "oil seal 35 by 55 by 7", language: "en-IN" }));

    for (let i = 0; i < 10; i += 1) {
      const r = await transcribeAudio({
        bytes: new Uint8Array([1, 2, 3]),
        mimeType: "audio/webm",
        ip: "9.9.9.9",
        callOnce,
      });
      expect(r.ok).toBe(true);
    }
    const blocked = await transcribeAudio({
      bytes: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm",
      ip: "9.9.9.9",
      callOnce,
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.status).toBe("rate_limited");
      expect(blocked.message).toBe("busy");
    }
    expect(callOnce).toHaveBeenCalledTimes(10);
  });

  it("timeout / error returns busy (client falls back to browser speech)", async () => {
    process.env.VOICE_AUDIO_ENABLED = "true";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
    const callOnce = vi.fn(async () => {
      throw new Error("gemini_http_503");
    });
    const result = await transcribeAudio({
      bytes: new Uint8Array([1, 2, 3]),
      mimeType: "audio/ogg",
      ip: "3.3.3.3",
      callOnce,
    });
    expect(result).toEqual({ ok: false, status: "busy", message: "busy" });
    expect(callOnce).toHaveBeenCalledTimes(2);
  });

  it("successful transcript goes through the same normalizer as typed text", async () => {
    process.env.VOICE_AUDIO_ENABLED = "true";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
    const spoken = "mala oil seal hawe ahet ani size ahe 35 by 55 by 7";
    const callOnce = vi.fn(async () => ({ text: spoken, language: "mr-IN" }));
    const result = await transcribeAudio({
      bytes: new Uint8Array([9, 8, 7]),
      mimeType: "audio/mp4",
      ip: "4.4.4.4",
      callOnce,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.detectedLanguage).toBe("mr");
    const normalized = normalizeSpokenSizes(result.transcript);
    const typed = normalizeSpokenSizes(spoken);
    expect(normalized.slots).toEqual(typed.slots);
    expect(normalized.slots).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
  });

  it("Gemini path sends no language parameter; detected language comes from the response", async () => {
    process.env.VOICE_AUDIO_ENABLED = "true";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
    const callOnce = vi.fn(async () => ({
      text: "क्या आप मेरे लिए 35 बाय 55 बाय 7 का ऑयल सील दोगे",
      language: "hi-IN",
    }));
    const result = await transcribeAudio({
      bytes: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm",
      ip: "5.5.5.5",
      callOnce,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.detectedLanguage).toBe("hi");
    // Request body must not send a language list — Gemini auto-detects.
    const lib = readFileSync(resolve(__dirname, "./transcribeAudio.ts"), "utf8");
    expect(lib).toContain("No languageCodes");
    expect(lib).not.toMatch(/languageCodes\s*:/);
    const bodyBlock = lib.slice(
      lib.indexOf("audioTranscriptionConfig"),
      lib.indexOf("const res = await fetch"),
    );
    expect(bodyBlock).not.toMatch(/languageCodes/);
  });

  it("vocabulary file exists and stays within 1000 phrases", () => {
    const path = resolve(__dirname, "../../data/voice-vocabulary.json");
    expect(existsSync(path)).toBe(true);
    const raw = JSON.parse(readFileSync(path, "utf8")) as {
      phrases: string[];
      _note: string;
    };
    expect(raw.phrases.length).toBeLessThanOrEqual(1000);
    expect(raw.phrases).toContain("oil seal");
    expect(raw._note).toContain("TODO_CONFIRM");
    expect(loadVoiceVocabulary().length).toBe(raw.phrases.length);
  });

  it("no code path writes audio to disk or database", () => {
    const route = readFileSync(resolve(__dirname, "../../app/api/transcribe/route.ts"), "utf8");
    const lib = readFileSync(resolve(__dirname, "./transcribeAudio.ts"), "utf8");
    expect(route).not.toMatch(/writeFile|createWriteStream|supabase|insert\(|from\(/i);
    expect(lib).not.toMatch(/writeFile|createWriteStream|supabase/i);
    expect(route).toContain("Keep audio in memory");
    expect(lib).toContain("Never writes audio to disk");
  });
});

describe("voice-config and consent gates", () => {
  it("GET voice-config source returns audioVoice only from VOICE_AUDIO_ENABLED", () => {
    const src = readFileSync(
      resolve(__dirname, "../../app/api/voice-config/route.ts"),
      "utf8",
    );
    expect(src).toContain("audioVoice");
    expect(src).toContain("isAudioVoiceEnabled");
  });

  it("buyer page requires consent before audio upload", () => {
    const page = readFileSync(resolve(__dirname, "../../app/page.tsx"), "utf8");
    expect(page).toContain("VOICE_AUDIO_CONSENT_KEY");
    expect(page).toContain("showAudioConsent");
    expect(page).toContain("/api/transcribe");
    expect(page).toContain("voice_audio_busy_fallback");
    expect(page).toContain("voice_audio_test_banner");
    // Consent must gate the audio path
    expect(page).toContain("audioConsent === true");
    expect(page).toContain("audioConsent === null");
  });
});
