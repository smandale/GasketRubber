# Phase 4 catalogue — yama result

## Automated (local working catalogue JSON): PASS

| Item | Status | Notes |
| --- | --- | --- |
| No language button groups / no choose-before-speaking | PASS | `buyer-voice.test.ts` |
| UI follows detected language; understood line only | PASS | `page.tsx` |
| Mujhe … 35 Mein 557 → hi; ID 35 OD 557; width ask | PASS | normalize + matcher + buyer-voice |
| oil seal 35 x 55 x 7 → EX-0001 + EX-0005 exact, checklist | PASS | `matcher.test.ts` |
| oil seal 35 x 55 x 6 → candidate, NOT confirmed fit | PASS | |
| No size → ask | PASS | |
| Unknown size → no confirmed match | PASS | |
| DEMO_SYNTHETIC marker + illustration label | PASS | removable for TC-25 |
| Soft SAMPLE banner (UI only; no catalogue filter) | PASS | `sampleBanner.test.ts` |
| `npm test` | PASS | |

## Database seed

| Item | Status | Notes |
| --- | --- | --- |
| Migration applied | PASS | Owner pasted SQL and replied **done**. |
| Separate DEMO project / `DEMO_ALLOW_SAME_PROJECT` | DROPPED | Site not in production; single project |
| CLI `npm run seed:demo` | READY (code) | `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (or `DEMO_*` aliases) |
| One-shot `POST /api/seed-catalogue` | READY (code) | Header `x-seed-catalogue: once`; counts only |
| `scripts/remove-demo.ts` | PASS (code) | Requires `DEMO_CONFIRM_REMOVE=true`; **not run** (TC-25 OPEN) |

### Owner: one-time seed from the browser

1. Open the **buyer page** on Vercel Preview (with `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) **or** the Cursor published app (bound `DEMO_*` aliases still work).
2. DevTools → Console → run once:

```js
fetch("/api/seed-catalogue", {
  method: "POST",
  headers: { "x-seed-catalogue": "once" },
}).then((r) => r.json()).then(console.log);
```

3. Expect counts only, e.g. `{ ok: true, products_total: 84, demo_synthetic: 84, with_image_id: 84, … }`. Second call → `already_seeded: true`. Legacy `/api/demo/seed` returns 410.

## Import check: PASS

See `docs/data/demo-import-check.md` — 84 catalog rows, 7 training rows, clean.

## Overall

**PARTIAL PASS** until browser seed returns counts on a host with secrets injected. Soft SAMPLE banner kept until owner says remove.
