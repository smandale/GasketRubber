import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearTrainCache,
  loadTrainExamples,
  promptContainsEvalLeak,
  selectFewshot,
  similarity,
} from "./fewshot";

afterEach(() => {
  clearTrainCache();
  vi.restoreAllMocks();
});

function loadEvalTexts(): string[] {
  const path = join(process.cwd(), "data/nlp/eval.jsonl");
  return readFileSync(path, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => (JSON.parse(l) as { text: string }).text);
}

describe("similarity", () => {
  it("scores identical strings higher than unrelated ones", () => {
    expect(similarity("oil seal 35 by 55 by 7", "oil seal 35 by 55 by 7")).toBeGreaterThan(
      similarity("oil seal 35 by 55 by 7", "catalogue bhejo please"),
    );
  });
});

describe("selectFewshot", () => {
  it("returns up to 12 examples including ask and reject coverage", () => {
    const picks = selectFewshot("bhai oil seal 35 by 55 by 7 chahiye jaldi", { k: 12 });
    expect(picks.length).toBeLessThanOrEqual(12);
    expect(picks.length).toBeGreaterThan(0);
    const ask = picks.filter(
      (p) => p.expect_ask || p.tags.includes("ask") || p.tags.includes("partial"),
    );
    const reject = picks.filter((p) => p.tags.includes("reject") || p.tags.includes("no-size"));
    expect(ask.length).toBeGreaterThanOrEqual(2);
    expect(reject.length).toBeGreaterThanOrEqual(1);
  });

  it("never loads eval.jsonl for training memory", () => {
    expect(() => loadTrainExamples(join(process.cwd(), "data/nlp/eval.jsonl"))).toThrow(
      /eval\.jsonl must never be loaded/,
    );
  });

  it("does not leak held-out eval texts into the few-shot prompt payload", () => {
    const evalTexts = loadEvalTexts();
    // Prefer a query that is not copied from eval
    const picks = selectFewshot("workshop pump shaft seal thirty five by fifty five by seven", {
      k: 12,
    });
    const promptBlob = picks.map((p) => p.text).join("\n");
    // Exact eval sentence must not appear as a retrieved example id/text from eval file
    const trainIds = new Set(loadTrainExamples().map((t) => t.id));
    for (const p of picks) {
      expect(trainIds.has(p.id)).toBe(true);
      expect(p.id.startsWith("eval-")).toBe(false);
    }
    // Guard helper: long unique eval-only noisy lines should not be embedded
    const uniqueNoisy = evalTexts.filter((t) => /fie by fifty|oil seel|oel seal|pastish|5sx7/i.test(t));
    for (const t of uniqueNoisy) {
      expect(promptContainsEvalLeak(promptBlob, [t])).toBe(false);
    }
  });
});

describe("extract wiring uses dynamic few-shot (mocked Gemini)", () => {
  it("calls selectFewshot path rather than static gold fewshot split", async () => {
    const extractSrc = readFileSync(join(process.cwd(), "src/lib/llm/extract.ts"), "utf8");
    expect(extractSrc).toContain("selectFewshot");
    expect(extractSrc).toContain('k: 12');
    expect(extractSrc).not.toMatch(/split === "fewshot"/);
    expect(extractSrc).not.toContain("docs/qa/gold-set/queries.jsonl");
  });
});
