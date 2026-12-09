# Phase 4 demo — yama result

## Automated (local / sample-demo JSON): PASS

| Item | Status | Notes |
| --- | --- | --- |
| No language button groups / no choose-before-speaking | PASS | `buyer-voice.test.ts` |
| UI follows detected language; understood line only | PASS | `page.tsx` |
| Mujhe … 35 Mein 557 → hi; ID 35 OD 557; width ask | PASS | normalize + matcher + buyer-voice |
| oil seal 35 x 55 x 7 → EX-0001 + EX-0005 exact, checklist | PASS | `matcher.test.ts` (demo JSON) |
| oil seal 35 x 55 x 6 → candidate, NOT confirmed fit | PASS | |
| No size → ask | PASS | |
| Unknown size → no confirmed match | PASS | |
| DEMO rows expose data_origin + illustration label | PASS | |
| Placeholder temp/pressure/speed not shown as ratings | PASS | missing_fields Not specified |
| `npm test` | PASS | 150 tests |

## DEMO database seed: BLOCKED

| Item | Status | Notes |
| --- | --- | --- |
| Migration applied to DEMO project | BLOCKED | `.env.local` missing `DEMO_SUPABASE_URL` and `DEMO_SUPABASE_SERVICE_ROLE_KEY`. SQL ready: `supabase/migrations/0001_demo_catalogue.sql` — paste in DEMO SQL Editor, then reply **done**. |
| `npx tsx scripts/seed-demo.ts` | BLOCKED | Same missing env **names** (values never requested). |
| products 84 / DEMO_SYNTHETIC 84 / image_id count | BLOCKED | Awaits seed |

## Import check: PASS

See `docs/data/demo-import-check.md` — 84 catalog rows, 7 training rows, no duplicates, no real price/GST columns, EX-0001/EX-0005 at 35×55×7.

## Overall

**PARTIAL PASS** — UI + local demo catalogue matcher PASS. DEMO DB apply/seed blocked on missing env names.
