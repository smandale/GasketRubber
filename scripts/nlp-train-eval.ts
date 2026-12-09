/**
 * NLP train/eval loop (owner-run only).
 * Reads GEMINI_API_KEY / GEMINI_MODEL / LLM_FALLBACK_ENABLED from process.env only —
 * never prints secrets or environment values.
 *
 * Usage (from repo root):
 *   LLM_FALLBACK_ENABLED=true GEMINI_API_KEY=… GEMINI_MODEL=… npx tsx scripts/nlp-train-eval.ts
 *
 * Writes docs/qa/nlp-eval-report.md. Does not invent live Gemini accuracy when the
 * fallback is off — marks AI columns SKIPPED.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hasThreeValidSlots, normalizeSpokenSizes, type SizeSlots } from "../src/lib/normalize";
import { extractSizes, isLlmFallbackEnabled } from "../src/lib/llm/extract";
import { selectFewshot } from "../src/lib/llm/fewshot";

type NlpRow = {
  id: string;
  text: string;
  language: string;
  expected: {
    id_mm: number | null;
    od_mm: number | null;
    width_mm: number | null;
    product_type: string | null;
    material: string | null;
  };
  expect_ask: boolean;
  tags: string[];
  source: string;
};

type SlotKey = "id_mm" | "od_mm" | "width_mm";

function loadEval(): NlpRow[] {
  const path = join(process.cwd(), "data/nlp/eval.jsonl");
  return readFileSync(path, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as NlpRow);
}

function nearlyEqual(a: number | null, b: number | null): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  return Math.abs(a - b) < 0.05;
}

function slotsEqual(got: SizeSlots, expected: NlpRow["expected"]): boolean {
  return (
    nearlyEqual(got.id_mm, expected.id_mm) &&
    nearlyEqual(got.od_mm, expected.od_mm) &&
    nearlyEqual(got.width_mm, expected.width_mm)
  );
}

function slotHits(got: SizeSlots, expected: NlpRow["expected"]): { ok: number; total: number } {
  let ok = 0;
  let total = 0;
  for (const k of ["id_mm", "od_mm", "width_mm"] as SlotKey[]) {
    total += 1;
    if (nearlyEqual(got[k], expected[k])) ok += 1;
  }
  return { ok, total };
}

/** Wrong-number: non-null predicted size that does not match gold (or invents a slot). */
function wrongNumber(got: SizeSlots, expected: NlpRow["expected"]): boolean {
  for (const k of ["id_mm", "od_mm", "width_mm"] as SlotKey[]) {
    if (got[k] !== null && expected[k] !== null && !nearlyEqual(got[k], expected[k])) return true;
    if (got[k] !== null && expected[k] === null) return true;
  }
  return false;
}

function isAskResult(slots: SizeSlots, askWhich: boolean, multiple: boolean): boolean {
  return !hasThreeValidSlots(slots) || askWhich || multiple;
}

type Agg = {
  n: number;
  slotOk: number;
  slotTotal: number;
  askOk: number;
  wrong: number;
  fails: Array<{ id: string; text: string; tags: string[]; language: string; reason: string }>;
};

function emptyAgg(): Agg {
  return { n: 0, slotOk: 0, slotTotal: 0, askOk: 0, wrong: 0, fails: [] };
}

function pct(n: number, d: number): string {
  if (d === 0) return "n/a";
  return `${((100 * n) / d).toFixed(1)}%`;
}

function suggestFix(tags: string[], reason: string): string {
  if (tags.includes("number-words") || tags.includes("roman-marathi") || tags.includes("roman-hindi") || tags.includes("sade") || tags.includes("half")) {
    return "number-words.json (and native TODO_CONFIRM review)";
  }
  if (tags.includes("noisy") || tags.includes("inches") || tags.includes("labeled") || tags.includes("reversed")) {
    return "parseQuery.ts / normalize.ts rules";
  }
  if (tags.includes("long-sentence") || tags.includes("hinglish") || tags.includes("filler") || tags.includes("partial")) {
    return "train.jsonl (add similar few-shot) + keep validation in code";
  }
  if (reason.includes("wrong-number")) {
    return "code validation (traceable) — never loosen S4/L5";
  }
  return "train.jsonl or parseQuery.ts (inspect cluster)";
}

async function main() {
  const rows = loadEval();
  const aiEnabled = isLlmFallbackEnabled();

  const rules = emptyAgg();
  const ai = emptyAgg();
  const byLangRules: Record<string, Agg> = {};
  const byTagRules: Record<string, Agg> = {};
  const focusTags = ["noisy", "long-sentence", "partial", "inches"];

  for (const row of rows) {
    const norm = normalizeSpokenSizes(row.text);
    const hits = slotHits(norm.slots, row.expected);
    const askGot = isAskResult(norm.slots, norm.askWhich, Boolean(norm.multipleRuns));
    const wn = wrongNumber(norm.slots, row.expected);

    rules.n += 1;
    rules.slotOk += hits.ok;
    rules.slotTotal += hits.total;
    if (askGot === row.expect_ask) rules.askOk += 1;
    if (wn) rules.wrong += 1;

    const langKey = row.language || "unknown";
    byLangRules[langKey] = byLangRules[langKey] ?? emptyAgg();
    const lg = byLangRules[langKey]!;
    lg.n += 1;
    lg.slotOk += hits.ok;
    lg.slotTotal += hits.total;
    if (askGot === row.expect_ask) lg.askOk += 1;
    if (wn) lg.wrong += 1;

    for (const tag of focusTags) {
      if (!row.tags.includes(tag)) continue;
      byTagRules[tag] = byTagRules[tag] ?? emptyAgg();
      const tg = byTagRules[tag]!;
      tg.n += 1;
      tg.slotOk += hits.ok;
      tg.slotTotal += hits.total;
      if (askGot === row.expect_ask) tg.askOk += 1;
      if (wn) tg.wrong += 1;
    }

    if (wn || (!slotsEqual(norm.slots, row.expected) && !row.expect_ask) || askGot !== row.expect_ask) {
      const reason = wn
        ? "wrong-number"
        : askGot !== row.expect_ask
          ? "ask-mismatch"
          : "slot-mismatch";
      rules.fails.push({
        id: row.id,
        text: row.text,
        tags: row.tags,
        language: row.language,
        reason,
      });
    }

    // Ensure few-shot retrieval works without leaking eval into train memory
    selectFewshot(row.text, { k: 12 });

    if (aiEnabled) {
      const withAi = await extractSizes(row.text, { ip: "nlp-eval-local" });
      const ah = slotHits(withAi.result.slots, row.expected);
      const askAi = isAskResult(
        withAi.result.slots,
        withAi.result.askWhich,
        Boolean(withAi.result.multipleRuns),
      );
      const wnAi = wrongNumber(withAi.result.slots, row.expected);
      ai.n += 1;
      ai.slotOk += ah.ok;
      ai.slotTotal += ah.total;
      if (askAi === row.expect_ask) ai.askOk += 1;
      if (wnAi) ai.wrong += 1;
      if (wnAi || askAi !== row.expect_ask || !slotsEqual(withAi.result.slots, row.expected)) {
        ai.fails.push({
          id: row.id,
          text: row.text,
          tags: row.tags,
          language: row.language,
          reason: wnAi ? "wrong-number" : askAi !== row.expect_ask ? "ask-mismatch" : "slot-mismatch",
        });
      }
    }
  }

  // Cluster failures
  const clusters = new Map<string, typeof rules.fails>();
  for (const f of rules.fails) {
    const key = f.tags.find((t) => focusTags.includes(t)) || f.reason;
    const list = clusters.get(key) ?? [];
    list.push(f);
    clusters.set(key, list);
  }

  const lines: string[] = [];
  lines.push("# NLP evaluation report");
  lines.push("");
  lines.push(`Generated by \`scripts/nlp-train-eval.ts\` on eval set (\`data/nlp/eval.jsonl\`, n=${rows.length}).`);
  lines.push("Held-out eval rows are never used in few-shot prompts or retrieval.");
  lines.push("");
  lines.push("## Hard gates");
  lines.push("");
  lines.push("| Gate | Rules-only | Rules + Gemini dynamic few-shot |");
  lines.push("| --- | --- | --- |");
  lines.push(
    `| Wrong-number rate (must be **0%**) | ${pct(rules.wrong, rules.n)} (${rules.wrong}/${rules.n}) | ${aiEnabled ? `${pct(ai.wrong, ai.n)} (${ai.wrong}/${ai.n})` : "SKIPPED (LLM fallback off)"} |`,
  );
  lines.push("");
  lines.push("## Overall");
  lines.push("");
  lines.push("| Metric | Rules-only | Rules + Gemini |");
  lines.push("| --- | --- | --- |");
  lines.push(`| Slot accuracy (ID/OD/Width) | ${pct(rules.slotOk, rules.slotTotal)} | ${aiEnabled ? pct(ai.slotOk, ai.slotTotal) : "SKIPPED"} |`);
  lines.push(`| Ask accuracy | ${pct(rules.askOk, rules.n)} | ${aiEnabled ? pct(ai.askOk, ai.n) : "SKIPPED"} |`);
  lines.push(`| Full-slot exact match errors | ${rules.fails.length} | ${aiEnabled ? ai.fails.length : "SKIPPED"} |`);
  lines.push("");
  lines.push("## By language (rules-only)");
  lines.push("");
  lines.push("| Language | n | Slot acc | Ask acc | Wrong-number |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const [lang, agg] of Object.entries(byLangRules).sort()) {
    lines.push(
      `| ${lang} | ${agg.n} | ${pct(agg.slotOk, agg.slotTotal)} | ${pct(agg.askOk, agg.n)} | ${pct(agg.wrong, agg.n)} |`,
    );
  }
  lines.push("");
  lines.push("## By tag (rules-only)");
  lines.push("");
  lines.push("| Tag | n | Slot acc | Ask acc | Wrong-number |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const tag of focusTags) {
    const agg = byTagRules[tag];
    if (!agg) {
      lines.push(`| ${tag} | 0 | n/a | n/a | n/a |`);
      continue;
    }
    lines.push(
      `| ${tag} | ${agg.n} | ${pct(agg.slotOk, agg.slotTotal)} | ${pct(agg.askOk, agg.n)} | ${pct(agg.wrong, agg.n)} |`,
    );
  }
  lines.push("");
  lines.push("## Top failure clusters (rules-only)");
  lines.push("");
  const ranked = [...clusters.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 8);
  if (ranked.length === 0) {
    lines.push("_No failures recorded on this run._");
  } else {
    for (const [key, list] of ranked) {
      const sample = list.slice(0, 5);
      const fix = suggestFix(sample[0]?.tags ?? [], sample[0]?.reason ?? key);
      lines.push(`### Cluster: \`${key}\` (n=${list.length})`);
      lines.push("");
      lines.push(`Suggested fix locus: **${fix}**`);
      lines.push("");
      for (const s of sample) {
        lines.push(`- \`${s.id}\` (${s.language}, ${s.reason}): ${JSON.stringify(s.text)}`);
      }
      lines.push("");
    }
  }

  lines.push("## Notes");
  lines.push("");
  lines.push("- S4 / L5: wrong-number rate must stay 0%. Never loosen traceability to chase slot accuracy.");
  lines.push("- S6: LLM extracts fields only; matching / SKUs / links stay in code.");
  lines.push("- Hindi / Marathi rows may carry `TODO_CONFIRM native review`.");
  lines.push(`- Gemini path: ${aiEnabled ? "ran" : "skipped (set LLM_FALLBACK_ENABLED=true and model/key locally; never commit secrets)"}.`);
  lines.push("");

  const outPath = join(process.cwd(), "docs/qa/nlp-eval-report.md");
  writeFileSync(outPath, lines.join("\n"), "utf8");
  // Do not print env; only confirm write target and counts.
  console.log(`Wrote ${outPath}`);
  console.log(
    `rules: n=${rules.n} slot=${pct(rules.slotOk, rules.slotTotal)} ask=${pct(rules.askOk, rules.n)} wrong=${pct(rules.wrong, rules.n)}`,
  );
  if (aiEnabled) {
    console.log(
      `ai: n=${ai.n} slot=${pct(ai.slotOk, ai.slotTotal)} ask=${pct(ai.askOk, ai.n)} wrong=${pct(ai.wrong, ai.n)}`,
    );
  } else {
    console.log("ai: SKIPPED");
  }
}

main().catch((err) => {
  console.error("nlp-train-eval failed");
  console.error(err instanceof Error ? err.message : "unknown error");
  process.exit(1);
});
