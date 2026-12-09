# NLP training loop

How we improve spoken-sentence extraction without guessing sizes (S4, L5) and without letting the LLM invent SKUs or links (S6).

## Data layout

| File | Role |
| --- | --- |
| `data/nlp/train.jsonl` | Labelled examples for dynamic few-shot retrieval (and later fine-tuning export) |
| `data/nlp/eval.jsonl` | Held-out eval only — **never** in prompts or retrieval |
| `docs/qa/gold-set/queries.jsonl` | Older gold set — keep intact; not the NLP train source |
| `data/nlp/exports/` | Fine-tuning JSONL from `scripts/export-finetune.ts` (gitignored) |

Schema per train/eval line: `{ id, text, language, expected: { id_mm, od_mm, width_mm, product_type, material }, expect_ask, tags, source }`. Mark Hindi/Marathi rows with `todo_confirm` until native review.

## Runtime path (today)

1. Rules (`normalizeSpokenSizes`) run first.
2. If fallback is enabled, Gemini gets **12** dynamically selected train examples (`src/lib/llm/fewshot.ts`) — always including ask/missing and no-size/reject examples.
3. Code validation still drops non-traceable or out-of-range numbers.

No paid cloud training jobs. Free-tier Gemini only when the owner enables the local flag.

## Add real buyer sentences (after TC-20 consent)

1. Confirm TC-20 voice/consent is approved before storing real buyer audio or transcripts.
2. Redact personal data (phone, email, long IDs) before labelling.
3. Append labelled lines to `data/nlp/train.jsonl` with `source: "real"` (or a dated real batch). Keep `eval.jsonl` held-out — do not copy real eval rows into train prompts by hand.
4. Re-run evaluation:

```bash
# From repo root. Put secrets in your local env only — never commit or paste them in chat.
LLM_FALLBACK_ENABLED=true GEMINI_MODEL=<your-model> npx tsx scripts/nlp-train-eval.ts
```

(`GEMINI_API_KEY` must already be in the environment; the script reads `process.env` and never prints it.)

5. Open `docs/qa/nlp-eval-report.md`. **Wrong-number rate must stay 0%.** If it rises, fix validation or labels — do not loosen S4/L5.
6. Use failure clusters to decide the fix locus: `number-words.json`, `parseQuery.ts` / `normalize.ts`, or more `train.jsonl` examples.

## Fine-tuning later

1. Export formats (local only):

```bash
npx tsx scripts/export-finetune.ts
```

2. Trigger **real** fine-tuning only after **500+ verified real** examples (`source: "real"`, native-reviewed for hi/mr) and a stable 0% wrong-number rate on eval.
3. Until then, prefer growing `train.jsonl` + dynamic few-shot. Matching, SKUs, and links stay in code forever (S6).
