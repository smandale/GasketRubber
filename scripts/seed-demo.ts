/**
 * Seed working catalogue into Supabase from data/seed/demo-catalogue.xlsx.
 * Primary: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
 * Aliases: DEMO_SUPABASE_URL + DEMO_SUPABASE_SERVICE_ROLE_KEY.
 * Prints counts only — never keys.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createDemoSeedClient,
  resolveDemoSeedEnv,
  runDemoSeed,
} from "../src/lib/demo/seedDemoCatalogue";

function loadEnvLocal(): void {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    const key = m[1]!;
    let val = m[2] ?? "";
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvLocal();

const resolved = resolveDemoSeedEnv();
if (!resolved.ok) {
  const messages: Record<string, string> = {
    missing_SUPABASE_URL:
      "Missing env name: SUPABASE_URL (or alias DEMO_SUPABASE_URL)",
    missing_SUPABASE_SERVICE_ROLE_KEY:
      "Missing env name: SUPABASE_SERVICE_ROLE_KEY (or alias DEMO_SUPABASE_SERVICE_ROLE_KEY)",
  };
  console.error(messages[resolved.error] ?? resolved.error);
  process.exit(1);
}

const client = createDemoSeedClient(resolved.env);

runDemoSeed(client)
  .then((counts) => {
    console.log(JSON.stringify(counts));
  })
  .catch((err) => {
    console.error(String((err as Error)?.message || err));
    process.exit(1);
  });
