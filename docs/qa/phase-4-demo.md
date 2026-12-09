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
| `npm test` | PASS | 155+ tests |

## DEMO database seed

| Item | Status | Notes |
| --- | --- | --- |
| Migration applied to DEMO project | PASS | Owner pasted SQL and replied **done**. |
| CLI `npm run seed:demo` | BLOCKED on VM | DEMO_* absent from shell; app bindings ≠ process env |
| One-shot `POST /api/demo/seed` | READY (code) | Requires `DEMO_ALLOW_SAME_PROJECT=true`, DEMO_* names, header `x-demo-seed: once`; returns counts only |
| products 84 / DEMO_SYNTHETIC 84 / image_id | AWAIT | Trigger once on host where DEMO_* are injected |
| Same-project seed gate | PASS (code) | Allowed only when `DEMO_ALLOW_SAME_PROJECT=true` |
| `scripts/remove-demo.ts` | PASS (code) | Requires `DEMO_CONFIRM_REMOVE=true`; **not run** (TC-25 OPEN) |
| Buyer match demo-only while banner on | PASS | `sampleBanner.test.ts` |

### Owner: one-time seed from the browser

DEMO_* names are bound for the **published Cursor app** (not the agent VM shell). Prefer that host so secrets inject.

1. Open the **buyer page** on the host that has DEMO_* (Cursor published app after republish, **or** Vercel Preview only if the same three names are set in Vercel → Project → Settings → Environment Variables for Preview).
2. Open DevTools → Console.
3. Run once:

```js
fetch("/api/demo/seed", {
  method: "POST",
  headers: { "x-demo-seed": "once" },
}).then((r) => r.json()).then(console.log);
```

4. Expect JSON counts only, e.g. `{ ok: true, products_total: 84, demo_synthetic: 84, with_image_id: 84, … }`. No keys. A second call returns `already_seeded: true`.

If the response is `missing_DEMO_*` / `missing_DEMO_ALLOW_SAME_PROJECT`, secrets are not injected on that host — use publish-app / bound Cursor app, or add the three names in Vercel Preview env (never paste values into chat).

## Import check: PASS

See `docs/data/demo-import-check.md` — 84 catalog rows, 7 training rows, no duplicates, no real price/GST columns, EX-0001/EX-0005 at 35×55×7.

## Overall

**PARTIAL PASS** — Part B code + migration PASS. DB seed awaits one browser POST on a host with DEMO_* injected.
