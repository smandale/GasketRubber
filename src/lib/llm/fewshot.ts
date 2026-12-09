/**
 * Dynamic few-shot retrieval for Gemini size extraction.
 * SERVER-SIDE ONLY — loads data/nlp/train.jsonl; never reads eval.jsonl.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export type NlpExpected = {
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
  product_type: string | null;
  material: string | null;
};

export type NlpExample = {
  id: string;
  text: string;
  language: string;
  expected: NlpExpected;
  expect_ask: boolean;
  tags: string[];
  source: string;
  todo_confirm?: string;
};

export type FewshotPick = {
  text: string;
  expected: NlpExpected;
  expect_ask: boolean;
  tags: string[];
  id: string;
};

const TRAIN_PATH = join(process.cwd(), "data/nlp/train.jsonl");
const EVAL_PATH_FRAGMENT = "data/nlp/eval.jsonl";

let trainCache: NlpExample[] | null = null;

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(s: string): Set<string> {
  const t = normalizeText(s).split(" ").filter(Boolean);
  return new Set(t);
}

function charTrigrams(s: string): Set<string> {
  const n = normalizeText(s).replace(/\s+/g, "");
  const out = new Set<string>();
  if (n.length < 3) {
    if (n) out.add(n);
    return out;
  }
  for (let i = 0; i < n.length - 2; i += 1) out.add(n.slice(i, i + 3));
  return out;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter += 1;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

/** Lexical token overlap + character trigram similarity in [0, 1]. */
export function similarity(query: string, example: string): number {
  const lex = jaccard(tokens(query), tokens(example));
  const tri = jaccard(charTrigrams(query), charTrigrams(example));
  return 0.55 * lex + 0.45 * tri;
}

export function loadTrainExamples(path = TRAIN_PATH): NlpExample[] {
  if (path === TRAIN_PATH && trainCache) return trainCache;
  // Hard guard: never load the held-out eval file into few-shot memory.
  if (path.includes(EVAL_PATH_FRAGMENT) || path.endsWith("/eval.jsonl")) {
    throw new Error("eval.jsonl must never be loaded for few-shot retrieval");
  }
  const raw = readFileSync(path, "utf8");
  const rows = raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as NlpExample);
  if (path === TRAIN_PATH) trainCache = rows;
  return rows;
}

/** Test helper — clears the in-memory train cache. */
export function clearTrainCache(): void {
  trainCache = null;
}

function isAskExample(ex: NlpExample): boolean {
  return (
    ex.expect_ask === true ||
    ex.tags.includes("ask") ||
    ex.tags.includes("partial")
  );
}

function isRejectExample(ex: NlpExample): boolean {
  return ex.tags.includes("reject") || ex.tags.includes("no-size");
}

function hasAnySize(ex: NlpExample): boolean {
  const e = ex.expected;
  return e.id_mm !== null || e.od_mm !== null || e.width_mm !== null;
}

/**
 * Select top-k training examples for a buyer sentence.
 * Always includes ≥2 ask/missing-data and ≥1 no-size/reject examples.
 */
export function selectFewshot(
  query: string,
  opts?: { k?: number; train?: NlpExample[] },
): FewshotPick[] {
  const k = opts?.k ?? 12;
  const train = opts?.train ?? loadTrainExamples();
  const scored = train
    .map((ex) => ({ ex, score: similarity(query, ex.text) }))
    .sort((a, b) => b.score - a.score);

  const picked: NlpExample[] = [];
  const seen = new Set<string>();

  function push(ex: NlpExample) {
    if (seen.has(ex.id)) return;
    seen.add(ex.id);
    picked.push(ex);
  }

  for (const { ex } of scored) {
    if (picked.length >= k) break;
    push(ex);
  }

  const askPool = scored.filter(({ ex }) => isAskExample(ex)).map(({ ex }) => ex);
  const rejectPool = scored
    .filter(({ ex }) => isRejectExample(ex) && !hasAnySize(ex))
    .map(({ ex }) => ex);

  let askCount = picked.filter(isAskExample).length;
  for (const ex of askPool) {
    if (askCount >= 2) break;
    if (seen.has(ex.id)) continue;
    // Replace lowest-scoring non-ask/non-reject if full
    if (picked.length >= k) {
      const idx = [...picked]
        .map((p, i) => ({ p, i }))
        .reverse()
        .find(({ p }) => !isAskExample(p) && !isRejectExample(p))?.i;
      if (idx === undefined) break;
      seen.delete(picked[idx]!.id);
      picked.splice(idx, 1);
    }
    push(ex);
    askCount += 1;
  }

  let rejectCount = picked.filter(isRejectExample).length;
  for (const ex of rejectPool) {
    if (rejectCount >= 1) break;
    if (seen.has(ex.id)) continue;
    if (picked.length >= k) {
      const idx = [...picked]
        .map((p, i) => ({ p, i }))
        .reverse()
        .find(({ p }) => !isAskExample(p) && !isRejectExample(p))?.i;
      if (idx === undefined) break;
      seen.delete(picked[idx]!.id);
      picked.splice(idx, 1);
    }
    push(ex);
    rejectCount += 1;
  }

  // If train set is pathological, ensure quotas even with zero similarity
  if (askCount < 2) {
    for (const ex of train) {
      if (askCount >= 2) break;
      if (!isAskExample(ex) || seen.has(ex.id)) continue;
      if (picked.length >= k) picked.pop();
      push(ex);
      askCount += 1;
    }
  }
  if (rejectCount < 1) {
    for (const ex of train) {
      if (rejectCount >= 1) break;
      if (!isRejectExample(ex) || seen.has(ex.id)) continue;
      if (picked.length >= k) picked.pop();
      push(ex);
      rejectCount += 1;
    }
  }

  return picked.slice(0, k).map((ex) => ({
    id: ex.id,
    text: ex.text,
    expected: ex.expected,
    expect_ask: ex.expect_ask,
    tags: ex.tags,
  }));
}

/** True when a string looks like it came from the held-out eval set (leak guard). */
export function promptContainsEvalLeak(
  prompt: string,
  evalTexts: string[],
): boolean {
  const lower = prompt.toLowerCase();
  for (const t of evalTexts) {
    const n = t.trim();
    if (n.length >= 12 && lower.includes(n.toLowerCase())) return true;
  }
  return false;
}
