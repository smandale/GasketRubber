# Phase 3 — yama result

## Automated checks: PASS

| Item | Status | Notes |
| --- | --- | --- |
| detectLanguage section-1 cases | PASS | `detectLanguage.test.ts` |
| Continuous listening / silence / 20s / restart | PASS | `engine.test.ts` |
| Size sanity + search guard | PASS | `normalize.test.ts`, `ui-guards.test.ts` |
| Shruti → browser fallback on load failure | PASS | `createEngine.test.ts` |
| `npm test` / `npm run build` | PASS | Local run |

## Real-voice accuracy: UNVERIFIED

Manual sheets:

- Browser / general: `docs/qa/voice-manual-test.md`
- Shruti Hindi/Marathi: `docs/qa/shruti-accuracy.md` (tables empty — owner fill-in)

## Shruti performance: UNVERIFIED

Expected first-load model download ≈ **59.2 MB** (29.5 + 29.7). Time to first result and offline-after-cache are **not measured** until `docs/qa/shruti-accuracy.md` performance rows are filled.

## Auto language detection

Typed/spoken text uses `detectLanguage`; page labels use a separate display-language toggle. Unknown Devanagari without markers asks the buyer which language.

## TC-08

Browser speech as fallback; Shruti on-device as the voice engine under test; no paid service approved.
