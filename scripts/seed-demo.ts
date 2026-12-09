/**
 * Seed DEMO Supabase from data/seed/demo-catalogue.xlsx.
 * Requires DEMO_SUPABASE_URL + DEMO_SUPABASE_SERVICE_ROLE_KEY.
 * Refuses SUPABASE_URL / live project unless DEMO_ALLOW_SAME_PROJECT=true.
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

const resolved = resolveDemoSeedEnv({ requireAllowSame: false });
if (!resolved.ok) {
  const messages: Record<string, string> = {
    missing_DEMO_SUPABASE_URL: "Missing env name: DEMO_SUPABASE_URL",
    missing_DEMO_SUPABASE_SERVICE_ROLE_KEY:
      "Missing env name: DEMO_SUPABASE_SERVICE_ROLE_KEY",
    missing_DEMO_ALLOW_SAME_PROJECT:
      "Missing env name: DEMO_ALLOW_SAME_PROJECT (must be true for API seed)",
    refusing_live_url_without_allow:
      "Refusing: DEMO_SUPABASE_URL equals SUPABASE_URL. Set DEMO_ALLOW_SAME_PROJECT=true to allow (demo rows use data_origin=DEMO_SYNTHETIC).",
    only_SUPABASE_URL_set:
      "Refusing: only SUPABASE_URL is set. Demo seed requires DEMO_SUPABASE_URL.",
  };
  console.error(messages[resolved.error] ?? resolved.error);
  process.exit(1);
}

if (resolved.env.sameAsLive && resolved.env.allowSame) {
  console.log(
    JSON.stringify({
      notice:
        "DEMO_ALLOW_SAME_PROJECT=true: seeding DEMO_SYNTHETIC rows into the same project URL",
    }),
  );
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
