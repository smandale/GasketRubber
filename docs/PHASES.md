# Phases

A phase is done only when yama writes `PASS` in `docs/qa/phase-N.md` or the owner sends a written waiver.

**Mobile gate (M1):** Every screen is designed and tested at 360 px width first, then scaled up. A phase is not PASS unless its screens pass the mobile checks in `docs/qa/mobile-manual-test.md`.

## Phase 0 - Foundation
- Confirm planning files and agent cards exist and are readable.
- Mirror the agent team into Cursor rules.
- Complete the constitution and stream board.
- Infrastructure (owner-run accounts; agents plan only):
  - git/config: `.gitignore`, `.env.example`, `docs/infra/SETUP.md` (hanuman).
  - Supabase plan only: `docs/infra/SUPABASE-PLAN.md` (brahma); no migrations run.
  - Infra security review: `docs/security/INFRA-REVIEW.md` (narasimha).
  - Smoke-test plan only: `docs/infra/DEPLOY-SMOKE-TEST.md` (hanuman); build after proceed.
  - Owner: create Vercel project, connect repo, set Supabase region/keys (T-010).
  - Repository state check against `https://github.com/smandale/GasketRubber` (T-011).
- Proceed gate once: owner typed `proceed` (Phase 0 foundation cleared for smoke app).
- Smoke app (home + `/api/health`) ships after proceed; owner verifies on Vercel (T-012).
- UI-first order approved (TC-17): sample data only until Phase 4.

## Phase 1 - Design and result contract
- Wireframes, design tokens, and the fixed JSON shape of the four result states.
- Starts only after Phase 0 smoke PASS (or owner waiver).
- Done when yama writes `PASS` in `docs/qa/phase-1.md`.

## Phase 2 - Text search UI on sample data
- Typed English, Hindi, and Marathi; in-memory matcher; no database.
- Starts only after Phase 1 PASS or owner waiver.
- Done when yama writes `PASS` in `docs/qa/phase-2.md`.

## Phase 3 - Voice and languages
- Mic, editable transcript, spoken-number normalizer, replies in the buyer's language.
- Starts only after Phase 2 PASS or owner waiver.

## Phase 4 - Real data and database
- Supabase tables, catalogue import, recommendation logs.
- Starts only after Phase 3 PASS or owner waiver.
- Sample data only until this phase (TC-17).
- Working synthetic catalogue (TC-23 AMENDED): `scripts/seed-demo.ts` / `POST /api/seed-catalogue` into the existing Supabase project; rows tagged `DEMO_SYNTHETIC` for cleanup; soft SAMPLE banner; buyer match uses the full working catalogue.
- TC-25 OPEN (go-live gate): remove demo with `scripts/remove-demo.ts` before real supplier data or real buyer traffic. Do not run remove until the owner confirms.
- Buyer UI language from words only (TC-24). See `docs/qa/phase-4-demo.md`.

## Phase 5 - Store and orders
- Product pages, cart, payment, shipping, cancellation, returns, refunds, GST invoices, stock ledger.
- Starts only after Phase 4 PASS or owner waiver.

## Phase 6 - Quotes, admin, ERP-ready export, then pilot and hosting decision
- B2B quotes and purchase orders, admin tools, ERP-ready export.
- Pilot readiness and hosting decision analysis (no purchase without owner approval).
- Starts only after Phase 5 PASS or owner waiver.
