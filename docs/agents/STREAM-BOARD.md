# Stream Board

| Task | Topic | Status | Owner | Notes |
| --- | --- | --- | --- | --- |
| T-001 | Platform decision (TC-07) | DONE | Owner | CONFIRMED: Shopify or WooCommerce for store; seal finder built as owned service connected to it. TC-12 still OPEN. |
| T-002 | Catalogue schema | ASSIGNED | brahma | Owner review required before downstream use. |
| T-003 | Four-state rules | ASSIGNED | agastya | Owner review required before downstream use. |
| T-004 | Security baseline | ASSIGNED | narasimha | Phase 0 planning assignment only. |
| T-005 | Choose Shopify or WooCommerce (TC-12) | OPEN | Owner | Waiting for owner decision. |
| T-006 | Git and config | DONE | hanuman | `.gitignore`, `.env.example`, and `github` remote in place. |
| T-007 | Supabase plan | DONE | brahma | `docs/infra/SUPABASE-PLAN.md`. No tables created. |
| T-008 | Infra security review | DONE | narasimha | `docs/security/INFRA-REVIEW.md`. |
| T-009 | Smoke-test app | DONE | hanuman | Home + `/api/health` built after owner `proceed`. Redeploy on Vercel to verify. |
| T-010 | Create Vercel project; connect repo; set Supabase region and keys | DONE | Owner | Vercel `gasket-rubber`; env vars set; Supabase Mumbai confirmed. |
| T-011 | Repository state check / GitHub push | DONE | hanuman | `main` and `dev` on https://github.com/smandale/GasketRubber.git. |
| T-012 | Smoke deploy verification | DONE | hanuman | Live check: `https://gasket-rubber.vercel.app/api/health` returns `{ "ok": true }`; home HTTP 200. |
