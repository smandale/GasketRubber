"use client";

import { FormEvent, useMemo, useState } from "react";
import type { MatchResponse } from "@/contracts/result";
import { type Lang, t, translateMessage } from "@/i18n";
import styles from "./page.module.css";

function dim(value: number | null, notSpecified: string): string {
  return value === null ? notSpecified : `${value} mm`;
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("en");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<MatchResponse | null>(null);

  const examples = useMemo(
    () => [
      { label: "EN", value: t(lang, "example_en") },
      { label: "HI", value: t(lang, "example_hi") },
      { label: "MR", value: t(lang, "example_mr") },
    ],
    [lang],
  );

  async function onSearch(e?: FormEvent) {
    e?.preventDefault();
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

      <form className={styles.finder} onSubmit={onSearch}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(lang, "finder_placeholder")}
          aria-label={t(lang, "finder_placeholder")}
        />
        <div className={styles.actions}>
          <button type="submit" className={styles.searchBtn}>
            {t(lang, "search")}
          </button>
          <button type="button" className={styles.mic} disabled>
            {t(lang, "mic_coming_soon")}
          </button>
        </div>
      </form>

      <section className={styles.examples}>
        <h2>{t(lang, "examples_heading")}</h2>
        <ul>
          {examples.map((ex) => (
            <li key={ex.label}>
              <button type="button" onClick={() => setText(ex.value)}>
                {ex.label}: {ex.value}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {loading && <p className={styles.status}>{t(lang, "searching")}</p>}

      {response?.type === "ask" && (
        <section className={styles.ask}>
          <h2>{t(lang, "ask_heading")}</h2>
          <p>
            {t(lang, "missing_prefix")}: {response.missing_fields.join(", ")}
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
                ID {dim(item.id_mm, t(lang, "not_specified"))} · OD{" "}
                {dim(item.od_mm, t(lang, "not_specified"))} · Width{" "}
                {dim(item.width_mm, t(lang, "not_specified"))}
              </p>
              {item.differences.length > 0 && (
                <div>
                  <strong>{t(lang, "differences")}</strong>
                  <ul>
                    {item.differences.map((d) => (
                      <li key={d.field}>
                        {d.field} {d.product_mm} mm vs your {d.query_mm} mm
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
