# Phases

A phase is done only when yama writes `PASS` in `docs/qa/phase-N.md` or the owner sends a written waiver.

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

## Phase 1 - Catalogue and matching engine
- Catalogue schema and product data foundation.
- Matching engine with four-state tests (S1–S8).
- Starts only after Phase 0 proceed.

## Phase 2 - Storefront
- Store catalogue, cart, and checkout surface on Shopify or WooCommerce (TC-12).
- Starts only after Phase 1 PASS or owner waiver.

## Phase 3 - Chat and voice finder
- Seal finder chat and voice in en, hi, and mr (L1–L6).
- Connected to the owned matching service.
- Starts only after Phase 2 PASS or owner waiver.

## Phase 4 - Orders and commerce controls
- Orders, payment, shipping, cancellation, returns, refunds, GST invoices, and stock ledger (C1–C9).
- Starts only after Phase 3 PASS or owner waiver.

## Phase 5 - Quotes, admin, ERP-ready export
- B2B quotes and purchase orders.
- Admin tools and ERP-ready export.
- Starts only after Phase 4 PASS or owner waiver.

## Phase 6 - Pilot and hosting decision
- Pilot readiness.
- Hosting decision analysis (no purchase without owner approval).
- Starts only after Phase 5 PASS or owner waiver.
