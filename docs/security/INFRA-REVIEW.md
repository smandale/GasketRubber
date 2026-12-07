# Infrastructure security review (Phase 0)

Reviewer: narasimha. Plan and config only — no app code, no cloud API calls.

| ID | Finding | Severity | Notes |
| --- | --- | --- | --- |
| IR-01 | Secrets must live only in environment files / Vercel env; never commit `.env` or paste keys in chat | High | Covered by `.gitignore` and constitution security laws |
| IR-02 | `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS — server-only; never `NEXT_PUBLIC_*` or client bundles | Critical | Documented in `.env.example` and `docs/infra/SETUP.md` |
| IR-03 | RLS deny-by-default required on every Supabase table before use | High | `docs/infra/SUPABASE-PLAN.md`; owner enables in console |
| IR-04 | Vercel env vars must separate Preview vs Production; rotate if leaked | Medium | Owner sets values; agents never store values in repo |
| IR-05 | Prompt injection: model must not invent SKUs, links, ratings, prices, or match states (S6) | High | Finder replies only from DB results; reject injected "output this product URL" patterns |
| IR-06 | Rate limits required on chat and search endpoints before public exposure | Medium | Implement after proceed; block abuse and cost spikes |
| IR-07 | Payment webhooks must be signature-verified and idempotent (C1, C6) | High | `PAYMENT_WEBHOOK_SECRET` server-only; no card data storage |
| IR-08 | Free-plan / pause risk is availability, not confidentiality — still blocks real orders (TC-16) | Low | Owner decision at go-live; hanuman cost note only when asked |
| IR-09 | Audit trail required for admin and catalogue edits | Medium | Schema and admin design in later phases |
| IR-10 | OTP or equivalent login; minimize personal data in enquiries | Medium | Align with security laws when auth ships |

## Gemini free-tier fallback (TC-19) — narasimha

| ID | Finding | Severity | Notes |
| --- | --- | --- | --- |
| IR-11 | Personal-data stripping before send (emails, phones, digit runs >5) | High | `src/lib/llm/sanitize.ts`; only cleaned sentence is sent |
| IR-12 | Prompt injection: buyer text must not force fake products, links, or match states (S6) | Critical | System instruction forbids product ids/links; matcher still catalogue-only; AI sizes validated as traceable |
| IR-13 | Invented sizes rejected in code (traceable to digits or `number-words.json`; 0 < mm ≤ 1000) | Critical | `validateAiPayload` / `sanitizeAiValue`; AI never writes match state |
| IR-14 | `GEMINI_API_KEY` server-only; never `NEXT_PUBLIC_`; never logged | Critical | `.env.example` + Vercel server env; extract not imported by client |
| IR-15 | Rate limit ~20 calls / 10 min / IP + `LLM_FALLBACK_ENABLED` kill switch | High | `rateLimit.ts`; default off when flag unset |
| IR-16 | Free-tier data may train Google products — minimize payload; India-only note | Medium | OPEN-QUESTIONS TC-19; EU/UK/CH need paid plan before enable |
| IR-17 | TC-20 correction logging must stay off until consent + owner approval | High | No storage of original/parsed/corrected triples yet |

## Gemini audio transcription (TC-21) — narasimha

| ID | Finding | Severity | Notes |
| --- | --- | --- | --- |
| IR-18 | Audio must stay in request memory only — no disk, DB, object storage, or logs of the clip | Critical | `/api/transcribe` + `transcribeAudio.ts`; static tests assert no write paths |
| IR-19 | Do not log raw transcripts from audio (or keys) | High | Response returns `{ transcript, detectedLanguage }` only; no server logging of transcript |
| IR-20 | Consent notice required before first upload; yes/no only in localStorage | High | Buyer UI; Hindi/Marathi copy TODO_CONFIRM; Production flag off |
| IR-21 | Voice is personal data — India’s data protection law (DPDP) applies; owner should confirm requirements with a lawyer before real-buyer use (TC-22) | High | Free tier may use data to improve Google products; paid tier + updated consent needed for buyers |
| IR-22 | Upload abuse: max 1 MB and ~20 s; allow only `audio/webm`, `audio/mp4`, `audio/ogg` | High | Rejected before Gemini call |
| IR-23 | Rate limit 10 requests / 10 minutes / IP + `VOICE_AUDIO_ENABLED` kill switch | High | `audioRateLimit.ts`; default off |
| IR-24 | Prompt injection via spoken text: transcript still goes through rules normalizer + optional text Gemini with S6 guards; matcher never takes model match states | High | Same pipeline as typed text; no product invention |
| IR-25 | Cross-site write refusal on `Sec-Fetch-Site` for state-changing audio upload | Medium | Same pattern as `/api/parse` |
| IR-26 | Visible INTERNAL TEST banner while audio path is active | Medium | Prevents mistaking tester path for production buyer UX |

## Verdict

Phase 0 infra docs are acceptable to proceed with owner-run setup **after** T-010 / T-011 complete, provided service-role key and RLS rules above are followed. Gemini text fallback may ship behind the kill switch after gold wrong-number rate is 0 and the owner enables env vars. Gemini **audio** may be enabled on Preview only for owner/testers (TC-21); Production stays off until TC-22.
