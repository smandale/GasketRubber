import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { matchText } from "./matcher";
import { createVoiceEngine } from "./voice/createEngine";
import { BrowserSpeechEngine } from "./voice/engine";
import { SHRUTI_MODELS } from "./voice/shrutiModels";

const pageSrc = readFileSync(resolve(__dirname, "../app/page.tsx"), "utf8");
const enSrc = readFileSync(resolve(__dirname, "../i18n/en.ts"), "utf8");

describe("buyer page voice UX", () => {
  it("does not import Shruti or createVoiceEngine progress path", () => {
    expect(pageSrc).not.toMatch(/shrutiEngine|PreferShruti|createVoiceEngine|shruti_loading|shruti_notice/i);
    // Voice engines load only after mic tap
    expect(pageSrc).toContain('import("@/lib/voice/engine")');
    expect(pageSrc).toContain('import("@/lib/voice/audioRecorder")');
    expect(pageSrc).not.toMatch(/^import \{[^}]*BrowserSpeechEngine/m);
    for (const model of SHRUTI_MODELS) {
      expect(pageSrc).not.toContain(model.url);
    }
  });

  it("does not import server LLM extract in the buyer page", () => {
    expect(pageSrc).not.toMatch(/@\/lib\/llm|GEMINI_|extractSizes/);
    expect(pageSrc).toContain("/api/parse");
    expect(enSrc).toContain("AI-assisted reading, please confirm");
    expect(enSrc).not.toMatch(/Gemini|Google AI/i);
  });

  it("has no progress / model download copy in English dictionary used by buyer", () => {
    expect(enSrc).not.toContain("Loading on-device speech models");
    expect(enSrc).not.toContain("Shruti on-device speech");
    expect(enSrc).toContain("Speech is processed by your browser's speech service");
  });

  it("mic falls back to browser speech when Shruti is not loaded", async () => {
    const engine = await createVoiceEngine();
    expect(engine).toBeInstanceOf(BrowserSpeechEngine);
  });

  it("typed search works with models not loaded", () => {
    const res = matchText("oil seal 35 by 55 by 7");
    expect(res.type).toBe("results");
    if (res.type === "results") {
      expect(res.state).toBe("exact_dimensional_match");
      expect(res.query).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
    }
  });

  it("UI copy includes unclear prompt and Speak again in controls", () => {
    expect(enSrc).toContain("We could not understand: {words}. Please type those sizes.");
    expect(enSrc).toContain("Speak again in:");
    expect(enSrc).toContain("Tip: say the sizes in English or digit by digit");
    expect(pageSrc).toContain("speak_again_in");
    expect(pageSrc).toContain("unclear_please_type");
    expect(pageSrc).toContain("startMic");
  });

  it("Speak in selector overrides page-label recognition language", () => {
    expect(enSrc).toContain("Speak in:");
    expect(enSrc).toContain("Choose मराठी or हिंदी before speaking Hindi or Marathi.");
    expect(enSrc).toContain("Stops after 5 seconds of silence");
    expect(pageSrc).toContain("speak_in");
    expect(pageSrc).toContain("chooseSpeakIn");
    expect(pageSrc).toContain("mic_lang_hint");
    expect(pageSrc).toContain("speechLangForUi");
    expect(pageSrc).toContain("voiceLangPinned");
  });

  it("page labels set recognition language; Speak-in is the only pin against that", () => {
    expect(pageSrc).toContain("function setPageLabels");
    expect(pageSrc).toContain("onClick={() => setPageLabels(code)}");
    // Changing page labels clears the Speak-in pin and syncs mic language
    expect(pageSrc).toMatch(/setVoiceLangPinned\(false\)/);
    // Starting the mic must not permanently pin English against later page-label changes
    const startBrowser = pageSrc.slice(
      pageSrc.indexOf("function startBrowserMic"),
      pageSrc.indexOf("async function uploadAudioClip"),
    );
    expect(startBrowser).not.toContain("setVoiceLangPinned(true)");
    // Do not restore a sticky hi/mr Speak-in from localStorage on load
    expect(pageSrc).not.toMatch(/getItem\(VOICE_LANG_KEY\)/);
    expect(pageSrc).toContain("removeItem(VOICE_LANG_KEY)");
  });

  it("Gemini audio path is consent-gated and falls back without provider error codes", () => {
    expect(enSrc).toContain("Your voice clip is sent to Google's service for transcription during this test");
    expect(enSrc).toContain("INTERNAL TEST: voice clips are sent to Google (free tier)");
    expect(enSrc).toContain("Voice reading is busy. Switching to the browser mic.");
    expect(pageSrc).toContain("/api/voice-config");
    expect(pageSrc).toContain("/api/transcribe");
    expect(pageSrc).toContain("ensureAudioRecorder");
    expect(pageSrc).toContain("VOICE_AUDIO_CONSENT_KEY");
    expect(pageSrc).toContain("mic_permission_help");
    expect(pageSrc).not.toMatch(/gemini_http_|GEMINI_API_KEY|VOICE_AUDIO_ENABLED/);
  });

  it("UI shows which-dimension ask and size slot sources after failed/partial parse", () => {
    expect(enSrc).toContain("Which dimension is {value}: ID, OD, or width?");
    expect(enSrc).toContain("from order, please confirm");
    expect(pageSrc).toContain("which_dimension");
    expect(pageSrc).toContain("assignUnassigned");
    expect(pageSrc).toContain("sizes_card_heading");
    expect(pageSrc).toContain("example_partial_roman");
  });

  it("UI shows ignored words in grey and Marathi/Hindi sentence examples", () => {
    expect(enSrc).toContain("Ignored words: {words}");
    expect(enSrc).toContain("mala oil seal hawe ahet ani size ahe 35 by 55 by 7");
    expect(pageSrc).toContain("ignoredLine");
    expect(pageSrc).toContain("example_mr_sentence");
  });
});
