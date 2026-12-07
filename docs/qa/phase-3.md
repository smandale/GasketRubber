# Phase 3 — yama result

## Buyer page automated checks: PASS

| Item | Status | Notes |
| --- | --- | --- |
| No model URL / progress / Shruti notice on buyer page | PASS | `buyer-voice.test.ts` |
| Buyer voice = BrowserSpeechEngine only | PASS | `createEngine.test.ts` |
| Typed search without models loaded | PASS | |
| Lab models load only after button | PASS | `lab-voice.test.ts` |
| `/lab` noindex + excluded from sitemap | PASS | |
| detectLanguage + size sanity + continuous browser STT | PASS | prior suites |
| `npm test` / `npm run build` | PASS | Local run |

## Shruti (lab): UNVERIFIED

Real-voice accuracy and first-load performance remain **UNVERIFIED** until `docs/qa/shruti-accuracy.md` is filled on `/lab/voice`.

## TC-08 / TC-18

- Buyer voice: browser speech only.
- Shruti: internal `/lab/voice` until Marathi accuracy passes and owner approves.
- No paid speech service approved.
