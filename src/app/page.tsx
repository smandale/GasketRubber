"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { MatchResponse, MissingField } from "@/contracts/result";
import { type Lang, t, translateMessage } from "@/i18n";
import {
  type DetectedLanguage,
  detectLanguage,
} from "@/lib/detectLanguage";
import {
  hasThreeValidSlots,
  normalizeSpokenSizes,
  type NormalizeResult,
  type SizeRun,
  type UnassignedNumber,
} from "@/lib/normalize";
import { labelForMissingField } from "@/lib/parseQuery";
import {
  isAudioRecordingSupported,
  isBrowserSpeechSupported,
} from "@/lib/voice/capabilities";
import { SAMPLE_BANNER_ACTIVE } from "@/lib/sampleBanner";
import { speechLangForUi } from "@/lib/voice/langs";
import styles from "./page.module.css";

/** Last successful input language on this device (never the page label). */
const LAST_INPUT_LANG_KEY = "gasket-last-input-lang";
const VOICE_AUDIO_CONSENT_KEY = "gasket-voice-audio-consent";

type MicState = "idle" | "listening" | "processing" | "error";
type SlotKey = "id" | "od" | "width";
type VoicePath = "audio" | "browser" | "none";
type BrowserSpeechEngine = import("@/lib/voice/engine").BrowserSpeechEngine;
type ClipAudioRecorder = import("@/lib/voice/audioRecorder").ClipAudioRecorder;

function dim(value: number | null, notSpecified: string): string {
  return value === null ? notSpecified : `${value} mm`;
}

function toField(value: number | null): string {
  return value === null ? "" : String(value);
}

function isValidSizeField(value: string): boolean {
  if (!value.trim()) return false;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) && n > 0 && n <= 1000;
}

/** Language name in its own script (page labels never rewrite this). */
function languageNameOwnScript(code: DetectedLanguage): string {
  if (code === "hi") return "हिंदी";
  if (code === "mr") return "मराठी";
  if (code === "en") return "English";
  if (code === "mixed") return "Mixed";
  return "Unknown";
}

function readLastInputLang(): Lang {
  try {
    const raw = localStorage.getItem(LAST_INPUT_LANG_KEY);
    if (raw === "en" || raw === "hi" || raw === "mr") return raw;
  } catch {
    // ignore
  }
  return "hi";
}

export default function Home() {
  const [displayLang, setDisplayLang] = useState<Lang>("en");
  const [draft, setDraft] = useState("");
  const [transcript, setTranscript] = useState("");
  const [idField, setIdField] = useState("");
  const [odField, setOdField] = useState("");
  const [widthField, setWidthField] = useState("");
  const [conversions, setConversions] = useState<
    Array<{ original: string; mm: number; note: string }>
  >([]);
  const [unclear, setUnclear] = useState<string[]>([]);
  const [unknowns, setUnknowns] = useState<string[]>([]);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [sizeRuns, setSizeRuns] = useState<SizeRun[]>([]);
  const [unassigned, setUnassigned] = useState<UnassignedNumber[]>([]);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [aiAssisted, setAiAssisted] = useState(false);
  const [aiConflict, setAiConflict] = useState(false);
  const [slotSources, setSlotSources] = useState<{ id: string; od: string; width: string }>({
    id: "not given",
    od: "not given",
    width: "not given",
  });
  const [extras, setExtras] = useState<NormalizeResult["extras"]>({
    product: [],
    material: [],
    profile: [],
  });
  const [detected, setDetected] = useState<DetectedLanguage>("unknown");
  const [detectionMixed, setDetectionMixed] = useState(false);
  const [readyToConfirm, setReadyToConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<MatchResponse | null>(null);
  const [micState, setMicState] = useState<MicState>("idle");
  const [micMessage, setMicMessage] = useState<string | null>(null);
  const [micSupported, setMicSupported] = useState(true);
  const [browserSpeechOk, setBrowserSpeechOk] = useState(false);
  const [audioRecordOk, setAudioRecordOk] = useState(false);
  /** Browser-speech recognition language; default hi-IN unless last success was mr/en. */
  const [voiceLang, setVoiceLang] = useState<Lang>("hi");
  const [lastInputLang, setLastInputLang] = useState<Lang>("hi");
  const [showSpeakAgain, setShowSpeakAgain] = useState(false);
  const [audioVoiceAvailable, setAudioVoiceAvailable] = useState(false);
  const [audioConsent, setAudioConsent] = useState<boolean | null>(null);
  const [showAudioConsent, setShowAudioConsent] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [usingAudioPath, setUsingAudioPath] = useState(false);
  const [showPermissionHelp, setShowPermissionHelp] = useState(false);
  const [seedBusy, setSeedBusy] = useState(false);
  const [seedNote, setSeedNote] = useState<string | null>(null);
  const [seedDone, setSeedDone] = useState(false);
  const engineRef = useRef<BrowserSpeechEngine | null>(null);
  const audioRecorderRef = useRef<ClipAudioRecorder | null>(null);
  const micStateRef = useRef<MicState>("idle");
  const displayLangRef = useRef<Lang>(displayLang);
  const voiceLangRef = useRef<Lang>("hi");
  const lastInputLangRef = useRef<Lang>("hi");
  const liveTranscriptRef = useRef("");
  const idInputRef = useRef<HTMLInputElement | null>(null);
  const odInputRef = useRef<HTMLInputElement | null>(null);
  const widthInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    micStateRef.current = micState;
  }, [micState]);

  useEffect(() => {
    displayLangRef.current = displayLang;
  }, [displayLang]);

  useEffect(() => {
    voiceLangRef.current = voiceLang;
  }, [voiceLang]);

  useEffect(() => {
    lastInputLangRef.current = lastInputLang;
  }, [lastInputLang]);

  useEffect(() => {
    const speechOk = isBrowserSpeechSupported();
    const recordOk = isAudioRecordingSupported();
    setBrowserSpeechOk(speechOk);
    setAudioRecordOk(recordOk);
    setMicSupported(speechOk || recordOk);
    try {
      const last = readLastInputLang();
      setLastInputLang(last);
      lastInputLangRef.current = last;
      setVoiceLang(last);
      voiceLangRef.current = last;
      const consent = localStorage.getItem(VOICE_AUDIO_CONSENT_KEY);
      if (consent === "yes") setAudioConsent(true);
      else if (consent === "no") setAudioConsent(false);
    } catch {
      // ignore
    }
    void (async () => {
      try {
        const res = await fetch("/api/voice-config");
        if (!res.ok) return;
        const data = (await res.json()) as { audioVoice?: boolean };
        setAudioVoiceAvailable(Boolean(data.audioVoice));
      } catch {
        setAudioVoiceAvailable(false);
      }
    })();

    const releaseOnHide = () => {
      if (document.visibilityState === "hidden") {
        // Keep text so far; stop mic tracks when tab backgrounds or screen locks.
        if (audioRecorderRef.current?.isListening()) {
          audioRecorderRef.current.release();
          setUsingAudioPath(false);
          setMicState("idle");
        }
        if (engineRef.current?.isListening()) {
          engineRef.current.stop();
        }
      }
    };
    const onPageHide = () => {
      audioRecorderRef.current?.abort();
      engineRef.current?.abort();
    };
    document.addEventListener("visibilitychange", releaseOnHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", releaseOnHide);
      window.removeEventListener("pagehide", onPageHide);
      engineRef.current?.abort();
      audioRecorderRef.current?.abort();
    };
  }, []);

  async function ensureBrowserEngine(): Promise<BrowserSpeechEngine | null> {
    if (engineRef.current) return engineRef.current;
    const { BrowserSpeechEngine } = await import("@/lib/voice/engine");
    const engine = new BrowserSpeechEngine();
    engineRef.current = engine;
    return engine;
  }

  async function ensureAudioRecorder(): Promise<ClipAudioRecorder> {
    if (audioRecorderRef.current) return audioRecorderRef.current;
    const { ClipAudioRecorder: Rec } = await import("@/lib/voice/audioRecorder");
    const recorder = new Rec();
    audioRecorderRef.current = recorder;
    return recorder;
  }

  const examples = useMemo(
    () => [
      { label: "EN", value: t(displayLang, "example_en") },
      { label: "Labeled", value: t(displayLang, "example_labeled") },
      { label: "Spaces", value: t(displayLang, "example_spaces") },
      { label: "MR words", value: t(displayLang, "example_mr_words") },
      { label: "HI", value: t(displayLang, "example_hi") },
      { label: "Partial", value: t(displayLang, "example_partial_roman") },
      { label: "MR sentence", value: t(displayLang, "example_mr_sentence") },
      { label: "HI sentence", value: t(displayLang, "example_hi_sentence") },
    ],
    [displayLang],
  );

  const sizesReady =
    isValidSizeField(idField) && isValidSizeField(odField) && isValidSizeField(widthField);

  function focusFirstEmpty(id: string, od: string, width: string) {
    requestAnimationFrame(() => {
      if (!id) idInputRef.current?.focus();
      else if (!od) odInputRef.current?.focus();
      else if (!width) widthInputRef.current?.focus();
    });
  }

  /** Persist last successful input language for mic default + marker-less fallback. */
  function rememberInputLang(lang: DetectedLanguage) {
    if (lang !== "en" && lang !== "hi" && lang !== "mr") return;
    setLastInputLang(lang);
    lastInputLangRef.current = lang;
    setVoiceLang(lang);
    voiceLangRef.current = lang;
    try {
      localStorage.setItem(LAST_INPUT_LANG_KEY, lang);
    } catch {
      // ignore
    }
  }

  function uiLangFromDetected(language: DetectedLanguage): Lang {
    if (language === "en" || language === "hi" || language === "mr") return language;
    return displayLangRef.current === "hi" || displayLangRef.current === "mr"
      ? displayLangRef.current
      : "en";
  }

  function applyLocalParse(
    raw: string,
    normalized: ReturnType<typeof normalizeSpokenSizes>,
    language: DetectedLanguage,
    mixed: boolean,
    fromVoiceLang?: Lang,
    opts?: { aiAssisted?: boolean; conflict?: boolean },
  ) {
    const slots = normalized.slots;
    const id = toField(slots.id_mm);
    const od = toField(slots.od_mm);
    const width = toField(slots.width_mm);
    setTranscript(raw);
    setIdField(id);
    setOdField(od);
    setWidthField(width);
    setConversions(normalized.conversions);
    setUnclear(normalized.unclear);
    setUnknowns(normalized.unknowns);
    setIgnored(normalized.ignored);
    setSizeRuns(normalized.multipleRuns ? normalized.sizeRuns : []);
    setUnassigned(normalized.unassigned);
    setNeedsConfirm(normalized.needsConfirm || Boolean(opts?.aiAssisted));
    setAiAssisted(Boolean(opts?.aiAssisted));
    setAiConflict(Boolean(opts?.conflict));
    setSlotSources({
      id: normalized.slotMeta.id.sourceLabel,
      od: normalized.slotMeta.od.sourceLabel,
      width: normalized.slotMeta.width.sourceLabel,
    });
    setExtras(normalized.extras);
    setDetected(language);
    setDetectionMixed(mixed || normalized.mixedWording);
    const ui = uiLangFromDetected(language);
    setDisplayLang(ui);
    displayLangRef.current = ui;
    setReadyToConfirm(true);
    setResponse(null);
    const incomplete =
      !hasThreeValidSlots(slots) ||
      Boolean(opts?.conflict) ||
      normalized.unknowns.length > 0 ||
      normalized.unclear.length > 0;
    setShowSpeakAgain(incomplete);
    if (incomplete) focusFirstEmpty(id, od, width);
    if (hasThreeValidSlots(slots) && !opts?.conflict) {
      const toRemember =
        language === "en" || language === "hi" || language === "mr"
          ? language
          : fromVoiceLang;
      if (toRemember) rememberInputLang(toRemember);
    }
  }

  async function applyParse(raw: string, forced?: DetectedLanguage, fromVoiceLang?: Lang) {
    const detection = detectLanguage(raw, {
      lastDeviceLanguage: lastInputLangRef.current,
    });
    const language = forced && forced !== "unknown" ? forced : detection.language;
    const local = normalizeSpokenSizes(raw);
    // Fast local paint — language detection never changes size parsing.
    applyLocalParse(raw, local, language, detection.mixed, fromVoiceLang);

    // Server rules + optional AI fallback (no-op when kill switch / key missing)
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: raw }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        aiAssisted?: boolean;
        conflict?: boolean;
        result?: ReturnType<typeof normalizeSpokenSizes>;
        ruleSlots?: { id_mm: number | null; od_mm: number | null; width_mm: number | null };
        aiSlots?: { id_mm: number | null; od_mm: number | null; width_mm: number | null } | null;
      };
      if (!data.result) return;
      if (data.conflict && data.ruleSlots && data.aiSlots) {
        // Clear slots; ask buyer to type; show both readings
        applyLocalParse(
          raw,
          {
            ...data.result,
            slots: { id_mm: null, od_mm: null, width_mm: null },
            slotMeta: {
              id: { value: null, source: "none", sourceLabel: "not given" },
              od: { value: null, source: "none", sourceLabel: "not given" },
              width: { value: null, source: "none", sourceLabel: "not given" },
            },
          },
          language,
          detection.mixed,
          fromVoiceLang,
          { aiAssisted: true, conflict: true },
        );
        return;
      }
      if (data.aiAssisted || data.result !== local) {
        applyLocalParse(raw, data.result, language, detection.mixed, fromVoiceLang, {
          aiAssisted: Boolean(data.aiAssisted),
          conflict: false,
        });
      }
    } catch {
      // Keep local rules result; no provider names in UI
    }
  }

  function assignUnassigned(value: number, slot: SlotKey) {
    const field = String(value);
    if (slot === "id") setIdField(field);
    if (slot === "od") setOdField(field);
    if (slot === "width") setWidthField(field);
    setUnassigned((prev) => prev.filter((u) => u.value !== value));
    setSlotSources((prev) => ({ ...prev, [slot]: "from buyer choice" }));
    focusFirstEmpty(
      slot === "id" ? field : idField,
      slot === "od" ? field : odField,
      slot === "width" ? field : widthField,
    );
  }

  function pickSizeRun(run: SizeRun) {
    const id = toField(run.slots.id_mm);
    const od = toField(run.slots.od_mm);
    const width = toField(run.slots.width_mm);
    setIdField(id);
    setOdField(od);
    setWidthField(width);
    setSizeRuns([]);
    setUnassigned([]);
    setNeedsConfirm(true);
    setSlotSources({
      id: id ? "from order, please confirm" : "not given",
      od: od ? "from order, please confirm" : "not given",
      width: width ? "from order, please confirm" : "not given",
    });
    focusFirstEmpty(id, od, width);
  }

  function onPrepare(e?: FormEvent) {
    e?.preventDefault();
    void applyParse(draft);
  }

  async function onSearchConfirmed(e?: FormEvent) {
    e?.preventDefault();
    if (!sizesReady) return;
    const text = `ID ${idField} OD ${odField} width ${widthField}`;
    setLoading(true);
    setResponse(null);
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as MatchResponse;
      setResponse(data);
      if (data.detected_language) setDetected(data.detected_language);
    } finally {
      setLoading(false);
    }
  }

  function mapMicError(code: string) {
    if (code === "unsupported") return t(displayLangRef.current, "mic_unsupported");
    if (code === "permission_denied") {
      setShowPermissionHelp(true);
      return t(displayLangRef.current, "mic_permission");
    }
    if (code === "network") return t(displayLangRef.current, "mic_network");
    if (code === "no_speech") return t(displayLangRef.current, "mic_no_speech");
    if (code === "audio_capture") return t(displayLangRef.current, "mic_audio_capture");
    if (code === "language_not_supported") {
      return t(displayLangRef.current, "mic_language_not_supported");
    }
    if (code === "aborted") return null;
    return t(displayLangRef.current, "mic_error");
  }

  function formatMissing(fields: MissingField[]): string {
    return fields
      .map((f) =>
        labelForMissingField(f, {
          id: t(displayLang, "label_id"),
          od: t(displayLang, "label_od"),
          width: t(displayLang, "label_width"),
        }),
      )
      .join(", ");
  }

  function resolveVoicePath(): VoicePath {
    if (audioVoiceAvailable && audioConsent === true && audioRecordOk) {
      return "audio";
    }
    if (browserSpeechOk) return "browser";
    return "none";
  }

  function storeAudioConsent(yes: boolean) {
    setAudioConsent(yes);
    try {
      localStorage.setItem(VOICE_AUDIO_CONSENT_KEY, yes ? "yes" : "no");
    } catch {
      // ignore
    }
  }

  function startBrowserMic(lang: Lang) {
    setMicMessage(null);
    setShowPermissionHelp(false);
    setUsingAudioPath(false);
    void (async () => {
      const engine = await ensureBrowserEngine();
      if (!engine?.isSupported()) {
        // Common on iPhone Safari — no error spam; typing or audio path instead.
        if (audioVoiceAvailable && audioRecordOk) {
          setShowAudioConsent(audioConsent === null);
          if (audioConsent === true) startAudioMic();
          else if (audioConsent === false) {
            setMicMessage(t(displayLangRef.current, "mic_no_speech_engine"));
          }
        } else {
          setMicMessage(t(displayLangRef.current, "mic_no_speech_engine"));
        }
        return;
      }
      if (micStateRef.current === "listening" || engine.isListening()) {
        engine.stop();
        return;
      }
      setVoiceLang(lang);
      voiceLangRef.current = lang;
      setReadyToConfirm(true);
      setTranscript("");
      setDraft("");
      liveTranscriptRef.current = "";
      setUnclear([]);
      setConversions([]);
      setShowSpeakAgain(false);
      setMicState("listening");
      engine.start(speechLangForUi(lang), {
        onInterim: (text) => {
          liveTranscriptRef.current = text;
          setDraft(text);
          setTranscript(text);
          setMicState("listening");
        },
        onFinal: (text) => {
          liveTranscriptRef.current = text;
          setDraft(text);
          setTranscript(text);
        },
        onError: (code) => {
          const msg = mapMicError(code);
          if (code === "aborted" || code === "no_speech") {
            if (code === "aborted") setMicState("idle");
            return;
          }
          setMicState("error");
          if (msg) setMicMessage(msg);
        },
        onEnd: (hadText) => {
          setMicState("processing");
          const text = liveTranscriptRef.current.trim();
          if (text) {
            void applyParse(text, undefined, voiceLangRef.current);
          } else if (!hadText) {
            setMicMessage(t(displayLangRef.current, "mic_missed_hint"));
            setShowSpeakAgain(true);
          }
          setMicState("idle");
        },
      });
    })();
  }

  async function uploadAudioClip(blob: Blob, mimeType: string) {
    setMicState("processing");
    setMicMessage(t(displayLangRef.current, "voice_audio_reading"));
    try {
      const form = new FormData();
      form.append("audio", blob, mimeType.includes("mp4") ? "clip.mp4" : "clip.webm");
      form.append("mimeType", mimeType);
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as {
        transcript?: string;
        detectedLanguage?: DetectedLanguage;
        status?: string;
        message?: string;
      };
      if (res.ok && typeof data.transcript === "string" && data.transcript.trim()) {
        const text = data.transcript.trim();
        liveTranscriptRef.current = text;
        setDraft(text);
        setTranscript(text);
        if (data.detectedLanguage && data.detectedLanguage !== "unknown") {
          setDetected(data.detectedLanguage);
        }
        setMicMessage(null);
        setMicState("idle");
        void applyParse(
          text,
          data.detectedLanguage && data.detectedLanguage !== "unknown"
            ? data.detectedLanguage
            : undefined,
        );
        return;
      }
      // Busy / disabled / rejected → browser speech fallback, no provider names
      setMicMessage(t(displayLangRef.current, "voice_audio_busy_fallback"));
      setMicState("idle");
      setUsingAudioPath(false);
      if (browserSpeechOk) startBrowserMic(defaultBrowserMicLang());
    } catch {
      setMicMessage(t(displayLangRef.current, "voice_audio_busy_fallback"));
      setMicState("idle");
      setUsingAudioPath(false);
      if (browserSpeechOk) startBrowserMic(defaultBrowserMicLang());
    }
  }

  function startAudioMic() {
    setMicMessage(null);
    setShowPermissionHelp(false);
    setUsingAudioPath(true);
    setShowAudioConsent(false);
    setReadyToConfirm(true);
    setTranscript("");
    setDraft("");
    liveTranscriptRef.current = "";
    setUnclear([]);
    setConversions([]);
    setShowSpeakAgain(false);
    setAudioLevel(0);

    void (async () => {
      const recorder = await ensureAudioRecorder();
      if (recorder.isListening()) {
        recorder.stop();
        return;
      }
      setMicState("listening");
      await recorder.start({
        onLevel: (level) => setAudioLevel(level),
        onError: (code) => {
          setUsingAudioPath(false);
          setMicState("error");
          const msg = mapMicError(code);
          if (msg) setMicMessage(msg);
          if (browserSpeechOk) {
            setMicMessage(t(displayLangRef.current, "voice_audio_busy_fallback"));
            setMicState("idle");
            startBrowserMic(defaultBrowserMicLang());
          }
        },
        onStop: (blob, mimeType) => {
          setAudioLevel(0);
          if (!blob.size) {
            setMicMessage(t(displayLangRef.current, "mic_missed_hint"));
            setShowSpeakAgain(true);
            setMicState("idle");
            setUsingAudioPath(false);
            return;
          }
          void uploadAudioClip(blob, mimeType);
        },
      });
    })();
  }

  /** "Try again in" — only after a failed read; restarts browser mic in that language. */
  function startMic(lang: Lang) {
    startBrowserMic(lang);
  }

  function defaultBrowserMicLang(): Lang {
    const last = lastInputLangRef.current;
    return last === "en" || last === "mr" || last === "hi" ? last : "hi";
  }

  function onMic() {
    const engine = engineRef.current;
    const recorder = audioRecorderRef.current;
    if (micStateRef.current === "listening") {
      if (recorder?.isListening()) recorder.stop();
      else if (engine?.isListening()) engine.stop();
      return;
    }

    const path = resolveVoicePath();
    if (path === "audio") {
      startAudioMic();
      return;
    }
    if (path === "browser") {
      startBrowserMic(defaultBrowserMicLang());
      return;
    }

    // Flag on + recording supported, but consent not yet decided
    if (audioVoiceAvailable && audioRecordOk && audioConsent === null) {
      setShowAudioConsent(true);
      return;
    }
    if (audioVoiceAvailable && audioRecordOk && audioConsent === false) {
      if (browserSpeechOk) startBrowserMic(defaultBrowserMicLang());
      else setMicMessage(t(displayLangRef.current, "mic_no_speech_engine"));
      return;
    }
    // No speech recognition and no audio path — typing hint, not an error code.
    setMicMessage(t(displayLangRef.current, "mic_no_speech_engine"));
  }

  function onAcceptAudioConsent() {
    storeAudioConsent(true);
    setShowAudioConsent(false);
    startAudioMic();
  }

  function onDeclineAudioConsent() {
    storeAudioConsent(false);
    setShowAudioConsent(false);
    if (browserSpeechOk) startBrowserMic(defaultBrowserMicLang());
    else setMicMessage(t(displayLangRef.current, "mic_no_speech_engine"));
  }

  const micLabel =
    micState === "listening"
      ? t(displayLang, "mic_stop")
      : micState === "processing"
        ? t(displayLang, "mic_processing")
        : micState === "error"
          ? t(displayLang, "mic_error")
          : t(displayLang, "mic_idle");

  const micClass =
    micState === "listening"
      ? styles.micListening
      : micState === "processing"
        ? styles.micReading
        : micState === "error"
          ? styles.micError
          : styles.micEnabled;

  const understoodEmpty = !idField && !odField && !widthField;
  const missingSlotLabels = [
    !idField ? t(displayLang, "label_id") : null,
    !odField ? t(displayLang, "label_od") : null,
    !widthField ? t(displayLang, "label_width") : null,
  ].filter(Boolean) as string[];

  const audioPathActive =
    usingAudioPath || (audioVoiceAvailable && audioConsent === true && audioRecordOk);

  async function onSeedCatalogue() {
    if (seedBusy || seedDone) return;
    setSeedBusy(true);
    setSeedNote(t(displayLang, "seed_catalogue_loading"));
    try {
      const res = await fetch("/api/seed-catalogue", {
        method: "POST",
        headers: { "x-seed-catalogue": "once" },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        already_seeded?: boolean;
        products_total?: number | null;
        demo_synthetic?: number | null;
        with_image_id?: number | null;
        error?: string;
      };
      if (!res.ok || data.error) {
        setSeedNote(t(displayLang, "seed_catalogue_error"));
        return;
      }
      const total = data.products_total ?? 0;
      const synth = data.demo_synthetic ?? 0;
      const images = data.with_image_id ?? 0;
      setSeedDone(true);
      setSeedNote(
        t(
          displayLang,
          data.already_seeded ? "seed_catalogue_already" : "seed_catalogue_done",
          { total, synth, images },
        ),
      );
    } catch {
      setSeedNote(t(displayLang, "seed_catalogue_error"));
    } finally {
      setSeedBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      {SAMPLE_BANNER_ACTIVE ? (
        <div className={styles.banner}>
          <span>{t(displayLang, "sample_banner")}</span>
          {!seedDone ? (
            <button
              type="button"
              className={styles.seedButton}
              onClick={onSeedCatalogue}
              disabled={seedBusy}
            >
              {seedBusy
                ? t(displayLang, "seed_catalogue_loading")
                : t(displayLang, "seed_catalogue_button")}
            </button>
          ) : null}
          {seedNote ? <span className={styles.seedStatus}>{seedNote}</span> : null}
        </div>
      ) : null}
      {audioPathActive && (
        <div className={styles.testBanner} role="status">
          {t(displayLang, "voice_audio_test_banner")}
        </div>
      )}

      <div className={styles.shell}>
      <header className={styles.header}>
        <p className={styles.brand}>{t(displayLang, "brand")}</p>
      </header>

      <form className={styles.finder} onSubmit={onPrepare}>
        <div className={styles.finderRow}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t(displayLang, "finder_placeholder")}
            aria-label={t(displayLang, "finder_placeholder")}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
          />
          {micSupported ? (
            <button
              type="button"
              className={micClass}
              onClick={onMic}
              aria-pressed={micState === "listening"}
              aria-label={micLabel}
            >
              {micLabel}
            </button>
          ) : null}
        </div>
        <div className={styles.actions}>
          <button type="submit" className={styles.searchBtn}>
            {t(displayLang, "search")}
          </button>
        </div>
        {micState !== "idle" && (
          <p className={styles.micStateLabel} role="status">
            {micState === "listening" && !usingAudioPath &&
              `${t(displayLang, "mic_listening_in", { lang: languageNameOwnScript(voiceLang) })} · ${t(displayLang, "mic_silence_hint")}`}
            {micState === "listening" && usingAudioPath && t(displayLang, "voice_audio_listening_hint")}
            {micState === "processing" && t(displayLang, "voice_audio_reading")}
            {micState === "error" && t(displayLang, "mic_error")}
          </p>
        )}
        {micState === "listening" && usingAudioPath && (
          <div className={styles.levelMeter} aria-hidden="true">
            <div className={styles.levelFill} style={{ width: `${Math.round(audioLevel * 100)}%` }} />
          </div>
        )}
        {showAudioConsent && (
          <div className={styles.consentBox} role="dialog" aria-label={t(displayLang, "voice_consent_notice")}>
            <p>{t(displayLang, "voice_consent_notice")}</p>
            <div className={styles.langs}>
              <button type="button" className={styles.langActive} onClick={onAcceptAudioConsent}>
                {t(displayLang, "voice_consent_accept")}
              </button>
              <button type="button" className={styles.lang} onClick={onDeclineAudioConsent}>
                {t(displayLang, "voice_consent_decline")}
              </button>
            </div>
          </div>
        )}
        {micSupported && <p className={styles.privacy}>{t(displayLang, "mic_size_tip")}</p>}
        {!micSupported && <p className={styles.privacy}>{t(displayLang, "mic_type_hint")}</p>}
        <p className={styles.privacy}>{t(displayLang, "privacy_notice")}</p>
        {micMessage && <p className={styles.micMsg}>{micMessage}</p>}
        {showPermissionHelp && (
          <p className={styles.permissionHelp}>{t(displayLang, "mic_permission_help")}</p>
        )}
      </form>

      <section className={styles.examples}>
        <h2>{t(displayLang, "examples_heading")}</h2>
        <ul>
          {examples.map((ex) => (
            <li key={ex.label}>
              <button
                type="button"
                onClick={() => {
                  setDraft(ex.value);
                  void applyParse(ex.value);
                }}
              >
                {ex.label}: {ex.value}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {readyToConfirm && (
        <section className={styles.confirm}>
          <label className={styles.block}>
            {t(displayLang, "transcript_label")}
            <textarea
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                void applyParse(e.target.value);
              }}
              rows={3}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </label>

          <div className={styles.detectedLang}>
            <p>
              {t(displayLang, "understood_sentence_as", {
                lang: languageNameOwnScript(detected),
              })}
            </p>
            {detectionMixed && detected !== "unknown" && (
              <p className={styles.muted}>{t(displayLang, "mixed_language_note")}</p>
            )}
          </div>

          {(unknowns.length > 0 || unclear.length > 0) && (
            <p className={styles.micMsg}>
              {t(displayLang, "not_understood", {
                words: [...new Set([...unknowns, ...unclear])].join(", "),
              })}{" "}
              {t(displayLang, "unclear_please_type", {
                words: [...new Set([...unknowns, ...unclear])].join(", "),
              })}
            </p>
          )}
          {ignored.length > 0 && (
            <p className={styles.ignoredLine}>
              {t(displayLang, "ignored_words", { words: ignored.join(", ") })}
            </p>
          )}
          {sizeRuns.length > 1 && (
            <div className={styles.askWhich}>
              <p>{t(displayLang, "multiple_runs_ask")}</p>
              <div className={styles.langs} role="group">
                {sizeRuns.map((run) => (
                  <button
                    key={run.text}
                    type="button"
                    className={styles.lang}
                    onClick={() => pickSizeRun(run)}
                  >
                    {t(displayLang, "multiple_runs_pick", { sizes: run.text })}
                  </button>
                ))}
              </div>
            </div>
          )}
          {showSpeakAgain && micSupported && !audioPathActive && browserSpeechOk && (
            <div className={styles.detectedLang}>
              <p>
                {t(displayLang, "speak_again_in")}{" "}
                <button type="button" className={styles.textLink} onClick={() => startMic("mr")}>
                  मराठी
                </button>
                {" · "}
                <button type="button" className={styles.textLink} onClick={() => startMic("en")}>
                  English
                </button>
              </p>
            </div>
          )}

          {unassigned.map((u) => (
            <div key={`${u.raw}-${u.value}`} className={styles.askWhich}>
              <p>{t(displayLang, "which_dimension", { value: String(u.value) })}</p>
              <div className={styles.langs} role="group">
                {([
                  ["id", t(displayLang, "label_id")],
                  ["od", t(displayLang, "label_od")],
                  ["width", t(displayLang, "label_width")],
                ] as Array<[SlotKey, string]>).map(([slot, label]) => (
                  <button
                    key={slot}
                    type="button"
                    className={styles.lang}
                    onClick={() => assignUnassigned(u.value, slot)}
                  >
                    {t(displayLang, "which_dimension_assign", { slot: label })}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className={styles.sizesCard}>
            <h2>{t(displayLang, "sizes_card_heading")}</h2>
            {aiAssisted && !aiConflict && (
              <p className={styles.aiNote}>{t(displayLang, "ai_assisted_note")}</p>
            )}
            {aiConflict && (
              <p className={styles.micMsg}>{t(displayLang, "ai_conflict_note")}</p>
            )}
            <div className={styles.dimFields}>
              <label>
                {t(displayLang, "field_id")}
                <span className={styles.slotSource}>{slotSources.id}</span>
                <input
                  ref={idInputRef}
                  value={idField}
                  onChange={(e) => setIdField(e.target.value)}
                  inputMode="decimal"
                />
              </label>
              <label>
                {t(displayLang, "field_od")}
                <span className={styles.slotSource}>{slotSources.od}</span>
                <input
                  ref={odInputRef}
                  value={odField}
                  onChange={(e) => setOdField(e.target.value)}
                  inputMode="decimal"
                />
              </label>
              <label>
                {t(displayLang, "field_width")}
                <span className={styles.slotSource}>{slotSources.width}</span>
                <input
                  ref={widthInputRef}
                  value={widthField}
                  onChange={(e) => setWidthField(e.target.value)}
                  inputMode="decimal"
                />
              </label>
            </div>
          </div>

          {understoodEmpty ? (
            <p>{t(displayLang, aiAssisted || aiConflict ? "could_not_read_fallback" : "could_not_read_sizes")}</p>
          ) : (
            <p>
              {t(displayLang, "understood_prefix")} {t(displayLang, "label_id")} {idField || "—"},{" "}
              {t(displayLang, "label_od")} {odField || "—"}, {t(displayLang, "label_width")}{" "}
              {widthField || "—"} mm.{" "}
              {idField && odField && !widthField ? t(displayLang, "please_give_width") : null}{" "}
              {missingSlotLabels.length > 0 && !(idField && odField && !widthField)
                ? t(displayLang, "missing_slot_note", { slots: missingSlotLabels.join(", ") })
                : null}{" "}
              {needsConfirm ? t(displayLang, "please_confirm_note") : null}{" "}
              {t(displayLang, "understood_suffix")}
            </p>
          )}
          {extras.material.length > 0 && (
            <p className={styles.muted}>
              {t(displayLang, "extras_material", { value: extras.material.join(", ") })}
            </p>
          )}
          {extras.profile.length > 0 && (
            <p className={styles.muted}>
              {t(displayLang, "extras_profile", { value: extras.profile.join(", ") })}
            </p>
          )}
          {conversions.length > 0 && (
            <div>
              <strong>{t(displayLang, "conversion_heading")}</strong>
              <ul>
                {conversions.map((c) => (
                  <li key={c.note}>{c.note}</li>
                ))}
              </ul>
            </div>
          )}
          <div className={styles.stickySearch}>
            <button
              type="button"
              className={styles.searchBtn}
              onClick={onSearchConfirmed}
              disabled={!sizesReady}
            >
              {t(displayLang, "search_sizes")}
            </button>
          </div>
        </section>
      )}

      {loading && <p className={styles.status}>{t(displayLang, "searching")}</p>}

      {response?.type === "ask" && (
        <section className={styles.ask}>
          <h2>{t(displayLang, "ask_heading")}</h2>
          <p>
            {t(displayLang, "missing_prefix")}: {formatMissing(response.missing_fields)}
          </p>
          {response.messages.map((m) => (
            <p key={m.key}>{translateMessage(displayLang, m)}</p>
          ))}
        </section>
      )}

      {response?.type === "results" && (
        <section className={styles.results}>
          <p className={styles.stateLabel}>
            {response.state === "exact_dimensional_match" && t(displayLang, "state_exact")}
            {response.state === "verified_alternative" && t(displayLang, "state_verified")}
            {response.state === "candidate_for_review" && t(displayLang, "state_candidate")}
            {response.state === "no_confirmed_match" && t(displayLang, "state_none")}
          </p>
          {response.messages.map((m) => (
            <p key={m.key}>{translateMessage(displayLang, m)}</p>
          ))}

          {response.state === "no_confirmed_match" && (
            <div className={`${styles.card} ${styles.none}`}>
              <p className={styles.stateLabel}>{t(displayLang, "state_none")}</p>
              <ul className={styles.actionsList}>
                <li>{t(displayLang, "action_request_quote")}</li>
                <li>{t(displayLang, "action_sourcing_request")}</li>
                <li>{t(displayLang, "action_callback")}</li>
              </ul>
            </div>
          )}

          {response.results.map((item) => (
            <article
              key={item.product_id}
              className={`${styles.card} ${
                response.state === "candidate_for_review" ? styles.candidate : ""
              } ${response.state === "exact_dimensional_match" ? styles.exact : ""} ${
                response.state === "verified_alternative" ? styles.verified : ""
              }`}
            >
              {response.state === "candidate_for_review" || item.label_key === "result.not_confirmed_fit" ? (
                <p className={styles.danger}>{t(displayLang, "not_confirmed_fit")}</p>
              ) : (
                <p className={styles.stateLabel}>
                  {response.state === "exact_dimensional_match" && t(displayLang, "state_exact")}
                  {response.state === "verified_alternative" && t(displayLang, "state_verified")}
                </p>
              )}
              <h3>{item.title}</h3>
              <p className={styles.dims}>
                {t(displayLang, "label_id")} {dim(item.id_mm, t(displayLang, "not_specified"))} ·{" "}
                {t(displayLang, "label_od")} {dim(item.od_mm, t(displayLang, "not_specified"))} ·{" "}
                {t(displayLang, "label_width")} {dim(item.width_mm, t(displayLang, "not_specified"))}
              </p>
              {item.differences.length > 0 && (
                <div>
                  <strong>{t(displayLang, "differences")}</strong>
                  <ul>
                    {item.differences.map((d) => (
                      <li key={d.field}>
                        {labelForMissingField(d.field, {
                          id: t(displayLang, "label_id"),
                          od: t(displayLang, "label_od"),
                          width: t(displayLang, "label_width"),
                        })}{" "}
                        {d.product_mm} mm vs your {d.query_mm} mm
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p>
                <strong>{t(displayLang, "evidence")}:</strong> {item.evidence.source_document}
                {item.evidence.cross_reference_id
                  ? ` · ${item.evidence.cross_reference_id}`
                  : ""}
                {item.evidence.datasheet_id ? ` · ${item.evidence.datasheet_id}` : ""}
              </p>
              {item.image_label ? (
                <p className={styles.muted}>{item.image_label}</p>
              ) : null}
              {item.data_origin === "DEMO_SYNTHETIC" ? (
                <p className={styles.muted}>DEMO_SYNTHETIC</p>
              ) : null}
              {item.missing_fields.length > 0 && (
                <p>
                  {item.missing_fields
                    .map((f) => `${f}: ${t(displayLang, "not_specified")}`)
                    .join(" · ")}
                </p>
              )}
              {response.state === "exact_dimensional_match" && (
                <div className={styles.checklist}>
                  <strong>{t(displayLang, "checklist_heading")}</strong>
                  <ul>
                    {item.verification_checklist.map((key) => (
                      <li key={key}>{t(displayLang, key as keyof typeof import("@/i18n/en").en)}</li>
                    ))}
                  </ul>
                </div>
              )}
              <ul className={styles.actionsList}>
                {item.allowed_actions.map((a) => (
                  <li key={a}>
                    {a === "technical_review" && t(displayLang, "action_technical_review")}
                    {a === "request_quote" && t(displayLang, "action_request_quote")}
                    {a === "sourcing_request" && t(displayLang, "action_sourcing_request")}
                    {a === "callback" && t(displayLang, "action_callback")}
                    {a === "verify_checklist" && t(displayLang, "action_verify_checklist")}
                  </li>
                ))}
              </ul>
              {response.state === "candidate_for_review" && (
                <p className={styles.muted}>No add-to-cart on candidates.</p>
              )}
            </article>
          ))}
        </section>
      )}
      </div>
    </div>
  );
}
