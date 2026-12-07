"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { MatchResponse, MissingField } from "@/contracts/result";
import { type Lang, t, translateMessage } from "@/i18n";
import { looksNonEnglishSpeech, normalizeSpokenSizes } from "@/lib/normalize";
import { labelForMissingField, parseQuery } from "@/lib/parseQuery";
import { BrowserSpeechEngine, speechLangForUi } from "@/lib/voice/engine";
import styles from "./page.module.css";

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

export default function Home() {
  const [lang, setLang] = useState<Lang>("en");
  const [draft, setDraft] = useState("");
  const [transcript, setTranscript] = useState("");
  const [idField, setIdField] = useState("");
  const [odField, setOdField] = useState("");
  const [widthField, setWidthField] = useState("");
  const [conversions, setConversions] = useState<
    Array<{ original: string; mm: number; note: string }>
  >([]);
  const [unclear, setUnclear] = useState<string[]>([]);
  const [readyToConfirm, setReadyToConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<MatchResponse | null>(null);
  const [micState, setMicState] = useState<MicState>("idle");
  const [micMessage, setMicMessage] = useState<string | null>(null);
  const [langHint, setLangHint] = useState<string | null>(null);
  const engineRef = useRef<BrowserSpeechEngine | null>(null);
  const micStateRef = useRef<MicState>("idle");
  const langRef = useRef<Lang>(lang);
  const liveTranscriptRef = useRef("");

  useEffect(() => {
    micStateRef.current = micState;
  }, [micState]);

  useEffect(() => {
    langRef.current = lang;
    if (micStateRef.current === "listening") {
      engineRef.current?.abort();
      setMicState("idle");
    }
  }, [lang]);

  useEffect(() => {
    engineRef.current = new BrowserSpeechEngine();
    return () => engineRef.current?.abort();
  }, []);

  const examples = useMemo(
    () => [
      { label: "EN", value: t(lang, "example_en") },
      { label: "HI", value: t(lang, "example_hi") },
      { label: "MR", value: t(lang, "example_mr") },
    ],
    [lang],
  );

  const sizesReady =
    isValidSizeField(idField) && isValidSizeField(odField) && isValidSizeField(widthField);

  function extractFromText(raw: string) {
    const normalized = normalizeSpokenSizes(raw);
    const query = parseQuery(normalized.text);
    setTranscript(raw);
    setIdField(toField(query.id_mm));
    setOdField(toField(query.od_mm));
    setWidthField(toField(query.width_mm));
    setConversions(normalized.conversions);
    setUnclear(normalized.unclear);
    setReadyToConfirm(true);
    setResponse(null);
    if (langRef.current === "en" && looksNonEnglishSpeech(raw)) {
      setLangHint(t(langRef.current, "mic_lang_mismatch_hint"));
    } else {
      setLangHint(null);
    }
  }

  function onPrepare(e?: FormEvent) {
    e?.preventDefault();
    extractFromText(draft);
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
    } finally {
      setLoading(false);
    }
  }

  function mapMicError(code: string) {
    if (code === "unsupported") return t(langRef.current, "mic_unsupported");
    if (code === "permission_denied") return t(langRef.current, "mic_permission");
    if (code === "network") return t(langRef.current, "mic_network");
    if (code === "no_speech") return t(langRef.current, "mic_no_speech");
    if (code === "audio_capture") return t(langRef.current, "mic_audio_capture");
    if (code === "language_not_supported") {
      return t(langRef.current, "mic_language_not_supported");
    }
    if (code === "aborted") return null;
    return t(langRef.current, "mic_error");
  }

  function formatMissing(fields: MissingField[]): string {
    return fields
      .map((f) =>
        labelForMissingField(f, {
          id: t(lang, "label_id"),
          od: t(lang, "label_od"),
          width: t(lang, "label_width"),
        }),
      )
      .join(", ");
  }

  function onMic() {
    const engine = engineRef.current;
    setMicMessage(null);
    setLangHint(null);
    if (!engine?.isSupported()) {
      setMicState("error");
      setMicMessage(t(lang, "mic_unsupported"));
      return;
    }
    if (micStateRef.current === "listening" || engine.isListening()) {
      engine.stop();
      return;
    }
    setReadyToConfirm(true);
    setTranscript("");
    setDraft("");
    liveTranscriptRef.current = "";
    setUnclear([]);
    setConversions([]);
    setMicState("listening");
    engine.start(speechLangForUi(langRef.current), {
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
          // continuous session may surface no-speech; stay listening until engine ends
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
          extractFromText(text);
        } else if (!hadText) {
          setMicMessage(t(langRef.current, "mic_missed_hint"));
        }
        setMicState("idle");
      },
    });
  }

  const listeningLangLabel =
    lang === "hi" ? t(lang, "lang_hi") : lang === "mr" ? t(lang, "lang_mr") : t(lang, "lang_en");

  const micLabel =
    micState === "listening"
      ? t(lang, "mic_stop")
      : micState === "processing"
        ? t(lang, "mic_processing")
        : micState === "error"
          ? t(lang, "mic_error")
          : t(lang, "mic_idle");

  const understoodEmpty = !idField && !odField && !widthField;

  return (
    <div className={styles.page}>
      <div className={styles.banner}>{t(lang, "sample_banner")}</div>

      <header className={styles.header}>
        <p className={styles.brand}>{t(lang, "brand")}</p>
        <div className={styles.langs} role="group" aria-label="Language">
          {(["en", "hi", "mr"] as Lang[]).map((code) => (
            <button
              key={code}
              type="button"
              className={lang === code ? styles.langActive : styles.lang}
              onClick={() => setLang(code)}
            >
              {t(lang, code === "en" ? "lang_en" : code === "hi" ? "lang_hi" : "lang_mr")}
            </button>
          ))}
        </div>
      </header>

      <form className={styles.finder} onSubmit={onPrepare}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t(lang, "finder_placeholder")}
          aria-label={t(lang, "finder_placeholder")}
        />
        <div className={styles.actions}>
          <button type="submit" className={styles.searchBtn}>
            {t(lang, "search")}
          </button>
          <button
            type="button"
            className={styles.micEnabled}
            onClick={onMic}
            aria-pressed={micState === "listening"}
          >
            {micLabel}
          </button>
          {micState === "listening" && (
            <span className={styles.listeningLang}>
              {t(lang, "mic_listening_in", { lang: listeningLangLabel })}
              {" · "}
              {t(lang, "mic_silence_hint")}
            </span>
          )}
        </div>
        <p className={styles.privacy}>{t(lang, "privacy_notice")}</p>
        {micMessage && <p className={styles.micMsg}>{micMessage}</p>}
        {langHint && <p className={styles.micMsg}>{langHint}</p>}
      </form>

      <section className={styles.examples}>
        <h2>{t(lang, "examples_heading")}</h2>
        <ul>
          {examples.map((ex) => (
            <li key={ex.label}>
              <button
                type="button"
                onClick={() => {
                  setDraft(ex.value);
                  extractFromText(ex.value);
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
            {t(lang, "transcript_label")}
            <textarea
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                extractFromText(e.target.value);
              }}
              rows={3}
            />
          </label>
          <div className={styles.dimFields}>
            <label>
              {t(lang, "field_id")}
              <input value={idField} onChange={(e) => setIdField(e.target.value)} inputMode="decimal" />
            </label>
            <label>
              {t(lang, "field_od")}
              <input value={odField} onChange={(e) => setOdField(e.target.value)} inputMode="decimal" />
            </label>
            <label>
              {t(lang, "field_width")}
              <input
                value={widthField}
                onChange={(e) => setWidthField(e.target.value)}
                inputMode="decimal"
              />
            </label>
          </div>
          {understoodEmpty ? (
            <p>{t(lang, "could_not_read_sizes")}</p>
          ) : (
            <p>
              {t(lang, "understood_prefix")} {t(lang, "label_id")} {idField || "—"},{" "}
              {t(lang, "label_od")} {odField || "—"}, {t(lang, "label_width")}{" "}
              {widthField || "—"} mm. {t(lang, "understood_suffix")}
            </p>
          )}
          {unclear.map((token) => (
            <p key={token}>{t(lang, "unclear_ignored", { token })}</p>
          ))}
          {conversions.length > 0 && (
            <div>
              <strong>{t(lang, "conversion_heading")}</strong>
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
            {t(lang, "search_sizes")}
          </button>
        </section>
      )}

      {loading && <p className={styles.status}>{t(lang, "searching")}</p>}

      {response?.type === "ask" && (
        <section className={styles.ask}>
          <h2>{t(lang, "ask_heading")}</h2>
          <p>
            {t(lang, "missing_prefix")}: {formatMissing(response.missing_fields)}
          </p>
          {response.messages.map((m) => (
            <p key={m.key}>{translateMessage(lang, m)}</p>
          ))}
        </section>
      )}

      {response?.type === "results" && (
        <section className={styles.results}>
          <h2>
            {response.state === "exact_dimensional_match" && t(lang, "state_exact")}
            {response.state === "verified_alternative" && t(lang, "state_verified")}
            {response.state === "candidate_for_review" && t(lang, "state_candidate")}
            {response.state === "no_confirmed_match" && t(lang, "state_none")}
          </h2>
          {response.messages.map((m) => (
            <p key={m.key}>{translateMessage(lang, m)}</p>
          ))}

          {response.state === "no_confirmed_match" && (
            <div className={`${styles.card} ${styles.none}`}>
              <ul className={styles.actionsList}>
                <li>{t(lang, "action_request_quote")}</li>
                <li>{t(lang, "action_sourcing_request")}</li>
                <li>{t(lang, "action_callback")}</li>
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
                <p className={styles.danger}>{t(lang, "not_confirmed_fit")}</p>
              )}
              <h3>{item.title}</h3>
              <p className={styles.dims}>
                {t(lang, "label_id")} {dim(item.id_mm, t(lang, "not_specified"))} ·{" "}
                {t(lang, "label_od")} {dim(item.od_mm, t(lang, "not_specified"))} ·{" "}
                {t(lang, "label_width")} {dim(item.width_mm, t(lang, "not_specified"))}
              </p>
              {item.differences.length > 0 && (
                <div>
                  <strong>{t(lang, "differences")}</strong>
                  <ul>
                    {item.differences.map((d) => (
                      <li key={d.field}>
                        {labelForMissingField(d.field, {
                          id: t(lang, "label_id"),
                          od: t(lang, "label_od"),
                          width: t(lang, "label_width"),
                        })}{" "}
                        {d.product_mm} mm vs your {d.query_mm} mm
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p>
                <strong>{t(lang, "evidence")}:</strong> {item.evidence.source_document}
                {item.evidence.cross_reference_id
                  ? ` · ${item.evidence.cross_reference_id}`
                  : ""}
                {item.evidence.datasheet_id ? ` · ${item.evidence.datasheet_id}` : ""}
              </p>
              {item.missing_fields.length > 0 && (
                <p>
                  {item.missing_fields
                    .map((f) => `${f}: ${t(lang, "not_specified")}`)
                    .join(" · ")}
                </p>
              )}
              {response.state === "exact_dimensional_match" && (
                <div className={styles.checklist}>
                  <strong>{t(lang, "checklist_heading")}</strong>
                  <ul>
                    {item.verification_checklist.map((key) => (
                      <li key={key}>{t(lang, key as keyof typeof import("@/i18n/en").en)}</li>
                    ))}
                  </ul>
                </div>
              )}
              <ul className={styles.actionsList}>
                {item.allowed_actions.map((a) => (
                  <li key={a}>
                    {a === "technical_review" && t(lang, "action_technical_review")}
                    {a === "request_quote" && t(lang, "action_request_quote")}
                    {a === "sourcing_request" && t(lang, "action_sourcing_request")}
                    {a === "callback" && t(lang, "action_callback")}
                    {a === "verify_checklist" && t(lang, "action_verify_checklist")}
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
