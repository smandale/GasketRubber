# Stream Board

| Task | Topic | Status | Owner | Notes |
| --- | --- | --- | --- | --- |
| T-001 | Platform decision (TC-07) | DONE | Owner | Store on Shopify/Woo; finder owned service. TC-12 OPEN. |
| T-005 | Choose Shopify or WooCommerce (TC-12) | OPEN | Owner | Waiting. |
| T-010 | Vercel + Supabase keys | DONE | Owner | `gasket-rubber`; Mumbai confirmed. |
| T-012 | Smoke deploy verification | DONE | hanuman | Production health ok + supabase ok. |
| T-013 | UI-first order (TC-17) | DONE | Owner | Sample data until Phase 4. |
| T-018–T-021 | Phase 2 text search UI | DONE | team | Production `main` includes Phase 2+. |
| T-022 | Phase 3 voice research note | DONE | agastya | `docs/research/voice-engines.md`. |
| T-023 | Browser voice engine + mic UI | DONE | bhima / arjuna | Buyer page uses browser STT only. |
| T-024 | Spoken-number normalizer | DONE | bhima | en/hi/mr tables TODO_CONFIRM. |
| T-025 | Phase 3 automated tests + manual checklist | DONE | yama | Buyer PASS; Shruti lab UNVERIFIED. |
| T-026 | Push Phase 3 to `dev` preview only | DONE | hanuman | Preview on github/dev. |
| T-027 | Auto language detection (typed) | DONE | bhima | `detectLanguage.ts`; markers + last-device fallback; never page label. |
| T-028 | Display-only language toggle + detected switch | DONE | arjuna | Page labels = UI only; Change re-parses; no Speak-in required. |
| T-046 | No input-language selection | DONE | bhima / arjuna / yama | Detect from text; browser mic hi-IN default + Try again fallback; Gemini auto lang (test-only). |
| T-047 | Remove all buyer language buttons (TC-24) | DONE | arjuna | Page labels + Speak-in + Change removed; UI follows detected language. |
| T-048 | Demo catalogue schema + seed (TC-23 AMENDED) | PARTIAL | brahma / hanuman / bhima / yama | Migration applied. `POST /api/demo/seed` one-shot ready; owner triggers once on published app (DEMO_* bound). CLI seed still blocked on VM shell. |
| TC-25 | Remove DEMO_SYNTHETIC before go-live | OPEN | Owner | `scripts/remove-demo.ts` exists; must run before real data/traffic. |
| T-029 | Shruti on-device voice (under test) | DONE | bhima | Moved to internal `/lab/voice` only. |
| T-030 | Remove model download from buyer UX | DONE | arjuna / bhima | TC-18; browser speech on `/`; reconfirmed no Shruti on buyer. |
| T-031 | Slot-stable sizes + speech alternatives | DONE | bhima / arjuna | Unclear slots stay put; maxAlternatives=5; Speak again in. |
| T-032 | Any-format size input + number-words dictionary | DONE | bhima / arjuna / yama | Roman hi/mr words; ask-which for 1–2 numbers; hi/mr TODO_CONFIRM. |
| T-033 | Size-run first; ignore Marathi/Hindi fillers | DONE | bhima / arjuna / yama | Conditional ani/and/aur; ignored-words.json TODO_CONFIRM. |
| TC-08 | Voice / LLM commercial policy | CONFIRMED | Owner | Browser speech for buyers; Gemini audio transcription behind a flag for testers; Shruti on lab only; text Gemini fallback (TC-19). |
| TC-18 | Buyer voice vs Shruti lab | CONFIRMED | Owner | Buyer = browser speech (default); Shruti on `/lab/voice` until Marathi accuracy + approval; no buyer progress UI. |
| TC-19 | Gemini free-tier text fallback | CONFIRMED | Owner | Free tier only; no paid upgrade without approval; India launch; strip PII before send. |
| TC-20 | Log buyer corrections | OPEN | Owner | Needs consent notice + approval before any storage. Do not enable storage. |
| TC-21 | Gemini audio free tier (testers) | CONFIRMED | Owner | Tester-only behind `VOICE_AUDIO_ENABLED`; Production false; real buyers use browser/typing until paid tier. |
| TC-22 | Gemini audio paid tier before buyers | OPEN | Owner | Paid tier + updated consent required before real-buyer voice; lawyer confirm India DPDP. |
| T-038 | Gemini audio /api/transcribe (flagged) | DONE | bhima | Max 1 MB / 20 s; vocabulary; rate limit; no audio storage. |
| T-039 | Client MediaRecorder + consent | DONE | arjuna / bhima | Level meter; silence stop; fall back to browser speech. |
| T-040 | Audio manual test sheet | DONE | yama | `docs/qa/audio-manual-test.md` — results empty until owner fills. |
| T-034 | Gold test set (synthetic) | DONE | yama | `docs/qa/gold-set/queries.jsonl` — 20 fewshot / 100 eval. |
| T-035 | Gemini extract + validation | DONE | bhima | `src/lib/llm/extract.ts`; kill switch `LLM_FALLBACK_ENABLED`. |
| T-036 | AI-assisted UI confirm | DONE | arjuna | Buyer confirms AI sizes; no provider names in UI. |
| T-037 | Gold eval script | DONE | yama | `scripts/eval-gold.ts`; results UNVERIFIED until owner runs. |
| M1 | Mobile-first design law | CONFIRMED | Owner | Design/test at 360 px first; phase PASS needs `docs/qa/mobile-manual-test.md`. |
| T-041 | Mobile-first design spec | DONE | chitralekha | tokens + wireframes breakpoints/touch/safe-area. |
| T-042 | Buyer mobile layout | DONE | arjuna | Viewport, touch targets, size card stack, sticky search. |
| T-043 | Mobile voice handling | DONE | bhima / arjuna | Lazy voice; iOS mp4; release mic on blur/lock. |
| T-044 | Mobile Playwright + manual sheet | DONE | yama | Viewport tests; real-device UNVERIFIED. |
| T-045 | NLP train/eval pipeline + dynamic few-shot | DONE | bhima / yama | Hard noisy eval-0041/0045 restored; fixed via `number-words.json` STT variants (`thirty fie`, `pastish`) + broken-lead run guard in `normalize.ts`. Rules-only wrong-number 0% with those rows present. Gemini eval still owner-run. |
