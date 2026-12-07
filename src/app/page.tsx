"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { MatchResponse, MissingField } from "@/contracts/result";
import { type Lang, t, translateMessage } from "@/i18n";
import {
  type DetectedLanguage,
  detectLanguage,
} from "@/lib/detectLanguage";
import { hasThreeValidSlots, normalizeSpokenSizes } from "@/lib/normalize";
import { labelForMissingField } from "@/lib/parseQuery";
import { BrowserSpeechEngine, speechLangForUi } from "@/lib/voice/engine";
import styles from "./page.module.css";

const VOICE_LANG_KEY = "gasket-voice-lang";

type MicState = "idle" | "listening" | "processing" | "error";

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

function languageLabel(displayLang: Lang, code: DetectedLanguage): string {
  if (code === "hi") return t(displayLang, "lang_hi");
  if (code === "mr") return t(displayLang, "lang_mr");
  if (code === "en") return t(displayLang, "lang_en");
  return t(displayLang, "lang_unknown");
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
  const [detected, setDetected] = useState<DetectedLanguage>("unknown");
  const [detectionMixed, setDetectionMixed] = useState(false);
  const [askLanguage, setAskLanguage] = useState(false);
  const [readyToConfirm, setReadyToConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<MatchResponse | null>(null);
  const [micState, setMicState] = useState<MicState>("idle");
  const [micMessage, setMicMessage] = useState<string | null>(null);
  const [micSupported, setMicSupported] = useState(true);
  const [voiceLang, setVoiceLang] = useState<Lang>("en");
  const [showSpeakAgain, setShowSpeakAgain] = useState(false);
  const engineRef = useRef<BrowserSpeechEngine | null>(null);
  const micStateRef = useRef<MicState>("idle");
  const displayLangRef = useRef<Lang>(displayLang);
  const voiceLangRef = useRef<Lang>("en");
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
    const engine = new BrowserSpeechEngine();
    engineRef.current = engine;
    setMicSupported(engine.isSupported());
    try {
      const saved = localStorage.getItem(VOICE_LANG_KEY) as Lang | null;
      if (saved === "en" || saved === "hi" || saved === "mr") {
        setVoiceLang(saved);
        voiceLangRef.current = saved;
      }
    } catch {
      // ignore
    }
    return () => engine.abort();
  }, []);

  const examples = useMemo(
    () => [
      { label: "EN", value: t(displayLang, "example_en") },
      { label: "HI", value: t(displayLang, "example_hi") },
      { label: "MR", value: t(displayLang, "example_mr") },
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

  function rememberVoiceLang(lang: Lang) {
    setVoiceLang(lang);
    voiceLangRef.current = lang;
    try {
      localStorage.setItem(VOICE_LANG_KEY, lang);
    } catch {
      // ignore
    }
  }

  function applyParse(raw: string, forced?: DetectedLanguage, fromVoiceLang?: Lang) {
    const detection = detectLanguage(raw);
    const language = forced && forced !== "unknown" ? forced : detection.language;
    const normalized = normalizeSpokenSizes(raw);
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
    setDetected(language);
    setDetectionMixed(detection.mixed);
    setAskLanguage(language === "unknown");
    setReadyToConfirm(true);
    setResponse(null);
    const incomplete = !hasThreeValidSlots(slots);
    setShowSpeakAgain(incomplete);
    if (incomplete) focusFirstEmpty(id, od, width);
    if (fromVoiceLang && hasThreeValidSlots(slots)) {
      rememberVoiceLang(fromVoiceLang);
    }
  }

  function onPrepare(e?: FormEvent) {
    e?.preventDefault();
    applyParse(draft);
  }

  function onChangeDetected(next: DetectedLanguage) {
    if (next === "unknown") return;
    applyParse(transcript || draft, next);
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
        body: JSON.stringify({ text: transcript || text }),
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
    if (code === "permission_denied") return t(displayLangRef.current, "mic_permission");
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

  function startMic(lang: Lang) {
    const engine = engineRef.current;
    setMicMessage(null);
    if (!engine?.isSupported()) {
      setMicSupported(false);
      return;
    }
    if (micStateRef.current === "listening" || engine.isListening()) {
      engine.stop();
      return;
    }
    rememberVoiceLang(lang);
    setReadyToConfirm(true);
    setTranscript("");
    setDraft("");
    liveTranscriptRef.current = "";
    setUnclear([]);
    setConversions([]);
    setAskLanguage(false);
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
          applyParse(text, undefined, voiceLangRef.current);
        } else if (!hadText) {
          setMicMessage(t(displayLangRef.current, "mic_missed_hint"));
          setShowSpeakAgain(true);
        }
        setMicState("idle");
      },
    });
  }

  function onMic() {
    startMic(voiceLangRef.current);
  }

  const micLabel =
    micState === "listening"
      ? t(displayLang, "mic_stop")
      : micState === "processing"
        ? t(displayLang, "mic_processing")
        : micState === "error"
          ? t(displayLang, "mic_error")
          : t(displayLang, "mic_idle");

  const understoodEmpty = !idField && !odField && !widthField;
  const missingSlotLabels = [
    !idField ? t(displayLang, "label_id") : null,
    !odField ? t(displayLang, "label_od") : null,
    !widthField ? t(displayLang, "label_width") : null,
  ].filter(Boolean) as string[];

  return (
    <div className={styles.page}>
      <div className={styles.banner}>{t(displayLang, "sample_banner")}</div>

      <header className={styles.header}>
        <p className={styles.brand}>{t(displayLang, "brand")}</p>
        <p className={styles.displayHint}>{t(displayLang, "display_lang_hint")}</p>
        <div className={styles.langs} role="group" aria-label={t(displayLang, "display_lang_hint")}>
          {(["en", "hi", "mr"] as Lang[]).map((code) => (
            <button
              key={code}
              type="button"
              className={displayLang === code ? styles.langActive : styles.lang}
              onClick={() => setDisplayLang(code)}
            >
              {t(displayLang, code === "en" ? "lang_en" : code === "hi" ? "lang_hi" : "lang_mr")}
            </button>
          ))}
        </div>
      </header>

      <form className={styles.finder} onSubmit={onPrepare}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t(displayLang, "finder_placeholder")}
          aria-label={t(displayLang, "finder_placeholder")}
        />
        <div className={styles.actions}>
          <button type="submit" className={styles.searchBtn}>
            {t(displayLang, "search")}
          </button>
          {micSupported ? (
            <button
              type="button"
              className={styles.micEnabled}
              onClick={onMic}
              aria-pressed={micState === "listening"}
            >
              {micLabel}
            </button>
          ) : null}
          {micState === "listening" && (
            <span className={styles.listeningLang}>
              {t(displayLang, "mic_listening_in", {
                lang: languageLabel(displayLang, voiceLang),
              })}
              {" · "}
              {t(displayLang, "mic_silence_hint")}
            </span>
          )}
        </div>
        {micSupported && <p className={styles.privacy}>{t(displayLang, "mic_size_tip")}</p>}
        {!micSupported && <p className={styles.privacy}>{t(displayLang, "mic_type_hint")}</p>}
        <p className={styles.privacy}>{t(displayLang, "privacy_notice")}</p>
        {micMessage && <p className={styles.micMsg}>{micMessage}</p>}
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
                  applyParse(ex.value);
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
                applyParse(e.target.value);
              }}
              rows={3}
            />
          </label>

          <div className={styles.detectedLang}>
            <p>
              {t(displayLang, "understood_sentence_as", {
                lang: languageLabel(displayLang, detected),
              })}
            </p>
            {detectionMixed && detected !== "unknown" && (
              <p className={styles.muted}>{t(displayLang, "mixed_language_note")}</p>
            )}
            {askLanguage && <p>{t(displayLang, "ask_input_language")}</p>}
            <div className={styles.langs} role="group" aria-label="Detected language">
              {(["en", "hi", "mr"] as DetectedLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={detected === code ? styles.langActive : styles.lang}
                  onClick={() => onChangeDetected(code)}
                >
                  {languageLabel(displayLang, code)}
                </button>
              ))}
            </div>
          </div>

          {unclear.length > 0 && (
            <p className={styles.micMsg}>
              {t(displayLang, "unclear_please_type", { words: unclear.join(", ") })}
            </p>
          )}
          {showSpeakAgain && micSupported && (
            <div className={styles.detectedLang}>
              <p>{t(displayLang, "speak_again_in")}</p>
              <div className={styles.langs} role="group" aria-label={t(displayLang, "speak_again_in")}>
                {(["en", "hi", "mr"] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    className={voiceLang === code ? styles.langActive : styles.lang}
                    onClick={() => startMic(code)}
                  >
                    {languageLabel(displayLang, code)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className={styles.dimFields}>
            <label>
              {t(displayLang, "field_id")}
              <input
                ref={idInputRef}
                value={idField}
                onChange={(e) => setIdField(e.target.value)}
                inputMode="decimal"
              />
            </label>
            <label>
              {t(displayLang, "field_od")}
              <input
                ref={odInputRef}
                value={odField}
                onChange={(e) => setOdField(e.target.value)}
                inputMode="decimal"
              />
            </label>
            <label>
              {t(displayLang, "field_width")}
              <input
                ref={widthInputRef}
                value={widthField}
                onChange={(e) => setWidthField(e.target.value)}
                inputMode="decimal"
              />
            </label>
          </div>
          {understoodEmpty ? (
            <p>{t(displayLang, "could_not_read_sizes")}</p>
          ) : (
            <p>
              {t(displayLang, "understood_prefix")} {t(displayLang, "label_id")} {idField || "—"},{" "}
              {t(displayLang, "label_od")} {odField || "—"}, {t(displayLang, "label_width")}{" "}
              {widthField || "—"} mm.{" "}
              {missingSlotLabels.length > 0
                ? t(displayLang, "missing_slot_note", { slots: missingSlotLabels.join(", ") })
                : null}{" "}
              {t(displayLang, "understood_suffix")}
            </p>
          )}
          {unclear.map((token) => (
            <p key={token}>{t(displayLang, "unclear_ignored", { token })}</p>
          ))}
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
          <button
            type="button"
            className={styles.searchBtn}
            onClick={onSearchConfirmed}
            disabled={!sizesReady}
          >
            {t(displayLang, "search_sizes")}
          </button>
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
          <h2>
            {response.state === "exact_dimensional_match" && t(displayLang, "state_exact")}
            {response.state === "verified_alternative" && t(displayLang, "state_verified")}
            {response.state === "candidate_for_review" && t(displayLang, "state_candidate")}
            {response.state === "no_confirmed_match" && t(displayLang, "state_none")}
          </h2>
          {response.messages.map((m) => (
            <p key={m.key}>{translateMessage(displayLang, m)}</p>
          ))}

          {response.state === "no_confirmed_match" && (
            <div className={`${styles.card} ${styles.none}`}>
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
              {item.label_key === "result.not_confirmed_fit" && (
                <p className={styles.danger}>{t(displayLang, "not_confirmed_fit")}</p>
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
  );
}
