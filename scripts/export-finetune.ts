/**
 * Export data/nlp/train.jsonl into instruction-tuning JSONL files.
 * Output directory data/nlp/exports/ is gitignored — for later fine-tuning only.
 *
 * Usage:
 *   npx tsx scripts/export-finetune.ts
 *
 * No API calls. No paid services.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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

const SYSTEM = [
  "You extract oil-seal / gasket sizes from a buyer search sentence.",
  "Return ONLY JSON with id_mm, od_mm, width_mm, product_type, material, unclear.",
  "Extract only sizes literally present. Use null when unsure. Never invent numbers.",
].join(" ");

function loadTrain(): NlpRow[] {
  const path = join(process.cwd(), "data/nlp/train.jsonl");
  return readFileSync(path, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as NlpRow);
}

function outputJson(row: NlpRow) {
  return {
    id_mm: row.expected.id_mm,
    od_mm: row.expected.od_mm,
    width_mm: row.expected.width_mm,
    product_type: row.expected.product_type,
    material: row.expected.material,
    unclear: row.expect_ask ? ["incomplete_or_unsure"] : [],
  };
}

function main() {
  const rows = loadTrain();
  const dir = join(process.cwd(), "data/nlp/exports");
  mkdirSync(dir, { recursive: true });

  const geminiPath = join(dir, "gemini-tuning.jsonl");
  const openaiPath = join(dir, "openai-chat-lora.jsonl");

  const geminiLines: string[] = [];
  const openaiLines: string[] = [];

  for (const row of rows) {
    const out = JSON.stringify(outputJson(row));
    // Gemini tuning-style: text_input / output
    geminiLines.push(
      JSON.stringify({
        text_input: `${SYSTEM}\n\nBuyer: ${row.text}`,
        output: out,
      }),
    );
    // OpenAI / LoRA chat format
    openaiLines.push(
      JSON.stringify({
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: row.text },
          { role: "assistant", content: out },
        ],
      }),
    );
  }

  writeFileSync(geminiPath, geminiLines.join("\n") + "\n", "utf8");
  writeFileSync(openaiPath, openaiLines.join("\n") + "\n", "utf8");
  console.log(`Wrote ${geminiLines.length} Gemini rows → data/nlp/exports/gemini-tuning.jsonl`);
  console.log(`Wrote ${openaiLines.length} OpenAI/LoRA rows → data/nlp/exports/openai-chat-lora.jsonl`);
}

main();
