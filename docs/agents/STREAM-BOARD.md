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
| T-027 | Auto language detection (typed) | DONE | bhima | `detectLanguage.ts`; unknown asks buyer. |
| T-028 | Display-only language toggle + detected switch | DONE | arjuna | Input language not gated by page labels. |
| T-029 | Shruti on-device voice (under test) | DONE | bhima | Moved to internal `/lab/voice` only. |
| T-030 | Remove model download from buyer UX | DONE | arjuna / bhima | TC-18; browser speech on `/`; reconfirmed no Shruti on buyer. |
| T-031 | Slot-stable sizes + speech alternatives | DONE | bhima / arjuna | Unclear slots stay put; maxAlternatives=5; Speak again in. |
| T-032 | Any-format size input + number-words dictionary | DONE | bhima / arjuna / yama | Roman hi/mr words; ask-which for 1–2 numbers; hi/mr TODO_CONFIRM. |
| T-033 | Size-run first; ignore Marathi/Hindi fillers | DONE | bhima / arjuna / yama | Conditional ani/and/aur; ignored-words.json TODO_CONFIRM. |
| TC-08 | Voice / LLM commercial policy | CONFIRMED | Owner | Rules first; Gemini free tier as fallback; browser speech for voice; Shruti on lab only. |
| TC-18 | Buyer voice vs Shruti lab | CONFIRMED | Owner | Buyer = browser speech; Shruti on `/lab/voice` until Marathi accuracy + approval; no buyer progress UI. |
| TC-19 | Gemini free-tier fallback | CONFIRMED | Owner | Free tier only; no paid upgrade without approval; India launch; strip PII before send. |
| TC-20 | Log buyer corrections | OPEN | Owner | Needs consent notice + approval before any storage. Do not enable storage. |
| T-034 | Gold test set (synthetic) | DONE | yama | `docs/qa/gold-set/queries.jsonl` — 20 fewshot / 100 eval. |
| T-035 | Gemini extract + validation | DONE | bhima | `src/lib/llm/extract.ts`; kill switch `LLM_FALLBACK_ENABLED`. |
| T-036 | AI-assisted UI confirm | DONE | arjuna | Buyer confirms AI sizes; no provider names in UI. |
| T-037 | Gold eval script | DONE | yama | `scripts/eval-gold.ts`; results UNVERIFIED until owner runs. |
