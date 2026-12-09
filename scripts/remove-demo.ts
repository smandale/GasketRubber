/**
 * Delete only rows where data_origin = "DEMO_SYNTHETIC" from catalogue tables.
 * Primary: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
 * Aliases: DEMO_SUPABASE_URL + DEMO_SUPABASE_SERVICE_ROLE_KEY.
 * Requires DEMO_CONFIRM_REMOVE=true.
 * Prints row counts before/after. Never prints keys or secrets.
 *
 * Do NOT run this until the owner explicitly asks (TC-25 go-live gate).
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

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

const URL = (
  process.env.SUPABASE_URL ||
  process.env.DEMO_SUPABASE_URL ||
  ""
).trim();
const KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.DEMO_SUPABASE_SERVICE_ROLE_KEY ||
  ""
).trim();
const CONFIRM =
  (process.env.DEMO_CONFIRM_REMOVE ?? "").trim().toLowerCase() === "true";

function die(msg: string): never {
  console.error(msg);
  process.exit(1);
}

if (!CONFIRM) {
  die("Refusing: set DEMO_CONFIRM_REMOVE=true to delete DEMO_SYNTHETIC rows.");
}
if (!URL) die("Missing env name: SUPABASE_URL (or alias DEMO_SUPABASE_URL)");
if (!KEY) {
  die(
    "Missing env name: SUPABASE_SERVICE_ROLE_KEY (or alias DEMO_SUPABASE_SERVICE_ROLE_KEY)",
  );
}

const TABLES = [
  "products",
  "product_materials",
  "product_type_guide",
  "operating_conditions",
  "compatibility_entries",
  "search_examples",
] as const;

const client = createClient(URL, KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function countDemo(table: string): Promise<number> {
  const { count, error } = await client
    .from(table)
    .select("*", { count: "exact", head: true })
    .eq("data_origin", "DEMO_SYNTHETIC");
  if (error) die(`${table} count failed: ${error.message}`);
  return count ?? 0;
}

async function main() {
  const before: Record<string, number> = {};
  for (const table of TABLES) {
    before[table] = await countDemo(table);
  }
  console.log(JSON.stringify({ before }));

  for (const table of TABLES) {
    const { error } = await client
      .from(table)
      .delete()
      .eq("data_origin", "DEMO_SYNTHETIC");
    if (error) die(`${table} delete failed: ${error.message}`);
  }

  const after: Record<string, number> = {};
  for (const table of TABLES) {
    after[table] = await countDemo(table);
  }
  console.log(JSON.stringify({ after }));
}

main().catch((err) => {
  console.error(String((err as Error)?.message || err));
  process.exit(1);
});
