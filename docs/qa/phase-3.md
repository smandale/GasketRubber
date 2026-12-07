# Phase 3 — yama result

## Automated checks: PASS

| Item | Status | Notes |
| --- | --- | --- |
| Mic toggle / no double start | PASS | `engine.test.ts` |
| onend with no result → idle | PASS | |
| Error → idle + mapped codes | PASS | |
| 8s no-speech + 20s max limits | PASS | |
| stop → abort fallback 2s | PASS | |
| Normalizer filler phrases → 35/55/7 | PASS | `normalize.test.ts` |
| `npm test` / `npm run build` | PASS | Local run |

## Real-voice accuracy: UNVERIFIED

Manual checklist updated: `docs/qa/voice-manual-test.md` (rows 31–36 cover this bug). Not filled by humans yet.

**Phase 3 is not fully PASS** until the manual sheet is completed or the owner sends a written waiver.

## Bug fix note (2026-12-07)

Root cause addressed: missing `onend` reset, unsafe re-`start` while listening, interim not shown in transcript, Marathi fillers/`बाय` not stripped/parsed.
