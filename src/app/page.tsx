import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <p className={styles.brand}>Seals &amp; Gaskets Intelligent Selection Portal</p>
      <h1 className={styles.title}>Smoke check</h1>
      <p className={styles.status}>
        Health pending — open <code>/api/health</code> after deploy.
      </p>
      <p className={styles.hint}>
        Expected JSON: <code>{`{ "ok": true }`}</code> when Supabase env vars are set.
      </p>
    </main>
  );
}
