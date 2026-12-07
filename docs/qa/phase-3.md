# Phase 3 — yama result

## Automated checks: PASS

| Item | Status | Notes |
| --- | --- | --- |
| Continuous + interimResults | PASS | `engine.test.ts` |
| Pause &lt; 3s does not stop | PASS | |
| 3s silence stops | PASS | |
| Stop button → idle | PASS | |
| onend restart-once keeps transcript | PASS | |
| 20s max limit | PASS | |
| Result-index transcript (no Android dup) | PASS | |
| Normalizer: 35257 unclear, no inch conversion | PASS | `normalize.test.ts` |
| Normalizer: buy/bye separators + mala fillers | PASS | |
| Normalizer: inch in-range conversion | PASS | |
| Normalizer: 5000 unclear, ID missing | PASS | |
| UI: search disabled until 3 valid sizes | PASS | `ui-guards.test.ts` |
| UI: no raw `id_mm` labels in messages | PASS | |
| `npm test` / `npm run build` | PASS | Local run |

## Real-voice accuracy: UNVERIFIED

Manual checklist updated: `docs/qa/voice-manual-test.md` (rows 37–46 cover continuous listening + size sanity). Not filled by humans yet.

**Phase 3 is not fully PASS** until the manual sheet is completed or the owner sends a written waiver.

## Bug fix note (2026-12-07)

1. Early stop: `continuous=false` ended on the first pause; fixed with continuous listening, 3s silence, 20s max, restart-once.
2. Glued digits + absurd inches: &gt;4-digit tokens marked unclear; mm must be in (0, 1000]; no out-of-range conversion.
3. Search enabled with empty dims: button disabled until ID, OD, and width are all valid.
4. Raw `id_mm` labels: missing fields use dictionary ID/OD/Width labels.
