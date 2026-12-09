# Phase 3 — yama result

## Buyer page automated checks: PASS

| Item | Status | Notes |
| --- | --- | --- |
| No model URL / progress / Shruti notice on buyer page | PASS | `buyer-voice.test.ts` |
| Buyer voice = BrowserSpeechEngine only | PASS | `createEngine.test.ts` |
| Slot positions do not shift on unclear STT | PASS | `normalize.test.ts` |
| Speech alternatives: prefer 3 valid slots | PASS | `normalize.test.ts`, `engine.test.ts` |
| Unclear words + Speak again copy | PASS | `buyer-voice.test.ts` |
| 5 s silence / 30 s max / multi-restart / segment transcript | PASS | `engine.test.ts` |
| Mic defaults hi-IN; no Speak-in; Try again after fail | PASS | `defaultBrowserMicLang`, Try again मराठी\|English only |
| Typed detectLanguage independent of page labels | PASS | `detectLanguage.test.ts` × en/hi/mr labels |
| Lab browser event timeline + Copy timeline | PASS | `/lab/voice` only |
| Gemini audio flag off → disabled, no call | PASS | `transcribeAudio.test.ts` |
| Audio oversize / wrong mime rejected | PASS | `transcribeAudio.test.ts` |
| Audio rate limit 10 / 10 min / IP | PASS | `transcribeAudio.test.ts` |
| Busy/timeout → client falls back to browser speech | PASS | unit + page wiring |
| Consent required before first audio upload | PASS | `page.tsx` + tests |
| No audio write to disk/DB | PASS | route + lib static checks |
| Audio transcript uses same normalizer as typed | PASS | `transcribeAudio.test.ts` |
| Typed search without models loaded | PASS | |
| Lab models load only after button | PASS | `lab-voice.test.ts` |
| `/lab` noindex + excluded from sitemap | PASS | |
| `npm test` / `npm run build` | PASS | Local run |

## Listening / language bug (early stop)

| Item | Status | Notes |
| --- | --- | --- |
| Silence activity reset (`speechstart` / `soundstart` / results) | PASS (unit) | Real-voice timeline still owner-filled |
| Auto-restart on `onend` until silence/max/Stop/fatal | PASS (unit) | |
| Manual phrase across EN/HI/MR page labels | UNVERIFIED | `docs/qa/voice-manual-test.md` L1–L3 empty for owner |

## Shruti (lab): UNVERIFIED

Real-voice accuracy remains **UNVERIFIED** until `docs/qa/shruti-accuracy.md` is filled on `/lab/voice`.

## TC-08 / TC-18 / TC-21

- Buyer default voice: browser speech (no download UI).
- Gemini audio transcription: tester-only behind `VOICE_AUDIO_ENABLED` (Production false). Real-voice accuracy **UNVERIFIED** until `docs/qa/audio-manual-test.md` is filled.
- Shruti: internal `/lab/voice` with Download log CSV.
- Slot-stable parsing; never guess sizes (S4, L5).

## Gemini audio (TC-21): UNVERIFIED (real voice)

Automated checks for the flagged audio path: **PASS** (mocked). Real-voice Gemini vs browser accuracy stays **UNVERIFIED** until the owner fills `docs/qa/audio-manual-test.md`.

## Mobile-first (M1)

| Item | Status | Notes |
| --- | --- | --- |
| Design at 360 first (tokens/wireframes) | PASS | `docs/design/tokens.md`, `wireframes.md` |
| Viewport + no horizontal scroll (Playwright 320–1024) | PASS | `tests/mobile-viewport.spec.ts` |
| Touch ≥ 44×44 / inputs ≥ 16px (Playwright) | PASS | |
| Hindi/Marathi labels no overflow (Playwright) | PASS | |
| Initial buyer JS gzip ≤ 200 KB | FLAG | ~200 KB at threshold (framework-dominated) — `docs/qa/mobile-performance.md` |
| Real Android Chrome + iPhone Safari checklist | UNVERIFIED | `docs/qa/mobile-manual-test.md` empty until owner fills |

## Any-format input (T-032)

| Item | Status | Notes |
| --- | --- | --- |
| Reviewed number-words dictionary | PASS | `src/data/number-words.json`; hi/mr **TODO_CONFIRM** |
| Roman Marathi `panchawan` → 55 | PASS | Does not fill a slot alone; ask which dimension |
| Three unlabelled → order + please confirm | PASS | |
| Labels in any order | PASS | |
| Inch conversion shown | PASS | |
| Unknown words never become sizes | PASS | |
| Page-label language ≠ input language | PASS | |
| Filler Marathi/Hindi sentences: find size run first | PASS | `ani`/`आणि` only sep between numbers; ignored words grey |
| `ignored-words.json` | PASS | TODO_CONFIRM native review |
| Gemini free-tier fallback (TC-19) | UNVERIFIED | Off by default; unit tests mocked; gold-results empty until owner runs `scripts/eval-gold.ts` |
| AI never invents sizes / products (S4/S6) | PASS (unit) | Traceability + range checks; matcher unchanged |
| Buyer UI: AI-assisted confirm / no provider names | PASS | `buyer-voice.test.ts` |
