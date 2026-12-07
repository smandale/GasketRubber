"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { detectLanguage } from "@/lib/detectLanguage";
import { normalizeSpokenSizes } from "@/lib/normalize";
import {
  BrowserSpeechEngine,
  speechLangForUi,
  type EngineTimelineEvent,
} from "@/lib/voice/engine";
import {
  SHRUTI_TOTAL_BYTES,
  clearShrutiModelCache,
  shrutiCacheHasModels,
} from "@/lib/voice/shrutiModels";
import styles from "./lab.module.css";

type LoadState = "idle" | "loading" | "ready" | "error";
type SpeakLang = "en" | "hi" | "mr";

type LogRow = {
  spoken: string;
  alt1: string;
  alt2: string;
  alt3: string;
  alt4: string;
  alt5: string;
  id: string;
  od: string;
  width: string;
  language: string;
  ms: string;
};

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function formatTimeline(events: EngineTimelineEvent[]): string {
  return events
    .map((e) => {
      const t = `${e.t_ms}ms`.padStart(8, " ");
      return e.detail ? `${t}  ${e.type}  ${e.detail}` : `${t}  ${e.type}`;
    })
    .join("\n");
}

export default function LabVoicePage() {
  const browserEngineRef = useRef<BrowserSpeechEngine | null>(null);
  const engineRef = useRef<InstanceType<
    typeof import("@/lib/voice/shrutiEngine").ShrutiSpeechEngine
  > | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [browserSupported, setBrowserSupported] = useState<boolean | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [progress, setProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [status, setStatus] = useState("Models not loaded. Press the load button to download.");
  const [cached, setCached] = useState(false);
  const [offlineOk, setOfflineOk] = useState<boolean | null>(null);
  const [online, setOnline] = useState(true);
  const [listening, setListening] = useState(false);
  const [browserListening, setBrowserListening] = useState(false);
  const [browserLang, setBrowserLang] = useState<SpeakLang>("en");
  const [browserLive, setBrowserLive] = useState("");
  const [timeline, setTimeline] = useState<EngineTimelineEvent[]>([]);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [spokenTyped, setSpokenTyped] = useState("");
  const [logRows, setLogRows] = useState<LogRow[]>([]);
  const lastAltsRef = useRef<string[]>([]);
  const [result, setResult] = useState<{
    transcript: string;
    language: string;
    id: number | null;
    od: number | null;
    width: number | null;
    ms: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const browser = new BrowserSpeechEngine();
    browserEngineRef.current = browser;
    setBrowserSupported(browser.isSupported());
    void (async () => {
      const { ShrutiSpeechEngine } = await import("@/lib/voice/shrutiEngine");
      if (cancelled) return;
      setSupported(ShrutiSpeechEngine.isSupported());
      setCached(await shrutiCacheHasModels());
    })();
    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      browserEngineRef.current?.abort();
      browserEngineRef.current = null;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const ensureEngine = useCallback(async () => {
    if (engineRef.current) return engineRef.current;
    const { ShrutiSpeechEngine } = await import("@/lib/voice/shrutiEngine");
    const engine = new ShrutiSpeechEngine();
    engineRef.current = engine;
    return engine;
  }, []);

  async function onLoadModels() {
    setError(null);
    setLoadState("loading");
    setStatus("Downloading Hindi and Marathi models…");
    setProgress({ loaded: 0, total: SHRUTI_TOTAL_BYTES });
    try {
      const engine = await ensureEngine();
      const t0 = performance.now();
      await engine.ensureLoaded((loaded, total) => {
        setProgress({ loaded, total });
      });
      const ms = Math.round(performance.now() - t0);
      setLoadState("ready");
      setCached(await shrutiCacheHasModels());
      setStatus(`Models ready in ${ms} ms. Cached for offline use when storage allows.`);
      setOfflineOk(navigator.onLine === false ? true : await shrutiCacheHasModels());
    } catch (e) {
      setLoadState("error");
      setStatus("Load failed");
      setError(String((e as Error)?.message || e));
    }
  }

  async function onClearCache() {
    setError(null);
    engineRef.current?.dispose();
    engineRef.current = null;
    const cleared = await clearShrutiModelCache();
    setCached(false);
    setLoadState("idle");
    setProgress(null);
    setResult(null);
    setOfflineOk(null);
    setStatus(
      cleared
        ? "Model cache cleared. Press load to run first-load download again."
        : "Could not clear cache (storage blocked). Models may still be in memory until reload.",
    );
  }

  function appendLog(row: LogRow) {
    setLogRows((prev) => [...prev, row]);
  }

  function onDownloadLog() {
    const header = [
      "spoken_text",
      "alt1",
      "alt2",
      "alt3",
      "alt4",
      "alt5",
      "id_mm",
      "od_mm",
      "width_mm",
      "language",
      "ms",
    ];
    const lines = [
      header.join(","),
      ...logRows.map((r) =>
        [
          r.spoken,
          r.alt1,
          r.alt2,
          r.alt3,
          r.alt4,
          r.alt5,
          r.id,
          r.od,
          r.width,
          r.language,
          r.ms,
        ]
          .map(csvEscape)
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shruti-lab-log-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function onBrowserMic() {
    const engine = browserEngineRef.current;
    setError(null);
    setCopyNote(null);
    if (!engine?.isSupported()) {
      setBrowserSupported(false);
      return;
    }
    if (browserListening || engine.isListening()) {
      engine.stop();
      return;
    }
    setTimeline([]);
    setBrowserLive("");
    setBrowserListening(true);
    engine.start(speechLangForUi(browserLang), {
      onInterim: (text) => setBrowserLive(text),
      onFinal: (text) => setBrowserLive(text),
      onTimeline: (event) => setTimeline((prev) => [...prev, event]),
      onError: (code) => setError(`Browser voice error: ${code}`),
      onEnd: () => setBrowserListening(false),
    });
  }

  async function onCopyTimeline() {
    const text = formatTimeline(timeline);
    try {
      await navigator.clipboard.writeText(text || "(empty timeline)");
      setCopyNote("Timeline copied. Paste it to the owner — nothing was stored.");
    } catch {
      setCopyNote("Clipboard blocked. Select the timeline text and copy manually.");
    }
  }

  function onRecord() {
    setError(null);
    setResult(null);
    void (async () => {
      try {
        const engine = await ensureEngine();
        if (loadState !== "ready") {
          setError("Load the models first.");
          return;
        }
        if (listening || engine.isListening()) {
          engine.stop();
          return;
        }
        const t0 = performance.now();
        setListening(true);
        setStatus("Recording… Stop button or silence ends the clip.");
        lastAltsRef.current = [];
        engine.start("und", {
          onInterim: () => undefined,
          onAlternatives: (alts) => {
            lastAltsRef.current = alts;
          },
          onFinal: (text) => {
            const ms = Math.round(performance.now() - t0);
            const detection = detectLanguage(text);
            const normalized = normalizeSpokenSizes(text);
            const slots = normalized.slots;
            setResult({
              transcript: text,
              language: detection.language,
              id: slots.id_mm,
              od: slots.od_mm,
              width: slots.width_mm,
              ms,
            });
            const alts = [...lastAltsRef.current];
            while (alts.length < 5) alts.push("");
            appendLog({
              spoken: spokenTyped,
              alt1: alts[0] ?? "",
              alt2: alts[1] ?? "",
              alt3: alts[2] ?? "",
              alt4: alts[3] ?? "",
              alt5: alts[4] ?? "",
              id: slots.id_mm === null ? "" : String(slots.id_mm),
              od: slots.od_mm === null ? "" : String(slots.od_mm),
              width: slots.width_mm === null ? "" : String(slots.width_mm),
              language: detection.language,
              ms: String(ms),
            });
            setStatus(`Done in ${ms} ms`);
          },
          onError: (code) => {
            setError(`Voice error: ${code}`);
            setListening(false);
          },
          onEnd: () => {
            setListening(false);
          },
        });
      } catch (e) {
        setListening(false);
        setError(String((e as Error)?.message || e));
      }
    })();
  }

  const mb = (n: number) => (n / 1e6).toFixed(1);

  return (
    <main className={styles.lab}>
      <p className={styles.badge}>Internal test page · noindex · not linked from the buyer site</p>
      <h1 className={styles.title}>Voice lab</h1>
      <p className={styles.lead}>
        Owner and partner testing only. Use the browser timeline below to diagnose early stop /
        language issues. Shruti on-device models stay separate and download only after Load.
      </p>

      <section className={styles.result} aria-labelledby="browser-timeline-heading">
        <h2 id="browser-timeline-heading" className={styles.resultTitle}>
          Browser SpeechRecognition timeline
        </h2>
        <p className={styles.lead}>
          Events stay in this page only. Copy the timeline after a test and paste it to the owner —
          nothing is stored.
        </p>
        {browserSupported === false && (
          <p className={styles.error}>Browser SpeechRecognition is not available here.</p>
        )}
        <p className={styles.status}>
          Speak in:{" "}
          {(["en", "hi", "mr"] as SpeakLang[]).map((code) => (
            <button
              key={code}
              type="button"
              className={browserLang === code ? styles.langActive : styles.lang}
              disabled={browserListening}
              onClick={() => setBrowserLang(code)}
            >
              {code === "en" ? "English" : code === "hi" ? "हिंदी" : "मराठी"}
            </button>
          ))}{" "}
          · lang code {speechLangForUi(browserLang)}
        </p>
        <div className={styles.row}>
          <button
            type="button"
            onClick={onBrowserMic}
            disabled={browserSupported === false}
          >
            {browserListening ? "Stop browser mic" : "Start browser mic"}
          </button>
          <button type="button" onClick={onCopyTimeline} disabled={timeline.length === 0}>
            Copy timeline
          </button>
          <button type="button" onClick={() => setTimeline([])} disabled={timeline.length === 0}>
            Clear timeline
          </button>
        </div>
        {browserLive && (
          <p>
            <strong>Live transcript:</strong> {browserLive}
          </p>
        )}
        {copyNote && <p className={styles.status}>{copyNote}</p>}
        <pre className={styles.timeline} aria-live="polite">
          {timeline.length === 0
            ? "(no events yet — start the browser mic)"
            : formatTimeline(timeline)}
        </pre>
      </section>

      <h2 className={styles.resultTitle}>Shruti on-device lab</h2>
      <p className={styles.lead}>
        Hindi + Marathi on-device models (~59.2 MB) download only after you press Load. Audio never
        leaves this device on the Shruti path.
      </p>

      {supported === false && (
        <p className={styles.error}>
          This browser cannot run Shruti (needs WebAssembly, Workers, and a secure context).
        </p>
      )}

      <label className={styles.lead}>
        Spoken text (type what you said, for the log)
        <textarea
          value={spokenTyped}
          onChange={(e) => setSpokenTyped(e.target.value)}
          rows={2}
          style={{ display: "block", width: "100%", marginTop: "0.35rem" }}
        />
      </label>

      <div className={styles.row}>
        <button type="button" onClick={onLoadModels} disabled={supported === false || loadState === "loading"}>
          Load Marathi and Hindi models
        </button>
        <button
          type="button"
          onClick={onRecord}
          disabled={supported === false || loadState !== "ready"}
        >
          {listening ? "Stop" : "Record and compare"}
        </button>
        <button type="button" onClick={onClearCache}>
          Clear model cache
        </button>
        <button type="button" onClick={onDownloadLog} disabled={logRows.length === 0}>
          Download log
        </button>
      </div>

      <p className={styles.status}>{status}</p>
      {progress && loadState === "loading" && (
        <p>
          Download progress: {mb(progress.loaded)} / {mb(progress.total)} MB
        </p>
      )}
      <ul className={styles.meta}>
        <li>Load state: {loadState}</li>
        <li>Cache has both models: {cached ? "yes" : "no"}</li>
        <li>
          Offline check:{" "}
          {offlineOk === null ? "not run" : offlineOk ? "cache present (can work offline)" : "cache missing"}
        </li>
        <li>Network: {online ? "online" : "offline"}</li>
        <li>Log rows: {logRows.length}</li>
      </ul>

      {error && <p className={styles.error}>{error}</p>}

      {result && (
        <section className={styles.result}>
          <h2 className={styles.resultTitle}>Result</h2>
          <p>
            <strong>Transcript:</strong> {result.transcript}
          </p>
          <p>
            <strong>Detected language:</strong> {result.language}
          </p>
          <p>
            <strong>Sizes (mm):</strong> ID {result.id ?? "—"} · OD {result.od ?? "—"} · Width{" "}
            {result.width ?? "—"}
          </p>
          <p>
            <strong>Time taken:</strong> {result.ms} ms
          </p>
        </section>
      )}
    </main>
  );
}
