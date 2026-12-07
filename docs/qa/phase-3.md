# Phase 3 — yama result

## Buyer page automated checks: PASS

| Item | Status | Notes |
| --- | --- | --- |
| No model URL / progress / Shruti notice on buyer page | PASS | `buyer-voice.test.ts` |
| Buyer voice = BrowserSpeechEngine only | PASS | `createEngine.test.ts` |
| Slot positions do not shift on unclear STT | PASS | `normalize.test.ts` |
| Speech alternatives: prefer 3 valid slots | PASS | `normalize.test.ts`, `engine.test.ts` |
| Unclear words + Speak again copy | PASS | `buyer-voice.test.ts` |
| Typed search without models loaded | PASS | |
| Lab models load only after button | PASS | `lab-voice.test.ts` |
| `/lab` noindex + excluded from sitemap | PASS | |
| `npm test` / `npm run build` | PASS | Local run |

## Shruti (lab): UNVERIFIED

Real-voice accuracy remains **UNVERIFIED** until `docs/qa/shruti-accuracy.md` is filled on `/lab/voice`.

## TC-08 / TC-18

- Buyer voice: browser speech only (no download UI).
- Shruti: internal `/lab/voice` with Download log CSV.
- Slot-stable parsing; never guess sizes (S4, L5).
