"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { detectLanguage } from "@/lib/detectLanguage";
import { normalizeSpokenSizes } from "@/lib/normalize";
import { parseQuery } from "@/lib/parseQuery";
import {
  SHRUTI_TOTAL_BYTES,
  clearShrutiModelCache,
  shrutiCacheHasModels,
} from "@/lib/voice/shrutiModels";
import styles from "./lab.module.css";

type LoadState = "idle" | "loading" | "ready" | "error";

export default function LabVoicePage() {
  const engineRef = useRef<InstanceType<
    typeof import("@/lib/voice/shrutiEngine").ShrutiSpeechEngine
  > | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [progress, setProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [status, setStatus] = useState("Models not loaded. Press the load button to download.");
  const [cached, setCached] = useState(false);
  const [offlineOk, setOfflineOk] = useState<boolean | null>(null);
  const [online, setOnline] = useState(true);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        setStatus("Recording… Stop button or 3 s silence ends the clip.");
        engine.start("und", {
          onInterim: () => undefined,
          onFinal: (text) => {
            const ms = Math.round(performance.now() - t0);
            const detection = detectLanguage(text);
            const normalized = normalizeSpokenSizes(text);
            const query = parseQuery(normalized.text);
            setResult({
              transcript: text,
              language: detection.language,
              id: query.id_mm,
              od: query.od_mm,
              width: query.width_mm,
              ms,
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
      <h1 className={styles.title}>Shruti voice lab</h1>
      <p className={styles.lead}>
        Owner and partner testing only. Hindi + Marathi on-device models (~59.2 MB) download only after
        you press Load. Audio never leaves this device on the Shruti path.
      </p>

      {supported === false && (
        <p className={styles.error}>
          This browser cannot run Shruti (needs WebAssembly, Workers, and a secure context).
        </p>
      )}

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
