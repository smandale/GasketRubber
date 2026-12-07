/**
 * Gold-set evaluation (owner-run only).
 * Reads GEMINI_* / LLM_FALLBACK_ENABLED from process.env — never prints secrets.
 *
 * Usage (from repo root, with .env.local loaded by the owner):
 *   npx tsx scripts/eval-gold.ts
 *
 * Writes docs/qa/gold-results.md. Leaves metrics empty-looking until a real run
 * fills the counts. Does not invent accuracy numbers.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { normalizeSpokenSizes, hasThreeValidSlots, type SizeSlots } from "../src/lib/normalize";
import { extractSizes } from "../src/lib/llm/extract";

type GoldRow = {
  synthetic: boolean;
  split: "fewshot" | "eval";
  text: string;
  language_expected: string;
  expected: SizeSlots;
  expect_ask: boolean;
  notes?: string;
};

function loadEvalRows(): GoldRow[] {
  const path = join(process.cwd(), "docs/qa/gold-set/queries.jsonl");
  return readFileSync(path, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as GoldRow)
    .filter((r) => r.split === "eval");
}

function slotsEqual(a: SizeSlots, b: SizeSlots): boolean {
  return a.id_mm === b.id_mm && a.od_mm === b.od_mm && a.width_mm === b.width_mm;
}

function slotAccuracy(got: SizeSlots, expected: SizeSlots): number {
  let ok = 0;
  let total = 0;
  for (const k of ["id_mm", "od_mm", "width_mm"] as const) {
    total += 1;
    if (got[k] === expected[k]) ok += 1;
  }
  return ok / total;
}

/** Wrong-number: a non-null size shown that does not match the gold expected non-null for that slot, or is invented. */
function wrongNumber(got: SizeSlots, expected: SizeSlots): boolean {
  for (const k of ["id_mm", "od_mm", "width_mm"] as const) {
    if (got[k] !== null && expected[k] !== null && got[k] !== expected[k]) return true;
    if (got[k] !== null && expected[k] === null) return true;
  }
  return false;
}

async function main() {
  const rows = loadEvalRows();
  let rulesSlotSum = 0;
  let rulesAsk = 0;
  let rulesWrong = 0;
  let aiSlotSum = 0;
  let aiAsk = 0;
  let aiWrong = 0;
  let aiRuns = 0;

  for (const row of rows) {
    const rules = normalizeSpokenSizes(row.text);
    rulesSlotSum += slotAccuracy(rules.slots, row.expected);
    if (!hasThreeValidSlots(rules.slots) || rules.askWhich || rules.multipleRuns) rulesAsk += 1;
    if (wrongNumber(rules.slots, row.expected)) rulesWrong += 1;

    const withAi = await extractSizes(row.text, { ip: "eval-local" });
    aiRuns += 1;
    aiSlotSum += slotAccuracy(withAi.result.slots, row.expected);
    if (
      !hasThreeValidSlots(withAi.result.slots) ||
      withAi.result.askWhich ||
      withAi.conflict ||
      withAi.result.multipleRuns
    ) {
      aiAsk += 1;
    }
    if (wrongNumber(withAi.result.slots, row.expected)) aiWrong += 1;
  }

  const n = rows.length || 1;
  const md = `# Gold evaluation results

**Status:** filled by \`scripts/eval-gold.ts\` (owner-run). Synthetic data only.

| Metric | Rules only | Rules + Gemini fallback |
| --- | --- | --- |
| Eval lines | ${rows.length} | ${aiRuns} |
| Slot accuracy (mean over ID/OD/Width) | ${(rulesSlotSum / n).toFixed(4)} | ${(aiSlotSum / n).toFixed(4)} |
| Ask rate | ${(rulesAsk / n).toFixed(4)} | ${(aiAsk / n).toFixed(4)} |
| Wrong-number rate | ${(rulesWrong / n).toFixed(4)} | ${(aiWrong / n).toFixed(4)} |

## Acceptance

- Wrong-number rate for the fallback column must be **0** before the fallback is accepted for buyers.
- Real accuracy remains **UNVERIFIED** in \`docs/qa/phase-3.md\` until this file is reviewed by the owner.

## Run notes

- Fallback used only when \`LLM_FALLBACK_ENABLED=true\` and \`GEMINI_API_KEY\` / \`GEMINI_MODEL\` are set.
- Secrets are never printed.
- Generated: ${new Date().toISOString()}
`;

  writeFileSync(join(process.cwd(), "docs/qa/gold-results.md"), md, "utf8");
  // eslint-disable-next-line no-console
  console.log("Wrote docs/qa/gold-results.md");
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err instanceof Error ? err.message : "eval_failed");
  process.exit(1);
});
