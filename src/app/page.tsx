"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";

type HealthBody = {
  ok: boolean;
  supabase: "ok" | "error";
  checkedAt: string;
};

export default function Home() {
  const [health, setHealth] = useState<HealthBody | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then(async (res) => {
        const data = (await res.json()) as HealthBody;
        if (!cancelled) setHealth(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Seals Portal smoke test</h1>
      <p className={styles.status}>
        {loadError && "Could not reach /api/health."}
        {!loadError && !health && "Checking /api/health…"}
        {health && (
          <>
            ok: {String(health.ok)} · supabase: {health.supabase} · checkedAt:{" "}
            {health.checkedAt}
          </>
        )}
      </p>
    </main>
  );
}
